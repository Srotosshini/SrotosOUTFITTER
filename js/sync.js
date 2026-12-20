/* Sync for the password-locked site: every device that opens it with the password shares one closet.

   The closet and its photos are kept on a branch of the site's own GitHub repository (closet-data),
   encrypted with the key the password unlocks, so nothing there can be read without the password.
   Writing to the repository needs a GitHub key: a fine-grained token limited to this repository's
   contents. It's entered once, on any device, and kept on the same branch, encrypted the same way, so
   every other device that knows the password picks it up by itself.

   Each device still keeps its own copy (IndexedDB), so the closet opens fast and works offline. Changes
   are sent a few seconds after they're made, and fetched when the page opens, when it comes back into
   view and every 30 seconds while it's open. When two devices change the same piece, the later change
   wins. The first time a device that already has its own closet joins, it asks which copy to keep for
   the pieces both have. */
const Sync = (() => {
  const BRANCH = 'closet-data';
  const API = 'https://api.github.com';
  const RAW = 'https://raw.githubusercontent.com';
  const MAGIC = [0x53, 0x52, 0x53, 0x31]; // "SRS1"
  const META = 'outfitter.sync';           // this device's sync state (no secrets in it)
  const KEYCOPY = 'outfitter.synckey';     // the encrypted key file, as last fetched
  const POLL = 30000, SOON = 2500, GAP = 8000, RECHECK = 5 * 60000, KEEP_GONE = 90 * 864e5, BATCH = 6;
  const README = '# Closet sync\n\nEncrypted closet data for the password-locked site. Nothing here can be read without the password.\nThe site writes these files itself; please don\'t edit them by hand.\n';
  const enc = new TextEncoder(), dec = new TextDecoder();

  /* ---------- bytes and locks ---------- */
  function b64(u8) {
    let s = '';
    for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(s);
  }
  const unb64 = s => Uint8Array.from(atob(String(s).replace(/\s+/g, '')), c => c.charCodeAt(0));
  const fail = (code, msg) => Object.assign(new Error(msg || code), { code });

  // File layout: "SRS1" | 12-byte IV | AES-GCM ciphertext. The label (what the file is) is bound in as
  // additional data, so one file can't be passed off as another.
  async function seal(key, bytes, label) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(label) }, key, bytes));
    const out = new Uint8Array(16 + ct.length);
    out.set(MAGIC); out.set(iv, 4); out.set(ct, 16);
    return out;
  }
  async function unseal(key, bytes, label) {
    if (!bytes || bytes.length < 32 || MAGIC.some((b, i) => bytes[i] !== b)) throw fail('locked', 'not a sync file');
    try {
      return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(4, 16), additionalData: enc.encode(label) }, key, bytes.subarray(16)));
    } catch (e) { throw fail('locked', 'made with another password'); }
  }
  // Photos: u16 type length | type | bytes.
  function packImage(type, bytes) {
    const t = enc.encode(type || '');
    const out = new Uint8Array(2 + t.length + bytes.length);
    out[0] = t.length >> 8; out[1] = t.length & 255; out.set(t, 2); out.set(bytes, 2 + t.length);
    return out;
  }
  function unpackImage(u8) {
    const n = (u8[0] << 8) | u8[1];
    return new Blob([u8.subarray(2 + n)], { type: dec.decode(u8.subarray(2, 2 + n)) });
  }
  async function sha256(bytes) {
    return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  function stable(v) {
    if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
    if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
    return JSON.stringify(v ?? null);
  }
  const same = (a, b) => stable(a) === stable(b);
  // Bookkeeping that differs whenever two devices add the same starter piece: when, and the photo's local name.
  const NOISE = ['created', 'img', 'cut', 'updated'];
  const gist = o => (o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).filter(([k]) => !NOISE.includes(k))) : o);

  /* ---------- GitHub ---------- */
  function github(repo, token) {
    const base = `${API}/repos/${repo}`;
    async function call(path, { method = 'GET', body, raw = false } = {}) {
      const headers = { Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' };
      if (token) headers.Authorization = 'Bearer ' + token;
      if (body) headers['Content-Type'] = 'application/json';
      let r;
      try { r = await fetch(base + path, { method, headers, body: body ? JSON.stringify(body) : undefined, cache: 'no-store' }); }
      catch (e) { throw fail('offline', 'no connection'); }
      if (r.ok) return raw ? new Uint8Array(await r.arrayBuffer()) : r.status === 204 ? null : r.json();
      let msg = '';
      try { msg = (await r.json()).message || ''; } catch (e) { /* no body */ }
      const limited = r.status === 429 || (r.status === 403 && (r.headers.get('x-ratelimit-remaining') === '0' || /rate limit/i.test(msg)));
      const code = limited ? 'busy' : r.status === 401 ? 'key' : r.status === 403 ? 'denied' : r.status === 404 ? 'missing'
        : r.status === 409 || r.status === 422 ? 'conflict' : r.status >= 500 ? 'offline' : 'error';
      throw Object.assign(fail(code, msg || 'GitHub ' + r.status), { status: r.status });
    }
    const at = p => `/contents/${p}?ref=${BRANCH}`;
    const orNull = e => { if (e.code === 'missing') return null; throw e; };
    return {
      repo: () => call(''),
      // { sha, bytes } or null when there's no such file
      async read(path) {
        const j = await call(at(path)).catch(orNull);
        if (!j || Array.isArray(j) || j.type !== 'file') return null;
        const bytes = j.encoding === 'base64' && j.content ? unb64(j.content) : j.size ? await call(at(path), { raw: true }) : new Uint8Array();
        return { sha: j.sha, bytes };
      },
      readRaw: path => call(at(path), { raw: true }).catch(orNull),
      async write(path, bytes, sha, message) {
        const j = await call(`/contents/${path}`, { method: 'PUT', body: { message, content: b64(bytes), branch: BRANCH, ...(sha ? { sha } : {}) } });
        return j && j.content ? j.content.sha : null;
      },
      remove: (path, sha, message) => call(`/contents/${path}`, { method: 'DELETE', body: { message, sha, branch: BRANCH } }),
      // The data branch starts empty of history: it never shares commits with the site's own branch.
      async ensureBranch() {
        try { await call(`/git/ref/heads/${BRANCH}`); return false; } catch (e) { if (e.code !== 'missing') throw e; }
        const tree = await call('/git/trees', { method: 'POST', body: { tree: [{ path: 'README.md', mode: '100644', type: 'blob', content: README }] } });
        const commit = await call('/git/commits', { method: 'POST', body: { message: 'Start the closet sync branch', tree: tree.sha, parents: [] } });
        await call('/git/refs', { method: 'POST', body: { ref: `refs/heads/${BRANCH}`, sha: commit.sha } });
        return true;
      },
    };
  }

  /* ---------- the synced store ---------- */
  // local: the IndexedDB store from store.js. lock: { key, repo } from the unlock page.
  function wrap(local, lock, KINDS) {
    const key = lock.key, repo = lock.repo;
    const ls = {
      get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
      set(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage off */ } },
    };
    // t: when each record here last changed ("items/<id>" → ms); gone: deletions; joined: this device's own
    // closet has been merged into the synced one; sha: the synced file this device last saw; imgs: where photos are.
    const meta = Object.assign({ t: {}, gone: {}, joined: false, sha: null, imgs: {}, last: 0 }, ls.get(META, {}));
    const saveMeta = () => ls.set(META, meta);
    const keyOf = (k, id) => k + '/' + id;

    let on = false, token = null, gh = null, st = 'off', why = '';
    let dirty = false, timer = null, running = null, again = false, lastPut = 0, lastCheck = 0, poller = null;
    let firstPull = null, pulled = null, pulledOnce = false, booting = null, full = true;
    const inflight = new Set(), downloads = new Map(), missed = new Set();
    const hooks = { state: null, join: null, changed: null, images: null };

    function setState(s, msg = '') {
      if (s === st && msg === why) return;
      st = s; why = msg;
      if (hooks.state) try { hooks.state(status()); } catch (e) { console.error(e); }
    }
    function status() { return { on, state: st, last: meta.last, msg: why }; }
    function resetFirstPull() { pulledOnce = false; firstPull = new Promise(r => { pulled = r; }); }
    function markPulled() { if (!pulledOnce) { pulledOnce = true; pulled(); } }
    resetFirstPull();

    function track(p) { inflight.add(p); p.finally(() => inflight.delete(p)); return p; }
    function touch() { dirty = true; if (on) request(SOON); }

    /* ----- the key ----- */
    async function fetchKeyFile() {
      if (token) {
        try { return await gh.readRaw('token.bin'); } catch (e) { if (e.code !== 'key') throw e; }
      }
      try { return await github(repo, null).readRaw('token.bin'); } catch (e) { if (e.code === 'offline') throw e; }
      // The public API allows only so many reads an hour without a key; the raw file host has no such limit.
      let r;
      try { r = await fetch(`${RAW}/${repo}/${BRANCH}/token.bin?${Date.now()}`, { cache: 'no-store' }); } catch (e) { throw fail('offline'); }
      if (r.status === 404) return null;
      if (!r.ok) throw fail('offline', 'raw ' + r.status);
      return new Uint8Array(await r.arrayBuffer());
    }
    // Returns the token, or null when sync is off for everyone (no key file).
    async function loadKey() {
      let bytes;
      try { bytes = await fetchKeyFile(); } catch (e) {
        const copy = ls.get(KEYCOPY, null);
        if (!copy) throw e;
        bytes = unb64(copy); // offline: use the copy kept here
      }
      if (!bytes) { ls.set(KEYCOPY, null); return null; }
      const tok = dec.decode(await unseal(key, bytes, 'key'));
      ls.set(KEYCOPY, b64(bytes));
      return tok;
    }
    function useToken(tok) { token = tok; gh = github(repo, tok); }

    /* ----- scheduling ----- */
    function request(delay = 0) {
      if (!on) return;
      clearTimeout(timer);
      timer = setTimeout(run, delay);
    }
    function run() {
      timer = null;
      if (!on) return;
      if (running) { again = true; return; }
      running = cycle().then(() => setState('ok'), onError).finally(() => {
        running = null;
        if (again) { again = false; request(); }
      });
    }
    async function onError(e) {
      console.error('sync', e);
      const code = (e && e.code) || 'error';
      if (code === 'key') {
        // Maybe the key was replaced on another device: fetch the key file again before giving up.
        try {
          const tok = await loadKey();
          if (!tok) return turnedOffElsewhere();
          if (tok !== token) { useToken(tok); request(); return; }
        } catch (e2) { /* fall through */ }
        setState('key');
        return;
      }
      if (code === 'locked') { setState('locked'); return; }
      if (code === 'offline' || code === 'busy' || code === 'conflict') { setState(code === 'conflict' ? 'ok' : code); request(code === 'conflict' ? 1500 : 60000); return; }
      setState(code === 'denied' ? 'denied' : 'error', e && e.message);
    }
    function startPolling() {
      stopPolling();
      poller = setInterval(() => { if (document.visibilityState === 'visible') request(); }, POLL);
    }
    function stopPolling() { clearInterval(poller); poller = null; clearTimeout(timer); timer = null; }
    addEventListener('visibilitychange', () => {
      if (!on) return;
      if (document.visibilityState === 'visible') request();
      else if (dirty) request(); // about to be put away: send changes now
    });
    addEventListener('online', () => { if (on) request(); });

    function turnedOffElsewhere() {
      on = false; token = null; gh = null;
      ls.set(KEYCOPY, null);
      meta.joined = false; meta.sha = null; saveMeta();
      stopPolling(); markPulled();
      setState('off');
    }

    /* ----- merging ----- */
    const emptyDoc = () => ({ v: 1, recs: Object.fromEntries(KINDS.map(k => [k, {}])), imgs: {} });
    function counts(lists) {
      return { items: lists.items.length, outfits: lists.outfits.length, plan: lists.plan.length };
    }
    function docLists(doc) {
      const out = {};
      for (const k of KINDS) out[k] = Object.values(doc.recs[k] || {}).filter(r => r[1]).map(r => r[1]);
      return out;
    }
    // This device's records: id → [time, record or null when deleted].
    function localRecs(k, data, tmap, gmap) {
      const L = new Map();
      for (const o of data[k] || []) L.set(o.id, [tmap[keyOf(k, o.id)] || 0, o]);
      for (const kk of Object.keys(gmap)) if (kk.startsWith(k + '/')) { const id = kk.slice(k.length + 1); if (!L.has(id)) L.set(id, [gmap[kk], null]); }
      return L;
    }
    function conflicts(doc, data, tmap, gmap) {
      let n = 0;
      for (const k of KINDS) {
        const R = doc.recs[k] || {};
        for (const [id, l] of localRecs(k, data, tmap, gmap)) if (R[id] && !same(gist(l[1]), gist(R[id][1]))) n++;
      }
      return n;
    }
    // prefer: when joining, which side wins where both have the same record set differently.
    // Otherwise the later change wins, and the synced copy on a tie.
    function merge(doc, data, tmap, gmap, prefer) {
      const now = Date.now();
      const toLocal = [];
      let changed = false;
      for (const k of KINDS) {
        const R = doc.recs[k] || (doc.recs[k] = {});
        const L = localRecs(k, data, tmap, gmap);
        for (const id of new Set([...L.keys(), ...Object.keys(R)])) {
          const l = L.get(id), r = R[id];
          if (!r) { R[id] = l[0] ? l : [1, l[1]]; changed = true; continue; }
          if (!l) { toLocal.push({ k, id, t: r[0], obj: r[1], was: undefined }); continue; }
          if (same(l[1], r[1])) { if (l[0] !== r[0]) toLocal.push({ k, id, t: r[0], obj: r[1], was: l[0], metaOnly: true }); continue; }
          const mine = prefer ? prefer === 'local' : l[0] > r[0];
          if (mine) { R[id] = [prefer ? Math.max(now, r[0] + 1) : l[0], l[1]]; changed = true; if (R[id][0] !== l[0]) toLocal.push({ k, id, t: R[id][0], obj: l[1], was: l[0], metaOnly: true }); }
          else toLocal.push({ k, id, t: r[0], obj: r[1], was: l[0] });
        }
        for (const [id, r] of Object.entries(R)) if (!r[1] && now - r[0] > KEEP_GONE) { delete R[id]; changed = true; }
      }
      return { toLocal, changed };
    }
    // Write the synced winners into this device's copy, skipping anything changed here meanwhile.
    async function applyLocal(toLocal, tmap, gmap) {
      const kinds = new Set();
      for (const c of toLocal) {
        const kk = keyOf(c.k, c.id);
        if ((meta.t[kk] || 0) !== (tmap[kk] || 0) || (meta.gone[kk] || 0) !== (gmap[kk] || 0)) continue;
        if (c.metaOnly) { if (c.obj) { meta.t[kk] = c.t; delete meta.gone[kk]; } continue; }
        if (c.obj) {
          await local.put(c.k, c.obj);
          meta.t[kk] = c.t; delete meta.gone[kk];
          kinds.add(c.k);
        } else if (c.was !== undefined && !gmap[kk]) {
          await local.del(c.k, c.id);
          delete meta.t[kk]; meta.gone[kk] = c.t;
          kinds.add(c.k);
        }
      }
      const now = Date.now();
      for (const [kk, t] of Object.entries(meta.gone)) if (now - t > KEEP_GONE) delete meta.gone[kk];
      return [...kinds];
    }

    /* ----- photos ----- */
    const imgPath = ref => 'img/' + ref.replace(/[^A-Za-z0-9_-]/g, '_') + '.bin';
    let starterHashes = null;
    // Photos of the starter pieces come with the site, so they're matched rather than uploaded.
    async function starterMatch(bytes) {
      const files = window.outfitterFiles || {};
      if (!starterHashes) {
        starterHashes = new Map();
        for (const [p, u] of Object.entries(files)) {
          if (!/\.(webp|png|jpe?g)$/i.test(p)) continue;
          try { starterHashes.set(await sha256(await (await fetch(u)).arrayBuffer()), p); } catch (e) { /* skip */ }
        }
      }
      return starterHashes.get(await sha256(bytes)) || null;
    }
    // Make sure every photo the synced closet uses can be fetched by the other devices.
    // replace: photos already there were locked with another password, so write over them.
    async function sendImages(doc, replace = false) {
      let sent = 0, more = false, changed = false;
      const refs = new Set();
      for (const r of Object.values(doc.recs.items || {})) if (r[1] && typeof r[1].img === 'string' && r[1].img.startsWith('l:')) refs.add(r[1].img);
      for (const ref of refs) {
        if (doc.imgs[ref]) continue;
        const blob = await local.blob(ref);
        if (!blob) continue; // on another device; it sends it
        const bytes = new Uint8Array(await blob.arrayBuffer());
        const sp = await starterMatch(bytes);
        if (sp) { doc.imgs[ref] = 's:' + sp; changed = true; continue; }
        if (sent >= BATCH) { more = true; continue; }
        const box = await seal(key, packImage(blob.type, bytes), 'img:' + ref);
        try { await gh.write(imgPath(ref), box, null, 'Add a photo'); } catch (e) {
          if (e.code !== 'conflict') throw e;
          if (replace) { const old = await gh.read(imgPath(ref)); await gh.write(imgPath(ref), box, old && old.sha, 'Add a photo'); }
          // otherwise it's already there: sent from here before the closet file was saved
        }
        doc.imgs[ref] = 'u'; changed = true; sent++;
      }
      return { changed, more };
    }
    async function fetchImage(ref) {
      if (booting) await booting;
      if (!on) { missed.add(ref); return null; }
      await Promise.race([firstPull, new Promise(r => setTimeout(r, 20000))]);
      const where = meta.imgs[ref];
      if (!where || !gh) { missed.add(ref); return null; }
      let blob;
      if (where.startsWith('s:')) {
        const u = (window.outfitterFiles || {})[where.slice(2)];
        if (!u) return null;
        blob = await (await fetch(u)).blob();
      } else {
        const bytes = await gh.readRaw(imgPath(ref));
        if (!bytes) return null;
        blob = unpackImage(await unseal(key, bytes, 'img:' + ref));
      }
      await local.keepImage(ref, blob);
      return local.url(ref);
    }

    /* ----- one round: fetch, merge, send ----- */
    async function cycle() {
      if (!on || !gh) return;
      setState('syncing');
      const now = Date.now();
      if (now - lastCheck > RECHECK && lastCheck) {
        lastCheck = now;
        const tok = await loadKey();
        if (!tok) return turnedOffElsewhere();
        if (tok !== token) useToken(tok);
      }
      if (!lastCheck) lastCheck = now;
      const wasDirty = dirty;
      dirty = false;
      try {
        const file = await gh.read('closet.bin');
        if (file && file.sha === meta.sha && !wasDirty && meta.joined && !full) { meta.last = Date.now(); saveMeta(); markPulled(); return; }
        const doc = file ? JSON.parse(dec.decode(await unseal(key, file.bytes, 'closet'))) : emptyDoc();
        for (const k of KINDS) doc.recs[k] = doc.recs[k] || {};
        doc.imgs = doc.imgs || {};

        await Promise.allSettled([...inflight]);
        let tmap = { ...meta.t }, gmap = { ...meta.gone };
        let data = await local.load();
        let prefer = null;
        if (!meta.joined) {
          prefer = 'remote';
          const n = file ? conflicts(doc, data, tmap, gmap) : 0;
          if (n && hooks.join) {
            prefer = await hooks.join({ count: n, here: counts(data), there: counts(docLists(doc)) }) === 'local' ? 'local' : 'remote';
            await Promise.allSettled([...inflight]);
            tmap = { ...meta.t }; gmap = { ...meta.gone };
            data = await local.load();
          }
        }
        const { toLocal, changed } = merge(doc, data, tmap, gmap, prefer);
        const kinds = await applyLocal(toLocal, tmap, gmap);
        const pics = await sendImages(doc);
        meta.imgs = { ...doc.imgs };
        saveMeta();
        if (kinds.length && hooks.changed) await hooks.changed(kinds);
        const found = [...missed].filter(r => meta.imgs[r]);
        if (found.length) { for (const r of found) missed.delete(r); if (hooks.images) hooks.images(); }

        if (changed || pics.changed || !file) {
          const wait = lastPut + GAP - Date.now();
          if (wait > 0 && meta.joined) await new Promise(r => setTimeout(r, wait));
          lastPut = Date.now();
          const box = await seal(key, enc.encode(JSON.stringify(doc)), 'closet');
          try {
            meta.sha = await gh.write('closet.bin', box, file && file.sha, 'Sync closet');
          } catch (e) {
            if (e.code === 'conflict') { dirty = true; again = true; } // another device wrote first: merge with theirs and try again
            throw e;
          }
        } else meta.sha = file.sha;
        meta.joined = true;
        meta.last = Date.now();
        saveMeta();
        markPulled();
        full = pics.more;
        if (pics.more) again = true;
      } catch (e) {
        if (wasDirty) dirty = true;
        if (e.code === 'locked') markPulled();
        throw e;
      }
    }

    /* ----- what the page uses ----- */
    const controller = {
      repo,
      status,
      set onState(f) { hooks.state = f; },
      set onJoin(f) { hooks.join = f; },
      set onChange(f) { hooks.changed = f; },
      set onImages(f) { hooks.images = f; },
      // Look for the key and start syncing. Called once the page has loaded this device's copy.
      start() {
        if (booting) return booting;
        setState('starting');
        booting = (async () => {
          let tok = null;
          try { tok = await loadKey(); } catch (e) {
            markPulled();
            if (e.code === 'locked') setState('locked');
            else { setState('offline'); setTimeout(() => controller.start(), 60000); }
            return;
          }
          if (!tok) { turnedOffElsewhere(); return; }
          useToken(tok);
          on = true;
          startPolling();
          request();
        })().finally(() => { booting = null; });
        return booting;
      },
      // Before adding starter pieces and the like: wait until the synced closet has been read once.
      async ready() {
        if (booting) await Promise.race([booting, new Promise(r => setTimeout(r, 8000))]);
        if (!on) return true;
        if (pulledOnce) return true;
        await Promise.race([firstPull, new Promise(r => setTimeout(r, 8000))]);
        return pulledOnce || st === 'offline';
      },
      now() { request(); },
      // Turn sync on with a GitHub key (fine-grained token, Contents: read and write on this repository).
      async setup(raw) {
        const tok = String(raw || '').trim();
        if (!/^(github_pat_|ghp_)[A-Za-z0-9_]{20,}$/.test(tok)) throw fail('format');
        const g = github(repo, tok);
        try { await g.repo(); } catch (e) { throw e.code === 'missing' ? fail('repo') : e; }
        await g.ensureBranch();
        const old = await g.read('token.bin');
        const box = await seal(key, enc.encode(tok), 'key');
        await g.write('token.bin', box, old && old.sha, 'Turn on closet sync');
        ls.set(KEYCOPY, b64(box));
        useToken(tok);
        on = true; meta.joined = false; meta.sha = null; saveMeta();
        resetFirstPull();
        lastCheck = Date.now();
        startPolling();
        while (running) await running;
        running = cycle();
        try { await running; setState('ok'); } catch (e) { await onError(e); if (e.code !== 'conflict') throw e; }
        finally { running = null; if (again) { again = false; request(); } }
      },
      // Turn sync off for every device. Each keeps the closet it has; the synced copy stays, encrypted.
      async stop() {
        if (gh) {
          const f = await gh.read('token.bin');
          if (f) await gh.remove('token.bin', f.sha, 'Turn off closet sync');
        }
        turnedOffElsewhere();
      },
      // The synced closet was locked with another password: start it again from this device's closet.
      async restart() {
        if (!gh) throw fail('key');
        while (running) await running;
        running = (async () => {
          const file = await gh.read('closet.bin');
          meta.joined = false; meta.sha = null; meta.imgs = {}; saveMeta();
          const doc = emptyDoc();
          await Promise.allSettled([...inflight]);
          merge(doc, await local.load(), { ...meta.t }, { ...meta.gone }, 'local');
          let pics;
          do { pics = await sendImages(doc, true); } while (pics.more);
          meta.imgs = { ...doc.imgs };
          meta.sha = await gh.write('closet.bin', await seal(key, enc.encode(JSON.stringify(doc)), 'closet'), file && file.sha, 'Sync closet');
          meta.joined = true; meta.last = Date.now(); saveMeta();
        })();
        try { await running; } finally { running = null; }
        on = true; full = false; markPulled(); startPolling(); setState('ok');
      },
      halt() { on = false; stopPolling(); },
    };

    return {
      kind: 'local', photos: true, sync: controller,
      close: () => { controller.halt(); local.close(); },
      load: () => local.load(),
      put(k, obj) {
        return track(local.put(k, obj).then(() => { const kk = keyOf(k, obj.id); meta.t[kk] = Date.now(); delete meta.gone[kk]; saveMeta(); touch(); }));
      },
      del(k, id) {
        return track(local.del(k, id).then(() => { const kk = keyOf(k, id); delete meta.t[kk]; meta.gone[kk] = Date.now(); saveMeta(); touch(); }));
      },
      putImage: blob => local.putImage(blob),
      async url(ref) {
        const u = await local.url(ref);
        if (u || !ref || !ref.startsWith('l:')) return u;
        if (!downloads.has(ref)) downloads.set(ref, fetchImage(ref).catch(e => { console.error(e); return null; }).finally(() => downloads.delete(ref)));
        return downloads.get(ref);
      },
      delImage: ref => local.delImage(ref), // the synced copy keeps it: another device may still show it
    };
  }

  return { wrap, BRANCH };
})();
