#!/usr/bin/env node
/* Builds the password-locked copy of the site into docs/, for GitHub Pages.

   Everything the app needs (the page, styles, scripts, and the private files in mine/: photos,
   starter list, measurements) is packed into one file and encrypted with AES-256-GCM. The key comes
   from the password through PBKDF2-SHA-256 with 600,000 rounds and a random salt. Only docs/vault.bin
   (ciphertext), the unlock page, icons and a service worker are written; nothing readable from mine/.

   The salt is kept from one build to the next while the password stays the same, so the key does too:
   phones that chose to stay unlocked stay unlocked, and the closet synced between devices (locked with
   the same key, see js/sync.js) can still be read. A new password means a new salt and a new key.

   Usage:
     OUTFITTER_PASSWORD='four words like this' node tools/build-locked-site.mjs
     node tools/build-locked-site.mjs --password-file path/to/file   (first line is the password)
   Options: --out <dir> (default docs)
            --repo <owner/name> (where the closet syncs; default: the origin remote's GitHub repository)

   Never commit the password. Capitals, spaces and hyphens don't matter when typing it: both this script
   and the unlock page tidy it the same way (see tidy below). */
import { readFile, writeFile, mkdir, readdir, copyFile, rm, stat } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { webcrypto } from 'node:crypto';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const { subtle } = webcrypto;
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const ITERATIONS = 600000;
const MAGIC = 'SRO1';
const TYPES = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml', '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

// Must match tidy() in tools/locked/gate.html.
const tidy = s => s.normalize('NFC').trim().toLowerCase().replace(/[\s\-_.]+/g, '-');

const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const OUT = join(ROOT, opt('--out') || 'docs');

async function password() {
  const file = opt('--password-file');
  const raw = file ? (await readFile(file, 'utf8')).split(/\r?\n/)[0] : process.env.OUTFITTER_PASSWORD;
  if (!raw) throw new Error('No password: set OUTFITTER_PASSWORD or pass --password-file <file>.');
  const pw = tidy(raw);
  if (pw.length < 12) throw new Error('Use a password of at least 12 characters (four random words is a good one).');
  return pw;
}

async function exists(p) { try { await stat(p); return true; } catch { return false; } }

async function collect() {
  const files = [];
  const add = async (path, type) => files.push({ path, type: type || TYPES[extname(path).toLowerCase()] || 'application/octet-stream', bytes: await readFile(join(ROOT, path)) });
  const html = await readFile(join(ROOT, 'index.html'), 'utf8');
  await add('index.html');
  await add('styles.css');
  for (const m of html.matchAll(/<script\s+src="([^"]+)"/g)) await add(m[1]);
  if (await exists(join(ROOT, 'mine'))) {
    for (const name of (await readdir(join(ROOT, 'mine'))).sort()) {
      if (name.startsWith('.')) continue;
      if (!TYPES[extname(name).toLowerCase()]) continue;
      await add('mine/' + name);
    }
  } else console.warn('No mine/ folder: the locked site will have no starter pieces or measurements.');
  return files;
}

// Plaintext layout: u32 header length | header JSON | file bytes, back to back.
function pack(files) {
  let offset = 0;
  const list = files.map(f => { const e = { p: f.path, t: f.type, o: offset, n: f.bytes.length }; offset += f.bytes.length; return e; });
  const head = Buffer.from(JSON.stringify({ v: 1, built: new Date().toISOString(), files: list }));
  const len = Buffer.alloc(4); len.writeUInt32BE(head.length);
  return Buffer.concat([len, head, ...files.map(f => f.bytes)]);
}

const derive = async (pw, salt, iterations) => subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations },
  await subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);

// The last build's salt and rounds, if its vault opens with this password.
async function previous(pw) {
  let buf;
  try { buf = await readFile(join(OUT, 'vault.bin')); } catch { return null; }
  if (buf.length < 36 || buf.subarray(0, 4).toString() !== MAGIC) return null;
  const iterations = buf.readUInt32BE(4), salt = new Uint8Array(buf.subarray(8, 24)), iv = buf.subarray(24, 36);
  try {
    await subtle.decrypt({ name: 'AES-GCM', iv }, await derive(pw, salt, iterations), buf.subarray(36));
    return { salt, iterations };
  } catch { return null; }
}

