{
'use strict';

/* ================= helpers ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));
const pad2 = n => String(n).padStart(2, '0');
const dkey = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const today = () => dkey(new Date());
const parseKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dkey(d); };
const daysSince = k => Math.round((parseKey(today()) - parseKey(k)) / 864e5);
const fmtDay = (k, o = { weekday: 'short', month: 'short', day: 'numeric' }) => parseKey(k).toLocaleDateString(undefined, o);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HEX = /^#[0-9a-f]{6}$/i;
const safeHex = (c, d = '#9b9ba0') => (HEX.test(c || '') ? c.toLowerCase() : d);
const later = (a, b) => (!a || b > a ? b : a);
const plural = (n, w, ws = w + 's') => `${n} ${n === 1 ? w : ws}`;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wide = matchMedia('(min-width: 900px)');
const ls = {
  get(k, d) { try { const v = localStorage.getItem('outfitter.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('outfitter.' + k, JSON.stringify(v)); } catch (e) { /* storage off */ } },
};
function html(el, s) { el.innerHTML = s; hydrate(el); }

const I = {
  heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  heartFill: '<svg viewBox="0 0 24 24" style="fill:currentColor"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  unlock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.6-1.7"/></svg>',
  left: '<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>',
  camera: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/></svg>',
  mix: '<svg viewBox="0 0 24 24"><path d="M3 7h3c4 0 6 10 10 10h5M3 17h3c1.6 0 2.8-1.6 3.9-3.6M14.1 9.6C15.2 7.6 16.4 7 18 7h3M18 4l3 3-3 3M18 14l3 3-3 3"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><path d="M4 6h16v14H4zM4 10h16M8 3v5M16 3v5"/></svg>',
  body: '<svg viewBox="0 0 24 24"><circle cx="12" cy="4.5" r="2.2"/><path d="M8.5 9.5c1-1.4 6-1.4 7 0l1.5 6M8.5 9.5 7 15.5M10 9v12M14 9v12"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>',
  filter: '<svg viewBox="0 0 24 24"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
  bag: '<svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2"/></svg>',
  img: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m4 18 5-5 4 4 3-3 4 4"/></svg>',
  spark: '<svg viewBox="0 0 24 24"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M12 4v12M6 11l6 6 6-6M5 20h14"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 20V8M6 13l6-6 6 6M5 4h14"/></svg>',
  sync: '<svg viewBox="0 0 24 24"><path d="M19 8.5a7.5 7.5 0 0 0-13.6.6M5 15.5a7.5 7.5 0 0 0 13.6-.6"/><path d="M19.5 4v4.5H15M4.5 20v-4.5H9"/></svg>',
  case: '<svg viewBox="0 0 24 24"><rect x="4" y="8" width="16" height="12" rx="2"/><path d="M9 8V5h6v3M9 12v4M15 12v4"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path d="M4 11.5 12 4.5l8 7M6.5 9.5V20h11V9.5M10 20v-5h4v5"/></svg>',
  wash: '<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="13" r="4.5"/><path d="M7 6.5h2"/></svg>',
  grid: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>',
};

/* ================= wardrobe vocabulary ================= */
// Sections, each with sub-sections: [key, label, drawing]. People can add their own sub-sections too.
const CATS = [
  { k: 'top', label: 'Tops', one: 'top', subs: [['tee', 'T-shirts', 'tee'], ['shirt', 'Shirts & blouses', 'shirt'], ['knit', 'Sweaters & knits', 'long'], ['tank', 'Tanks & camis', 'tank'], ['hoodie', 'Hoodies & sweatshirts', 'hoodie'], ['longsleeve', 'Long sleeves', 'long'], ['zip', 'Zip-ups', 'long'], ['base', 'Base layers', 'long'], ['swimtop', 'Swim tops', 'bikinitop']] },
  { k: 'bottom', label: 'Bottoms', one: 'bottom', subs: [['jeans', 'Jeans', 'pants'], ['trousers', 'Trousers', 'pants'], ['skirt', 'Skirts', 'skirt'], ['shorts', 'Shorts', 'shorts'], ['leggings', 'Leggings & joggers', 'pants'], ['ski', 'Ski & snow pants', 'pants'], ['baselegs', 'Base layers', 'pants'], ['shapewear', 'Shapewear', 'shorts'], ['swimbottom', 'Swim bottoms', 'brief']] },
  { k: 'dress', label: 'Dresses', one: 'dress', subs: [['mini', 'Mini dresses', 'dress'], ['corset', 'Corset dresses', 'dress'], ['lacy', 'Lace & eyelet', 'dress'], ['tailored', 'Blazer & collared', 'dress'], ['knitdress', 'Knit & long-sleeve', 'dress'], ['halter', 'Halter & strappy', 'dress'], ['midi', 'Midi & maxi', 'dress'], ['jumpsuit', 'Jumpsuits & sets', 'dress']] },
  { k: 'outer', label: 'Outerwear', one: 'layer', subs: [['jacket', 'Jackets', 'jacket'], ['blazer', 'Blazers', 'jacket'], ['coat', 'Coats & trenches', 'coat'], ['puffer', 'Puffers', 'coat'], ['cardigan', 'Cardigans', 'jacket']] },
  { k: 'shoes', label: 'Shoes', one: 'pair of shoes', subs: [['sneakers', 'Sneakers', 'sneaker'], ['ankle', 'Ankle boots', 'boot'], ['kneehigh', 'Knee-high boots', 'tallboot'], ['snow', 'Snow boots', 'snowboot'], ['heels', 'Heels', 'heel'], ['flats', 'Flats & loafers', 'flat'], ['sandals', 'Sandals', 'heel']] },
  { k: 'bag', label: 'Bags', one: 'bag', subs: [['tote', 'Totes', 'tote'], ['crossbody', 'Crossbody & shoulder', 'cross'], ['backpack', 'Backpacks', 'tote'], ['clutch', 'Clutches', 'cross']] },
  { k: 'jewel', label: 'Jewelry', one: 'jewelry', subs: [['earrings', 'Earrings', 'earrings'], ['necklace', 'Necklaces', 'necklace'], ['bracelet', 'Bracelets', 'bracelet'], ['ring', 'Rings', 'ring'], ['watch', 'Watches', 'watch']] },
  { k: 'acc', label: 'Accessories', one: 'accessory', subs: [['hat', 'Hats', 'hat'], ['scarf', 'Scarves', 'scarf'], ['belt', 'Belts', 'belt'], ['sunglasses', 'Sunglasses & goggles', 'glasses'], ['gloves', 'Gloves', 'gloves'], ['socks', 'Socks & tights', 'socks'], ['headband', 'Headbands', 'headband'], ['hairclip', 'Clips & claws', 'clip']] },
];
const CAT = Object.fromEntries(CATS.map(c => [c.k, c]));
const catOf = k => CAT[k] || CAT.top;
const SUBSHAPE = {};
for (const c of CATS) for (const [k, , s] of c.subs) SUBSHAPE[k] = s;
const SEASONS = [['spring', 'Spring'], ['summer', 'Summer'], ['fall', 'Fall'], ['winter', 'Winter']];
const OCC = [['casual', 'Casual'], ['work', 'Work'], ['date', 'Date'], ['party', 'Party'], ['formal', 'Formal'], ['sport', 'Sport'], ['travel', 'Travel']];
const occLabel = k => (OCC.find(o => o[0] === k) || OCC[0])[1];
const PATTERNS = [['solid', 'Solid'], ['stripes', 'Stripes'], ['checks', 'Checks'], ['dots', 'Dots']];
const COLORS = [['Black', '#1d1d1f'], ['Charcoal', '#45454b'], ['Grey', '#9b9ba0'], ['Silver', '#c4c7cc'], ['White', '#f7f7f4'], ['Cream', '#eee4cf'],
  ['Beige', '#d9c4a3'], ['Camel', '#c09564'], ['Brown', '#6e4b33'], ['Navy', '#1f2c4c'], ['Denim', '#4d6a8c'], ['Blue', '#3a6bd4'],
  ['Sky', '#a8c8ec'], ['Green', '#3d7a4c'], ['Sage', '#a3b49a'], ['Olive', '#6b6a37'], ['Yellow', '#efc54a'], ['Orange', '#ee8636'],
  ['Red', '#d23a2b'], ['Burgundy', '#76202c'], ['Pink', '#f3a5b7'], ['Lilac', '#c3b0df'], ['Purple', '#6f4a99'], ['Gold', '#cfa940']];

function colorName(hex) {
  const [r, g, b] = Shapes.rgb(safeHex(hex));
  let best = COLORS[0], bd = Infinity;
  for (const c of COLORS) {
    const [R, G, B] = Shapes.rgb(c[1]);
    const d = 2 * (r - R) ** 2 + 4 * (g - G) ** 2 + 3 * (b - B) ** 2;
    if (d < bd) { bd = d; best = c; }
  }
  return best[0];
}
function hsl(hex) {
  const [r, g, b] = Shapes.rgb(safeHex(hex)).map(v => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let h = 0, s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s, l };
}
function tone(hex) {
  const { h, s, l } = hsl(hex);
  const neutral = s < 0.2 || l < 0.16 || l > 0.9 || (h >= 15 && h <= 48 && s < 0.6 && l < 0.82) || (h >= 195 && h <= 235 && s < 0.55);
  return { h, s, l, neutral };
}
const hueKey = hex => { const t = tone(hex); return t.neutral ? t.l : 1 + t.h; };

function subLabel(it) {
  if (!it.sub) return '';
  if (it.sub[0] === '~') return it.sub.slice(1);
  const s = catOf(it.cat).subs.find(x => x[0] === it.sub);
  return s ? s[1] : '';
}
function subsFor(cat) {
  const custom = new Set();
  for (const it of S.items.values()) if (it.cat === cat && it.sub && it.sub[0] === '~') custom.add(it.sub);
  return [...catOf(cat).subs.map(([k, l]) => ({ k, l })), ...[...custom].sort().map(k => ({ k, l: k.slice(1) }))];
}
const shapeItem = it => ({ ...it, shape: SUBSHAPE[it.sub] || '', name: `${it.name || ''} ${subLabel(it)}` });
const wornText = it => (it.wears ? `Worn ${it.wears}×` : 'Not worn yet');
function ago(k) {
  const d = daysSince(k);
  if (d === 0) return 'Today';
  if (d === 1) return 'Yesterday';
  if (d > 1 && d < 7) return `${d} days ago`;
  return fmtDay(k, { month: 'short', day: 'numeric' });
}
const money = n => n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* ================= state & saving ================= */
const S = { items: new Map(), outfits: new Map(), plan: new Map(), prefs: new Map() };
let store = null, booted = false, starter = null;
let pending = 0, chain = Promise.resolve();

function persist(fn) {
  pending++;
  chain = chain.then(fn).catch(onWriteError).finally(() => { if (--pending === 0) applyRemote(); });
  return chain;
}
function onWriteError(e) {
  console.error(e);
  const code = e && e.code;
  if (code === 'quota_exceeded' || code === 'quota_or_state') toast('Storage is full. Delete a few pieces or photos, then try again.');
  else if (code === 'invalid_argument' && store.kind === 'cloud') toast('This page can’t save changes for you. Ask its owner for edit access.');
  else toast('Couldn’t save that change. Check your connection and try again.');
}
let rec = null; // undo recorder
function record(kind, id) {
  if (rec && !rec.has(kind + ':' + id)) rec.set(kind + ':' + id, { kind, id, prev: S[kind].has(id) ? clone(S[kind].get(id)) : null });
}
function save(kind, obj) { record(kind, obj.id); S[kind].set(obj.id, obj); return persist(() => store.put(kind, obj)); }
function remove(kind, id) { record(kind, id); S[kind].delete(id); return persist(() => store.del(kind, id)); }
function undoable(msg, fn, afterwards) {
  rec = new Map();
  let r;
  try { fn(); } finally { r = rec; rec = null; }
  render();
  let undone = false;
  toast(msg, 'Undo', () => {
    undone = true;
    for (const { kind, id, prev } of r.values()) { if (prev) save(kind, prev); else remove(kind, id); }
    render();
    toast('Undone');
  }, () => { if (!undone && afterwards) afterwards(); });
}

/* account sync (hosted version) */
const remote = {}, seen = new Set(), solid = new Set();
let confirmed = false, bootWait = null;
function onRemote(kind, list, fromCache) {
  remote[kind] = list;
  seen.add(kind);
  if (!fromCache) solid.add(kind);
  if (solid.size === Store.KINDS.length) confirmed = true;
  if (!pending) applyRemote();
  if (bootWait && seen.size === Store.KINDS.length) { const f = bootWait; bootWait = null; f(); }
}
function onRemoteError(kind, e) {
  console.error(kind, e);
  note('Your closet can’t sync right now, so new changes may not be kept.');
}
function stable(v) {
  if (Array.isArray(v)) return '[' + v.map(stable).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => JSON.stringify(k) + ':' + stable(v[k])).join(',') + '}';
  return JSON.stringify(v ?? null);
}
function applyRemote() {
  const changed = [];
  for (const k of Object.keys(remote)) {
    const m = new Map(remote[k].map(o => [o.id, o]));
    delete remote[k];
    const a = S[k];
    const same = a.size === m.size && [...a.keys()].every(id => m.has(id) && stable(a.get(id)) === stable(m.get(id)));
    if (!same) { S[k] = m; changed.push(k); }
  }
  if (changed.length && booted && !(view === 'mix' && !changed.includes('items'))) render();
}
// Before writing starter data, make sure we've heard back from the account, not just a cached copy.
async function ready(quiet = false) {
  if (store.sync) {
    const ok = await store.sync.ready();
    if (!ok && !quiet) toast('Still syncing your closet. Try again in a moment.');
    return ok;
  }
  if (store.kind !== 'cloud' || confirmed) return true;
  for (let i = 0; i < 40 && !confirmed; i++) await new Promise(r => setTimeout(r, 200));
  if (!confirmed && !quiet) toast('Still syncing your closet. Try again in a moment.');
  return confirmed;
}

/* device sync (password-locked site, js/sync.js) */
const synced = () => !!(store && store.sync && store.sync.status().on);
let syncNote = false;
// Another device changed the closet: reload what changed from this device's copy once our own saves are done.
async function onSynced(kinds) {
  await chain;
  const d = await store.load();
  for (const k of kinds) remote[k] = d[k] || [];
  if (!pending) applyRemote();
}
function onSyncState(s) {
  const msg = {
    key: 'Sync stopped: the GitHub key expired or was removed. Add a new one in Settings.',
    denied: 'Sync stopped: the GitHub key can’t save to your repository. Add a new one in Settings.',
    locked: 'The synced closet was locked with a different password. Open Settings to fix sync.',
  }[s.state];
  if (msg) { note(msg); syncNote = true; } else if (syncNote) { note(''); syncNote = false; }
  const box = $('#syncbox');
  if (box) box.outerHTML = syncBoxHTML();
}
function sinceText(ms) {
  if (!ms) return 'not yet';
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  if (m < 60 * 24) return `${Math.round(m / 60)} h ago`;
  return new Date(ms).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
function syncBoxHTML() {
  const s = store.sync.status();
  const add = [['setup', 'Add a new key', 'coral']];
  const [title, text, acts] =
    s.state === 'key' ? ['Sync stopped', 'The GitHub key expired or was removed. Add a new one and syncing picks up where it left off.', add]
    : s.state === 'denied' ? ['Sync stopped', 'The GitHub key can’t save to your repository. Make a new one with Contents set to “Read and write”.', add]
    : s.state === 'locked' && s.on ? ['Sync needs a fix', 'The synced closet was locked with a different password, so this device can’t read it. Replace it with the closet on this device?', [['restart', 'Use this device’s closet', 'coral']]]
    : s.state === 'locked' ? ['Sync needs a fix', 'Sync was turned on with a different password. Turn it on again to sync with this one.', [['setup', 'Turn on sync', 'coral']]]
    : s.on ? ['Synced between your devices', `${s.state === 'offline' ? 'You’re offline: changes sync when you’re back.' : s.state === 'busy' ? 'GitHub asked for a pause; trying again in a minute.' : s.state === 'error' ? 'Couldn’t sync just now; trying again.' : 'Last synced ' + sinceText(s.last) + '.'} Change something here and it shows on your other devices within a minute.`, [['syncnow', 'Sync now', 'soft'], ['syncoff', 'Turn off sync', 'ghost']]]
    : s.state === 'starting' ? ['Checking sync…', 'One moment.', []]
    : s.state === 'offline' ? ['Can’t check sync', 'You seem to be offline. Sync starts when you’re back online.', []]
    : ['Only on this device', 'Your laptop and phone each keep their own closet right now. Turn on sync to share one closet between every device that has the password.', [['setup', 'Turn on sync', 'coral']]];
  return `<div class="storebox syncbox" id="syncbox"><b>${I.sync} ${title}</b><span class="small">${text}</span>${acts.length ? `<div class="acts">${acts.map(([a, l, c]) => `<button type="button" class="btn ${c} sm" data-a="${a}">${l}</button>`).join('')}</div>` : ''}</div>`;
}
function syncError(e) {
  return {
    format: 'That doesn’t look like a GitHub key. It starts with github_pat_.',
    key: 'GitHub didn’t accept that key. Check you copied all of it, or make a new one.',
    repo: `That key can’t see ${store.sync.repo}. Under Repository access, pick that repository.`,
    denied: 'That key can read but not save. Set Contents to “Read and write”.',
    offline: 'Couldn’t reach GitHub. Check your connection and try again.',
    busy: 'GitHub is busy. Try again in a minute.',
    locked: 'Sync is on, but the synced closet was locked with a different password. Fix it from Settings.',
  }[e && e.code] || 'Something went wrong turning on sync. Try again in a moment.';
}
function openSyncSetup() {
  const [owner, name] = store.sync.repo.split('/');
  const d = sheet(`${head('Turn on sync')}
    <p class="lead">Your closet is kept in your GitHub repository, locked with your site password, and every device that opens this page with the password shares it. You only do this once, on one device.</p>
    <ol class="howto">
      <li>Open <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">GitHub’s new key page</a>, signed in as ${esc(owner)}.</li>
      <li>Name it <b>Outfitter sync</b> and pick the longest expiration it offers.</li>
      <li>Under <b>Repository access</b>, choose <b>Only select repositories</b> and pick <b>${esc(name)}</b>.</li>
      <li>Under <b>Permissions</b>, add <b>Contents</b> and set it to <b>Read and write</b>.</li>
      <li>Tap <b>Generate token</b>, copy it and paste it here.</li>
    </ol>
    <label class="fld"><span>GitHub key</span><input type="text" id="synctok" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="github_pat_…"></label>
    <p class="small" id="syncmsg" role="status"></p>
    <div class="acts"><button type="button" class="btn coral" data-go>Turn on sync</button><button type="button" class="btn soft" data-close>Cancel</button></div>
    <p class="small">The key is kept only in your repository, locked with your password. Anyone who knows the password can see and change the closet.</p>`);
  const go = $('[data-go]', d), msg = $('#syncmsg', d), inp = $('#synctok', d);
  go.onclick = async () => {
    go.disabled = true; go.textContent = 'Connecting…'; msg.textContent = ''; msg.classList.remove('bad');
    try {
      await store.sync.setup(inp.value);
      d.close();
      toast('Sync is on');
    } catch (e) {
      console.error(e);
      msg.textContent = syncError(e); msg.classList.add('bad');
      go.disabled = false; go.textContent = 'Turn on sync';
    }
  };
}
// The first time this device's own closet meets the synced one, for what both have set differently.
function askJoin({ count, here, there }) {
  return new Promise(res => {
    let pick = 'remote';
    const line = c => `${plural(c.items, 'piece')}, ${plural(c.outfits, 'outfit')}, ${plural(c.plan, 'planned day')}`;
    const d = sheet(`${head('Which closet wins?')}
      <p class="lead">This device has its own closet, and ${plural(count, 'thing is', 'things are')} set differently in the synced one. Pick whose version to keep for those. Anything that’s only on one side is kept either way.</p>
      <div class="storebox"><b>Synced closet</b><span class="small">${line(there)}</span></div>
      <div class="storebox lockbox"><b>This device</b><span class="small">${line(here)}</span></div>
      <div class="acts"><button type="button" class="btn coral" data-k="remote">Keep the synced closet’s</button><button type="button" class="btn soft" data-k="local">Keep this device’s</button></div>`, () => res(pick));
    d.addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (b) { pick = b.dataset.k; d.close(); } });
  });
}
async function syncAction(a) {
  if (a === 'setup') return openSyncSetup();
  if (a === 'syncnow') { store.sync.now(); return toast('Syncing…'); }
  if (a === 'syncoff') {
    const ok = await ask('Turn off sync?', 'Every device keeps the closet it has now, but changes stop being shared. The synced copy stays in your repository, locked with your password, and you can turn sync on again any time.', 'Turn off sync', true);
    if (!ok) return;
    try { await store.sync.stop(); toast('Sync is off'); } catch (e) { console.error(e); toast('Couldn’t turn off sync. Check your connection and try again.'); }
  }
  if (a === 'restart') {
    const ok = await ask('Use this device’s closet?', 'The synced closet can’t be read with this password, so it’s replaced with the closet on this device. Other devices pick it up the next time they open the page.', 'Replace it', true);
    if (!ok) return;
    try { await store.sync.restart(); toast('Synced closet replaced'); } catch (e) { console.error(e); toast(syncError(e)); }
  }
}

