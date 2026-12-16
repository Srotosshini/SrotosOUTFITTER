/* Photo handling, all on the device: shrink, cut out a plain background,
   trim to the garment, read its main colour, and encode. */
const Imaging = (() => {
  const MAX = 900;

  function load(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); res(img); };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('That file could not be read as a picture.')); };
      img.src = url;
    });
  }

  function toCanvas(img, max = MAX) {
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    const s = Math.min(1, max / Math.max(w0, h0));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w0 * s));
    c.height = Math.max(1, Math.round(h0 * s));
    const x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }

  function copy(src) {
    const c = document.createElement('canvas');
    c.width = src.width; c.height = src.height;
    c.getContext('2d').drawImage(src, 0, 0);
    return c;
  }

  // Most common colour along the edges: the backdrop.
  function edgeColour(p, w, h) {
    const buckets = new Map();
    const add = i => {
      const o = i * 4;
      if (p[o + 3] < 128) return;
      const k = ((p[o] >> 4) << 8) | ((p[o + 1] >> 4) << 4) | (p[o + 2] >> 4);
      const b = buckets.get(k) || [0, 0, 0, 0];
      b[0] += p[o]; b[1] += p[o + 1]; b[2] += p[o + 2]; b[3]++;
      buckets.set(k, b);
    };
    for (let x = 0; x < w; x++) { add(x); add((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { add(y * w); add(y * w + w - 1); }
    let best = null;
    for (const b of buckets.values()) if (!best || b[3] > best[3]) best = b;
    return best ? [best[0] / best[3], best[1] / best[3], best[2] / best[3]] : [255, 255, 255];
  }

  // Flood-fill the backdrop in from the edges and make it transparent.
  // strength 1..100: how different from the backdrop a pixel may be and still be removed.
  function cutout(src, strength = 40) {
    const c = copy(src);
    const w = c.width, h = c.height;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    const img = ctx.getImageData(0, 0, w, h);
    const p = img.data;
    const bg = edgeColour(p, w, h);
    const thr = 10 + strength * 1.5;
    const t2 = thr * thr, far2 = (thr * 1.8) ** 2, loc2 = (thr * 0.4) ** 2;
    const seen = new Uint8Array(w * h);
    const q = new Int32Array(w * h);
    let qh = 0, qt = 0;
    const dbg = i => { const o = i * 4, a = p[o] - bg[0], b = p[o + 1] - bg[1], d = p[o + 2] - bg[2]; return a * a + b * b + d * d; };
    const dpx = (i, j) => { const o = i * 4, u = j * 4, a = p[o] - p[u], b = p[o + 1] - p[u + 1], d = p[o + 2] - p[u + 2]; return a * a + b * b + d * d; };
    const seed = i => { if (!seen[i] && dbg(i) < t2) { seen[i] = 1; q[qt++] = i; } };
    for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x); }
    for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1); }
    const step = (n, from) => {
      if (seen[n]) return;
      const d = dbg(n);
      // Close to the backdrop, or a gentle continuation of it (soft shadows, gradients).
      if (d < t2 || (d < far2 && dpx(n, from) < loc2)) { seen[n] = 1; q[qt++] = n; }
    };
    while (qh < qt) {
      const i = q[qh++], x = i % w;
      if (x > 0) step(i - 1, i);
      if (x < w - 1) step(i + 1, i);
      if (i >= w) step(i - w, i);
      if (i < w * (h - 1)) step(i + w, i);
    }
    for (let i = 0; i < w * h; i++) {
      if (seen[i]) { p[i * 4 + 3] = 0; continue; }
      const x = i % w;
      // Soften the rim so cut edges don't look jagged.
      const rim = (x > 0 && seen[i - 1]) || (x < w - 1 && seen[i + 1]) || (i >= w && seen[i - w]) || (i < w * (h - 1) && seen[i + w]);
      if (rim) p[i * 4 + 3] = Math.min(p[i * 4 + 3], 150);
    }
    ctx.putImageData(img, 0, 0);
    const out = trim(c);
    out.removed = qt / (w * h); // share of the picture taken away as backdrop
    return out;
  }

  // Crop to the visible garment, with a little air around it.
  function trim(c) {
    const w = c.width, h = c.height;
    const p = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (p[(y * w + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0 || (x1 - x0) * (y1 - y0) < w * h * 0.02) return c; // nothing sensible left: keep as is
    const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.03);
    x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
    x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
    const o = document.createElement('canvas');
    o.width = x1 - x0 + 1; o.height = y1 - y0 + 1;
    o.getContext('2d').drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
    return o;
  }

  // Main colour of the garment: opaque pixels, or the middle of an uncut photo.
  function mainColour(c, cut) {
    const w = c.width, h = c.height;
    const p = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
    const xa = cut ? 0 : Math.floor(w * 0.25), xb = cut ? w : Math.ceil(w * 0.75);
    const ya = cut ? 0 : Math.floor(h * 0.25), yb = cut ? h : Math.ceil(h * 0.75);
    const stride = Math.max(1, Math.floor(Math.sqrt(((xb - xa) * (yb - ya)) / 12000)));
    const buckets = new Map();
    for (let y = ya; y < yb; y += stride) for (let x = xa; x < xb; x += stride) {
      const o = (y * w + x) * 4;
      if (p[o + 3] < 200) continue;
      const k = ((p[o] >> 5) << 6) | ((p[o + 1] >> 5) << 3) | (p[o + 2] >> 5);
      const b = buckets.get(k) || [0, 0, 0, 0];
      b[0] += p[o]; b[1] += p[o + 1]; b[2] += p[o + 2]; b[3]++;
      buckets.set(k, b);
    }
    let best = null;
    for (const b of buckets.values()) if (!best || b[3] > best[3]) best = b;
    if (!best) return null;
    return Shapes.hex(best[0] / best[3], best[1] / best[3], best[2] / best[3]);
  }

  function blob(c, type, q) { return new Promise(r => c.toBlob(b => r(b), type, q)); }
  async function encode(c, alpha) {
    const webp = await blob(c, 'image/webp', 0.86);
    if (webp && webp.type === 'image/webp') return webp;
    return alpha ? blob(c, 'image/png') : blob(c, 'image/jpeg', 0.86);
  }

  return { load, toCanvas, cutout, trim, mainColour, encode };
})();