// Vault layout: "SRO1" | u32 iterations | 16-byte salt | 12-byte IV | AES-GCM ciphertext with its tag.
async function seal(plain, pw, prev) {
  const salt = prev ? prev.salt : webcrypto.getRandomValues(new Uint8Array(16));
  const iterations = prev ? prev.iterations : ITERATIONS;
  const iv = webcrypto.getRandomValues(new Uint8Array(12));
  const key = await derive(pw, salt, iterations);
  const ct = Buffer.from(await subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
  const it = Buffer.alloc(4); it.writeUInt32BE(iterations);
  const vault = Buffer.concat([Buffer.from(MAGIC), it, Buffer.from(salt), Buffer.from(iv), ct]);
  // Check it opens before writing anything.
  const back = Buffer.from(await subtle.decrypt({ name: 'AES-GCM', iv }, key, ct));
  if (!back.equals(plain)) throw new Error('Round trip failed');
  return vault;
}

const swSource = id => `/* Offline support for the locked site: network first so updates show, the cache when offline.
   It only ever stores the encrypted vault, never anything decrypted. */
const CACHE = 'outfitter-locked-${id}';
const SHELL = ['./', 'index.html', 'vault.bin', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !fonts) return;
  if (url.origin === location.origin && !url.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  e.respondWith(fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});
`;

// owner/name of the GitHub repository the site lives in, for syncing the closet.
function repoName() {
  const given = opt('--repo');
  if (given) return given;
  try {
    const url = execFileSync('git', ['remote', 'get-url', 'origin'], { cwd: ROOT, encoding: 'utf8' }).trim();
    const m = url.match(/([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/);
    if (m) return m[1] + '/' + m[2];
  } catch { /* no git */ }
  console.warn('No GitHub repository found (pass --repo owner/name): the locked site will not sync between devices.');
  return '';
}

async function main() {
  const pw = await password();
  const repo = repoName();
  if (repo && !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('--repo should look like owner/name');
  if (await exists(OUT) && !(await exists(join(OUT, '.locked-site')))) {
    throw new Error(`${OUT} exists and wasn't made by this script; refusing to overwrite it.`);
  }
  const files = await collect();
  const plain = pack(files);
  const prev = await previous(pw);
  if (!prev && await exists(join(OUT, 'vault.bin'))) console.warn('New password: every device asks for it again, and sync has to be turned on again in Settings.');
  const vault = await seal(plain, pw, prev);
  const id = Buffer.from(await subtle.digest('SHA-256', vault)).toString('hex').slice(0, 10);

  await rm(OUT, { recursive: true, force: true });
  await mkdir(join(OUT, 'icons'), { recursive: true });
  await writeFile(join(OUT, '.locked-site'), 'Built by tools/build-locked-site.mjs. Everything here is safe to publish: the closet is only in vault.bin, encrypted.\n');
  await writeFile(join(OUT, '.nojekyll'), '');
  await writeFile(join(OUT, 'robots.txt'), 'User-agent: *\nDisallow: /\n');
  await writeFile(join(OUT, 'vault.bin'), vault);
  const gate = await readFile(join(ROOT, 'tools/locked/gate.html'), 'utf8');
  await writeFile(join(OUT, 'index.html'), gate.replaceAll('__BUILD__', id).replaceAll('__REPO__', repo));
  await writeFile(join(OUT, 'sw.js'), swSource(id));
  await copyFile(join(ROOT, 'manifest.webmanifest'), join(OUT, 'manifest.webmanifest'));
  for (const name of await readdir(join(ROOT, 'icons'))) await copyFile(join(ROOT, 'icons', name), join(OUT, 'icons', name));

  const mine = files.filter(f => f.path.startsWith('mine/')).length;
  console.log(`Locked site written to ${OUT}: ${files.length} files sealed (${mine} from mine/), vault ${(vault.length / 1024).toFixed(0)} KB, build ${id}, ${prev ? 'same key as before' : 'new key'}${repo ? ', syncs through ' + repo : ''}.`);
}

main().catch(e => { console.error(e.message || e); process.exit(1); });