/* ================= pictures ================= */
// The password-locked copy of the site keeps its files encrypted and hands the page their in-memory addresses.
const asset = p => (window.outfitterFiles && window.outfitterFiles[p]) || p;
function pic(it) {
  if (it.img) return `<img class="ph ${it.cut ? 'cut' : 'photo'}" data-ref="${esc(it.img)}" data-iid="${esc(it.id)}" alt="${esc(it.name)}" decoding="async">`;
  return Shapes.svg(shapeItem(it));
}
function hydrate(root) {
  for (const img of root.querySelectorAll('img[data-ref]:not([src])')) {
    const ref = img.dataset.ref;
    img.addEventListener('error', () => fallbackImg(img), { once: true });
    Promise.resolve(ref.startsWith('u:') ? asset(ref.slice(2)) : store.url(ref))
      .then(u => (u ? (img.src = u) : fallbackImg(img)), () => fallbackImg(img));
  }
}
function fallbackImg(img) {
  const it = S.items.get(img.dataset.iid);
  if (!it || !img.isConnected) return;
  const t = document.createElement('template');
  t.innerHTML = Shapes.svg(shapeItem({ ...it, img: null }));
  img.replaceWith(t.content.firstChild);
}
function collage(parts = {}) {
  const get = k => (parts[k] ? S.items.get(parts[k]) : null);
  const top = get('top');
  const dress = top && top.cat === 'dress';
  const slots = { outer: get('outer'), top, bottom: dress ? null : get('bottom'), shoes: get('shoes'), bag: get('bag'), jewel: get('jewel'), acc: get('acc') };
  const any = Object.values(slots).some(Boolean);
  if (!any) return '<div class="collage blank">No pieces</div>';
  const sides = slots.outer || slots.bag || slots.acc || slots.jewel;
  return `<div class="collage${dress ? ' dress' : ''}${sides ? '' : ' nosides'}">${Object.entries(slots).map(([k, it]) => (it ? `<div class="c-${k}">${pic(it)}</div>` : '')).join('')}</div>`;
}

/* ================= UI bits ================= */
let toastT = null, toastEnd = null;
function toast(msg, label = '', fn = null, onExpire = null) {
  const t = $('#toast');
  if (toastEnd) { const f = toastEnd; toastEnd = null; f(); }
  const top = $$('dialog[open]').pop();
  (top || document.body).append(t);
  t.firstElementChild.textContent = msg;
  const b = t.lastElementChild;
  b.textContent = label;
  b.onclick = fn ? () => { toastEnd = null; hide(); fn(); } : null;
  t.hidden = false;
  clearTimeout(toastT);
  toastEnd = onExpire;
  toastT = setTimeout(() => { hide(); if (toastEnd) { const f = toastEnd; toastEnd = null; f(); } }, label ? 6500 : 3200);
  function hide() { t.hidden = true; clearTimeout(toastT); }
}
function note(msg) { const n = $('#notice'); n.textContent = msg; n.hidden = !msg; }
const head = (title, sub = '') => `<header class="sh-h"><div><h3>${title}</h3>${sub}</div><button type="button" class="x" data-close aria-label="Close">${I.x}</button></header>`;
// guard: optional function that returns (or resolves to) true when it's fine to close, e.g. after "Discard changes?"
function sheet(inner, onClose, guard) {
  const d = document.createElement('dialog');
  d.className = 'sheet';
  d.innerHTML = `<div class="sh-in">${inner}</div>`;
  document.body.append(d);
  hydrate(d);
  let asking = false;
  d.tryClose = async () => {
    if (asking || !d.open) return;
    if (guard) { asking = true; const ok = await guard(); asking = false; if (!ok) return; }
    d.close();
  };
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.tryClose(); });
  d.addEventListener('cancel', e => { if (guard) { e.preventDefault(); d.tryClose(); } });
  d.addEventListener('close', () => {
    const t = $('#toast');
    if (d.contains(t)) document.body.append(t);
    d.remove();
    if (onClose) onClose();
  });
  d.showModal();
  dragToClose(d);
  return d;
}
// On phones, pull a sheet down by its header to close it.
function dragToClose(d) {
  const h = $('.sh-h', d);
  if (!h || matchMedia('(min-width: 700px)').matches) return;
  h.style.touchAction = 'none';
  let y0 = null, dy = 0;
  h.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || e.target.closest('button, a, input')) return;
    y0 = e.clientY; dy = 0; d.style.transition = 'none';
    try { h.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
  });
  h.addEventListener('pointermove', e => {
    if (y0 === null) return;
    dy = Math.max(0, e.clientY - y0);
    d.style.transform = `translateY(${dy}px)`;
  });
  const end = () => {
    if (y0 === null) return;
    y0 = null;
    d.style.transition = 'transform .2s';
    d.style.transform = '';
    if (dy > 90) d.tryClose();
  };
  h.addEventListener('pointerup', end);
  h.addEventListener('pointercancel', end);
}
const discard = (what = 'your changes') => ask('Discard ' + what + '?', 'You haven’t saved yet, so this will be lost.', 'Discard', true);
function ask(title, text, ok, danger = false) {
  return new Promise(res => {
    let answer = false;
    const d = sheet(`${head(esc(title))}<p class="lead">${esc(text)}</p>
      <div class="acts"><button type="button" class="btn ${danger ? 'warn' : 'plum'}" data-ok>${esc(ok)}</button><button type="button" class="btn soft" data-close>Cancel</button></div>`, () => res(answer));
    $('[data-ok]', d).onclick = () => { answer = true; d.close(); };
  });
}
const card = it => `<button type="button" class="card${it.laundry ? ' inwash' : ''}" data-item="${esc(it.id)}">
  <span class="pic">${pic(it)}${it.fav ? `<span class="fav">${I.heartFill}</span>` : ''}${it.wish ? '<span class="wishtag">Wishlist</span>' : it.withMe && place === 'all' ? `<span class="withtag" title="With me">${I.case}</span>` : ''}${it.laundry ? `<span class="washtag">${I.wash} In the wash</span>` : ''}</span>
  <span class="nm">${esc(it.name)}</span>
  <span class="sub"><i class="dot" style="--c:${safeHex(it.color)}"></i><span class="t">${esc(subLabel(it) || colorName(it.color))} · ${wornText(it)}</span></span>
</button>`;
// One section's pieces split by kind (sub-section), in the order the section lists its kinds; pieces with no kind go last.
function kindGroups(cat, list) {
  return [...subsFor(cat), { k: '-', l: 'Other' }]
    .map(s => ({ ...s, list: list.filter(i => (i.sub || '-') === s.k) }))
    .filter(g => g.list.length);
}
const ghost = (cat, sub = '', label = '') => `<button type="button" class="card ghost-card" data-add="${cat}" data-sub="${esc(sub)}"><span class="pic"><span>${I.plus}${esc(label || 'Add ' + catOf(cat).one)}</span></span></button>`;
const ocard = (o, attr = 'data-outfit') => `<button type="button" class="ocard" ${attr}="${esc(o.id)}">${collage(o.parts)}
  <span class="nm">${o.fav ? `<span class="fav-in">${I.heartFill}</span> ` : ''}${esc(o.name)}</span>
  <span class="sub"><span class="pill">${esc(occLabel(o.occasion))}</span>${o.wears ? `Worn ${o.wears}×` : 'Not worn yet'}</span>${awayNote(o)}</button>`;
const awayNote = o => {
  if (place === 'all') return '';
  const a = awayParts(o);
  return a.length ? `<span class="awaynote">${I[place === 'with' ? 'home' : 'case']} ${a.length === 1 ? esc(a[0].name) : plural(a.length, 'piece')} ${a.every(i => i.wish) ? 'on your wishlist' : place === 'with' ? 'at home' : 'with you'}</span>` : '';
};

/* ================= routing ================= */
const VIEWS = ['closet', 'mix', 'outfits', 'plan', 'insights'];
let view = 'closet';
function route() {
  const h = location.hash.slice(1);
  const next = VIEWS.includes(h) ? h : 'closet';
  const changed = next !== view;
  view = next;
  document.body.dataset.view = view;
  for (const v of VIEWS) $('#v-' + v).hidden = v !== view;
  for (const a of $$('.tabs a')) { if (a.dataset.tab === view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  if (changed) $('#main').scrollTop = 0;
  render();
}
function go(v) { if (location.hash !== '#' + v) location.hash = v; else route(); }
function render() {
  if (!booted) return;
  ({ closet: renderCloset, mix: renderMix, outfits: renderOutfits, plan: renderPlan, insights: renderInsights })[view]();
}

/* ================= closet ================= */
const cl = { cat: 'all', sub: 'all', q: '', sort: ls.get('sort', 'new'), fav: false, wish: false, wash: false, f: { colors: [], seasons: [], unworn: false } };
// Closet filters (color, season, not worn lately). Pieces with no seasons set count as all-season.
const filtering = () => !!(cl.f.colors.length || cl.f.seasons.length || cl.f.unworn);
const passes = (it, f = cl.f) => (!f.colors.length || f.colors.includes(colorName(it.color)))
  && (!f.seasons.length || !(it.seasons || []).length || it.seasons.some(x => f.seasons.includes(x)))
  && (!f.unworn || !it.lastWorn || daysSince(it.lastWorn) >= 30);
const owned = () => [...S.items.values()].filter(i => !i.wish);

/* ---------- where things are: with me (on a trip) or at home ----------
   The biggest split in the closet. A piece is either with you (item.withMe) or at home (the default).
   The switch at the top of the closet picks which ones the closet, Mix and the stylist use. */
const PLACES = [['with', 'With me', 'case'], ['home', 'At home', 'home'], ['all', 'Everything', 'grid']];
let place = PLACES.some(x => x[0] === ls.get('place', 'all')) ? ls.get('place', 'all') : 'all';
const whereOf = it => (it.withMe ? 'with' : 'home');
const here = (it, p = place) => p === 'all' || whereOf(it) === p;
const placeName = p => (PLACES.find(x => x[0] === p) || PLACES[2])[1];
function setPlace(p) {
  if (!PLACES.some(x => x[0] === p) || p === place) return;
  place = p; ls.set('place', p);
  // pieces left behind can't stay in the mix
  let gone = false;
  for (const r of ROWS) {
    const it = mix.sel[r.k] && S.items.get(mix.sel[r.k]);
    if (it && !it.wish && !here(it)) { delete mix.sel[r.k]; mix.lock[r.k] = false; gone = true; }
  }
  if (gone && mix.started && owned().some(i => here(i))) shuffle(false);
  if (view === 'closet') $('#main').scrollTop = 0;
  render();
}
// Move pieces between "with me" and "at home". moveTo adds an undo.
function setWhere(ids, w) {
  for (const id of ids) {
    const it = S.items.get(id);
    if (!it || it.wish || whereOf(it) === w) continue;
    const n = clone(it);
    if (w === 'with') n.withMe = true; else delete n.withMe;
    save('items', n);
  }
}
const moveTo = (ids, w, msg) => undoable(msg, () => setWhere(ids, w));
// Packing: tap the pieces that are with you, everything else is at home.
function openPack() {
  const list = owned();
  if (!list.length) return toast('Add some clothes first.');
  const sel = new Set(list.filter(i => i.withMe).map(i => i.id));
  const start = new Set(sel);
  const tile = it => `<button type="button" class="ptile" data-pid="${esc(it.id)}" aria-pressed="${sel.has(it.id)}"><span class="pic">${pic(it)}<span class="ptag">${I.case}</span></span><span class="pn">${esc(it.name)}</span></button>`;
  const d = sheet(`${head('What’s with you?', '<p class="small" style="margin:2px 0 0">Tap the pieces you have with you. The rest stay at home.</p>')}
    <div class="packbar"><b id="pkn" aria-live="polite"></b><button type="button" class="linkbtn" data-pk="none">All at home</button><button type="button" class="linkbtn" data-pk="all">All with me</button></div>
    ${CATS.map(c => {
      const xs = list.filter(i => i.cat === c.k).sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || (b.created || 0) - (a.created || 0));
      return xs.length ? `<h4 class="sec-t">${c.label}</h4><div class="ptiles">${xs.map(tile).join('')}</div>` : '';
    }).join('')}
    <div class="formbar"><button type="button" class="btn coral wide" id="pkdone">Done</button></div>`, () => {
    const add = [...sel].filter(id => !start.has(id)), drop = [...start].filter(id => !sel.has(id));
    if (!add.length && !drop.length) return;
    const n = owned().filter(i => (add.includes(i.id) ? true : drop.includes(i.id) ? false : !!i.withMe)).length;
    undoable(`${plural(n, 'piece')} with you, ${owned().length - n} at home`, () => { setWhere(add, 'with'); setWhere(drop, 'home'); });
    if (view === 'closet') $('#main').scrollTop = 0;
  });
  const count = () => { $('#pkn', d).textContent = `${sel.size} with you · ${list.length - sel.size} at home`; };
  count();
  d.addEventListener('click', e => {
    const t = e.target.closest('[data-pid]');
    if (t) {
      const id = t.dataset.pid;
      if (sel.has(id)) sel.delete(id); else sel.add(id);
      t.setAttribute('aria-pressed', sel.has(id));
      count();
      return;
    }
    const pk = e.target.closest('[data-pk]')?.dataset.pk;
    if (pk) {
      sel.clear();
      if (pk === 'all') list.forEach(i => sel.add(i.id));
      for (const b of $$('[data-pid]', d)) b.setAttribute('aria-pressed', sel.has(b.dataset.pid));
      count();
      return;
    }
    if (e.target.closest('#pkdone')) d.close();
  });
}
function sorted(list) {
  const f = {
    new: (a, b) => (b.created || 0) - (a.created || 0),
    most: (a, b) => (b.wears || 0) - (a.wears || 0) || (b.created || 0) - (a.created || 0),
    least: (a, b) => (a.wears || 0) - (b.wears || 0) || (a.lastWorn || '').localeCompare(b.lastWorn || ''),
    color: (a, b) => hueKey(a.color) - hueKey(b.color),
    az: (a, b) => (a.name || '').localeCompare(b.name || ''),
  }[cl.sort] || ((a, b) => b.created - a.created);
  return list.sort(f);
}
function matches(it, q) {
  const hay = [it.name, it.brand, colorName(it.color), catOf(it.cat).label, subLabel(it), (it.seasons || []).join(' '), it.notes, it.pattern, it.wish ? 'wishlist' : it.withMe ? 'with me packed travel' : 'at home', it.laundry ? 'laundry wash dirty' : ''].join(' ').toLowerCase();
  return q.split(/\s+/).every(w => hay.includes(w));
}
const countBy = (list, f) => list.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m; }, {});
const chip = (attr, val, label, n, on) => `<button type="button" class="chip" ${attr}="${esc(val)}" aria-pressed="${on}">${label}${n != null ? ` <small>${n}</small>` : ''}</button>`;

function pendingStarter() { return starter ? starter.items.filter(s => !S.items.has(s.id)) : []; }
// Pieces hidden with "Not now" are remembered one by one, so anything sent later still shows up.
function starterHidden() {
  let ids = ls.get('starterHiddenIds', null);
  if (!ids) { // older versions hid the whole card at once, back when it only held the four pairs of shoes
    ids = ls.get('starterHidden', false) ? ['my-hoka', 'my-moonboot', 'my-cream-boot', 'my-black-boots'] : [];
    ls.set('starterHiddenIds', ids);
  }
  return new Set(ids);
}
const shownStarter = () => { const h = starterHidden(); return pendingStarter().filter(s => !h.has(s.id)); };
// "pair" when every piece is a pair of shoes, "piece" otherwise
const starterWord = list => list.every(s => s.cat === 'shoes') ? ['pair', 'pairs'] : ['piece', 'pieces'];
// A long list of names is hard to read, so many pieces are counted by section: "8 dresses, 4 pairs of shoes and 1 top".
function starterSummary(list) {
  const many = one => one === 'dress' ? 'dresses' : one === 'accessory' ? 'accessories' : one === 'jewelry' ? 'pieces of jewelry' : one.startsWith('pair ') ? one.replace('pair ', 'pairs ') : one + 's';
  const parts = Object.entries(countBy(list, s => s.cat)).sort((a, b) => b[1] - a[1])
    .map(([k, n]) => plural(n, catOf(k).one, many(catOf(k).one)));
  return parts.length > 1 ? parts.slice(0, -1).join(', ') + ' and ' + parts[parts.length - 1] : parts[0];
}
function starterHTML() {
  const p = shownStarter();
  if (!p.length) return '';
  const words = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const [w, ws] = starterWord(p);
  const title = p.length === 1 ? `Your new ${w} is ready` : `Your ${words[p.length] || p.length} new ${ws} are ready`;
  return `<section class="starter">
    <div><h3>${title}</h3>
    <p>Cut out from the photos you sent: ${esc(p.length > 4 ? starterSummary(p) : p.map(s => s.name).join(', '))}.</p></div>
    <div class="row" style="--n:${p.length > 4 ? 5 : 4}">${p.map(s => `<span class="pic"><img class="ph cut" data-ref="u:mine/${esc(s.file)}" alt="${esc(s.name)}"></span>`).join('')}</div>
    <div class="acts"><button type="button" class="btn coral" data-act="starter-add">${p.length === 1 ? 'Add it to my closet' : 'Add them to my closet'}</button><button type="button" class="btn ghost" data-act="starter-hide">Not now</button></div>
  </section>`;
}

// A strip at the top of the closet for today's outfit: one tap to log it, plan it or mix one.
function todayHTML() {
  const k = today(), e = S.plan.get(k), o = e && S.outfits.get(e.outfitId);
  let txt, act;
  if (o) {
    txt = `<b>${esc(o.name)}</b><span>${e.worn ? `${I.check} Worn today` : 'Planned for today'}</span>`;
    act = e.worn ? '' : `<button type="button" class="btn coral sm" data-today="wear">${I.check} I wore it</button>`;
  } else {
    txt = `<b>What are you wearing?</b><span>Nothing planned yet</span>`;
    act = aiOK && owned().length > 2
      ? `<button type="button" class="btn soft sm" data-today="style">${I.spark} Style me</button>`
      : S.outfits.size
      ? `<button type="button" class="btn soft sm" data-today="pick">Pick an outfit</button>`
      : `<button type="button" class="btn soft sm" data-today="mix">${I.mix} Mix one</button>`;
  }
  return `<section class="today">
    <button type="button" class="today-open" data-today="open" aria-label="Open today’s plan">${o ? collage(o.parts) : `<span class="plus">${I.cal}</span>`}</button>
    <div class="today-tx"><small>Today, ${esc(fmtDay(k, { weekday: 'long' }))}</small>${txt}</div>${act}
  </section>`;
}

