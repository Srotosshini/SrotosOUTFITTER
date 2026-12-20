/* Where the closet is kept.
   - cloud: when the page runs in the hosted viewer, each person's closet is saved
     privately to their account (db) and photos go to artifact assets.
   - local: anywhere else, IndexedDB in this browser. On the password-locked site it's also
     synced between devices once sync is turned on (js/sync.js).
   - memory: last resort when the browser allows no storage at all. */
const Store = (() => {
  const KINDS = ['items', 'outfits', 'plan', 'prefs']; // prefs: one-off settings such as body measurements

  /* ---------- IndexedDB ---------- */
  function idb() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('srotos-outfitter', 2);
      r.onupgradeneeded = () => {
        const db = r.result;
        for (const k of KINDS) if (!db.objectStoreNames.contains(k)) db.createObjectStore(k, { keyPath: 'id' });
        if (!db.objectStoreNames.contains('images')) db.createObjectStore('images', { keyPath: 'id' });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
      r.onblocked = () => rej(new Error('blocked'));
    });
  }
  const req = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

  async function local() {
    const db = await idb();
    const os = (name, mode) => db.transaction(name, mode).objectStore(name);
    const urls = new Map();
    return {
      kind: 'local', photos: true,
      close: () => db.close(),
      async load() {
        const out = {};
        for (const k of KINDS) out[k] = await req(os(k, 'readonly').getAll());
        return out;
      },
      put: (k, obj) => req(os(k, 'readwrite').put(obj)),
      del: (k, id) => req(os(k, 'readwrite').delete(id)),
      async putImage(blob) {
        const id = 'l:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        await req(os('images', 'readwrite').put({ id, blob }));
        return id;
      },
      async url(ref) {
        if (urls.has(ref)) return urls.get(ref);
        const rec = await req(os('images', 'readonly').get(ref));
        if (!rec) return null;
        const u = URL.createObjectURL(rec.blob);
        urls.set(ref, u);
        return u;
      },
      async delImage(ref) {
        await req(os('images', 'readwrite').delete(ref));
        if (urls.has(ref)) { URL.revokeObjectURL(urls.get(ref)); urls.delete(ref); }
      },
      // For sync: a photo's bytes, and keeping one fetched from another device under its own name.
      async blob(ref) { const rec = await req(os('images', 'readonly').get(ref)); return rec ? rec.blob : null; },
      keepImage: (ref, blob) => req(os('images', 'readwrite').put({ id: ref, blob })),
    };
  }

  function memory() {
    const data = Object.fromEntries(KINDS.map(k => [k, new Map()]));
    const imgs = new Map();
    return {
      kind: 'memory', photos: true,
      async load() { return Object.fromEntries(KINDS.map(k => [k, [...data[k].values()]])); },
      async put(k, o) { data[k].set(o.id, o); },
      async del(k, id) { data[k].delete(id); },
      async putImage(blob) { const id = 'm:' + Math.random().toString(36).slice(2); imgs.set(id, URL.createObjectURL(blob)); return id; },
      url: async ref => imgs.get(ref) || null,
      async delImage(ref) { imgs.delete(ref); },
    };
  }

  /* ---------- hosted account storage ---------- */
  function cloud(db, assets, uid) {
    // data/users/<id> is this person's private collection; "closet" is a doc in it,
    // and items / outfits / plan are its subcollections.
    const base = db.doc('data/users/' + uid + '/closet');
    const col = k => base.collection(k);
    const strip = o => JSON.parse(JSON.stringify(o)); // plain JSON only
    async function retry(fn) {
      try { return await fn(); } catch (e) {
        if (e && (e.code === 'unavailable' || e.code === 'store_unavailable')) {
          await new Promise(r => setTimeout(r, 600 + Math.random() * 900));
          return fn();
        }
        throw e;
      }
    }
    return {
      kind: 'cloud', photos: !!assets,
      // onData(kind, list, fromCache) for every snapshot; onError(kind, err) once if a listener dies.
      subscribe(onData, onError) {
        return KINDS.map(k => col(k).onSnapshot(
          snap => onData(k, snap.docs.map(d => ({ ...d.data(), id: d.id })), snap.metadata.fromCache),
          err => onError(k, err)));
      },
      put: (k, obj) => retry(() => col(k).doc(obj.id).set(strip(obj))),
      del: (k, id) => retry(() => col(k).doc(id).delete()),
      async putImage(blob) {
        if (!assets) throw Object.assign(new Error('Photos can only be added by people who can edit this page.'), { code: 'not_granted' });
        const r = await retry(() => assets.upload(blob, blob.type ? undefined : { type: 'image/png' }));
        return 'a:' + r.id;
      },
      url: ref => (ref && ref.startsWith('a:') ? '/_blob/' + encodeURIComponent(ref.slice(2)) : null),
      async delImage(ref) { if (assets && ref && ref.startsWith('a:')) { try { await assets.delete(ref.slice(2)); } catch (e) { /* already gone */ } } },
    };
  }

  // The hosted viewer's API, when the page runs inside it. Only the hosted copy sets this (its own js/host.js);
  // on any other web host it stays undefined and the closet is kept in the browser.
  const host = () => window.outfitterHost;

  // Pick the backend. Inside a hosting frame, wait (bounded) for the account storage.
  async function open() {
    let c = host();
    if (!c && window.top !== window) {
      for (let i = 0; i < 20 && !host(); i++) await new Promise(r => setTimeout(r, 100));
      c = host();
    }
    let note = '';
    if (c && typeof c.use === 'function') {
      try {
        const got = await Promise.race([
          Promise.all([c.use('db'), c.use('user'), c.use('assets'), c.use('downloads')]),
          new Promise(r => setTimeout(() => r(null), 15000)),
        ]);
        if (got) {
          const [db, user, assets, downloads] = got;
          const uid = db && user ? await user.id() : null;
          if (db && uid) return Object.assign(cloud(db, assets, uid), { downloads });
          note = db ? 'signed-out' : 'no-db';
        } else note = 'timeout';
      } catch (e) { note = 'error'; }
    }
    let here;
    try { here = await local(); } catch (e) { return Object.assign(memory(), { note: note || 'no-storage' }); }
    // The password-locked site hands over its key and repository, so the closet can sync between devices.
    const lock = window.outfitterLock;
    if (lock && lock.key && lock.repo && typeof Sync !== 'undefined') return Object.assign(Sync.wrap(here, lock, KINDS), { note });
    return Object.assign(here, { note });
  }

  return { open, host, KINDS };
})();