function renderCloset() {
  const everything = [...S.items.values()];
  const mine = everything.filter(i => !i.wish), wishes = everything.filter(i => i.wish);
  const all = mine.filter(i => here(i));
  const withN = mine.filter(i => i.withMe).length;
  const pn = { with: withN, home: mine.length - withN, all: mine.length };
  const pl = $('#places');
  pl.hidden = !mine.length;
  html(pl, PLACES.map(([k, l, ic]) => `<button type="button" data-place="${k}" aria-pressed="${place === k && !cl.wish}">${I[ic]}<span>${l}</span><small>${pn[k]}</small></button>`).join(''));
  $('#pack-btn').hidden = !mine.length;
  $('#closet-count').textContent = cl.wish ? '' : all.length ? plural(all.length, 'piece') + (place === 'with' ? ' with you' : place === 'home' ? ' at home' : '') : '';
  const counts = countBy(all, i => i.cat);
  const favN = all.filter(i => i.fav).length;
  const washN = all.filter(i => i.laundry).length;
  if (!washN) cl.wash = false;
  const plain = !cl.fav && !cl.wish && !cl.wash;
  html($('#cat-chips'), [
    chip('data-cat', 'all', 'All', all.length, cl.cat === 'all' && plain),
    ...CATS.map(c => chip('data-cat', c.k, c.label, counts[c.k] || 0, cl.cat === c.k && plain)),
    favN ? `<button type="button" class="chip" data-fav aria-pressed="${cl.fav}">${I.heart} Favorites <small>${favN}</small></button>` : '',
    washN ? `<button type="button" class="chip" data-wash aria-pressed="${cl.wash}">${I.wash} In the wash <small>${washN}</small></button>` : '',
    everything.length ? `<button type="button" class="chip" data-wish aria-pressed="${cl.wish}">${I.star} Wishlist <small>${wishes.length}</small></button>` : '',
  ].join(''));
  const nf = cl.f.colors.length + cl.f.seasons.length + (cl.f.unworn ? 1 : 0);
  const fb = $('#filter-btn');
  fb.setAttribute('aria-pressed', !!nf);
  fb.innerHTML = `${I.filter}<span>Filter</span>${nf ? `<b>${nf}</b>` : ''}`;

  const subBar = $('#sub-chips');
  const inCat = all.filter(i => i.cat === cl.cat);
  if (cl.cat !== 'all' && plain && !cl.q && !filtering()) {
    const sc = countBy(inCat, i => i.sub || '-');
    subBar.hidden = false;
    html(subBar, [chip('data-subchip', 'all', 'All ' + catOf(cl.cat).label.toLowerCase(), inCat.length, cl.sub === 'all'),
      ...subsFor(cl.cat).map(s => chip('data-subchip', s.k, esc(s.l), sc[s.k] || 0, cl.sub === s.k)),
      sc['-'] ? chip('data-subchip', '-', 'Other', sc['-'], cl.sub === '-') : ''].join(''));
  } else subBar.hidden = true;
  for (const bar of ['#cat-chips', '#sub-chips']) {
    const on = $(bar + ' [aria-pressed=true]');
    if (on) { const b = $(bar); b.scrollLeft = Math.max(0, on.offsetLeft - (b.clientWidth - on.offsetWidth) / 2); }
  }

  const body = $('#closet-body');
  if (!everything.length) { html(body, starterHTML() + emptyCloset()); return; }

  if (cl.wish && !wishes.length) {
    html(body, `<div class="empty"><h3>Nothing on your wishlist yet</h3><p>Add pieces you’re thinking of buying, a screenshot from a shop works, then try them on your figure in Mix before you decide.</p><div class="acts"><button type="button" class="btn coral" data-add="top" data-wishadd>${I.plus} Add a wishlist piece</button></div></div>`);
    return;
  }
  if (!cl.wish && mine.length && !all.length) {
    const w = place === 'with';
    html(body, starterHTML() + `<div class="empty"><div class="hero-rack placehero">${I[w ? 'case' : 'home']}</div>
      <h3>${w ? 'Nothing’s with you yet' : 'Everything’s with you'}</h3>
      <p>${w ? 'Traveling? Pick the pieces in your suitcase. They’ll show up here, and Mix will only use them.' : 'Every piece is marked as with you. Unpack the ones you left at home.'}</p>
      <div class="acts"><button type="button" class="btn coral" data-act="pack">${I.case} ${w ? 'Choose what’s with me' : 'Unpack'}</button><button type="button" class="btn soft" data-place="all">Show everything</button></div></div>`);
    return;
  }
  if (cl.q || cl.fav || cl.wish || cl.wash || filtering() || !all.length) {
    let list = cl.wish ? wishes : all;
    if (cl.fav) list = list.filter(i => i.fav);
    if (cl.wash) list = list.filter(i => i.laundry);
    if (cl.cat !== 'all' && plain) list = list.filter(i => i.cat === cl.cat);
    if (cl.q) list = list.filter(i => matches(i, cl.q));
    list = list.filter(i => passes(i));
    const chips = filtering() ? `<div class="chips wrap activef">${[
      ...cl.f.colors.map(c => `<button type="button" class="chip on" data-unf="colors:${esc(c)}"><i class="dot" style="--c:${COLORS.find(x => x[0] === c)?.[1] || '#999'}"></i>${esc(c)} ${I.x}</button>`),
      ...cl.f.seasons.map(x => `<button type="button" class="chip on" data-unf="seasons:${x}">${esc(SEASONS.find(z => z[0] === x)?.[1] || x)} ${I.x}</button>`),
      ...(cl.f.unworn ? [`<button type="button" class="chip on" data-unf="unworn:1">Not worn in a month ${I.x}</button>`] : []),
      '<button type="button" class="linkbtn" data-unf="all">Clear filters</button>'].join('')}</div>` : '';
    const lead = cl.wish ? `<p class="hint" style="margin:0 0 12px">Pieces you might buy. Tap one to try it on your figure, or tick it off once it’s yours.</p>`
      : cl.wash ? `<div class="washlead"><p class="hint">Shuffle and the stylist skip these until they’re clean.</p><button type="button" class="btn soft sm" data-act="allclean">${I.check} All clean</button></div>` : '';
    html(body, chips + lead + (list.length
      ? `<p class="count" style="margin:0 0 10px">${plural(list.length, cl.q || filtering() ? 'match' : 'piece', cl.q || filtering() ? 'matches' : 'pieces')}</p><div class="grid">${sorted(list).map(card).join('')}${cl.wish ? `<button type="button" class="card ghost-card" data-add="top" data-wishadd><span class="pic"><span>${I.plus}Add to wishlist</span></span></button>` : ''}</div>`
      : `<div class="empty"><h3>Nothing matches</h3><p>${filtering() ? 'Try fewer filters.' : 'Try another word, like a color, brand or season.'}</p></div>`));
    return;
  }

  if (cl.cat === 'all') {
    html(body, starterHTML() + todayHTML() + CATS.map(c => {
      const list = sorted(all.filter(i => i.cat === c.k));
      const groups = kindGroups(c.k, list);
      const flat = groups.length < 2 && (!groups[0] || groups[0].k === '-');
      return `<section>
        <button type="button" class="shelf-h" data-cat="${c.k}"><h3>${c.label}</h3><span class="count">${list.length ? plural(list.length, 'piece') + (groups.length > 1 ? ' · ' + plural(groups.length, 'kind') : '') : 'Empty'}</span>${list.length ? '<span class="more">See all</span>' : ''}</button>
        <div class="shelf${flat ? '' : ' kinds'}">${flat ? list.map(card).join('') + ghost(c.k)
          : groups.map(g => `<div class="kgroup" style="--n:${g.list.length}"><button type="button" class="klab" data-kcat="${c.k}" data-ksub="${esc(g.k)}"><span>${esc(g.l)}&nbsp;<small>${g.list.length}</small></span></button>${g.list.map(card).join('')}</div>`).join('')
            + `<div class="kgroup" style="--n:1"><span class="klab" aria-hidden="true"></span>${ghost(c.k)}</div>`}</div>
      </section>`;
    }).join(''));
    return;
  }

  const c = catOf(cl.cat);
  if (cl.sub !== 'all') {
    const list = sorted(inCat.filter(i => (i.sub || '-') === cl.sub));
    const sl = cl.sub === '-' ? '' : cl.sub;
    const label = cl.sub === '-' ? 'Add ' + c.one : 'Add to ' + (subsFor(cl.cat).find(s => s.k === cl.sub)?.l || c.label).toLowerCase();
    html(body, `<div class="grid">${list.map(card).join('')}${ghost(cl.cat, sl, label)}</div>`);
    return;
  }
  if (!inCat.length) {
    html(body, `<div class="grid">${ghost(cl.cat)}</div><p class="hint" style="margin-top:12px">No ${c.label.toLowerCase()} yet. Add your first one, and pick a sub-section so it lands on the right shelf.</p>`);
    return;
  }
  const groups = kindGroups(cl.cat, sorted(inCat));
  html(body, groups.map(g => `<h3 class="subh">${esc(g.l)} <small>${g.list.length}</small></h3><div class="grid">${g.list.map(card).join('')}</div>`).join('')
    + `<h3 class="subh">Add more</h3><div class="grid">${ghost(cl.cat)}</div>`);
}

function openFilters() {
  const pool = cl.wish ? [...S.items.values()].filter(i => i.wish) : owned();
  const f = clone(cl.f);
  const used = countBy(pool, i => colorName(i.color));
  const cols = COLORS.filter(c => used[c[0]] || f.colors.includes(c[0]));
  const d = sheet(`${head('Filter')}
    <fieldset class="fld"><legend>Color</legend><div class="chips wrap">${cols.map(([n, hx]) => `<label class="chip"><input type="checkbox" name="fc" value="${n}"${f.colors.includes(n) ? ' checked' : ''}><i class="dot" style="--c:${hx}"></i>${n} <small>${used[n] || 0}</small></label>`).join('') || '<p class="small">No colors yet.</p>'}</div></fieldset>
    <fieldset class="fld" style="margin-top:14px"><legend>Season</legend><div class="chips wrap">${SEASONS.map(([k, l]) => `<label class="chip"><input type="checkbox" name="fs" value="${k}"${f.seasons.includes(k) ? ' checked' : ''}>${l}</label>`).join('')}</div></fieldset>
    <fieldset class="fld" style="margin-top:14px"><legend>Wear</legend><div class="chips wrap"><label class="chip"><input type="checkbox" name="fu"${f.unworn ? ' checked' : ''}>Not worn in a month</label></div></fieldset>
    <div class="formbar"><button type="button" class="btn coral" id="fapply">Show pieces</button><button type="button" class="btn ghost" id="fclear">Clear</button></div>`);
  const read = () => ({ colors: $$('input[name=fc]:checked', d).map(i => i.value), seasons: $$('input[name=fs]:checked', d).map(i => i.value), unworn: !!$('input[name=fu]', d).checked });
  const count = () => { const n = pool.filter(i => passes(i, read())).length; $('#fapply', d).textContent = n ? `Show ${plural(n, 'piece')}` : 'Nothing matches'; $('#fapply', d).disabled = !n; };
  d.addEventListener('change', count);
  count();
  $('#fapply', d).addEventListener('click', () => { cl.f = read(); d.close(); $('#main').scrollTop = 0; renderCloset(); });
  $('#fclear', d).addEventListener('click', () => { $$('input', d).forEach(i => { i.checked = false; }); count(); });
}
function boughtIt(id) {
  const it = S.items.get(id);
  if (!it) return;
  undoable(`${it.name} moved to your closet`, () => { const n = clone(it); delete n.wish; n.created = Date.now(); save('items', n); });
}
function emptyCloset() {
  const rack = [{ cat: 'top', sub: 'knit', color: '#c3b0df' }, { cat: 'bottom', sub: 'skirt', color: '#c09564' }, { cat: 'shoes', sub: 'kneehigh', color: '#1d1d1f' }];
  return `<div class="empty">
    <div class="hero-rack">${rack.map(r => `<span class="pic">${Shapes.svg(shapeItem(r))}</span>`).join('')}</div>
    <h3>Let’s fill your closet</h3>
    <p>Snap a piece on a plain background and the background comes right off. You can pick several photos at once. No photo? Skip it and we’ll draw it in your color.</p>
    <div class="acts"><button type="button" class="btn coral" data-add="top">${I.camera} Add clothes</button><button type="button" class="btn soft" data-act="sample">Try a sample closet</button></div>
    <button type="button" class="linkbtn" data-act="help">How does this work?</button>
  </div>`;
}

/* ---------- item detail ---------- */
function openItem(id) {
  const it = S.items.get(id);
  if (!it) return;
  const c = catOf(it.cat);
  const inOutfits = [...S.outfits.values()].filter(o => Object.values(o.parts || {}).includes(id));
  const sl = subLabel(it);
  const seasons = (it.seasons || []).map(s => (SEASONS.find(x => x[0] === s) || [s, s])[1]).join(', ');
  const favBtn = f => `${f ? I.heartFill : I.heart} ${f ? 'Favorite' : 'Add to favorites'}`;
  const d = sheet(`${head(esc(it.name))}
    <div class="detail two">
      <div class="pic">${pic(it)}</div>
      <div>
        <p class="lead">${esc(c.label)}${sl ? ' › ' + esc(sl) : ''}</p>
        ${it.wish ? '' : `<div class="where" role="group" aria-label="Where is it?">${whereBtns(it)}</div>`}
        <dl class="facts">
          <div><dt>Color</dt><dd class="sub" style="font-size:15px;color:inherit"><i class="dot" style="--c:${safeHex(it.color)}"></i>${esc(colorName(it.color))}${it.pattern && it.pattern !== 'solid' ? ', ' + esc(it.pattern) : ''}</dd></div>
          <div><dt>Worn</dt><dd>${it.wears ? plural(it.wears, 'time') : 'Not yet'}</dd></div>
          <div><dt>Last worn</dt><dd>${it.lastWorn ? ago(it.lastWorn) : '—'}</dd></div>
          ${seasons ? `<div><dt>Seasons</dt><dd>${esc(seasons)}</dd></div>` : ''}
          ${it.brand ? `<div><dt>Brand</dt><dd>${esc(it.brand)}</dd></div>` : ''}
          ${it.price != null ? `<div><dt>Cost per wear</dt><dd>${money(it.price / Math.max(1, it.wears || 0))}</dd></div>` : ''}
        </dl>
        ${it.notes ? `<p class="notes" style="margin-top:12px">${esc(it.notes)}</p>` : ''}
        <div class="acts">
          ${it.wish ? `<button type="button" class="btn coral" data-a="tryon">${I.body} Try it on</button>
          <button type="button" class="btn soft" data-a="bought">${I.bag} I bought it</button>` : `<button type="button" class="btn coral" data-a="style">${I.mix} Style it</button>
          ${it.lastWorn === today() ? `<button type="button" class="btn soft" disabled>${I.check} Worn today</button>` : `<button type="button" class="btn soft" data-a="wear">${I.check} Wore it today</button>`}
          <button type="button" class="btn soft" data-a="wash">${it.laundry ? `${I.check} It’s clean` : `${I.wash} In the wash`}</button>`}
          ${aiOK ? `<button type="button" class="btn soft" data-a="askai">${I.spark} Ask the stylist</button>` : ''}
          <button type="button" class="btn soft" data-a="fav">${favBtn(it.fav)}</button>
          <button type="button" class="btn ghost" data-a="edit">${I.edit} Edit</button>
          <button type="button" class="btn ghost danger" data-a="del">${I.trash} Delete</button>
        </div>
      </div>
    </div>
    ${inOutfits.length ? `<h4 class="sec-t">In ${plural(inOutfits.length, 'outfit')}</h4><div class="minis" style="grid-auto-columns:120px">${inOutfits.map(o => ocard(o)).join('')}</div>` : ''}`);
  d.addEventListener('click', e => {
    const oc = e.target.closest('[data-outfit]');
    if (oc) { d.close(); openOutfit(oc.dataset.outfit); return; }
    const a = e.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    const cur = S.items.get(id);
    if (!cur) return d.close();
    if (a === 'with' || a === 'home') {
      if (whereOf(cur) === a) return;
      moveTo([id], a, a === 'with' ? `${cur.name} is with you now` : `${cur.name} is back at home`);
      const w = $('.where', d);
      if (w) w.innerHTML = whereBtns(S.items.get(id) || cur);
      return;
    }
    if (a === 'style') { d.close(); styleWith(cur); }
    if (a === 'askai') { d.close(); openStylist({ must: id }); }
    if (a === 'tryon') { d.close(); mix.mode = 'me'; ls.set('mixMode', 'me'); styleWith(cur); }
    if (a === 'bought') { d.close(); boughtIt(id); }
    if (a === 'wear') { d.close(); wearItem(id); }
    if (a === 'wash') { d.close(); setWash([id], !cur.laundry, cur.laundry ? `${cur.name} is clean` : `${cur.name} is in the wash`); }
    if (a === 'edit') { d.close(); openItemForm(cur); }
    if (a === 'del') { d.close(); deleteItem(id); }
    if (a === 'fav') {
      const n = clone(cur); n.fav = !n.fav; save('items', n); render();
      e.target.closest('[data-a]').innerHTML = favBtn(n.fav);
    }
  });
}
const whereBtns = it => `<button type="button" data-a="with" aria-pressed="${!!it.withMe}">${I.case} With me</button><button type="button" data-a="home" aria-pressed="${!it.withMe}">${I.home} At home</button>`;
// Laundry: pieces in the wash stay in the closet but Mix's shuffle and the stylist skip them.
function setWash(ids, on, msg) {
  undoable(msg, () => {
    for (const id of ids) {
      const it = S.items.get(id);
      if (!it || !!it.laundry === on) continue;
      const n = clone(it);
      if (on) n.laundry = true; else delete n.laundry;
      save('items', n);
    }
  });
}
function wearItem(id, date = today()) {
  const it = S.items.get(id);
  if (!it) return;
  if (it.lastWorn === date) return toast(`${it.name} is already logged for today`);
  undoable(`Logged ${it.name} for today`, () => {
    const n = clone(it); n.wears = (n.wears || 0) + 1; n.lastWorn = later(n.lastWorn, date); save('items', n);
  });
}
function deleteItem(id) {
  const it = S.items.get(id);
  undoable(`Deleted ${it.name}`, () => remove('items', id), () => { if (it.img) store.delImage(it.img); });
}

/* ---------- add / edit form ---------- */
const baseItem = () => ({ id: uid('i'), name: '', cat: 'top', sub: '', color: '#1f2c4c', pattern: 'solid', seasons: [], brand: '', price: null, notes: '', fav: false, img: null, cut: false, wears: 0, lastWorn: null, created: Date.now() });
// What a piece is called when its name is left blank, e.g. "Navy jeans", "Black knee-high boots".
const ONE = {
  tee: 'T-shirt', shirt: 'shirt', knit: 'sweater', tank: 'tank top', hoodie: 'hoodie', longsleeve: 'long-sleeve top', zip: 'zip-up', base: 'base layer', swimtop: 'bikini top',
  jeans: 'jeans', trousers: 'trousers', skirt: 'skirt', shorts: 'shorts', leggings: 'leggings', ski: 'ski pants', baselegs: 'base layer leggings', shapewear: 'shapewear', swimbottom: 'bikini bottoms',
  mini: 'mini dress', midi: 'midi dress', jumpsuit: 'jumpsuit', corset: 'corset dress', lacy: 'lace dress', tailored: 'tailored dress', knitdress: 'knit dress', halter: 'halter dress',
  jacket: 'jacket', blazer: 'blazer', coat: 'coat', puffer: 'puffer jacket', cardigan: 'cardigan',
  sneakers: 'sneakers', ankle: 'ankle boots', kneehigh: 'knee-high boots', snow: 'snow boots', heels: 'heels', flats: 'flats', sandals: 'sandals',
  tote: 'tote bag', crossbody: 'crossbody bag', backpack: 'backpack', clutch: 'clutch',
  jewelry: 'jewelry', earrings: 'earrings', necklace: 'necklace', bracelet: 'bracelet', ring: 'ring', watch: 'watch', hat: 'hat', scarf: 'scarf', belt: 'belt', sunglasses: 'sunglasses', gloves: 'gloves', socks: 'socks', headband: 'headband', hairclip: 'hair clip',
};
const CAT_ONE = { top: 'top', bottom: 'bottoms', dress: 'dress', outer: 'jacket', shoes: 'shoes', bag: 'bag', jewel: 'jewelry', acc: 'accessory' };
function autoName(f) {
  const kind = f.sub && f.sub[0] === '~' ? f.sub.slice(1).toLowerCase() : ONE[f.sub] || CAT_ONE[f.cat] || 'piece';
  return `${colorName(f.color)} ${kind}`;
}

function openItemForm(existing, preset = {}) {
  const f = existing ? clone(existing) : Object.assign(baseItem(), { cat: CAT[preset.cat] ? preset.cat : 'top', sub: preset.sub || '' }, preset.wish ? { wish: true } : {});
  // new pieces land where you're looking: with you, at home, or (on "Everything") wherever the last one went
  if (!existing && (place === 'with' || (place === 'all' && ls.get('lastWhere', 'home') === 'with'))) f.withMe = true;
  let photo = null, dropPhoto = false, colorTouched = !!existing, dirty = false;
  let aiName = '', aiCtl = null;
  const touched = new Set(); // fields changed by hand, which auto-fill leaves alone
  const canPhoto = store.photos;
  const extras = !!(existing && ((existing.seasons || []).length || existing.brand || existing.price != null || existing.notes || (existing.pattern && existing.pattern !== 'solid')));
  const d = sheet(`${head(existing ? 'Edit piece' : 'Add a piece')}
  <form class="form" novalidate>
    <div class="photo">
      <div class="pv" id="pv"></div>
      <div class="pbtns"${canPhoto ? '' : ' hidden'}>
        <label class="btn soft">${I.camera}<span id="ptxt">${f.img ? 'Change photo' : existing ? 'Add a photo' : 'Take or pick photos'}</span><input type="file" accept="image/*" id="pfile"${existing ? '' : ' multiple'}></label>
        <button type="button" class="btn ghost" id="prm"${f.img ? '' : ' hidden'}>Remove photo</button>
      </div>
      <p class="aifill" id="aifill" aria-live="polite" hidden></p>
      <div class="cutrow" id="cutrow" hidden>
        <label class="switch"><input type="checkbox" id="pcut" checked> Remove background</label>
        <label class="small" for="pstr">How much to remove</label>
        <input type="range" id="pstr" min="1" max="100" value="40">
      </div>
      <p class="hint" id="phint">${canPhoto ? `Shoot it on a plain background (bed sheet, floor, wall) and the background comes right off.${existing ? '' : ' Pick several photos to add a batch at once.'} No photo? We’ll draw it in your color.` : 'We’ll draw this piece in the color you pick.'}</p>
    </div>
    <fieldset class="fld"><legend>Do you own it?</legend><div class="chips wrap" id="fown"><label class="chip"><input type="radio" name="fown" value="own"${f.wish ? '' : ' checked'}>${I.check} In my closet</label><label class="chip"><input type="radio" name="fown" value="wish"${f.wish ? ' checked' : ''}>${I.star} On my wishlist</label></div></fieldset>
    <fieldset class="fld" id="fwhere"${f.wish ? ' hidden' : ''}><legend>Where is it?</legend><div class="chips wrap"><label class="chip"><input type="radio" name="fwhere" value="with"${f.withMe ? ' checked' : ''}>${I.case} With me</label><label class="chip"><input type="radio" name="fwhere" value="home"${f.withMe ? '' : ' checked'}>${I.home} At home</label></div></fieldset>
    <fieldset class="fld"><legend>Section</legend><div class="chips wrap" id="fcat"></div></fieldset>
    <fieldset class="fld"><legend>Sub-section</legend><div class="chips wrap" id="fsub"></div>
      <div class="newsub" id="newsub" hidden><input type="text" id="newsubin" maxlength="30" placeholder="e.g. Platform boots" aria-label="New sub-section name" autocomplete="off"><button type="button" class="btn soft sm" id="newsubok">Add</button></div>
    </fieldset>
    <fieldset class="fld"><legend>Color <small id="cname"></small></legend><div class="swatches" id="fcol"></div></fieldset>
    <label class="fld"><span>Name <small>optional, leave it blank and we’ll use the one shown</small></span><input type="text" id="fname" maxlength="60" autocomplete="off"></label>
    <details class="more"${extras ? ' open' : ''}><summary>More details <small>pattern, seasons, brand, price, notes</small></summary>
      <div class="form-in">
        <fieldset class="fld" id="patfld"><legend>Pattern</legend><div class="chips wrap" id="fpat"></div></fieldset>
        <fieldset class="fld"><legend>Seasons</legend><div class="chips wrap" id="fsea"></div></fieldset>
        <div class="pair">
          <label class="fld"><span>Brand</span><input type="text" id="fbrand" maxlength="40" autocomplete="off"></label>
          <label class="fld"><span>Price</span><input id="fprice" inputmode="decimal" maxlength="10" autocomplete="off" placeholder="Optional"></label>
        </div>
        <label class="fld"><span>Notes</span><textarea id="fnotes" maxlength="400" rows="2" placeholder="Fit, care, what it goes with…"></textarea></label>
      </div>
    </details>
    <label class="switch"><input type="checkbox" id="ffav"> Favorite</label>
    <div class="formbar">${existing ? '<button type="submit" class="btn coral" id="fsave">Save changes</button>'
      : '<button type="submit" class="btn coral" id="fsave">Add to closet</button><button type="button" class="btn soft" id="fnext">Add &amp; next</button>'}</div>
  </form>`, null, () => (dirty ? discard(existing ? 'your changes' : 'this piece') : true));
  const q = s => $(s, d);
  d.addEventListener('input', () => { dirty = true; });
  d.addEventListener('change', () => { dirty = true; });
  q('#fname').value = f.name;
  q('#fbrand').value = f.brand || '';
  q('#fprice').value = f.price != null ? f.price : '';
  q('#fnotes').value = f.notes || '';
  q('#ffav').checked = !!f.fav;

  html(q('#fcat'), CATS.map(c => `<label class="chip"><input type="radio" name="fcat" value="${c.k}"${c.k === f.cat ? ' checked' : ''}>${c.label}</label>`).join(''));
  html(q('#fpat'), PATTERNS.map(([k, l]) => `<label class="chip"><input type="radio" name="fpat" value="${k}"${(f.pattern || 'solid') === k ? ' checked' : ''}>${l}</label>`).join(''));
  html(q('#fsea'), SEASONS.map(([k, l]) => `<label class="chip"><input type="checkbox" name="fsea" value="${k}"${(f.seasons || []).includes(k) ? ' checked' : ''}>${l}</label>`).join(''));
  html(q('#fcol'), COLORS.map(([n, h]) => `<label class="sw" title="${n}"><input type="radio" name="fcol" value="${h}" aria-label="${n}"><i style="--c:${h}"></i></label>`).join('')
    + `<label class="sw custom" title="Any other color"><input type="color" id="fcustom" aria-label="Any other color"><i></i></label>`);

  function renderSubs() {
    const subs = subsFor(f.cat);
    if (f.sub && f.sub[0] === '~' && !subs.some(s => s.k === f.sub)) subs.push({ k: f.sub, l: f.sub.slice(1) });
    html(q('#fsub'), [{ k: '', l: 'None' }, ...subs].map(s => `<label class="chip"><input type="radio" name="fsub" value="${esc(s.k)}"${s.k === (f.sub || '') ? ' checked' : ''}>${esc(s.l)}</label>`).join('')
      + `<button type="button" class="chip" id="addsub">${I.plus} New</button>`);
  }
  function setColor(hex, fromPhoto = false) {
    f.color = safeHex(hex);
    let match = false;
    for (const r of $$('input[name=fcol]', d)) { r.checked = r.value === f.color; match = match || r.checked; }
    const cs = q('.sw.custom');
    cs.classList.toggle('set', !match);
    cs.classList.toggle('on', !match);
    cs.style.setProperty('--c', f.color);
    q('#fcustom').value = f.color;
    q('#cname').textContent = colorName(f.color) + (fromPhoto ? ' · picked from your photo' : '');
    preview();
  }
  // The name box shows what the piece will be called if it's left blank.
  const nameHint = () => { q('#fname').placeholder = aiName || autoName(f); };
  function preview() {
    const pv = q('#pv');
    const hasPhoto = !!photo || (f.img && !dropPhoto);
    q('#patfld').hidden = hasPhoto;
    pv.classList.toggle('checker', !!(photo && photo.cut));
    if (photo) { if (pv.firstChild !== photo.out) { pv.textContent = ''; pv.append(photo.out); } return; }
    html(pv, hasPhoto ? pic(f) : Shapes.svg(shapeItem({ ...f, name: q('#fname').value })));
  }
  function process(first) {
    photo.out = photo.cut ? Imaging.cutout(photo.orig, photo.strength) : photo.orig;
    // White-on-white shots can lose the whole piece at the default strength: try gentler ones first.
    for (const st of first && photo.cut ? [22, 10] : []) {
      if (photo.out.removed > 0.04 && photo.out.removed < 0.9) break;
      photo.strength = st; q('#pstr').value = st;
      photo.out = Imaging.cutout(photo.orig, st);
    }
    if (photo.cut && first && (photo.out.removed < 0.04 || photo.out.removed > 0.9)) {
      photo.cut = false; q('#pcut').checked = false; photo.out = photo.orig;
      q('#phint').textContent = 'The background wasn’t plain enough to remove, so the full photo is kept. You can try the switch anyway.';
    } else if (first) q('#phint').textContent = photo.cut ? 'Background removed. If it ate into the piece, lower the strength or switch it off.' : '';
    if (!colorTouched) { const c = Imaging.mainColour(photo.out, photo.cut); if (c) setColor(c, true); }
    preview();
  }

  renderSubs();
  setColor(f.color);
  nameHint();

  d.addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'fcat') { f.cat = t.value; if (f.sub && !subsFor(f.cat).some(s => s.k === f.sub) && f.sub[0] !== '~') f.sub = ''; renderSubs(); preview(); }
    if (t.name === 'fsub') { f.sub = t.value; preview(); }
    if (t.name === 'fcat' || t.name === 'fsub' || t.name === 'fcol' || t.id === 'fcustom') { aiName = ''; nameHint(); }
    if (t.name === 'fcat') touched.add('cat');
    if (t.name === 'fsub') touched.add('sub');
    if (t.name === 'fpat') touched.add('pattern');
    if (t.name === 'fsea') touched.add('seasons');
    if (t.name === 'fpat') { f.pattern = t.value; preview(); }
    if (t.name === 'fcol') { colorTouched = true; setColor(t.value); }
    if (t.id === 'fcustom') { colorTouched = true; setColor(t.value); }
    if (t.id === 'pcut' && photo) { photo.cut = t.checked; q('#pstr').disabled = !t.checked; process(false); }
    if (t.id === 'pstr' && photo) { photo.strength = +t.value; process(false); }
    if (t.id === 'pfile') choose(t);
    if (t.name === 'fsea' && !aiName) nameHint();
    if (t.name === 'fown') q('#fwhere').hidden = t.value === 'wish';
  });
  d.addEventListener('input', e => {
    if (e.target.id === 'fname' && !photo && !(f.img && !dropPhoto)) preview();
    if (e.target.id === 'fcustom') { colorTouched = true; setColor(e.target.value); }
  });
  d.addEventListener('click', e => {
    if (e.target.closest('#addsub')) { q('#newsub').hidden = false; q('#newsubin').focus(); }
    if (e.target.closest('#newsubok')) addSub();
    if (e.target.closest('#prm')) {
      photo = null; dropPhoto = true;
      q('#prm').hidden = true; q('#cutrow').hidden = true; q('#ptxt').textContent = 'Add a photo';
      preview();
    }
  });
  q('#newsubin').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addSub(); } });
  function addSub() {
    const v = q('#newsubin').value.trim().replace(/\s+/g, ' ');
    if (!v) return;
    const known = subsFor(f.cat).find(s => s.l.toLowerCase() === v.toLowerCase());
    f.sub = known ? known.k : '~' + v.slice(0, 30);
    q('#newsubin').value = ''; q('#newsub').hidden = true;
    renderSubs(); preview(); nameHint();
  }
  async function choose(input) {
    const files = [...(input.files || [])];
    const file = files[0];
    input.value = '';
    if (!file) return;
    if (files.length > 1 && !existing) { d.close(); openBatch(files, { cat: f.cat, sub: f.sub, withMe: q('input[name=fwhere][value=with]').checked }); return; }
    try {
      q('#phint').textContent = 'Working on your photo…';
      const img = await Imaging.load(file);
      photo = { orig: Imaging.toCanvas(img), cut: true, strength: 40 };
      dropPhoto = false;
      q('#pcut').checked = true; q('#pstr').value = 40; q('#pstr').disabled = false;
      q('#cutrow').hidden = false; q('#prm').hidden = false; q('#ptxt').textContent = 'Change photo';
      process(true);
      aiName = '';
      nameHint();
      if (aiOK && !existing) autoFill();
    } catch (err) { q('#phint').textContent = err.message || 'That photo couldn’t be opened.'; }
  }
  // The AI looks at the photo and fills in what it can: section, sub-section, color, name, pattern, seasons.
  // Anything changed by hand stays as it is.
  async function autoFill() {
    if (aiCtl) aiCtl.abort();
    if (!(await aiImages())) return;
    const ctl = aiCtl = new AbortController();
    const box = q('#aifill');
    box.hidden = false; box.innerHTML = `<span class="wait sm" aria-hidden="true"></span> Looking at your photo…`;
    let r = null, err = '';
    try { r = await readPhoto(photo.cut ? photo.out : photo.orig, ctl.signal); } catch (e) { err = aiFail(e); }
    if (ctl !== aiCtl || !d.open || !photo) return;
    aiCtl = null;
    if (!r) { box.hidden = !err; box.textContent = err; return; }
    const got = [];
    if (!touched.has('cat') && r.cat !== f.cat) {
      f.cat = r.cat;
      for (const x of $$('input[name=fcat]', d)) x.checked = x.value === f.cat;
      if (f.sub && f.sub[0] !== '~' && !subsFor(f.cat).some(x => x.k === f.sub)) f.sub = '';
      got.push('section');
    }
    if (!touched.has('sub') && r.sub && r.cat === f.cat && f.sub !== r.sub) { f.sub = r.sub; got.push('type'); }
    renderSubs();
    if (!colorTouched && r.color && colorName(f.color) !== colorName(r.color)) { setColor(r.color); q('#cname').textContent = colorName(f.color) + ' · AI pick'; got.push('color'); }
    if (!touched.has('pattern') && r.pattern) { f.pattern = r.pattern; for (const x of $$('input[name=fpat]', d)) x.checked = x.value === r.pattern; }
    if (!touched.has('seasons') && r.seasons.length && !$$('input[name=fsea]:checked', d).length) {
      for (const x of $$('input[name=fsea]', d)) x.checked = r.seasons.includes(x.value);
      got.push('seasons');
    }
    if (r.name) { aiName = r.name; got.push('name'); }
    nameHint(); preview();
    box.innerHTML = got.length ? `${I.spark} Filled in the ${esc(got.length > 1 ? got.slice(0, -1).join(', ') + ' and ' + got[got.length - 1] : got[0])}. Change anything that’s off.` : `${I.spark} What’s here already looks right.`;
  }

  q('form').addEventListener('submit', e => { e.preventDefault(); saveForm(false); });
  q('#fnext')?.addEventListener('click', () => saveForm(true));
  async function saveForm(next) {
    const btn = next ? q('#fnext') : q('#fsave');
    const label = btn.innerHTML;
    if (btn.disabled) return;
    f.name = q('#fname').value.trim() || aiName || autoName(f);
    f.brand = q('#fbrand').value.trim();
    const pr = parseFloat(q('#fprice').value.replace(/[^0-9.,]/g, '').replace(',', '.'));
    f.price = Number.isFinite(pr) ? Math.round(pr * 100) / 100 : null;
    f.notes = q('#fnotes').value.trim();
    f.fav = q('#ffav').checked;
    f.seasons = $$('input[name=fsea]:checked', d).map(i => i.value);
    if (q('input[name=fown][value=wish]').checked) { f.wish = true; delete f.withMe; } else {
      delete f.wish;
      if (q('input[name=fwhere][value=with]').checked) f.withMe = true; else delete f.withMe;
      if (!existing) ls.set('lastWhere', whereOf(f));
    }
    let old = null;
    btn.disabled = true; btn.textContent = 'Saving…';
    try {
      if (photo) {
        const blob = await Imaging.encode(photo.out, photo.cut);
        const ref = await store.putImage(blob);
        old = f.img; f.img = ref; f.cut = photo.cut;
      } else if (dropPhoto && f.img) { old = f.img; f.img = null; f.cut = false; }
    } catch (err) {
      console.error(err);
      toast(err && err.message ? err.message : 'Couldn’t save the photo. Try again.');
      btn.disabled = false; btn.innerHTML = label;
      return;
    }
    save('items', f);
    if (old) persist(() => store.delImage(old));
    d.close();
    if (next) {
      render();
      openItemForm(null, { cat: f.cat, sub: f.sub, wish: !!f.wish });
      toast(`Added ${f.name}. Ready for the next one.`);
      return;
    }
    placed(f, !!existing);
  }
}
// After a save: show the piece where it landed, or offer a way to get there.
function placed(f, existing) {
  if (view === 'mix' && !existing) {
    const r = ROWS.find(x => x.cats.includes(f.cat));
    if (r) { mix.on[r.k] = true; mix.sel[r.k] = f.id; }
  }
  render();
  if (existing) return toast('Saved');
  if (f.wish) {
    if (view === 'closet' && cl.wish && flash(f.id)) return toast('Added to your wishlist');
    return toast('Added to your wishlist', 'See it', () => { showInCloset('all', [f.id]); cl.wish = true; renderCloset(); setTimeout(() => flash(f.id), 80); });
  }
  const where = catOf(f.cat).label + (subLabel(f) ? ' › ' + subLabel(f) : '');
  if (view === 'closet' && flash(f.id)) return toast(`Added to ${where}`);
  toast(`Added to ${where}`, 'See it', () => showInCloset(f.cat, [f.id]));
}
function showInCloset(cat, ids) {
  Object.assign(cl, { cat, sub: 'all', q: '', fav: false, wish: false, wash: false, f: { colors: [], seasons: [], unworn: false } });
  if (ids.some(id => { const it = S.items.get(id); return it && !it.wish && !here(it); })) { place = 'all'; ls.set('place', 'all'); }
  $('#q').value = '';
  go('closet');
  setTimeout(() => ids.forEach(flash), 80);
}
function flash(id) {
  const el = $$('#closet-body .card[data-item]').find(e => e.dataset.item === id);
  if (!el) return false;
  el.scrollIntoView({ block: 'center', inline: 'center', behavior: reduced ? 'auto' : 'smooth' });
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  setTimeout(() => el.classList.remove('flash'), 1900);
  return true;
}

/* ---------- add several photos at once ---------- */
// Same automatic cut-out as the single form: gentler strengths for white-on-white shots, full photo if nothing comes off.
function autoCut(orig) {
  let out = Imaging.cutout(orig, 40);
  for (const st of [22, 10]) {
    if (out.removed > 0.04 && out.removed < 0.9) break;
    out = Imaging.cutout(orig, st);
  }
  return out.removed > 0.04 && out.removed < 0.9 ? { out, cut: true } : { out: orig, cut: false };
}
function openBatch(files, preset = {}) {
  const max = 20;
  const list = files.filter(fl => /^image\//.test(fl.type) || /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(fl.name)).slice(0, max);
  if (!list.length) return toast('Those files aren’t photos.');
  const cat0 = CAT[preset.cat] ? preset.cat : 'top';
  const rows = list.map((file, i) => ({ i, file, id: uid('i'), cat: cat0, sub: preset.sub || '', color: '#9b9ba0', out: null, cut: false, ready: false, gone: false }));
  let busy = false, saved = false;
  const catOpts = sel => CATS.map(c => `<option value="${c.k}"${c.k === sel ? ' selected' : ''}>${c.label}</option>`).join('');
  const subOpts = r => [{ k: '', l: 'Sub-section' }, ...subsFor(r.cat)].map(s => `<option value="${esc(s.k)}"${s.k === r.sub ? ' selected' : ''}>${esc(s.l)}</option>`).join('');
  const d = sheet(`${head(`Add ${plural(list.length, 'piece')}`)}
    <p class="lead" id="bstat" aria-live="polite">Cutting out your photos…</p>
    ${files.length > max ? `<p class="hint">Only the first ${max} photos are here. Add the rest in another batch.</p>` : ''}
    <div class="pair"><label class="fld ball"><span>Put them all in</span><select id="ball">${catOpts(cat0)}</select></label>
    <label class="fld ball"><span>Where are they?</span><select id="bwhere"><option value="with"${preset.withMe ? ' selected' : ''}>With me</option><option value="home"${preset.withMe ? '' : ' selected'}>At home</option></select></label></div>
    <div class="batch">${rows.map(r => `<div class="brow" data-i="${r.i}">
      <div class="pv bpv"><span class="wait" aria-hidden="true"></span></div>
      <div class="bfields">
        <input type="text" class="bname" maxlength="60" autocomplete="off" aria-label="Name for photo ${r.i + 1}, optional">
        <div class="pair">
          <select class="bcat" aria-label="Section for photo ${r.i + 1}">${catOpts(r.cat)}</select>
          <select class="bsub" aria-label="Sub-section for photo ${r.i + 1}">${subOpts(r)}</select>
        </div>
        <button type="button" class="linkbtn" data-skip>Leave this one out</button>
      </div></div>`).join('')}</div>
    <div class="formbar"><button type="button" class="btn coral wide" id="badd" disabled>Add all</button></div>`,
  null, () => (saved || !rows.some(r => !r.gone) ? true : discard('these photos')));
  const live = () => rows.filter(r => !r.gone);
  const rowEl = r => $(`.brow[data-i="${r.i}"]`, d);
  const hint = r => { $('.bname', rowEl(r)).placeholder = r.aiName || autoName(r); };
  const status = () => {
    const n = live().length;
    $('#badd').textContent = n ? `Add ${plural(n, 'piece')}` : 'Nothing to add';
    $('#badd').disabled = busy || !n || live().some(r => !r.ready);
  };
  rows.forEach(hint);
  d.addEventListener('change', e => {
    const t = e.target, el = t.closest('.brow'), r = el && rows[+el.dataset.i];
    if (t.id === 'ball') { for (const x of rows) { x.cat = t.value; x.sub = ''; x.aiName = ''; x.mine = true; const re = rowEl(x); $('.bcat', re).value = x.cat; html($('.bsub', re), subOpts(x)); hint(x); } }
    if (r && t.classList.contains('bcat')) { r.cat = t.value; r.sub = ''; r.aiName = ''; r.mine = true; html($('.bsub', el), subOpts(r)); hint(r); }
    if (r && t.classList.contains('bsub')) { r.sub = t.value; r.aiName = ''; r.mine = true; hint(r); }
  });
  d.addEventListener('click', e => {
    const sk = e.target.closest('[data-skip]');
    if (sk) { const el = sk.closest('.brow'); rows[+el.dataset.i].gone = true; el.hidden = true; status(); }
    if (e.target.closest('#badd')) addAll();
  });
  (async () => {
    let n = 0;
    for (const r of rows) {
      $('#bstat').textContent = `Cutting out photo ${++n} of ${rows.length}…`;
      await new Promise(res => setTimeout(res, 30));
      if (!d.open) return;
      const pv = $('.bpv', rowEl(r));
      try {
        const img = await Imaging.load(r.file);
        const c = autoCut(Imaging.toCanvas(img));
        r.out = c.out; r.cut = c.cut;
        r.color = Imaging.mainColour(r.out, r.cut) || r.color;
        pv.textContent = ''; pv.classList.toggle('checker', r.cut); pv.append(r.out);
        r.ready = true; hint(r);
      } catch (err) {
        r.gone = true; pv.textContent = '';
        $('[data-skip]', rowEl(r)).replaceWith(Object.assign(document.createElement('p'), { className: 'hint', textContent: 'This photo couldn’t be opened, so it’s left out.' }));
      }
      status();
    }
    $('#bstat').textContent = 'Check each section, then add them. Names are optional.';
    // The AI names and sorts each photo, one at a time, unless you've already picked its section.
    if (!aiOK || !(await aiImages())) return;
    let k = 0;
    const todo = live().filter(r => r.ready && !r.mine);
    for (const r of todo) {
      if (!d.open || saved || busy) return;
      if (r.gone || r.mine) continue;
      $('#bstat').textContent = `Sorting photo ${++k} of ${todo.length}…`;
      let res = null;
      try { res = await readPhoto(r.out, null); } catch (e) {
        const m = aiFail(e);
        if (d.open) $('#bstat').textContent = m || 'Check each section, then add them. Names are optional.';
        return;
      }
      if (!d.open || saved || busy) return;
      if (!res || r.mine || r.gone) continue;
      const re = rowEl(r);
      r.cat = res.cat; r.sub = res.sub; r.aiName = res.name; r.seasons = res.seasons; r.pattern = res.pattern;
      if (res.color && colorName(r.color) !== colorName(res.color)) r.color = res.color;
      $('.bcat', re).value = r.cat; html($('.bsub', re), subOpts(r)); hint(r);
      re.classList.add('aidone');
    }
    if (d.open) $('#bstat').textContent = 'Sorted for you. Check each one, then add them. Names are optional.';
  })();
  async function addAll() {
    const todo = live();
    if (!todo.length || busy) return;
    busy = true; status();
    const btn = $('#badd');
    let n = 0;
    try {
      for (const r of todo) {
        btn.textContent = `Adding ${++n} of ${todo.length}…`;
        const ref = await store.putImage(await Imaging.encode(r.out, r.cut));
        const name = $('.bname', rowEl(r)).value.trim();
        save('items', Object.assign(baseItem(), { id: r.id, name: name || r.aiName || autoName(r), cat: r.cat, sub: r.sub, color: r.color, seasons: r.seasons || [], pattern: r.pattern || 'solid', img: ref, cut: r.cut, created: Date.now() + n }, $('#bwhere', d).value === 'with' ? { withMe: true } : {}));
        r.gone = true; rowEl(r).hidden = true;
      }
    } catch (err) {
      console.error(err);
      busy = false; status();
      toast(err && err.message ? err.message : 'Couldn’t save every photo. The rest are still here, so try again.');
      render();
      return;
    }
    saved = true;
    ls.set('lastWhere', $('#bwhere', d).value);
    d.close();
    const cats = [...new Set(todo.map(r => r.cat))];
    toast(`Added ${plural(todo.length, 'piece')}`);
    showInCloset(cats.length === 1 ? cats[0] : 'all', todo.map(r => r.id));
  }
}

/* ================= mix ================= */
const ROWS = [
  { k: 'outer', label: 'Layer', cats: ['outer'], none: true, w: 1.1 },
  { k: 'top', label: 'Top or dress', cats: ['top', 'dress'], w: 1.25 },
  { k: 'bottom', label: 'Bottom', cats: ['bottom'], w: 1.3 },
  { k: 'shoes', label: 'Shoes', cats: ['shoes'], w: 1.2 },
  { k: 'bag', label: 'Bag', cats: ['bag'], none: true, w: 0.8 },
  { k: 'jewel', label: 'Jewelry', cats: ['jewel'], none: true, w: 0.7 },
  { k: 'acc', label: 'Extra', cats: ['acc'], none: true, w: 0.75 },
];
const ROW = Object.fromEntries(ROWS.map(r => [r.k, r]));
const mix = { on: Object.assign({ outer: true, top: true, bottom: true, shoes: true, bag: false, jewel: false, acc: false }, ls.get('rows', {})), sel: {}, lock: {}, editing: null, planFor: null, started: false, mode: ls.get('mixMode', 'rows') === 'me' ? 'me' : 'rows' };
const rowItems = r => [...S.items.values()].filter(i => r.cats.includes(i.cat) && (i.wish || here(i) || i.id === mix.sel[r.k]))
  .sort((a, b) => r.cats.indexOf(a.cat) - r.cats.indexOf(b.cat) || (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || (b.created || 0) - (a.created || 0));
const isDress = id => S.items.get(id)?.cat === 'dress';
function currentParts() {
  const p = {};
  for (const r of ROWS) {
    if (!mix.on[r.k] || !mix.sel[r.k] || !S.items.has(mix.sel[r.k])) continue;
    if (r.k === 'bottom' && mix.on.top && isDress(mix.sel.top)) continue;
    p[r.k] = mix.sel[r.k];
  }
  return p;
}

let ro = null;
function renderMix() {
  const ctx = $('#mix-ctx');
  const ed = mix.editing && S.outfits.get(mix.editing);
  if (ed) { ctx.hidden = false; ctx.innerHTML = `Editing <b>${esc(ed.name)}</b><button type="button" data-ctx="stop">Stop editing</button>`; }
  else if (mix.planFor) { ctx.hidden = false; ctx.innerHTML = `Mixing an outfit for <b>${esc(fmtDay(mix.planFor, { weekday: 'long', month: 'short', day: 'numeric' }))}</b><button type="button" data-ctx="stop">Cancel</button>`; }
  else ctx.hidden = true;

  const mine = owned(), avail = mine.filter(i => here(i));
  if (!('jewel' in ls.get('rows', {})) && !mix.on.jewel && mine.some(i => i.cat === 'jewel')) mix.on.jewel = true;
  const pIcon = (PLACES.find(x => x[0] === place) || PLACES[2])[2];
  const placeSel = mine.length ? `<label class="placesel" title="Mix from">${I[pIcon]}<select id="mix-place" aria-label="Mix from">${PLACES.map(([k, l]) => `<option value="${k}"${k === place ? ' selected' : ''}>${l}</option>`).join('')}</select></label>` : '';
  html($('#row-chips'), placeSel + '<span class="chiplab" aria-hidden="true">Show</span>' + ROWS.map(r => chip('data-row', r.k, r.label, null, !!mix.on[r.k])).join(''));
  for (const b of $$('#mix-mode [data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === mix.mode);
  const tip = $('#mix-tip');
  const noBody = mix.mode === 'me' && !S.prefs.has('body') && !ls.get('bodyTip', false);
  tip.hidden = !S.items.size || (mix.mode === 'me' ? !noBody : !!ls.get('mixTip', false));
  if (!tip.hidden) tip.innerHTML = mix.mode === 'me'
    ? `<span>This figure uses average measurements. Add yours to see clothes on your own shape.</span><button type="button" class="btn plum sm" data-fbody>Add mine</button>`
    : `<span>Swipe a row to change it, or tap a piece at the side. Tap ${I.unlock} to keep a piece while you shuffle the rest.</span><button type="button" class="btn plum sm" data-tipok>Got it</button>`;

  for (const r of ROWS) {
    const ids = rowItems(r).map(i => i.id);
    if (!(r.k in mix.sel) || (mix.sel[r.k] !== null && !ids.includes(mix.sel[r.k]))) mix.sel[r.k] = r.none ? null : (ids[0] ?? null);
    if (!r.none && mix.sel[r.k] === null && ids.length) mix.sel[r.k] = ids[0];
  }
  if (!mix.started && S.items.size) { mix.started = true; shuffle(false); }

  const stage = $('#stage');
  if (!S.items.size) {
    html(stage, `<div class="empty" style="margin:auto"><h3>Nothing to mix yet</h3><p>Add a few pieces to your closet and they’ll show up here, row by row.</p><div class="acts"><button type="button" class="btn coral" data-add="top">${I.plus} Add a piece</button></div></div>`);
    $('#shuffle').disabled = $('#save-mix').disabled = true;
    return;
  }
  if (mine.length && !avail.length && !Object.values(currentParts()).length) {
    const w = place === 'with';
    stage.classList.remove('me');
    html(stage, `<div class="empty" style="margin:auto"><h3>${w ? 'Nothing’s with you yet' : 'Everything’s with you'}</h3><p>${w ? 'Pick what’s in your suitcase and Mix will only use those pieces.' : 'Every piece is marked as with you.'}</p><div class="acts"><button type="button" class="btn coral" data-act="pack">${I.case} ${w ? 'Choose what’s with me' : 'Unpack'}</button><button type="button" class="btn soft" data-place="all">Use everything</button></div></div>`);
    $('#shuffle').disabled = $('#save-mix').disabled = true;
    return;
  }
  $('#shuffle').disabled = $('#save-mix').disabled = false;
  $('#style-me').hidden = !aiOK;
  $('.mixacts').classList.toggle('ai', aiOK);
  stage.classList.toggle('me', mix.mode === 'me');
  if (mix.mode === 'me') { renderOnMe(); return; }
  html(stage, ROWS.filter(r => mix.on[r.k]).map(rowHTML).join(''));
  for (const row of $$('.mrow', stage)) nameRow(row);
  for (const tr of $$('.track', stage)) {
    tr.addEventListener('scroll', () => { clearTimeout(tr._t); tr._t = setTimeout(() => settle(tr), 90); }, { passive: true });
  }
  if (ro) ro.disconnect();
  ro = new ResizeObserver(es => { for (const e of es) { const row = e.target.closest('.mrow'); if (row) layoutRow(row); } });
  for (const tr of $$('.track', stage)) ro.observe(tr);
  requestAnimationFrame(() => { for (const row of $$('.mrow', stage)) layoutRow(row); });
  updatePreview();
}
function rowHTML(r) {
  const items = rowItems(r);
  const locked = !!mix.lock[r.k];
  const collapsed = r.k === 'bottom' && mix.on.top && isDress(mix.sel.top);
  const slide = it => `<div class="slide" data-id="${it ? esc(it.id) : ''}">${it ? pic(it) : '<span class="none">None</span>'}</div>`;
  let slides = (r.none ? [slide(null)] : []).concat(items.map(slide));
  if (!items.length) slides.push(`<div class="slide" data-id="__add"><button type="button" class="addrow" data-add="${r.cats[0]}">${I.plus} Add ${esc(catOf(r.cats[0]).one)}</button></div>`);
  return `<section class="mrow${locked ? ' locked' : ''}${collapsed ? ' collapsed' : ''}" data-row="${r.k}" style="--w:${r.w}">
    <span class="rlabel">${r.label}<small></small></span>
    <span class="dressnote">Your dress covers this</span>
    <button type="button" class="lockb" data-lock="${r.k}" aria-pressed="${locked}" aria-label="${locked ? 'Unlock' : 'Lock'} ${r.label.toLowerCase()}">${locked ? I.lock : I.unlock}</button>
    <button type="button" class="navb prev" data-step="-1" aria-label="Previous ${r.label.toLowerCase()}">${I.left}</button>
    <div class="track" tabindex="0" aria-label="${r.label} choices, use arrow keys">${slides.join('')}</div>
    <button type="button" class="navb next" data-step="1" aria-label="Next ${r.label.toLowerCase()}">${I.right}</button>
  </section>`;
}
function layoutRow(row, smooth = false) {
  const tr = $('.track', row);
  if (!tr) return;
  const W = tr.clientWidth, H = tr.clientHeight;
  if (!W || !H) return;
  const sw = Math.round(Math.min(W * 0.6, Math.max(H * 1.02, W * 0.34)));
  tr._sw = sw;
  tr.style.setProperty('--sw', sw + 'px');
  tr.style.setProperty('--sp', Math.max(0, (W - sw) / 2) + 'px');
  scrollToSel(row, smooth);
}
function slideIndex(row) {
  const k = row.dataset.row, slides = $$('.slide', row);
  const i = slides.findIndex(s => (s.dataset.id && s.dataset.id !== '__add' ? s.dataset.id : null) === (mix.sel[k] ?? null));
  return Math.max(0, i);
}
// Under each row's label, the name of the piece in the middle.
function nameRow(row) {
  const s = $('.rlabel small', row);
  if (!s) return;
  const id = mix.sel[row.dataset.row];
  const it = id && S.items.get(id);
  s.textContent = it ? it.name + (it.wish ? ' · wishlist' : !here(it) ? (it.withMe ? ' · with you' : ' · at home') : it.laundry ? ' · in the wash' : '') : id ? '' : 'None';
}
function scrollToSel(row, smooth) {
  nameRow(row);
  const tr = $('.track', row);
  if (!tr || !tr._sw) return;
  const i = slideIndex(row);
  $$('.slide', tr).forEach((s, j) => s.classList.toggle('on', j === i));
  tr._target = i * tr._sw;
  tr.scrollTo({ left: i * tr._sw, behavior: smooth && !reduced ? 'smooth' : 'auto' });
}
function settle(tr) {
  const row = tr.closest('.mrow');
  if (!row || !tr._sw) return;
  const k = row.dataset.row;
  const slides = $$('.slide', tr);
  const i = Math.max(0, Math.min(slides.length - 1, Math.round(tr.scrollLeft / tr._sw)));
  slides.forEach((s, j) => s.classList.toggle('on', j === i));
  const id = slides[i]?.dataset.id;
  const val = id && id !== '__add' ? id : null;
  if (mix.sel[k] !== val) { mix.sel[k] = val; nameRow(row); if (k === 'top') syncDress(); updatePreview(); }
}
function syncDress() {
  const row = $('#stage .mrow[data-row=bottom]');
  if (row) row.classList.toggle('collapsed', !!(mix.on.top && isDress(mix.sel.top)));
}
function step(row, dir) {
  if (row.classList.contains('locked')) return;
  const slides = $$('.slide', row);
  const i = Math.max(0, Math.min(slides.length - 1, slideIndex(row) + dir));
  const id = slides[i]?.dataset.id;
  mix.sel[row.dataset.row] = id && id !== '__add' ? id : null;
  scrollToSel(row, true);
  if (row.dataset.row === 'top') syncDress();
  updatePreview();
}
function updatePreview() {
  if (view !== 'mix') return;
  if (mix.mode === 'me') refreshOnMe();
  if (wide.matches) html($('#mix-preview'), collage(currentParts()));
}

/* ---------- On me: the outfit on a figure drawn from your measurements ---------- */
let bodySeed = null; // measurements sent in chat (mine/body.json), copied into the account once
const myBody = () => S.prefs.get('body')?.m || bodySeed || {};
async function pieceSrc(it) {
  if (it.img && it.cut) {
    if (it.img.startsWith('u:')) return asset(it.img.slice(2));
    try { const u = await store.url(it.img); if (u) return u; } catch (e) { /* fall back to a drawing */ }
  }
  const svg = Shapes.svg(shapeItem({ ...it, img: null })).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" ');
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
async function wearing(parts) {
  const out = [];
  for (const id of Object.values(parts)) { const it = S.items.get(id); if (it) out.push({ src: await pieceSrc(it), cat: it.cat, sub: it.sub }); }
  return out;
}
function frowHTML(r) {
  const covered = r.k === 'bottom' && mix.on.top && isDress(mix.sel.top);
  const it = mix.sel[r.k] && S.items.get(mix.sel[r.k]);
  const n = rowItems(r).length, locked = !!mix.lock[r.k];
  const name = covered ? 'Your dress covers this' : it ? it.name + (it.wish ? ' (wishlist)' : '') : n ? 'None' : `No ${catOf(r.cats[0]).label.toLowerCase()} yet`;
  return `<div class="frow${covered ? ' covered' : ''}${locked ? ' locked' : ''}" data-frow="${r.k}">
    <div class="fl"><span>${r.label}</span>${covered ? '' : `<button type="button" class="flock" data-flock aria-pressed="${locked}" aria-label="${locked ? 'Unlock' : 'Lock'} ${r.label.toLowerCase()}">${locked ? I.lock : I.unlock}</button>`}</div>
    ${covered ? `<p class="fn">${name}</p>` : `<div class="fp"><button type="button" class="fnav" data-fstep="-1" aria-label="Previous ${r.label.toLowerCase()}">${I.left}</button><span class="fn">${esc(name)}</span><button type="button" class="fnav" data-fstep="1" aria-label="Next ${r.label.toLowerCase()}">${I.right}</button></div>`}
  </div>`;
}
let figRO = null;
function renderOnMe() {
  const has = S.prefs.has('body');
  html($('#stage'), `<div class="onme">
    <div class="figbox"><canvas id="fig" role="img" aria-label="Your figure wearing this outfit"></canvas></div>
    <div class="fctl"><div class="frows"></div>
      <div class="fmore">
        <button type="button" class="fbtn" data-fbody>${I.body}<span>${has ? 'My measurements' : 'Add my measurements'}</span></button>
        <button type="button" class="fbtn" data-fpic>${I.img}<span>Save as picture</span></button>
      </div>
    </div>
  </div>`);
  if (figRO) figRO.disconnect();
  figRO = new ResizeObserver(() => drawFigure());
  figRO.observe($('#stage .figbox'));
  refreshOnMe();
}
function refreshOnMe() {
  const box = $('#stage .frows');
  if (!box) return;
  box.innerHTML = ROWS.filter(r => mix.on[r.k]).map(frowHTML).join('');
  drawFigure();
}
let figT = 0;
async function drawFigure() {
  const c = $('#fig');
  if (!c || !c.clientWidth) return;
  const t = ++figT;
  const pieces = await wearing(currentParts());
  if (t !== figT || !c.isConnected) return;
  try { await Body.render(c, myBody(), pieces); } catch (e) { console.error(e); }
}
function fstep(k, dir) {
  if (mix.lock[k]) return toast('That one’s locked. Tap the lock to change it.');
  const r = ROW[k];
  const list = (r.none ? [null] : []).concat(rowItems(r).map(i => i.id));
  if (!rowItems(r).length) return openItemForm(null, { cat: r.cats[0] });
  const i = list.indexOf(mix.sel[k] ?? null);
  mix.sel[k] = list[(i + dir + list.length) % list.length];
  refreshOnMe();
  if (wide.matches) html($('#mix-preview'), collage(currentParts()));
}
function setMixMode(m) {
  mix.mode = m === 'me' ? 'me' : 'rows';
  ls.set('mixMode', mix.mode);
  renderMix();
}
// A picture of the outfit on the figure, with its name, to keep or send to someone.
async function saveFigurePicture(btn) {
  const parts = currentParts();
  if (!Object.keys(parts).length) return toast('Pick a piece or two first.');
  const label = btn && btn.innerHTML;
  if (btn) { btn.disabled = true; btn.querySelector('span').textContent = 'Making it…'; }
  try {
    await document.fonts.ready;
    const W = 1080, H = 1440, fig = document.createElement('canvas');
    const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
    await Body.render(fig, myBody(), await wearing(parts), { width: W, height: H - 230, dpr: 1, pad: 70, line: 3 });
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const x = c.getContext('2d');
    x.fillStyle = v('--paper') || '#cfe3ff'; x.fillRect(0, 0, W, H);
    x.fillStyle = v('--p1') || '#e6f2ff';
    x.save(); x.translate(W / 2, (H - 230) / 2 + 30); x.rotate(-0.012); x.fillRect(-W / 2 + 60, -(H - 230) / 2 + 10, W - 120, H - 280); x.restore();
    x.drawImage(fig, 0, 30);
    const ink = v('--ink') || '#0f2a8a';
    const name = (mix.editing && S.outfits.get(mix.editing)?.name) || autoOutfitName(parts);
    x.fillStyle = ink; x.textAlign = 'center';
    let fs = Math.round(58 * (+v('--display-s') || 1)), title = name;
    const setF = () => { x.font = `${v('--display-st')} ${v('--display-w')} ${fs}px ${v('--display')}`; };
    setF();
    while (x.measureText(title).width > W - 120 && fs > 38) { fs -= 2; setF(); }
    while (x.measureText(title).width > W - 120 && title.length > 4) title = title.slice(0, -2).trimEnd() + '…';
    x.fillText(title, W / 2, H - 120);
    x.font = `500 28px ${v('--font')}`;
    x.fillStyle = v('--mute') || ink;
    x.fillText(fmtDay(today(), { weekday: 'long', month: 'long', day: 'numeric' }) + ' · Srotos Outfitter', W / 2, H - 66);
    const blob = await new Promise(res => c.toBlob(res, 'image/png'));
    if (!blob) throw new Error('no picture');
    await saveFile(`outfit-${today()}.png`, blob, 'Picture saved');
  } catch (e) { console.error(e); toast('Couldn’t make the picture here. Try again, or take a screenshot.'); }
  finally { if (btn) { btn.disabled = false; btn.innerHTML = label; } }
}
async function saveFile(name, blob, done) {
  if (store.downloads) {
    try { await store.downloads.save({ filename: name, data: blob }); toast(done); } catch (e) { if (e && e.code !== 'declined') toast('Saving files isn’t available here. Try on a computer.'); }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast(done);
}

/* ---------- My body: measurements for the figure ---------- */
function openBody() {
  const saved = S.prefs.get('body')?.m || {};
  const start = Object.keys(saved).length ? saved : (bodySeed || {});
  const main = Body.FIELDS.filter(f => f[3]), extra = Body.FIELDS.filter(f => !f[3]);
  const field = ([k, lab, hint]) => `<label class="bf"><span class="bl">${lab}<small>${hint}</small></span><span class="bin"><input type="number" inputmode="decimal" step="0.1" min="1" name="${k}" value="${start[k] ?? ''}"><i>cm</i></span></label>`;
  let dirty = false;
  const d = sheet(`${head('My body', '<p class="small">Used only to draw your figure in Mix. Saved privately with your closet.</p>')}
    <div class="bodywrap">
      <div class="bfigbox"><canvas id="bfig" role="img" aria-label="Your figure"></canvas></div>
      <form id="bform" class="bform" novalidate>
        <div class="bgrid">${main.map(field).join('')}</div>
        <details class="more"${extra.some(f => start[f[0]] != null) ? ' open' : ''}><summary>More measurements <small>shoulders, neck, inseam, wrist</small></summary><div class="bgrid">${extra.map(field).join('')}</div></details>
        <p class="small">Leave any blank and it’s estimated from the rest. The grey number is the estimate.</p>
      </form>
    </div>
    <div class="formbar"><button type="button" class="btn coral" id="bsave">Save</button></div>`, null, () => !dirty || discard());
  const form = $('#bform', d);
  const read = () => Body.clean(Object.fromEntries([...new FormData(form)].filter(([, v]) => v !== '').map(([k, v]) => [k, +v])));
  const draw = () => {
    const m = read();
    const { m: full } = Body.fill(m);
    for (const inp of $$('input', form)) inp.placeholder = Math.round(full[inp.name] * 10) / 10;
    Body.render($('#bfig', d), m, [], { guides: true }).catch(console.error);
  };
  form.addEventListener('input', () => { dirty = true; draw(); });
  requestAnimationFrame(draw);
  $('#bsave', d).addEventListener('click', () => {
    const m = read();
    if (!m.height) { toast('Add your height so the figure is the right size.'); $('input[name=height]', form).focus(); return; }
    save('prefs', { id: 'body', m, updated: Date.now() });
    ls.set('bodyTip', true);
    dirty = false;
    d.close();
    if (view === 'mix') renderMix();
    toast('Saved. Your figure now uses your measurements.');
  });
}
async function loadBodySeed() {
  try {
    const r = await fetch(asset('mine/body.json'), { cache: 'no-store' });
    if (!r.ok) return null;
    const m = Body.clean((await r.json()).body);
    return Object.keys(m).length ? m : null;
  } catch (e) { return null; }
}
// Measurements sent in chat go into the account once, so they can be edited like any other.
// Pieces saved back when jewelry was a sub-section of Accessories move to Jewelry, with the outfits that wore them.
async function moveOldJewelry() {
  if (!(await ready(true))) return;
  const old = [...S.items.values()].filter(oldJewel);
  if (!old.length) return;
  for (const it of old) save('items', { ...it, cat: 'jewel', sub: jewelSub(it.name) });
  for (const o of [...S.outfits.values()]) {
    const a = o.parts && o.parts.acc;
    if (a && S.items.get(a)?.cat === 'jewel' && !o.parts.jewel) { const n = clone(o); n.parts.jewel = a; delete n.parts.acc; save('outfits', n); }
  }
  render();
}
// Pieces you sent earlier may since have been given a finer kind (say, Corset dresses instead of Mini dresses).
// Move them over, unless you changed the kind yourself since.
async function refreshStarterKinds() {
  if (!starter) return;
  if (!(await ready(true))) return;
  let n = 0;
  for (const s of starter.items) {
    const it = S.items.get(s.id);
    if (!it || !s.was || it.cat !== s.cat || it.sub === s.sub || (it.sub || '') !== s.was) continue;
    save('items', { ...it, sub: s.sub });
    n++;
  }
  if (n) render();
}
async function seedBody() {
  if (!bodySeed || S.prefs.has('body') || ls.get('bodySeeded', false)) return;
  if (!(await ready(true))) return;
  if (S.prefs.has('body')) return;
  save('prefs', { id: 'body', m: bodySeed, updated: Date.now() });
  ls.set('bodySeeded', true);
}
function harmony(c) {
  const its = Object.entries(c).filter(([k, v]) => v && !(k === 'bottom' && isDress(c.top))).map(([, v]) => S.items.get(v)).filter(Boolean);
  const accents = new Set(), seasons = [];
  let patterned = 0;
  for (const it of its) {
    const t = tone(it.color);
    if (!t.neutral) accents.add(Math.round(t.h / 40) % 9);
    if (it.pattern && it.pattern !== 'solid') patterned++;
    if (it.seasons && it.seasons.length) seasons.push(new Set(it.seasons));
  }
  let s = 3 - Math.max(0, accents.size - 2) * 1.5 - Math.max(0, patterned - 1) * 1.5;
  if (seasons.length > 1 && ![...seasons[0]].some(x => seasons.every(z => z.has(x)))) s -= 1.5;
  return s;
}
// Pick a fresh combination for unlocked rows, preferring colors and seasons that go together.
function shuffle(animate = true) {
  const rows = ROWS.filter(r => mix.on[r.k]);
  let best = null, bestScore = -Infinity;
  for (let t = 0; t < 60; t++) {
    const c = {};
    for (const r of rows) {
      if (mix.lock[r.k]) { c[r.k] = mix.sel[r.k] ?? null; continue; }
      let items = rowItems(r).filter(i => here(i) && !i.wish && !i.laundry);
      if (!items.length) items = rowItems(r).filter(i => here(i) && !i.wish);
      if (!items.length) items = rowItems(r).filter(i => i.wish);
      // a locked bottom stays visible: don't cover it with a dress
      if (r.k === 'top' && mix.lock.bottom && mix.on.bottom && mix.sel.bottom) items = items.filter(i => i.cat !== 'dress');
      if (!items.length) { c[r.k] = null; continue; }
      if (r.none && Math.random() < (r.k === 'outer' ? 0.4 : r.k === 'jewel' ? 0.3 : 0.5)) { c[r.k] = null; continue; }
      c[r.k] = items[Math.floor(Math.random() * items.length)].id;
    }
    const fresh = rows.some(r => !mix.lock[r.k] && c[r.k] !== mix.sel[r.k]) ? 1 : 0;
    const sc = harmony(c) + fresh + Math.random() * 0.6;
    if (sc > bestScore) { bestScore = sc; best = c; }
  }
  Object.assign(mix.sel, best);
  if (!animate) return;
  syncDress();
  $$('#stage .mrow').forEach((row, i) => setTimeout(() => scrollToSel(row, true), reduced ? 0 : i * 80));
  updatePreview();
}
function styleWith(it) {
  const r = ROWS.find(x => x.cats.includes(it.cat));
  if (!r) return;
  mix.on[r.k] = true;
  ls.set('rows', mix.on);
  mix.lock = { [r.k]: true };
  mix.sel[r.k] = it.id;
  mix.started = true;
  mix.editing = null;
  shuffle(false);
  go('mix');
}
function editInMix(o) {
  mix.sel = {};
  for (const r of ROWS) { mix.sel[r.k] = o.parts[r.k] || null; if (o.parts[r.k]) mix.on[r.k] = true; }
  mix.lock = {}; mix.editing = o.id; mix.planFor = null; mix.started = true;
  go('mix');
}
function viewOnMe(o) {
  mix.sel = {};
  for (const r of ROWS) { mix.sel[r.k] = o.parts[r.k] || null; if (o.parts[r.k]) mix.on[r.k] = true; }
  mix.lock = {}; mix.editing = null; mix.planFor = null; mix.started = true; mix.mode = 'me';
  ls.set('mixMode', 'me');
  go('mix');
}
function autoOutfitName(parts) {
  const names = ['top', 'bottom', 'outer', 'shoes'].map(k => parts[k] && S.items.get(parts[k])?.name).filter(Boolean).slice(0, 2);
  const s = names.join(' & ');
  return s.length > 50 ? s.slice(0, 48) + '…' : s || 'New outfit';
}
function openSaveMix() {
  const parts = currentParts();
  if (!Object.keys(parts).length) return toast('Pick at least one piece first.');
  const ed = mix.editing && S.outfits.get(mix.editing);
  const dup = !ed && [...S.outfits.values()].find(o => stable(o.parts) === stable(parts));
  if (dup && mix.planFor) {
    const k = mix.planFor;
    mix.planFor = null;
    undoable(`Planned ${dup.name} for ${fmtDay(k)}`, () => save('plan', { id: k, outfitId: dup.id, worn: false }));
    return;
  }
  if (dup) return toast(`You already saved this look as “${dup.name}”`, 'Open it', () => openOutfit(dup.id));
  const d = sheet(`${head(ed ? 'Update outfit' : 'Save this outfit')}
    <div class="detail two">
      <div>${collage(parts)}</div>
      <form class="form" novalidate>
        <label class="fld"><span>Name</span><input type="text" id="oname" maxlength="60" autocomplete="off"></label>
        <fieldset class="fld"><legend>Occasion</legend><div class="chips wrap">${OCC.map(([k, l]) => `<label class="chip"><input type="radio" name="occ" value="${k}"${k === (ed ? ed.occasion : 'casual') ? ' checked' : ''}>${l}</label>`).join('')}</div></fieldset>
        <label class="switch"><input type="checkbox" id="ofav"${ed && ed.fav ? ' checked' : ''}> Favorite</label>
        ${mix.planFor ? `<p class="hint">It will be planned for ${esc(fmtDay(mix.planFor, { weekday: 'long', month: 'short', day: 'numeric' }))}.</p>` : ''}
        <div class="acts">${ed ? '<button type="submit" class="btn coral">Update outfit</button><button type="button" class="btn soft" data-new>Save as new</button>' : '<button type="submit" class="btn coral">Save outfit</button>'}</div>
      </form>
    </div>`);
  $('#oname', d).value = ed ? ed.name : autoOutfitName(parts);
  const finish = asNew => {
    const o = asNew || !ed
      ? { id: uid('o'), name: '', parts: {}, occasion: 'casual', fav: false, wears: 0, lastWorn: null, created: Date.now() }
      : clone(ed);
    o.name = $('#oname', d).value.trim() || autoOutfitName(parts);
    o.parts = parts;
    o.occasion = $('input[name=occ]:checked', d)?.value || 'casual';
    o.fav = $('#ofav', d).checked;
    save('outfits', o);
    const planned = mix.planFor;
    if (planned) save('plan', { id: planned, outfitId: o.id, worn: false });
    mix.planFor = null; mix.editing = null;
    d.close();
    render();
    toast(planned ? `Planned for ${fmtDay(planned)}` : ed && !asNew ? 'Outfit updated' : 'Outfit saved', planned ? 'See plan' : 'See outfits', () => go(planned ? 'plan' : 'outfits'));
  };
  $('form', d).addEventListener('submit', e => { e.preventDefault(); finish(false); });
  $('[data-new]', d)?.addEventListener('click', () => finish(true));
}

/* ================= the AI stylist and photo auto-fill =================
   Both use the page's "sample" capability. It resolves to null outside the hosted version (a plain browser),
   so every AI button stays hidden until it is known to work. The first call asks the viewer for consent,
   so calls only ever start from a tap. */
let ai = null, aiOK = false, aiOff = false;
async function getAI() {
  if (ai || aiOff) return ai;
  const c = Store.host();
  if (!c || typeof c.use !== 'function') return null;
  try { ai = await c.use('sample'); } catch (e) { ai = null; }
  return ai;
}
async function aiImages() {
  const s = await getAI();
  if (!s || typeof s.limits !== 'function') return false;
  try { return !!(await s.limits()).images; } catch (e) { return false; }
}
// One message for every way a call can fail. "not_granted" hides the AI buttons for this visit.
function aiFail(e) {
  const code = e && e.code;
  if (code === 'not_granted') { aiOff = true; aiOK = false; ai = null; render(); return 'The stylist isn’t allowed here, so those buttons are hidden for now.'; }
  if (code === 'rate_limited') return 'The stylist is busy right now. Try again in a minute.';
  if (e && e.name === 'AbortError') return '';
  return 'The stylist couldn’t answer this time. Try again.';
}
const plainText = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '');
// A small JPEG on white for the AI to look at: the cut-out if there is one, else the photo.
function aiBlob(canvas) {
  const s = Math.min(1, 512 / Math.max(canvas.width, canvas.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(canvas.width * s)); c.height = Math.max(1, Math.round(canvas.height * s));
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
  x.drawImage(canvas, 0, 0, c.width, c.height);
  return new Promise(res => c.toBlob(res, 'image/jpeg', 0.85));
}

/* ---------- photo auto-fill ---------- */
// Ask the AI what a photo shows. Resolves to { cat, sub, name, color, pattern, seasons } with only valid values, or null.
async function readPhoto(canvas, signal) {
  const s = await getAI();
  if (!s || !(await aiImages())) return null;
  const blob = await aiBlob(canvas);
  if (!blob) return null;
  const prompt = `You label one photo of a clothing item for a wardrobe app. Reply with JSON only, in this shape:
{"section":"top","sub":"knit","name":"Cream cable-knit sweater","color":"Cream","pattern":"solid","seasons":["fall","winter"]}
- section: one of ${CATS.map(c => c.k).join(', ')} (top = tops and blouses, bikini and swim tops; bottom = trousers, skirts, shorts, bikini and swim bottoms; outer = jackets and coats, jewel = earrings, necklaces, bracelets, rings and watches, acc = hats, scarves, belts, sunglasses and goggles, gloves, socks and tights, headbands, hair clips and claw clips)
- sub: the best sub-section key for that section, or "" if none fits:
${CATS.map(c => `  ${c.k}: ${c.subs.map(x => x[0]).join(', ')}`).join('\n')}
- name: a short everyday name, 2 to 5 words, color first, like "Black ruffle mini dress"
- color: the main color, one of ${COLORS.map(c => c[0]).join(', ')}
- pattern: one of ${PATTERNS.map(p => p[0]).join(', ')} (use solid for lace, knit texture or small prints)
- seasons: the seasons it suits, from spring, summer, fall, winter
Ignore shop watermarks, logos, hangers, mannequins, hands and the background. If there is no clothing item, reply {"section":null}.`;
  const r = await s.json(prompt, { images: [blob], modelTier: 'quick', signal });
  if (!r || typeof r !== 'object' || !CAT[r.section]) return null;
  const cat = r.section;
  const sub = catOf(cat).subs.some(x => x[0] === r.sub) ? r.sub : '';
  const col = COLORS.find(c => typeof r.color === 'string' && c[0].toLowerCase() === r.color.toLowerCase());
  return {
    cat, sub, name: plainText(r.name, 50), color: col ? col[1] : null,
    pattern: PATTERNS.some(p => p[0] === r.pattern) ? r.pattern : null,
    seasons: Array.isArray(r.seasons) ? SEASONS.map(x => x[0]).filter(k => r.seasons.includes(k)) : [],
  };
}

/* ---------- the stylist ---------- */
const STYLE_OCC = [['everyday', 'Everyday', 'casual'], ['work', 'Class or work', 'work'], ['date', 'Date night', 'date'], ['out', 'Going out', 'party'], ['cozy', 'Cozy day', 'casual'], ['event', 'Special event', 'formal'], ['travel', 'Travel day', 'travel']];
const WEATHER = [['cold', 'Cold'], ['mild', 'Mild'], ['warm', 'Warm'], ['hot', 'Hot'], ['rain', 'Rainy']];
const seasonNow = () => ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'fall', 'fall', 'fall', 'winter'][new Date().getMonth()];
function openStylist(opts = {}) {
  const st = ls.get('stylist', {});
  let must = opts.must && S.items.get(opts.must) ? opts.must : null;
  const wishes = [...S.items.values()].filter(i => i.wish);
  const occ0 = STYLE_OCC.some(o => o[0] === st.occ) ? st.occ : 'everyday';
  const wx0 = WEATHER.some(w => w[0] === st.wx) ? st.wx : ({ winter: 'cold', summer: 'warm' })[seasonNow()] || 'mild';
  const from = place === 'with' ? 'what’s with you' : place === 'home' ? 'what’s at home' : 'your closet';
  let ctrl = null, busy = false;
  const d = sheet(`${head(`${I.spark} Style me`, `<p class="small" style="margin:2px 0 0">The stylist puts together looks from ${from}. Pieces in the wash are left out.</p>`)}
    <div class="form">
      <fieldset class="fld"><legend>Where to?</legend><div class="chips wrap">${STYLE_OCC.map(([k, l]) => `<label class="chip"><input type="radio" name="socc" value="${k}"${k === occ0 ? ' checked' : ''}>${l}</label>`).join('')}</div></fieldset>
      <fieldset class="fld"><legend>Weather</legend><div class="chips wrap">${WEATHER.map(([k, l]) => `<label class="chip"><input type="radio" name="swx" value="${k}"${k === wx0 ? ' checked' : ''}>${l}</label>`).join('')}</div></fieldset>
      <label class="fld"><span>Anything else? <small>optional</small></span><input type="text" id="snote" maxlength="140" autocomplete="off" placeholder="e.g. comfy shoes, no black, lots of walking"></label>
      <div id="smust"></div>
      ${wishes.length ? `<label class="switch"><input type="checkbox" id="swish"${st.wish ? ' checked' : ''}> Try in pieces from my wishlist</label>` : ''}
      <button type="button" class="btn coral wide" id="sgo">${I.spark} Style me</button>
    </div>
    <div id="sres" aria-live="polite"></div>`, () => { if (ctrl) ctrl.abort(); });
  const mustHTML = () => {
    const it = must && S.items.get(must);
    $('#smust', d).innerHTML = it ? `<p class="mustp">Built around <b>${esc(it.name)}</b> <button type="button" class="linkbtn" data-unmust>Remove</button></p>` : '';
  };
  mustHTML();
  d.addEventListener('click', async e => {
    if (e.target.closest('[data-unmust]')) { must = null; mustHTML(); return; }
    if (e.target.closest('#sgo')) { go2(); return; }
    const b = e.target.closest('[data-look]');
    if (!b) return;
    const look = d._looks && d._looks[+b.dataset.look];
    if (!look) return;
    const act = b.dataset.do;
    if (act === 'mix') { d.close(); loadParts(look.parts); go('mix'); return; }
    if (act === 'save' || act === 'today') {
      const o = { id: uid('o'), name: look.name, parts: look.parts, occasion: look.occ, fav: false, wears: 0, lastWorn: null, created: Date.now() };
      const k = today();
      undoable(act === 'today' ? `${look.name} is planned for today` : `Saved ${look.name}`, () => { save('outfits', o); if (act === 'today') save('plan', { id: k, outfitId: o.id, worn: false }); });
      for (const x of $$(`[data-look="${b.dataset.look}"][data-do=save], [data-look="${b.dataset.look}"][data-do=today]`, d)) x.disabled = true;
      b.innerHTML = `${I.check} ${act === 'today' ? 'Planned' : 'Saved'}`;
    }
  });
  async function go2() {
    if (busy) return;
    const occ = $('input[name=socc]:checked', d)?.value || 'everyday';
    const wx = $('input[name=swx]:checked', d)?.value || 'mild';
    const note = plainText($('#snote', d).value, 140);
    const withWish = !!$('#swish', d)?.checked;
    ls.set('stylist', { occ, wx, wish: withWish });
    const pool = [...S.items.values()].filter(i => i.id === must || (i.wish ? withWish : here(i) && !i.laundry));
    const res = $('#sres', d);
    const need = ['top', 'shoes'].filter(k => !pool.some(i => ROW[k].cats.includes(i.cat)));
    if (pool.length < 2 || need.length === 2) {
      res.innerHTML = `<p class="hint">There aren’t enough clean pieces ${place === 'all' ? 'in your closet' : place === 'with' ? 'with you' : 'at home'} to build a look. Add a few more${place === 'all' ? '' : ', or switch the closet to Everything'}.</p>`;
      return;
    }
    const s = await getAI();
    if (!s) { res.innerHTML = '<p class="hint">The stylist isn’t available on this page right now.</p>'; return; }
    busy = true;
    const btn = $('#sgo', d);
    btn.disabled = true; btn.innerHTML = `<span class="wait sm" aria-hidden="true"></span> Putting looks together…`;
    res.innerHTML = '';
    ctrl = new AbortController();
    const list = pool.slice(0, 160).map(i => ({
      id: i.id, name: i.name, section: i.cat, type: subLabel(i) || catOf(i.cat).one, color: colorName(i.color),
      ...(i.pattern && i.pattern !== 'solid' ? { pattern: i.pattern } : {}), ...((i.seasons || []).length ? { seasons: i.seasons } : {}),
      ...(i.fav ? { favorite: true } : {}), ...(i.wish ? { wishlist: true } : {}),
      worn: i.wears || 0, ...(i.lastWorn ? { lastWorn: i.lastWorn } : {}),
    }));
    const occL = STYLE_OCC.find(o => o[0] === occ);
    const prompt = `You are a warm, practical personal stylist inside a wardrobe app. Put together up to 3 different outfits using ONLY the pieces in the list below, by their exact ids.
Today is ${fmtDay(today(), { weekday: 'long', month: 'long', day: 'numeric' })} (${seasonNow()}). Occasion: ${occL[1]}. Weather: ${WEATHER.find(w => w[0] === wx)[1]}.${note ? `\nThe wearer adds: "${note}"` : ''}${must ? `\nEvery outfit must include the piece with id ${must}.` : ''}
Rules: each outfit has a "top" (a top or a dress) and "shoes" when there are any; a "bottom" unless the top is a dress; "outer", "bag", "jewel" (jewelry) and "acc" only when they help. Choose colors that go together and pieces right for the weather and the occasion. Lean towards favorites and pieces not worn lately. Use a wishlist piece in at most one outfit. Make the outfits clearly different from each other.
Reply with JSON only: {"looks":[{"name":"a short fun name, at most 5 words","top":"id","bottom":"id or empty","outer":"id or empty","shoes":"id or empty","bag":"id or empty","jewel":"id or empty","acc":"id or empty","why":"one sentence on why it works, at most 22 words"}],"tip":"one short styling tip for today, at most 18 words"}
Pieces:
${JSON.stringify(list)}`;
    let r = null, err = '';
    try { r = await s.json(prompt, { modelTier: 'default', signal: ctrl.signal }); } catch (e) { err = aiFail(e); }
    busy = false; ctrl = null;
    if (!d.open) return;
    btn.disabled = false; btn.innerHTML = `${I.spark} Try again`;
    if (err || !r) { res.innerHTML = `<p class="hint">${esc(err || 'The stylist couldn’t answer this time. Try again.')}</p>`; return; }
    const ok = new Set(pool.map(i => i.id));
    const seenLooks = new Set();
    const looks = (Array.isArray(r.looks) ? r.looks : []).map(l => {
      if (!l || typeof l !== 'object') return null;
      const parts = {};
      for (const row of ROWS) {
        const id = typeof l[row.k] === 'string' ? l[row.k] : '';
        const it = ok.has(id) && S.items.get(id);
        if (it && row.cats.includes(it.cat)) parts[row.k] = id;
      }
      if (parts.top && isDress(parts.top)) delete parts.bottom;
      if (!parts.top && !parts.bottom) return null;
      if (must && !Object.values(parts).includes(must)) return null;
      const key = stable(parts);
      if (seenLooks.has(key)) return null;
      seenLooks.add(key);
      return { parts, name: plainText(l.name, 50) || autoOutfitName(parts), why: plainText(l.why, 200), occ: occL[2] };
    }).filter(Boolean).slice(0, 3);
    if (!looks.length) { res.innerHTML = '<p class="hint">The stylist’s picks didn’t match your pieces this time. Try again.</p>'; return; }
    d._looks = looks;
    const tip = plainText(r.tip, 160);
    res.innerHTML = `${tip ? `<p class="stip">${I.spark} ${esc(tip)}</p>` : ''}<div class="looks">${looks.map((l, i) => `<article class="look">
      ${collage(l.parts)}
      <div class="lk"><h4>${esc(l.name)}</h4>${l.why ? `<p>${esc(l.why)}</p>` : ''}
        <p class="lkn">${Object.values(l.parts).map(id => S.items.get(id)).filter(Boolean).map(it => esc(it.name) + (it.wish ? ' <i>(wishlist)</i>' : '')).join(' · ')}</p>
        <div class="lka"><button type="button" class="btn coral sm" data-look="${i}" data-do="today">${I.cal} Wear today</button><button type="button" class="btn soft sm" data-look="${i}" data-do="save">Save</button><button type="button" class="btn ghost sm" data-look="${i}" data-do="mix">${I.mix} Open in Mix</button></div>
      </div></article>`).join('')}</div>`;
    hydrate(res);
    res.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
  }
}
// Show these pieces in Mix (nothing locked, not editing a saved outfit).
function loadParts(parts) {
  mix.sel = {};
  for (const r of ROWS) { mix.sel[r.k] = parts[r.k] || null; if (parts[r.k]) mix.on[r.k] = true; }
  mix.lock = {}; mix.editing = null; mix.planFor = null; mix.started = true;
}

/* ================= outfits ================= */
const ol = { occ: 'all', fav: false, here: false };
// pieces of a look that aren't where you are (or that you don't own yet)
const awayParts = o => Object.values(o.parts || {}).map(id => S.items.get(id)).filter(it => it && (it.wish || !here(it)));
function renderOutfits() {
  const all = [...S.outfits.values()].sort((a, b) => (b.created || 0) - (a.created || 0));
  $('#outfit-count').textContent = all.length ? plural(all.length, 'look') : '';
  const oc = countBy(all, o => o.occasion || 'casual');
  const favN = all.filter(o => o.fav).length;
  const wearable = all.filter(o => !awayParts(o).length);
  if (place === 'all') ol.here = false;
  html($('#occ-chips'), all.length ? [chip('data-occ', 'all', 'All', all.length, ol.occ === 'all' && !ol.fav && !ol.here),
    place !== 'all' ? `<button type="button" class="chip" data-ohere aria-pressed="${ol.here}">${I[place === 'with' ? 'case' : 'home']} ${place === 'with' ? 'Wearable with me' : 'Wearable at home'} <small>${wearable.length}</small></button>` : '',
    favN ? `<button type="button" class="chip" data-ofav aria-pressed="${ol.fav}">${I.heart} Favorites <small>${favN}</small></button>` : '',
    ...OCC.filter(([k]) => oc[k]).map(([k, l]) => chip('data-occ', k, l, oc[k], ol.occ === k && !ol.fav))].join('') : '');
  const body = $('#outfit-body');
  if (!all.length) {
    html(body, `<div class="empty"><div class="hero-rack" style="width:min(100%,220px)">${collage({})}</div><h3>No outfits yet</h3><p>Swipe pieces together in Mix, then save the looks you like. They’ll live here.</p><div class="acts"><a class="btn coral" href="#mix">${I.mix} Start mixing</a></div></div>`);
    return;
  }
  let list = all;
  if (ol.here) list = wearable;
  else if (ol.fav) list = list.filter(o => o.fav); else if (ol.occ !== 'all') list = list.filter(o => (o.occasion || 'casual') === ol.occ);
  html(body, list.length ? `<div class="grid og">${list.map(o => ocard(o)).join('')}</div>`
    : `<div class="empty"><h3>Nothing to wear ${place === 'with' ? 'with what you packed' : 'from home'} yet</h3><p>Every saved look has a piece that’s somewhere else. Mix a new one from what’s ${place === 'with' ? 'with you' : 'at home'}.</p><div class="acts"><a class="btn coral" href="#mix">${I.mix} Mix one</a></div></div>`);
}
function openOutfit(id) {
  const o = S.outfits.get(id);
  if (!o) return;
  const pieces = Object.values(o.parts || {}).map(p => S.items.get(p)).filter(Boolean);
  const favBtn = f => `${f ? I.heartFill : I.heart} ${f ? 'Favorite' : 'Add to favorites'}`;
  const d = sheet(`${head(esc(o.name))}
    <div class="detail two">
      <div>${collage(o.parts)}</div>
      <div>
        <p class="lead"><span class="pill">${esc(occLabel(o.occasion))}</span> ${o.wears ? `Worn ${plural(o.wears, 'time')}` : 'Not worn yet'}${o.lastWorn ? ` · last ${esc(ago(o.lastWorn).toLowerCase())}` : ''}</p>
        <div class="minis">${pieces.map(card).join('')}</div>
        <div class="fld" style="margin-top:14px"><span>Plan it for</span>
          <div class="newsub"><input type="date" id="odate" aria-label="Date to plan this outfit"><button type="button" class="btn soft sm" data-a="plan">${I.cal} Plan</button></div></div>
        <div class="acts">
          ${wornOn(id, today()) ? `<button type="button" class="btn coral" disabled>${I.check} Worn today</button>` : `<button type="button" class="btn coral" data-a="wear">${I.check} Wore it today</button>`}
          <button type="button" class="btn soft" data-a="onme">${I.body} See it on me</button>
          <button type="button" class="btn soft" data-a="edit">${I.mix} Edit in Mix</button>
          <button type="button" class="btn soft" data-a="fav">${favBtn(o.fav)}</button>
          <button type="button" class="btn ghost danger" data-a="del">${I.trash} Delete</button>
        </div>
      </div>
    </div>`);
  $('#odate', d).value = addDays(today(), 1);
  d.addEventListener('click', e => {
    const ic = e.target.closest('[data-item]');
    if (ic) { d.close(); openItem(ic.dataset.item); return; }
    const a = e.target.closest('[data-a]')?.dataset.a;
    const cur = S.outfits.get(id);
    if (!a || !cur) return;
    if (a === 'wear') { d.close(); wearOutfit(id); }
    if (a === 'edit') { d.close(); editInMix(cur); }
    if (a === 'onme') { d.close(); viewOnMe(cur); }
    if (a === 'del') { d.close(); deleteOutfit(id); }
    if (a === 'fav') { const n = clone(cur); n.fav = !n.fav; save('outfits', n); render(); e.target.closest('[data-a]').innerHTML = favBtn(n.fav); }
    if (a === 'plan') {
      const k = $('#odate', d).value;
      if (!DATE_RE.test(k)) return toast('Pick a date first.');
      d.close();
      undoable(`Planned for ${fmtDay(k)}`, () => save('plan', { id: k, outfitId: id, worn: false }));
    }
  });
}
const wornOn = (id, date) => { const p = S.plan.get(date); return !!(p && p.worn && p.outfitId === id); };
function wearOutfit(id, date = today()) {
  const o = S.outfits.get(id);
  if (!o) return;
  if (wornOn(id, date)) return toast(`${o.name} is already logged for ${date === today() ? 'today' : fmtDay(date)}`);
  undoable(`Logged ${o.name} for ${date === today() ? 'today' : fmtDay(date)}`, () => {
    const n = clone(o); n.wears = (n.wears || 0) + 1; n.lastWorn = later(n.lastWorn, date); save('outfits', n);
    for (const pid of new Set(Object.values(o.parts || {}))) {
      const it = S.items.get(pid);
      if (!it) continue;
      const m = clone(it); m.wears = (m.wears || 0) + 1; m.lastWorn = later(m.lastWorn, date); save('items', m);
    }
    save('plan', { id: date, outfitId: id, worn: true });
  });
}
function deleteOutfit(id) {
  const o = S.outfits.get(id);
  undoable(`Deleted ${o.name}`, () => {
    remove('outfits', id);
    for (const p of [...S.plan.values()]) if (p.outfitId === id) remove('plan', p.id);
  });
}

/* ================= plan ================= */
let wk = 0;
function renderPlan() {
  const start = addDays(today(), wk * 7);
  const days = [...Array(7)].map((_, i) => addDays(start, i));
  const md = { month: 'short', day: 'numeric' };
  $('#plan-range').textContent = `${fmtDay(days[0], md)} – ${fmtDay(days[6], md)}`;
  $('#wk-today').textContent = wk === 0 ? 'Next 7 days' : 'Back to today';
  const t = today();
  html($('#week'), days.map(k => {
    const e = S.plan.get(k);
    const o = e && S.outfits.get(e.outfitId);
    const past = k < t;
    return `<li class="day${k === t ? ' today' : ''}${past ? ' past' : ''}"><button type="button" data-day="${k}">
      <span class="dd"><b>${parseKey(k).getDate()}</b><small>${k === t ? 'Today' : esc(fmtDay(k, { weekday: 'short' }))}</small></span>
      <span class="dpic">${o ? collage(o.parts) : `<span class="plus">${I.plus}</span>`}</span>
      <span class="dtx"><span class="nm">${o ? esc(o.name) : k === t ? 'What are you wearing today?' : past ? 'Nothing logged' : 'Plan an outfit'}</span>
      <span class="sub">${o ? (e.worn ? `<span class="worn">${I.check} Worn</span>` : `<span class="pill">${esc(occLabel(o.occasion))}</span>`) : ''}</span></span>
    </button></li>`;
  }).join(''));
}
function openDay(k) {
  const e = S.plan.get(k);
  const o = e && S.outfits.get(e.outfitId);
  const outfits = [...S.outfits.values()].sort((a, b) => (b.created || 0) - (a.created || 0));
  const d = sheet(`${head(esc(fmtDay(k, { weekday: 'long', month: 'long', day: 'numeric' })))}
    ${o ? `<div class="detail two"><div>${collage(o.parts)}</div><div>
      <p class="nm" style="font-size:20px">${esc(o.name)}</p>
      <p class="lead">${e.worn ? `<span class="worn">${I.check} Worn</span>` : k <= today() ? 'Planned. Did you wear it?' : 'Planned.'}</p>
      <div class="acts">${!e.worn && k <= today() ? `<button type="button" class="btn coral" data-a="worn">${I.check} Mark as worn</button>` : ''}
      <button type="button" class="btn soft" data-a="open">Open outfit</button><button type="button" class="btn ghost" data-a="clear">Remove from plan</button></div>
    </div></div><h4 class="sec-t">Or pick another</h4>` : ''}
    <div class="acts" style="margin-top:0">${outfits.length ? `<button type="button" class="btn coral" data-a="surprise">${I.spark} Surprise me</button>` : ''}<button type="button" class="btn soft" data-a="newmix">${I.mix} Mix a new one</button></div>
    ${outfits.length ? `<h4 class="sec-t">Your outfits</h4><div class="grid og">${outfits.map(x => ocard(x, 'data-pick')).join('')}</div>` : '<p class="hint" style="margin-top:12px">Save an outfit in Mix and it will show up here.</p>'}`);
  d.addEventListener('click', ev => {
    const pk = ev.target.closest('[data-pick]');
    if (pk) { d.close(); undoable(`Planned for ${fmtDay(k)}`, () => save('plan', { id: k, outfitId: pk.dataset.pick, worn: false })); return; }
    const a = ev.target.closest('[data-a]')?.dataset.a;
    if (!a) return;
    d.close();
    if (a === 'worn') wearOutfit(e.outfitId, k);
    if (a === 'open') openOutfit(e.outfitId);
    if (a === 'clear') undoable('Removed from plan', () => remove('plan', k));
    if (a === 'newmix') { mix.planFor = k; mix.editing = null; go('mix'); }
    if (a === 'surprise') {
      const near = new Set([...S.plan.values()].filter(p => Math.abs(daysSince(p.id)) < 5 && p.id !== k).map(p => p.outfitId));
      const pool = outfits.filter(x => !near.has(x.id)).sort((a1, b1) => (a1.lastWorn || '').localeCompare(b1.lastWorn || ''));
      const choices = (pool.length ? pool : outfits).slice(0, 3);
      const pick = choices[Math.floor(Math.random() * choices.length)];
      undoable(`Planned ${pick.name} for ${fmtDay(k)}`, () => save('plan', { id: k, outfitId: pick.id, worn: false }));
    }
  });
}

/* ================= insights ================= */
function renderInsights() {
  const items = owned();
  const box = $('#ins');
  if (!items.length) { html(box, `<div class="empty"><h3>Nothing to count yet</h3><p>Once your closet has a few pieces, you’ll see what you own, your colors, and what you actually wear.</p><div class="acts"><a class="btn coral" href="#closet">Go to closet</a></div></div>`); return; }
  const outfits = [...S.outfits.values()];
  const never = items.filter(i => !i.wears);
  const counts = countBy(items, i => i.cat);
  const max = Math.max(...Object.values(counts));
  const colorCounts = {};
  for (const it of items) { const n = colorName(it.color); (colorCounts[n] = colorCounts[n] || { n: 0, hex: COLORS.find(c => c[0] === n)[1] }).n++; }
  const cols = Object.entries(colorCounts).sort((a, b) => hueKey(a[1].hex) - hueKey(b[1].hex));
  const topCols = Object.entries(colorCounts).sort((a, b) => b[1].n - a[1].n).slice(0, 6);
  const most = items.filter(i => i.wears).sort((a, b) => b.wears - a.wears).slice(0, 5);
  const waiting = items.filter(i => !i.lastWorn || daysSince(i.lastWorn) > 45).sort((a, b) => (a.lastWorn || '').localeCompare(b.lastWorn || '')).slice(0, 6);
  const priced = items.filter(i => i.price != null && i.price > 0).map(i => ({ it: i, cpw: i.price / Math.max(1, i.wears || 0) })).sort((a, b) => a.cpw - b.cpw);
  const irow = (it, right) => `<button type="button" class="irow" data-item="${esc(it.id)}"><span class="pic">${pic(it)}</span><span><span class="nm">${esc(it.name)}</span><span class="sub">${esc(catOf(it.cat).label)}${subLabel(it) ? ' › ' + esc(subLabel(it)) : ''}</span></span>${right}</button>`;
  html(box, `
    <div class="kpis">
      <div class="kpi"><b>${items.length}</b><span>pieces</span></div>
      <div class="kpi"><b>${outfits.length}</b><span>saved outfits</span></div>
      <div class="kpi"><b>${items.length - never.length}</b><span>pieces worn so far</span></div>
      <div class="kpi"><b>${never.length}</b><span>never worn</span></div>
    </div>
    <section class="ins-sec"><h3>By section</h3><p>Tap a section to open it.</p>
      <div class="bars">${CATS.map(c => `<button type="button" class="bar" data-cat="${c.k}" style="background:none;border:0;padding:4px 0;text-align:left;color:inherit"><span>${c.label}</span><i style="width:${((counts[c.k] || 0) / max) * 100}%"></i><b>${counts[c.k] || 0}</b></button>`).join('')}</div>
    </section>
    <section class="ins-sec"><h3>Your colors</h3><p>Every piece, sorted from neutrals to brights.</p>
      <div class="cstrip">${cols.map(([n, v]) => `<span style="--n:${v.n};--c:${v.hex}" title="${n}: ${v.n}"></span>`).join('')}</div>
      <div class="clabels">${topCols.map(([n, v]) => `<span><i class="dot" style="--c:${v.hex}"></i>${n} ${v.n}</span>`).join('')}</div>
    </section>
    <div class="ins-cols">
      <section class="ins-sec"><h3>Most worn</h3><p>Your real favorites.</p>
        <div class="rows">${most.length ? most.map(it => irow(it, `<span class="big">${it.wears}×</span>`)).join('') : '<p class="hint">Tap “Wore it today” on a piece or outfit and it starts counting.</p>'}</div></section>
      <section class="ins-sec"><h3>Waiting to be worn</h3><p>Not worn in six weeks, or never. Tap one to style it.</p>
        <div class="rows">${waiting.length ? waiting.map(it => irow(it, `<span class="small">${it.lastWorn ? esc(ago(it.lastWorn)) : 'Never'}</span>`)).join('') : '<p class="hint">Everything has been out recently. Nice.</p>'}</div></section>
    </div>
    ${priced.length ? `<section class="ins-sec"><h3>Cost per wear</h3><p>Price divided by times worn. Lower is better value.</p>
      <div class="rows">${priced.slice(0, 5).map(({ it, cpw }) => irow(it, `<span class="big">${money(cpw)}</span>`)).join('')}</div></section>` : ''}`);
}

/* ================= font styles ================= */
const GF = 'https://fonts.googleapis.com/css2?display=swap&family=';
const TYPES = [
  ['editorial', 'Magazine', '"Instrument Serif", serif', GF + 'DM+Sans:ital,opsz,wght@0,9..40,400..800;1,9..40,400..800&family=Instrument+Serif:ital@0;1'],
  ['soft', 'Soft serif', '"Fraunces", serif', GF + 'Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,400..900,0..100,0..1;1,9..144,400..900,0..100,0..1&family=Nunito:wght@400..800'],
  ['bubbly', 'Bubbly', '"Unbounded", sans-serif', GF + 'Figtree:wght@400..800&family=Unbounded:wght@400..800'],
  ['scrapbook', 'Scrapbook', '"Shrikhand", serif', GF + 'Caveat:wght@500;700&family=Karla:wght@400;500;700;800&family=Shrikhand'],
];
function loadType(k) {
  const t = TYPES.find(x => x[0] === k);
  if (!t || k === 'editorial' || document.querySelector(`link[data-type="${k}"]`)) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = t[3]; l.dataset.type = k;
  document.head.append(l);
}
function applyType(k) {
  if (!TYPES.some(t => t[0] === k)) k = 'editorial';
  loadType(k);
  if (k === 'editorial') delete document.documentElement.dataset.type; else document.documentElement.dataset.type = k;
  ls.set('type', k);
  if (booted && view === 'mix' && mix.mode === 'me') setTimeout(drawFigure, 300);
}
applyType(ls.get('type', 'editorial'));

/* ================= starter shoes, samples, backup ================= */
async function loadStarter() {
  try {
    const r = await fetch(asset('mine/starter.json'), { cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    return j && Array.isArray(j.items) ? j : null;
  } catch (e) { return null; }
}
// From the closet card: the pieces it shows. From Settings (all = true): everything not added yet.
async function addStarter(btn, all = false) {
  if (!(await ready())) return;
  const list = all ? pendingStarter() : shownStarter();
  if (!list.length) return;
  if (btn) { btn.disabled = true; btn.textContent = 'Adding…'; }
  let i = 0;
  for (const s of list) {
    let img = null;
    if (store.photos) {
      try { const b = await (await fetch(asset('mine/' + s.file))).blob(); img = await store.putImage(b); } catch (e) { console.error(e); }
    }
    save('items', Object.assign(baseItem(), cleanItem(s), { id: s.id, img, cut: !!img, created: Date.now() + i++ }, place === 'with' ? { withMe: true } : {}));
  }
  const cats = [...new Set(list.map(s => s.cat))];
  const [w, ws] = starterWord(list);
  showInCloset(cats.length === 1 ? cats[0] : 'all', list.map(s => s.id));
  toast(`Added ${plural(list.length, w, ws)}${cats.length === 1 ? ' to ' + catOf(cats[0]).label : ''}`);
}

function sampleData() {
  const t = today();
  const it = (id, name, cat, sub, color, extra = {}) => Object.assign(baseItem(), { id: 'smp-' + id, name, cat, sub, color, sample: true, created: Date.now() - 1000 * (60 - id.length) }, extra);
  const items = [
    it('tee', 'White tee', 'top', 'tee', '#f7f7f4', { seasons: ['spring', 'summer'], wears: 9, lastWorn: addDays(t, -3) }),
    it('breton', 'Breton striped top', 'top', 'longsleeve', '#f7f7f4', { pattern: 'stripes', color2: '#1f2c4c', wears: 5, lastWorn: addDays(t, -1) }),
    it('knit', 'Black ribbed sweater', 'top', 'knit', '#1d1d1f', { seasons: ['fall', 'winter'], wears: 7, lastWorn: addDays(t, -6) }),
    it('oxford', 'Blue oxford shirt', 'top', 'shirt', '#a8c8ec', { wears: 3, lastWorn: addDays(t, -12) }),
    it('cami', 'Pink satin cami', 'top', 'tank', '#f3a5b7', { seasons: ['summer'] }),
    it('jeans', 'High-waist jeans', 'bottom', 'jeans', '#4d6a8c', { wears: 14, lastWorn: addDays(t, -1), fav: true }),
    it('trousers', 'Black tailored trousers', 'bottom', 'trousers', '#1d1d1f', { wears: 6, lastWorn: addDays(t, -8) }),
    it('skirt', 'Camel midi skirt', 'bottom', 'skirt', '#c09564', { seasons: ['spring', 'fall'], wears: 2, lastWorn: addDays(t, -50) }),
    it('shorts', 'Denim shorts', 'bottom', 'shorts', '#7d9cc0', { seasons: ['summer'] }),
    it('slip', 'Green slip dress', 'dress', 'midi', '#3d7a4c', { wears: 2, lastWorn: addDays(t, -20), fav: true }),
    it('dot', 'Navy polka dot dress', 'dress', 'mini', '#1f2c4c', { pattern: 'dots', color2: '#f7f7f4', seasons: ['spring', 'summer'] }),
    it('denimjkt', 'Denim jacket', 'outer', 'jacket', '#4d6a8c', { seasons: ['spring', 'fall'], wears: 4, lastWorn: addDays(t, -15) }),
    it('trench', 'Camel trench coat', 'outer', 'coat', '#c09564', { seasons: ['spring', 'fall'], wears: 8, lastWorn: addDays(t, -4) }),
    it('blazer', 'Black blazer', 'outer', 'blazer', '#2b2b2e', { wears: 5, lastWorn: addDays(t, -8) }),
    it('sneak', 'White leather sneakers', 'shoes', 'sneakers', '#f7f7f4', { wears: 16, lastWorn: addDays(t, -1), fav: true }),
    it('ankle', 'Brown ankle boots', 'shoes', 'ankle', '#6e4b33', { seasons: ['fall', 'winter'], wears: 6, lastWorn: addDays(t, -6) }),
    it('heels', 'Red heels', 'shoes', 'heels', '#d23a2b', { wears: 1, lastWorn: addDays(t, -20) }),
    it('tote', 'Tan tote', 'bag', 'tote', '#c09564', { wears: 10, lastWorn: addDays(t, -1) }),
    it('cross', 'Black crossbody', 'bag', 'crossbody', '#1d1d1f', { wears: 7, lastWorn: addDays(t, -8) }),
    it('necklace', 'Gold pendant necklace', 'jewel', 'necklace', '#cfa940', { wears: 3, lastWorn: addDays(t, -20) }),
    it('sunnies', 'Tortoise sunglasses', 'acc', 'sunglasses', '#6e4b33', { seasons: ['spring', 'summer'], wears: 4, lastWorn: addDays(t, -1) }),
    it('scarf', 'Plaid wool scarf', 'acc', 'scarf', '#76202c', { pattern: 'checks', color2: '#1f2c4c', seasons: ['fall', 'winter'] }),
  ];
  const o = (id, name, occasion, parts, extra = {}) => Object.assign({ id: 'smp-' + id, name, occasion, sample: true, fav: false, wears: 0, lastWorn: null, created: Date.now() - id.length * 1000, parts: Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, 'smp-' + v])) }, extra);
  const outfits = [
    o('o1', 'Weekend errands', 'casual', { top: 'breton', bottom: 'jeans', shoes: 'sneak', bag: 'tote', acc: 'sunnies' }, { wears: 4, lastWorn: addDays(t, -1), fav: true }),
    o('o2', 'Office classic', 'work', { outer: 'blazer', top: 'oxford', bottom: 'trousers', shoes: 'ankle', bag: 'cross' }, { wears: 3, lastWorn: addDays(t, -8) }),
    o('o3', 'Dinner date', 'date', { top: 'slip', shoes: 'heels', bag: 'cross', jewel: 'necklace' }, { wears: 1, lastWorn: addDays(t, -20) }),
    o('o4', 'Autumn walk', 'casual', { outer: 'trench', top: 'knit', bottom: 'skirt', shoes: 'ankle', acc: 'scarf' }),
  ];
  const plan = [{ id: addDays(t, -1), outfitId: 'smp-o1', worn: true }, { id: addDays(t, 1), outfitId: 'smp-o2', worn: false }, { id: addDays(t, 3), outfitId: 'smp-o3', worn: false }];
  return { items, outfits, plan };
}
async function addSamples() {
  if (!(await ready())) return;
  const d = sampleData();
  for (const x of d.items) if (!S.items.has(x.id)) save('items', x);
  for (const x of d.outfits) if (!S.outfits.has(x.id)) save('outfits', x);
  for (const x of d.plan) if (!S.plan.has(x.id)) save('plan', x);
  render();
  toast('Sample closet added. Remove it any time in Settings.');
}
function removeSamples() {
  undoable('Removed the sample pieces', () => {
    const outs = [...S.outfits.values()].filter(o => o.sample).map(o => o.id);
    for (const p of [...S.plan.values()]) if (outs.includes(p.outfitId)) remove('plan', p.id);
    for (const id of outs) remove('outfits', id);
    for (const it of [...S.items.values()]) if (it.sample) remove('items', it.id);
  });
}

const ID_RE = /^[A-Za-z0-9_~:@+-][A-Za-z0-9_.~:@+-]{0,63}$/;
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
// Jewelry used to be a sub-section of Accessories. Which jewelry section a piece like that belongs in now.
const jewelSub = name => ([['earring', 'earrings'], ['neck|pendant|chain|choker', 'necklace'], ['bracelet|bangle|cuff', 'bracelet'], ['watch', 'watch'], ['\\bring', 'ring']]
  .find(([re]) => new RegExp(re, 'i').test(name || '')) || [, ''])[1];
const oldJewel = r => r && r.cat === 'acc' && r.sub === 'jewelry';
function cleanItem(r) {
  if (!r || typeof r !== 'object') return null;
  if (oldJewel(r)) r = { ...r, cat: 'jewel', sub: jewelSub(r.name) };
  const cat = CAT[r.cat] ? r.cat : 'top';
  const sub = typeof r.sub === 'string' && (r.sub[0] === '~' || catOf(cat).subs.some(s => s[0] === r.sub)) ? r.sub.slice(0, 31) : '';
  const num = v => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null);
  return {
    id: ID_RE.test(r.id || '') ? r.id : uid('i'),
    name: str(r.name, 60) || 'Untitled piece', cat, sub, color: safeHex(r.color), color2: HEX.test(r.color2 || '') ? r.color2 : undefined,
    pattern: PATTERNS.some(p => p[0] === r.pattern) ? r.pattern : 'solid',
    seasons: Array.isArray(r.seasons) ? r.seasons.filter(s => SEASONS.some(x => x[0] === s)) : [],
    brand: str(r.brand, 40), price: num(r.price), notes: str(r.notes, 400), fav: !!r.fav,
    img: null, cut: !!r.cut, wears: Math.floor(num(r.wears) || 0), lastWorn: DATE_RE.test(r.lastWorn || '') ? r.lastWorn : null,
    created: num(r.created) || Date.now(), ...(r.sample ? { sample: true } : {}), ...(r.wish ? { wish: true } : r.withMe ? { withMe: true } : {}), ...(r.laundry && !r.wish ? { laundry: true } : {}),
  };
}
function cleanOutfit(r, items) {
  if (!r || typeof r !== 'object' || !r.parts || typeof r.parts !== 'object') return null;
  if (items && r.parts.acc && !r.parts.jewel && items.get(r.parts.acc)?.cat === 'jewel') r = { ...r, parts: { ...r.parts, jewel: r.parts.acc, acc: undefined } };
  const parts = {};
  for (const k of Object.keys(ROW)) if (typeof r.parts[k] === 'string' && ID_RE.test(r.parts[k])) parts[k] = r.parts[k];
  return {
    id: ID_RE.test(r.id || '') ? r.id : uid('o'), name: str(r.name, 60) || 'Outfit', parts,
    occasion: OCC.some(o => o[0] === r.occasion) ? r.occasion : 'casual', fav: !!r.fav,
    wears: Math.floor(typeof r.wears === 'number' && r.wears > 0 ? r.wears : 0), lastWorn: DATE_RE.test(r.lastWorn || '') ? r.lastWorn : null,
    created: typeof r.created === 'number' ? r.created : Date.now(), ...(r.sample ? { sample: true } : {}),
  };
}
const blobToDataURL = b => new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); });
function dataURLToBlob(u) {
  const m = /^data:(image\/(?:png|jpeg|webp|gif));base64,(.+)$/.exec(u || '');
  if (!m) return null;
  const bin = atob(m[2]);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: m[1] });
}
async function exportBackup(btn) {
  const label = btn.innerHTML;
  btn.disabled = true; btn.textContent = 'Preparing…';
  try {
    const images = {};
    for (const it of S.items.values()) {
      if (!it.img || images[it.img]) continue;
      try { const u = await store.url(it.img); if (u) images[it.img] = await blobToDataURL(await (await fetch(u)).blob()); } catch (e) { console.error(e); }
    }
    const data = { app: 'srotos-outfitter', version: 1, exported: new Date().toISOString(), items: [...S.items.values()], outfits: [...S.outfits.values()], plan: [...S.plan.values()], prefs: [...S.prefs.values()], images };
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const name = `outfitter-backup-${today()}.json`;
    await saveFile(name, blob, store.downloads ? 'Backup saved' : 'Backup downloaded');
  } finally { btn.disabled = false; btn.innerHTML = label; }
}
async function importBackup(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch (e) { data = null; }
  if (!data || !Array.isArray(data.items)) return toast('That file isn’t a backup from this app.');
  if (!(await ready())) return;
  toast('Importing…');
  const refs = {};
  for (const [ref, url] of Object.entries(data.images || {})) {
    const b = dataURLToBlob(url);
    if (!b || !store.photos) continue;
    try { refs[ref] = await store.putImage(b); } catch (e) { console.error(e); }
  }
  let n = 0, m = 0;
  for (const raw of data.items) {
    const it = cleanItem(raw);
    if (!it) continue;
    it.img = (raw.img && refs[raw.img]) || null;
    if (!it.img) it.cut = false;
    save('items', it); n++;
  }
  for (const raw of data.outfits || []) { const o = cleanOutfit(raw, S.items); if (o) { save('outfits', o); m++; } }
  for (const p of data.plan || []) if (p && DATE_RE.test(p.id || '') && ID_RE.test(p.outfitId || '')) save('plan', { id: p.id, outfitId: p.outfitId, worn: !!p.worn });
  const body = (data.prefs || []).find(p => p && p.id === 'body');
  if (body && Object.keys(Body.clean(body.m)).length) save('prefs', { id: 'body', m: Body.clean(body.m), updated: Date.now() });
  render();
  toast(`Imported ${plural(n, 'piece')} and ${plural(m, 'outfit')}`);
}
async function wipeAll() {
  const ok = await ask('Delete everything?', `This removes every piece, photo, outfit, plan and your measurements from this closet${synced() ? ', on every device that syncs' : ''}, and it can’t be undone. Export a backup first if you might want it back.`, 'Delete everything', true);
  if (!ok) return;
  const imgs = [...S.items.values()].map(i => i.img).filter(Boolean);
  for (const k of Store.KINDS) for (const id of [...S[k].keys()]) remove(k, id);
  render();
  await chain;
  for (const r of imgs) await store.delImage(r);
  toast('Your closet is empty');
}
function openSettings() {
  const where = store.kind === 'cloud'
    ? ['Saved to your account', 'Private to you. Open this page on your phone or laptop and your closet is there.']
    : store.kind === 'local'
      ? ['Saved in this browser', 'It stays on this device. Export a backup to move it or keep it safe.']
      : ['Not being saved', 'This browser is blocking storage, so export a backup before you close the page.'];
  const hasSample = [...S.items.values()].some(i => i.sample);
  const starterLeft = pendingStarter();
  const locked = window.outfitterLock;
  const d = sheet(`${head('Settings &amp; backup')}
    ${store.sync ? syncBoxHTML() : `<div class="storebox"><b>${where[0]}</b><span class="small">${where[1]}</span></div>`}
    ${locked ? `<div class="storebox lockbox"><b>${I.lock} Password-locked</b><span class="small">${locked.remembered ? 'This phone stays unlocked.' : 'Asks for the password each visit.'} On a friend’s phone, lock and erase when you’re done.</span>
      <div class="acts"><button type="button" class="btn soft" data-a="lock">Lock now</button><button type="button" class="btn ghost danger" data-a="lockwipe">Lock &amp; erase from this phone</button></div></div>` : ''}
    <fieldset class="fld typepick"><legend>Font style</legend>
      <div class="chips wrap">${TYPES.map(([k, lab, fam]) => `<label class="chip typechip"><input type="radio" name="type" value="${k}"${(ls.get('type', 'editorial') === k) ? ' checked' : ''}><b style="font-family:${fam}">Aa</b> ${lab}</label>`).join('')}</div>
    </fieldset>
    <div class="list">
      <button type="button" class="btn soft" data-a="body">${I.body} My body &amp; figure</button>
      <button type="button" class="btn soft" data-a="help">${I.spark} How it works</button>
      <button type="button" class="btn soft" data-a="export">${I.down} Export a backup</button>
      <label class="btn soft">${I.up} Import a backup<input type="file" class="vh" accept=".json,application/json" id="imp"></label>
      ${starterLeft.length ? `<button type="button" class="btn soft" data-a="starter">${I.plus} Add the ${plural(starterLeft.length, ...starterWord(starterLeft))}${starterLeft.every(s => s.cat === 'shoes') ? ' of shoes' : ''} you sent</button>` : ''}
      ${hasSample ? `<button type="button" class="btn soft" data-a="rmsample">${I.trash} Remove the sample pieces</button>` : `<button type="button" class="btn soft" data-a="sample">${I.spark} Add a sample closet to play with</button>`}
      <button type="button" class="btn ghost danger" data-a="wipe">${I.trash} Delete everything</button>
    </div>
    <p class="small" style="margin-top:16px">Photos are shrunk and cut out right on your device before they’re saved.</p>`);
  $('#imp', d).addEventListener('change', e => { const f = e.target.files[0]; if (f) { d.close(); importBackup(f); } });
  for (const t of TYPES) loadType(t[0]); // so each choice shows in its own letters
  d.addEventListener('change', e => { if (e.target.name === 'type') applyType(e.target.value); });
  d.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const a = b.dataset.a;
    if (a === 'export') exportBackup(b);
    if (a === 'help') { d.close(); openHelp(); }
    if (a === 'body') { d.close(); openBody(); }
    if (a === 'starter') { d.close(); addStarter(null, true); }
    if (a === 'sample') { d.close(); addSamples(); }
    if (a === 'rmsample') { d.close(); removeSamples(); }
    if (a === 'wipe') { d.close(); wipeAll(); }
    if (a === 'lock') { d.close(); lockPhone(false); }
    if (a === 'lockwipe') { d.close(); lockPhone(true); }
    if (['setup', 'syncnow', 'syncoff', 'restart'].includes(a)) { if (a !== 'syncnow') d.close(); syncAction(a); }
  });
}
// Locked site only: forget the password here, and optionally the closet this browser keeps.
async function lockPhone(erase) {
  if (erase) {
    const ok = await ask('Lock and erase?', synced()
      ? 'This removes the closet, photos and settings saved in this browser, then locks the page. Your synced closet stays safe and comes back when you unlock again.'
      : 'This removes the closet, photos and settings saved in this browser, then locks the page. Pieces you added only on this phone are gone unless you exported a backup.', 'Lock & erase', true);
    if (!ok) return;
    await chain;
    try { store.close?.(); } catch (e) { /* already closed */ }
    await new Promise(r => { const q = indexedDB.deleteDatabase('srotos-outfitter'); q.onsuccess = q.onerror = q.onblocked = r; });
    try { for (const k of Object.keys(localStorage)) if (k.startsWith('outfitter.')) localStorage.removeItem(k); } catch (e) { /* storage off */ }
  }
  window.outfitterLock.lock();
}

function openHelp() {
  const steps = [
    [I.camera, 'Add your clothes', 'Photograph each piece on a plain background, like a bed sheet, floor or wall, and the background comes off by itself. Pick several photos at once to add a batch. No photo? We’ll draw it in its color.'],
    [I.plus, 'Sort them', 'Every piece goes in a section, like Shoes, and a sub-section, like Knee-high boots. Make your own sub-sections with “New”. Search by color, brand or season.'],
    [I.mix, 'Mix outfits', 'Swipe each row on the blue mat. Tap the lock to keep a piece, then Shuffle the rest for ideas. Turn rows like Bag or Extra on and off above the mat. Save the looks you like.'],
    [I.case, 'With me or at home', 'Traveling? Tap Pack on the closet page and pick what’s in your suitcase. The switch at the top shows what’s with you, and Mix only uses those pieces. Switch to Everything any time.'],
    [I.cal, 'Plan and log', 'Put outfits on days in Plan. Tap “I wore it” on the closet page, and Insights shows what you wear most and what’s waiting.'],
    [I.down, 'Keep it safe', store.kind === 'cloud' ? 'Your closet is saved to your account, so it’s on your phone and laptop. Export a backup any time from Settings.'
      : synced() ? 'Your closet syncs between every device that opens this page with the password. Export a backup any time from Settings.'
      : store.sync ? 'Your closet is saved in this browser. Turn on sync in Settings to share it between your phone and laptop, or export a backup to keep it safe.'
      : 'Your closet is saved in this browser. Export a backup from Settings to keep it safe or move it.'],
  ];
  const d = sheet(`${head('How it works')}
    <ol class="steps">${steps.map(([ic, t, p]) => `<li><span>${ic}</span><div><h4>${t}</h4><p>${p}</p></div></li>`).join('')}</ol>
    <div class="acts"><button type="button" class="btn coral" data-close>Got it</button></div>`);
  return d;
}

/* ================= wiring ================= */
function wire() {
  addEventListener('hashchange', route);
  $('#settings-btn').addEventListener('click', openSettings);

  $('#v-closet').addEventListener('click', e => {
    const t = e.target;
    const kl = t.closest('[data-kcat]');
    if (kl) { cl.cat = kl.dataset.kcat; cl.sub = kl.dataset.ksub; cl.fav = false; cl.wish = false; cl.wash = false; renderCloset(); $('#main').scrollTop = 0; return; }
    const c = t.closest('[data-cat]');
    if (c) { cl.cat = c.dataset.cat; cl.sub = 'all'; cl.fav = false; cl.wish = false; cl.wash = false; renderCloset(); if (c.classList.contains('shelf-h')) $('#main').scrollTop = 0; return; }
    const pl = t.closest('[data-place]');
    if (pl) { cl.wish = false; setPlace(pl.dataset.place); renderCloset(); return; }
    if (t.closest('[data-fav]')) { cl.fav = !cl.fav; cl.wish = false; cl.wash = false; renderCloset(); return; }
    if (t.closest('[data-wash]')) { cl.wash = !cl.wash; cl.fav = false; cl.wish = false; $('#main').scrollTop = 0; renderCloset(); return; }
    if (t.closest('[data-wish]')) { cl.wish = !cl.wish; cl.fav = false; cl.wash = false; $('#main').scrollTop = 0; renderCloset(); return; }
    const uf = t.closest('[data-unf]')?.dataset.unf;
    if (uf) {
      if (uf === 'all') cl.f = { colors: [], seasons: [], unworn: false };
      else { const [k, v] = uf.split(':'); if (k === 'unworn') cl.f.unworn = false; else cl.f[k] = cl.f[k].filter(x => x !== v); }
      renderCloset(); return;
    }
    const sc = t.closest('[data-subchip]');
    if (sc) { cl.sub = sc.dataset.subchip; renderCloset(); return; }
    const it = t.closest('[data-item]');
    if (it) { openItem(it.dataset.item); return; }
    const add = t.closest('[data-add]');
    if (add) { openItemForm(null, { cat: add.dataset.add, sub: add.dataset.sub || '', wish: add.hasAttribute('data-wishadd') || cl.wish }); return; }
    const td = t.closest('[data-today]')?.dataset.today;
    if (td) {
      const k = today(), p = S.plan.get(k);
      if (td === 'wear' && p) wearOutfit(p.outfitId, k);
      else if (td === 'mix') { mix.planFor = k; mix.editing = null; go('mix'); }
      else if (td === 'style') openStylist();
      else openDay(k);
      return;
    }
    const act = t.closest('[data-act]')?.dataset.act;
    if (act === 'starter-add') addStarter(t.closest('button'));
    if (act === 'starter-hide') { ls.set('starterHiddenIds', [...starterHidden(), ...shownStarter().map(s => s.id)]); renderCloset(); toast('You can add them later from Settings'); }
    if (act === 'sample') addSamples();
    if (act === 'help') openHelp();
    if (act === 'pack') openPack();
    if (act === 'allclean') { const ids = owned().filter(i => i.laundry).map(i => i.id); cl.wash = false; setWash(ids, false, `${plural(ids.length, 'piece')} back from the wash`); }
  });
  $('#pack-btn').addEventListener('click', openPack);
  $('#add-btn').addEventListener('click', () => openItemForm(null, { cat: cl.cat !== 'all' ? cl.cat : 'top', sub: cl.cat !== 'all' && cl.sub !== 'all' && cl.sub !== '-' ? cl.sub : '', wish: view === 'closet' && cl.wish }));
  $('#filter-btn').addEventListener('click', openFilters);
  const setQ = v => { $('#q').value = v; cl.q = v.trim().toLowerCase(); $('#qx').hidden = !v; renderCloset(); };
  $('#q').addEventListener('input', e => setQ(e.target.value));
  $('#q').addEventListener('keydown', e => { if (e.key === 'Escape' && e.target.value) { e.preventDefault(); setQ(''); } });
  $('#qx').addEventListener('click', () => { setQ(''); $('#q').focus(); });
  $('#sort').value = cl.sort;
  $('#sort').addEventListener('change', e => { cl.sort = e.target.value; ls.set('sort', cl.sort); renderCloset(); });

  $('#v-mix').addEventListener('click', e => {
    const t = e.target;
    const rc = t.closest('[data-row]:not(.mrow)');
    if (rc) {
      const k = rc.dataset.row;
      const on = { ...mix.on, [k]: !mix.on[k] };
      if (!Object.values(on).some(Boolean)) return toast('Keep at least one row.');
      mix.on = on; ls.set('rows', on); renderMix(); return;
    }
    if (t.closest('[data-ctx]')) { mix.editing = null; mix.planFor = null; renderMix(); return; }
    if (t.closest('[data-act=pack]')) { openPack(); return; }
    const pl = t.closest('[data-place]');
    if (pl) { setPlace(pl.dataset.place); return; }
    if (t.closest('[data-tipok]')) { ls.set('mixTip', true); $('#mix-tip').hidden = true; return; }
    const mm = t.closest('[data-mode]');
    if (mm) { setMixMode(mm.dataset.mode); return; }
    if (t.closest('[data-fbody]')) { ls.set('bodyTip', true); openBody(); return; }
    const fp = t.closest('[data-fpic]');
    if (fp) { saveFigurePicture(fp); return; }
    const fr = t.closest('.frow');
    if (fr) {
      const k = fr.dataset.frow;
      if (t.closest('[data-flock]')) { mix.lock[k] = !mix.lock[k]; refreshOnMe(); return; }
      const fs = t.closest('[data-fstep]');
      if (fs) fstep(k, +fs.dataset.fstep);
      return;
    }
    const add = t.closest('[data-add]');
    if (add) { openItemForm(null, { cat: add.dataset.add }); return; }
    const row = t.closest('.mrow');
    if (!row) return;
    const lk = t.closest('[data-lock]');
    if (lk) {
      const k = lk.dataset.lock;
      mix.lock[k] = !mix.lock[k];
      row.classList.toggle('locked', mix.lock[k]);
      lk.setAttribute('aria-pressed', mix.lock[k]);
      lk.setAttribute('aria-label', `${mix.lock[k] ? 'Unlock' : 'Lock'} ${ROW[k].label.toLowerCase()}`);
      lk.innerHTML = mix.lock[k] ? I.lock : I.unlock;
      return;
    }
    const st = t.closest('[data-step]');
    if (st) { step(row, +st.dataset.step); return; }
    const sl = t.closest('.slide');
    if (sl && !sl.classList.contains('on') && !row.classList.contains('locked') && sl.dataset.id !== '__add') {
      mix.sel[row.dataset.row] = sl.dataset.id || null;
      scrollToSel(row, true);
      if (row.dataset.row === 'top') syncDress();
      updatePreview();
    }
  });
  $('#v-mix').addEventListener('change', e => { if (e.target.id === 'mix-place') setPlace(e.target.value); });
  $('#stage').addEventListener('keydown', e => {
    if (!e.target.classList.contains('track')) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); step(e.target.closest('.mrow'), e.key === 'ArrowLeft' ? -1 : 1); }
  });
  $('#shuffle').addEventListener('click', e => {
    const b = e.currentTarget;
    if (ROWS.filter(r => mix.on[r.k]).every(r => mix.lock[r.k])) return toast('Every row is locked. Unlock one to shuffle it.');
    b.classList.remove('spin'); void b.offsetWidth; b.classList.add('spin');
    shuffle(true);
  });
  $('#save-mix').addEventListener('click', openSaveMix);
  $('#style-me').addEventListener('click', () => openStylist());
  wide.addEventListener?.('change', updatePreview);

  $('#v-outfits').addEventListener('click', e => {
    const t = e.target;
    const oc = t.closest('[data-occ]');
    if (oc) { ol.occ = oc.dataset.occ; ol.fav = false; ol.here = false; renderOutfits(); return; }
    if (t.closest('[data-ofav]')) { ol.fav = !ol.fav; ol.here = false; renderOutfits(); return; }
    if (t.closest('[data-ohere]')) { ol.here = !ol.here; ol.fav = false; ol.occ = 'all'; renderOutfits(); return; }
    const o = t.closest('[data-outfit]');
    if (o) openOutfit(o.dataset.outfit);
  });
  $('#v-plan').addEventListener('click', e => {
    const t = e.target;
    if (t.closest('#wk-prev')) { wk--; renderPlan(); }
    else if (t.closest('#wk-next')) { wk++; renderPlan(); }
    else if (t.closest('#wk-today')) { wk = 0; renderPlan(); }
    else { const dy = t.closest('[data-day]'); if (dy) openDay(dy.dataset.day); }
  });
  $('#v-insights').addEventListener('click', e => {
    const c = e.target.closest('[data-cat]');
    if (c) { cl.cat = c.dataset.cat; cl.sub = 'all'; cl.fav = false; go('closet'); return; }
    const it = e.target.closest('[data-item]');
    if (it) openItem(it.dataset.item);
  });
}

async function boot() {
  wire();
  for (const v of VIEWS) $('#v-' + v).hidden = true;
  store = await Store.open();
  if (store.kind === 'cloud') {
    $('#splash-msg').textContent = 'Syncing your closet…';
    await new Promise(res => {
      bootWait = res;
      store.subscribe(onRemote, onRemoteError);
      setTimeout(() => { if (bootWait) { bootWait = null; note('Still syncing with your account. Your pieces will appear in a moment.'); res(); } }, 10000);
    });
    applyRemote();
    if (confirmed) note('');
  } else {
    try {
      const d = await store.load();
      for (const k of Store.KINDS) S[k] = new Map((d[k] || []).map(o => [o.id, o]));
    } catch (e) { console.error(e); }
    if (store.sync) {
      store.sync.onChange = onSynced;
      store.sync.onState = onSyncState;
      store.sync.onJoin = askJoin;
      store.sync.onImages = () => { if (booted) render(); };
    }
    if (store.kind === 'memory') note('This browser isn’t letting the page save. Export a backup from Settings before you close it.');
    else if (store.note === 'signed-out') note('Sign in to keep your closet in your account. For now it’s saved in this browser.');
  }
  [starter, bodySeed] = await Promise.all([loadStarter(), loadBodySeed()]);
  booted = true;
  route();
  const sp = $('#splash');
  sp.classList.add('gone');
  setTimeout(() => sp.remove(), 400);
  if (store.sync) store.sync.start(); // first, so the tidy-ups below wait for the synced closet
  seedBody();
  moveOldJewelry();
  refreshStarterKinds();
  getAI().then(x => { if (x && !aiOff) { aiOK = true; render(); } });
  if ('serviceWorker' in navigator && !Store.host() && window.top === window && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
boot();
}
