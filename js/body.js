/* Body: a front-view figure drawn from body measurements, and clothes fitted onto it.
   Everything is in centimetres: x is measured from the middle of the body, y down from the top of the head. */
const Body = (() => {
  'use strict';

  // [key, label, hint, shown in the short form]
  const FIELDS = [
    ['height', 'Height', 'Standing, no shoes', 1],
    ['bust', 'Bust', 'Around the fullest part', 1],
    ['underbust', 'Underbust', 'Right under the bust', 1],
    ['waist', 'Waist', 'Narrowest part', 1],
    ['abdomen', 'Tummy', 'Widest part of the belly', 1],
    ['upperHip', 'Upper hip', 'Between waist and hips', 1],
    ['hips', 'Hips', 'Fullest part of the bum', 1],
    ['thigh', 'Thigh', 'Fullest part of one leg', 1],
    ['calf', 'Calf', 'Fullest part', 1],
    ['upperArm', 'Upper arm', 'Fullest part', 1],
    ['shoulder', 'Shoulder width', 'Across the back, shoulder bone to shoulder bone', 0],
    ['neck', 'Neck', 'Around the base', 0],
    ['inseam', 'Inseam', 'Crotch to floor', 0],
    ['wrist', 'Wrist', 'Around the wrist bone', 0],
  ];
  const RANGE = { height: [100, 220], shoulder: [25, 60], neck: [22, 55], wrist: [10, 26], inseam: [45, 100], upperArm: [15, 60], calf: [20, 60], thigh: [30, 95] };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // Keep only sensible numbers.
  function clean(raw) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    for (const [k] of FIELDS) {
      const v = typeof raw[k] === 'string' ? parseFloat(raw[k]) : raw[k];
      const [a, b] = RANGE[k] || [40, 220];
      if (typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b) out[k] = Math.round(v * 10) / 10;
    }
    return out;
  }
  // Fill in anything missing with an estimate from the rest; `guessed` lists what was estimated.
  function fill(raw) {
    const m = clean(raw), g = [];
    const est = (k, v) => { if (m[k] == null) { m[k] = Math.round(v * 10) / 10; g.push(k); } };
    est('height', 165);
    est('bust', 92);
    est('waist', m.bust * 0.8);
    est('hips', m.bust * 1.08);
    est('underbust', m.bust * 0.83);
    est('abdomen', Math.max(m.waist * 1.08, (m.waist + m.hips) / 2));
    est('upperHip', (m.abdomen + m.hips) / 2);
    est('thigh', m.hips * 0.56);
    est('calf', m.thigh * 0.62);
    est('upperArm', m.bust * 0.29);
    est('shoulder', clamp(0.228 * m.height + (m.bust - 90) * 0.08, 32, 46));
    est('neck', 31 + (m.bust - 88) * 0.12);
    est('inseam', 0.46 * m.height);
    est('wrist', 14.5 + (m.bust - 90) * 0.04);
    m.knee = m.thigh * 0.67;
    m.ankle = m.calf * 0.62;
    return { m, guessed: g };
  }

  /* ---------- the figure ---------- */
  function lerpAt(pts, y) { // x on a polyline (sorted by y) at height y
    if (y <= pts[0][1]) return pts[0][0];
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      if (y <= y1) return y1 === y0 ? x1 : x0 + (x1 - x0) * (y - y0) / (y1 - y0);
    }
    return pts[pts.length - 1][0];
  }
  function geom(raw) {
    const { m, guessed } = fill(raw);
    const H = m.height, Y = f => H * (1 - f);
    const cf = clamp(m.inseam / H, 0.41, 0.51);
    const L = {
      chin: Y(0.870), neckBase: Y(0.836), shoulder: Y(0.815), armpit: Y(0.747), bust: Y(0.718), underbust: Y(0.680),
      waist: Y(0.622), abdomen: Y(0.580), upperHip: Y(0.550), hip: Y(Math.max(cf + 0.04, 0.5)), crotch: Y(cf),
      thigh: Y(cf - 0.03), midThigh: Y((cf + 0.285) / 2), knee: Y(0.285), calf: Y(0.205), ankle: Y(0.045), floor: H,
    };
    L.hip = Math.min(L.hip, L.crotch - 2); L.upperHip = Math.min(L.upperHip, L.hip - 3);
    const W = {
      neck: m.neck / 3.1, shoulder: m.shoulder, bust: m.bust / 3.05, underbust: m.underbust / 2.95, waist: m.waist / 2.9,
      abdomen: m.abdomen / 3.1, upperHip: m.upperHip / 2.9, hip: m.hips / 2.75, thigh: m.thigh / 3.05, knee: m.knee / 3.1,
      calf: m.calf / 3.1, ankle: m.ankle / 3.1, arm: m.upperArm / 3.1, wrist: m.wrist / 3.2, head: H * 0.088,
    };
    const lc = Math.max(W.thigh / 2 - 0.6, W.hip / 2 - W.thigh / 2 - 0.3); // leg centre at the top of the thigh
    const lm = lc * 0.9, lk = lc * 0.8, la = lc * 0.76;
    const outer = [
      [W.neck / 2, L.chin + 1.5], [W.neck / 2 + 0.4, L.neckBase - 1], [W.shoulder / 2 - 3.5, L.shoulder - 1.6],
      [W.shoulder / 2 + 0.6, L.shoulder + 1.2], [Math.max(W.bust / 2 * 0.97, W.shoulder / 2 - 2), L.armpit],
      [W.bust / 2, L.bust], [W.underbust / 2, L.underbust], [W.waist / 2, L.waist], [W.abdomen / 2, L.abdomen],
      [W.upperHip / 2, L.upperHip], [W.hip / 2, L.hip], [lc + W.thigh / 2, L.thigh], [lm + W.thigh * 0.43, L.midThigh],
      [lk + W.knee / 2, L.knee], [lk + W.calf / 2, L.calf], [la + W.ankle / 2, L.ankle],
    ];
    const foot = [[la + W.ankle / 2 + 0.5, L.floor - 2.4], [la + 2.4, L.floor - 0.2], [la - 2.2, L.floor - 0.2], [la - W.ankle / 2 - 0.2, L.floor - 2.4]];
    const inner = [
      [la - W.ankle / 2, L.ankle], [lk - W.calf / 2 * 0.82, L.calf], [lk - W.knee / 2, L.knee],
      [Math.max(0.5, lm - W.thigh * 0.4), L.midThigh], [Math.max(0.35, lc - W.thigh / 2 + 0.2), L.thigh + 1.5], [0, L.crotch],
    ];
    const right = [...outer, ...foot, ...inner];
    const half = y => lerpAt(outer, y); // outside edge of torso and legs, arms left out

    // Arms hang a little away from the body: open them just enough to clear the waist, tummy and hips.
    const ua = H * 0.188, fa = H * 0.145, hand = H * 0.105;
    const J = [W.shoulder / 2 - W.arm * 0.45, L.shoulder + 2.5];
    let th = 6;
    const armAt = t => {
      const a = t * Math.PI / 180, b = a * 0.9;
      const E = [J[0] + ua * Math.sin(a), J[1] + ua * Math.cos(a)];
      const R = [E[0] + fa * Math.sin(b), E[1] + fa * Math.cos(b)];
      return { a, b, E, R };
    };
    for (; th < 26; th += 0.5) {
      const { E, R } = armAt(th);
      const okE = E[0] - W.arm * 0.4 > half(E[1]) + 1;
      const okR = R[0] - W.wrist / 2 > half(R[1]) + 1.2;
      const mid = [(E[0] + R[0]) / 2, (E[1] + R[1]) / 2];
      if (okE && okR && mid[0] - W.arm * 0.4 > half(mid[1]) + 1) break;
    }
    const { a, b, E, R } = armAt(th);
    const n1 = [Math.cos(a), -Math.sin(a)], n2 = [Math.cos(b), -Math.sin(b)];
    const along = (P, d, t, len) => [P[0] + Math.sin(d) * len * t, P[1] + Math.cos(d) * len * t];
    const off = (P, n, w) => [P[0] + n[0] * w, P[1] + n[1] * w];
    const elbowW = W.arm * 0.74, foreW = W.arm * 0.78, hw = W.wrist * 1.6;
    const tip = along(R, b * 0.8, 1, hand);
    const arm = [
      [W.shoulder / 2 - 1.6, L.shoulder - 1.3],
      off(along(J, a, 0.12, ua), n1, W.arm / 2 + 0.9), off(along(J, a, 0.5, ua), n1, W.arm / 2 + 0.2), off(E, n1, elbowW / 2),
      off(along(E, b, 0.35, fa), n2, foreW / 2), off(R, n2, W.wrist / 2),
      off(along(R, b * 0.8, 0.45, hand), n2, hw / 2), [tip[0] + n2[0] * hw * 0.12, tip[1]], [tip[0] - n2[0] * hw * 0.18, tip[1] - 0.6],
      off(along(R, b * 0.8, 0.5, hand), n2, -hw / 2 + 0.3), off(R, n2, -W.wrist / 2),
      off(along(E, b, 0.35, fa), n2, -foreW / 2), off(E, n1, -elbowW / 2), off(along(J, a, 0.5, ua), n1, -W.arm / 2),
      [J[0] - W.arm / 2 + 0.6 + (L.armpit - J[1]) * Math.sin(a) * 0.6, L.armpit],
    ];
    const hip = (outer.find(p => p[1] === L.hip) || [W.hip / 2])[0];
    const width = Math.max(tip[0] + hw, W.shoulder / 2 + 3, hip + 2) * 2;
    // inside edge of the right arm, top to bottom, so sleeves can follow it
    const ins = [arm[14], arm[13], arm[12], arm[11], arm[10]].slice().sort((p, q) => p[1] - q[1]);
    const armIn = y => lerpAt(ins, y);
    return { m, guessed, H, L, W, right, outer, arm, half, armIn, hand: tip, wrist: R, elbow: E, width, legs: { lc, lk, la } };
  }

  // Smooth closed curve through points (Catmull-Rom as cubic Béziers); `straight` lists segment starts drawn as lines.
  function smooth(pts, closed = true, straight = new Set()) {
    const n = pts.length, P = i => pts[closed ? (i + n) % n : clamp(i, 0, n - 1)];
    let d = `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)}`;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      if (straight.has(i)) { d += `L${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`; continue; }
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${c1[0].toFixed(2)} ${c1[1].toFixed(2)} ${c2[0].toFixed(2)} ${c2[1].toFixed(2)} ${p2[0].toFixed(2)} ${p2[1].toFixed(2)}`;
    }
    return d + (closed ? 'Z' : '');
  }
  function paths(g) {
    const mir = p => [-p[0], p[1]];
    const body = [...g.right, ...g.right.slice(0, -1).reverse().map(mir)];
    const top = g.right.length * 2 - 2; // last point → first point runs under the chin
    const hw = g.W.head, hh = g.L.chin;
    return {
      body: smooth(body, true, new Set([top])),
      armR: smooth(g.arm), armL: smooth(g.arm.map(mir)),
      head: `M0 0C${hw * 0.58} 0 ${hw * 0.56} ${hh * 0.62} ${hw * 0.2} ${hh * 0.93}Q0 ${hh * 1.02} ${-hw * 0.2} ${hh * 0.93}C${-hw * 0.56} ${hh * 0.62} ${-hw * 0.58} 0 0 0Z`,
    };
  }

  /* ---------- pictures of clothes ---------- */
  const looks = new Map();
  function load(src) {
    return new Promise((res, rej) => { const i = new Image(); i.decoding = 'async'; i.onload = () => res(i); i.onerror = rej; i.src = src; });
  }
  // Read a garment picture's outline, row by row: its full span, and the run that crosses its middle.
  function analyze(src) {
    if (!looks.has(src)) {
      looks.set(src, load(src).then(img => {
        const w = img.naturalWidth || 300, h = img.naturalHeight || 300;
        const ah = Math.min(240, h), aw = Math.max(2, Math.round(w * ah / h));
        const c = document.createElement('canvas');
        c.width = aw; c.height = ah;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(img, 0, 0, aw, ah);
        let px = null;
        try { px = x.getImageData(0, 0, aw, ah).data; } catch (e) { /* can't read it: treat it as a solid box */ }
        const rows = [];
        let first = -1, last = -1;
        for (let y = 0; y < ah; y++) {
          const segs = [];
          for (let i = 0; i < aw; i++) {
            if (px && px[(y * aw + i) * 4 + 3] <= 40) continue;
            const s = segs[segs.length - 1];
            if (s && i - s[1] <= 2) s[1] = i; else segs.push([i, i]);
          }
          const runs = segs.filter(s => s[1] - s[0] >= 2);
          if (!runs.length) { rows.push(null); continue; }
          if (first < 0) first = y;
          last = y;
          const mid = aw / 2;
          const c0 = runs.find(s => s[0] <= mid && s[1] >= mid) || runs.reduce((p, s) => (Math.abs((s[0] + s[1]) / 2 - mid) < Math.abs((p[0] + p[1]) / 2 - mid) ? s : p));
          rows.push({ l: runs[0][0], r: runs[runs.length - 1][1] + 1, cl: c0[0], cr: c0[1] + 1, n: runs.length, runs });
        }
        return { img, w, h, aw, ah, rows, first: Math.max(0, first), last: Math.max(first, last) };
      }));
      looks.get(src).catch(() => looks.delete(src));
    }
    return looks.get(src);
  }

  const LEN = { // garment length as a share of height: [shortest, longest]
    top: [0.2, 0.42], jacket: [0.24, 0.45], blazer: [0.26, 0.46], cardigan: [0.24, 0.5], coat: [0.32, 0.72], puffer: [0.24, 0.62],
    mini: [0.28, 0.5], midi: [0.44, 0.76], jumpsuit: [0.58, 0.8], shorts: [0.1, 0.24], skirt: [0.13, 0.5], shapewear: [0.1, 0.24],
  };
  const SHOE_H = { sneakers: 0.075, flats: 0.05, heels: 0.095, sandals: 0.065, ankle: 0.14, snow: 0.2, kneehigh: 0.3 };

  // Work out where a garment goes and how much each row needs widening to wrap the body.
  function place(g, a, it) {
    const { L, W, H } = g;
    const rows = a.rows, R = i => rows[i];
    const span = i => (R(i) ? R(i).r - R(i).l : 0);
    const kind = it.cat;
    let s, v, y0, axis; // s: cm per picture pixel across, v: down (they differ when a length had to be corrected)
    if (kind === 'top' && it.sub === 'swimtop') {
      // a bikini top: the widest row of the cups (in its lower half, below the strings) spans the bust,
      // and its lower edge sits just under it
      let sr = a.last, sw = 0;
      for (let i = a.first + Math.round((a.last - a.first) * 0.45); i <= a.last; i++) if (span(i) > sw) { sw = span(i); sr = i; }
      axis = (R(sr).l + R(sr).r) / 2;
      s = v = (W.bust + 2) / Math.max(4, sw);
      y0 = L.underbust + 1 - (a.last - a.first) * v;
    } else if (kind === 'bottom' && it.sub === 'swimbottom') {
      // bikini bottoms sit below the waist: the top edge spans the tummy
      const band = Math.min(a.last, a.first + Math.max(3, Math.round((a.last - a.first) * 0.08)));
      let sw = 0, sr = a.first;
      for (let i = a.first; i <= band; i++) if (span(i) > sw) { sw = span(i); sr = i; }
      axis = (R(sr).l + R(sr).r) / 2;
      s = (W.abdomen + 2) / Math.max(4, sw);
      const len = (a.last - a.first + 1) * s;
      v = s * clamp(len, L.crotch - L.abdomen + 1, (L.crotch - L.abdomen) * 1.6) / len;
      y0 = L.abdomen - 1;
    } else if (kind === 'top' || kind === 'dress' || kind === 'outer') {
      const band = a.first + Math.max(2, Math.round((a.last - a.first) * 0.12));
      let sr = a.first, sw = 0;
      for (let i = a.first; i <= band; i++) if (span(i) > sw) { sw = span(i); sr = i; }
      axis = (R(sr).l + R(sr).r) / 2;
      const want = kind === 'outer' ? W.shoulder + 3 : W.shoulder + 1;
      s = want / Math.max(4, sw);
      const lim = LEN[kind === 'top' ? 'top' : it.sub] || (kind === 'dress' ? LEN.mini : LEN.jacket);
      const len = (a.last - a.first + 1) * s;
      v = s * clamp(len, lim[0] * H, lim[1] * H) / len;
      y0 = L.shoulder - 1.2 - (sr - a.first) * v;
    } else if (kind === 'bottom') {
      // the waistband: the widest row near the top (a few rows deep, so a belt loop or a slanted edge can't stand in for it)
      const band = Math.min(a.last, a.first + Math.max(3, Math.round((a.last - a.first) * 0.06)));
      let sw = 0, sr = a.first;
      for (let i = a.first; i <= band; i++) if (span(i) > sw) { sw = span(i); sr = i; }
      // a photo taken from above shows the back of the waistband first, narrow and slanted:
      // the waist is then lower down, at the first row nearly as wide as the widest in the top quarter
      const deep = Math.min(a.last, a.first + Math.round((a.last - a.first) * 0.25));
      let dw = 0;
      for (let i = a.first; i <= deep; i++) dw = Math.max(dw, span(i));
      const tilted = sw < dw * 0.75;
      if (tilted) for (let i = band; i <= deep; i++) if (span(i) >= dw * 0.9) { sw = span(i); sr = i; break; }
      axis = (R(sr).l + R(sr).r) / 2;
      s = (W.waist + 2) / Math.max(4, sw);
      const len = (a.last - a.first + 1) * s;
      const full = L.floor - 1.5 - L.waist;
      const lim = LEN[it.sub] ? [LEN[it.sub][0] * H, LEN[it.sub][1] * H] : [full * 0.84, full];
      v = s * clamp(len, lim[0], lim[1]) / len;
      y0 = L.waist - 1 - (tilted ? (sr - a.first) * v * 0.5 : 0);
    } else {
      return null; // shoes, bags and extras are placed whole
    }
    /* Each row is split in three: the body of the garment around its middle, which is widened (k) to wrap
       the body, and whatever lies beyond it on each side (sleeves), which keeps its size and is moved
       outward (dx, cm) to sit along the arms. tw is the half-width of the middle part, in picture pixels. */
    const n = a.ah, k = new Array(n).fill(1), dx = new Array(n).fill(0), tw = new Array(n).fill(Infinity);
    const yOf = i => y0 + (i - a.first) * v;
    const from = L.armpit - 2;
    const smoothArr = (arr, lo, hi, rad = 4) => {
      const out = arr.slice();
      for (let i = lo; i <= hi; i++) { let t = 0, c = 0; for (let j = Math.max(lo, i - rad); j <= Math.min(hi, i + rad); j++) { t += arr[j]; c++; } out[i] = t / c; }
      return out;
    };
    if (kind === 'bottom') {
      for (let i = a.first; i <= a.last; i++) {
        const r = R(i), y = yOf(i);
        if (!r || y < L.waist + 2) continue;
        const cw = Math.max(r.r - axis, axis - r.l) * s;
        if (cw < 1.5 || y > L.floor - 2) continue;
        k[i] = clamp((g.half(y) + 0.9) / cw, 1, 1.5);
      }
      return { s, v, y0, axis, k: smoothArr(k, a.first, a.last), dx, tw, fill: [], sleeves: false };
    }
    // rows where the sleeves hang apart from the garment's body
    const valid = [];
    for (let i = a.first; i <= a.last; i++) {
      const r = R(i), y = yOf(i);
      if (r && r.n >= 3 && y >= from && r.cl < axis && r.cr > axis) valid.push(i);
    }
    // keep the first run of such rows (small gaps allowed); lower down, sleeves usually touch the skirt
    const gapOK = Math.max(3, Math.round((a.last - a.first) * 0.03));
    for (let j = 1; j < valid.length; j++) if (valid[j] - valid[j - 1] > gapOK) { valid.length = j; break; }
    const sleeves = valid.length >= 4;
    const fill = new Array(n).fill(false); // rows drawn stretched instead of moved, so nothing tears apart
    let lo = a.last + 1, hi = a.first - 1;
    if (sleeves) {
      lo = valid[0]; hi = valid[valid.length - 1];
      const set = new Map();
      for (const i of valid) {
        const r = R(i), y = yOf(i);
        const half = Math.max(axis - r.cl, r.cr - axis);
        const kk = clamp((g.half(y) + 0.9) / Math.max(1.5, half * s), 1, 1.5);
        const ci = r.runs.findIndex(q => q[0] <= axis && q[1] >= axis);
        const right = r.runs[ci + 1], left = r.runs[ci - 1];
        const inR = right ? (right[0] - axis) * s : half * s + 1, inL = left ? (axis - left[1] - 1) * s : half * s + 1;
        const want = Math.max(g.armIn(Math.min(y, g.wrist[1] + 6)) - 0.4 - (inR + inL) / 2, half * s * (kk - 1) + 0.2);
        set.set(i, [half, kk, Math.max(0, want)]);
      }
      // arms are nearly straight, so straighten how far the sleeves move: a line fitted through the rows
      if (valid.length >= 6) {
        let sy = 0, sd = 0, syy = 0, syd = 0;
        for (const i of valid) { const y = yOf(i), d = set.get(i)[2]; sy += y; sd += d; syy += y * y; syd += y * d; }
        const c = valid.length, den = c * syy - sy * sy;
        const b = den ? (c * syd - sy * sd) / den : 0, a0 = (sd - b * sy) / c;
        for (const i of valid) { const v = set.get(i); v[2] = Math.max(v[0] * s * (v[1] - 1) + 0.2, a0 + b * yOf(i)); }
      }
      // fill the rows in between by interpolation
      for (let i = lo; i <= hi; i++) {
        if (set.has(i)) continue;
        let p = i - 1; while (!set.has(p)) p--;
        let q = i + 1; while (!set.has(q)) q++;
        const t = (i - p) / (q - p), A = set.get(p), B = set.get(q);
        set.set(i, A.map((v, j) => v + (B[j] - v) * t));
        fill[i] = true;
      }
      for (const [i, [h, kk, d]] of set) { tw[i] = h; k[i] = kk; dx[i] = d; }
      // ease in from the armpits down to the first row with hanging sleeves
      const top = valid[0], [h0, k0, d0] = set.get(top);
      for (let i = a.first; i < top; i++) {
        const y = yOf(i);
        if (y < from) continue;
        const t = clamp((y - from) / Math.max(0.5, yOf(top) - from), 0, 1);
        tw[i] = h0; k[i] = 1 + (k0 - 1) * t; dx[i] = d0 * t; fill[i] = true; lo = Math.min(lo, i);
      }
      // and back out again below the last one
      const [h1, k1, d1] = set.get(hi), ramp = Math.max(4, Math.round((a.last - a.first) * 0.06));
      for (let i = hi + 1; i <= Math.min(a.last, hi + ramp); i++) {
        const t = 1 - (i - hi) / (ramp + 1), r = R(i);
        if (!r) continue;
        tw[i] = h1; k[i] = 1 + (k1 - 1) * t; dx[i] = d1 * t; fill[i] = true;
      }
    }
    // everything else: no sleeves beside it, so the whole row is the garment's body
    for (let i = a.first; i <= a.last; i++) {
      if (tw[i] !== Infinity) continue;
      const r = R(i), y = yOf(i);
      if (!r || y < from) continue;
      const half = Math.max(axis - r.cl, r.cr - axis) * s;
      if (half < 1.5 || y > L.floor - 2) continue;
      k[i] = clamp((g.half(y) + 0.9) / half, 1, 1.5);
    }
    return { s, v, y0, axis, k: smoothArr(k, a.first, a.last), dx: smoothArr(dx, a.first, a.last, 3), tw, fill, sleeves };
  }

  function drawGarment(ctx, a, p) {
    const { img, w, h, aw, first, last } = a;
    const sx = w / aw, sy = h / a.ah, H = p.v * 1.04 + 0.05;
    for (let i = first; i <= last; i++) {
      if (!a.rows[i]) continue;
      const k = p.k[i], y = p.y0 + (i - first) * p.v, t = p.tw[i];
      if (t === Infinity || t <= 0) { ctx.drawImage(img, 0, i * sy, w, sy, -p.axis * p.s * k, y, aw * p.s * k, H); continue; }
      const L0 = Math.max(0, p.axis - t), R0 = Math.min(aw, p.axis + t);
      // middle, widened
      ctx.drawImage(img, L0 * sx, i * sy, (R0 - L0) * sx, sy, (L0 - p.axis) * p.s * k, y, (R0 - L0) * p.s * k, H);
      // sides, moved out
      const edge = t * p.s * k; // where the widened middle ends, each side
      if (p.fill[i]) { // stretch the sides from the middle's edge to where they'd be moved to
        if (L0 > 0) { const x0 = -p.axis * p.s - p.dx[i]; ctx.drawImage(img, 0, i * sy, L0 * sx, sy, x0, y, -edge - x0 + 0.02, H); }
        if (R0 < aw) { const x1 = (aw - p.axis) * p.s + p.dx[i]; ctx.drawImage(img, R0 * sx, i * sy, (aw - R0) * sx, sy, edge - 0.02, y, x1 - edge, H); }
        continue;
      }
      if (L0 > 0) ctx.drawImage(img, 0, i * sy, L0 * sx, sy, (0 - p.axis) * p.s - p.dx[i], y, L0 * p.s + 0.02, H);
      if (R0 < aw) ctx.drawImage(img, R0 * sx, i * sy, (aw - R0) * sx, sy, (R0 - p.axis) * p.s + p.dx[i], y, (aw - R0) * p.s, H);
    }
  }
  // Width over height of what's drawn in a picture.
  function aspect(a) {
    const rows = a.rows.slice(a.first, a.last + 1).filter(Boolean);
    if (!rows.length) return 1;
    const l = Math.min(...rows.map(r => r.l)), r = Math.max(...rows.map(r => r.r));
    return ((r - l) * (a.w / a.aw)) / ((a.last - a.first + 1) * (a.h / a.ah));
  }
  // Hats are sized to the head's width and hang from just above it, so ties and earflaps fall below.
  // Wide brimmed hats get a wider box. Returned as [x, y, width, height, flip, hang].
  function hatBox(a, hw, hh) {
    const brim = aspect(a) > 1.6;
    return [0, brim ? -hh * 0.12 : -hh * 0.2, hw * (brim ? 1.9 : 1.3), hh * 1.7, false, true];
  }
  // A whole picture fitted inside a box (cm), centred on x and standing on the box's bottom edge
  // (or hanging from its top edge, for jewelry). part 'L' or 'R' takes one half of a pair, like one sock or glove;
  // down turns it upside down, so a glove photographed fingers-up hangs fingers-down.
  function drawWhole(ctx, a, x, y, wd, ht, flip, hang, part, down) {
    const { img, w, h, aw, ah, first, last } = a;
    const rows = a.rows.slice(first, last + 1).filter(Boolean);
    let l = Math.min(...rows.map(r => r.l)), r = Math.max(...rows.map(r => r.r));
    if (part) { const m = (l + r) / 2; if (part === 'L') r = m; else l = m; }
    const cw = (r - l) * (w / aw), ch = (last - first + 1) * (h / ah);
    const sc = Math.min(wd / cw, ht / ch), dw = cw * sc, dh = ch * sc;
    const y0 = hang ? y : y + ht - dh;
    ctx.save();
    if (down) { ctx.translate(x, y0 + dh); ctx.scale(flip ? 1 : -1, -1); } else { ctx.translate(x, y0); if (flip) ctx.scale(-1, 1); }
    ctx.drawImage(img, l * (w / aw), first * (h / ah), cw, ch, -dw / 2, 0, dw, dh);
    ctx.restore();
  }

  // The bottom half of a picture (the near side of a ring photographed from above), flipped upside down
  // and stretched to fill the box, so a headband lying in a box reads as one worn over the head.
  function drawArch(ctx, a, x, y, wd, ht) {
    const { img, w, h, aw, ah, first, last } = a;
    const m = Math.round((first + last) / 2);
    const rows = a.rows.slice(m, last + 1).filter(Boolean);
    if (!rows.length) return;
    const l = Math.min(...rows.map(r => r.l)), r = Math.max(...rows.map(r => r.r));
    const cw = (r - l) * (w / aw), ch = (last - m + 1) * (h / ah);
    ctx.save();
    // keep only a band along the arch, so a padded headband photographed from above still reads as a band, not a cap
    ctx.beginPath();
    ctx.ellipse(x, y + ht, wd / 2, ht, 0, Math.PI, 2 * Math.PI);
    ctx.closePath();
    ctx.ellipse(x, y + ht + 0.01, wd / 2 * 0.8, ht * 0.62, 0, Math.PI, 2 * Math.PI);
    ctx.closePath();
    ctx.clip('evenodd');
    ctx.translate(x, y + ht);
    ctx.scale(1, -1);
    ctx.drawImage(img, l * (w / aw), m * (h / ah), cw, ch, -wd / 2, 0, wd, ht);
    ctx.restore();
  }

  function colors() {
    const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
    return { skin: v('--card') || '#f7fbff', line: v('--edge') || '#0f2a8a', soft: v('--p2') || '#c6e2ff', mute: v('--mute') || '#3b5394', pop: v('--pop') || '#2457f5' };
  }

  /* ---------- render: the figure, wearing pieces ----------
     pieces: [{ src, cat, sub }] in any order. opts: { guides, pad, bg } */
  const tokens = new WeakMap();
  async function render(canvas, measurements, pieces = [], opts = {}) {
    const token = {};
    tokens.set(canvas, token);
    const g = geom(measurements);
    const P = paths(g);
    const looksIn = await Promise.all(pieces.map(p => analyze(p.src).then(a => ({ ...p, a }), () => null)));
    if (tokens.get(canvas) !== token) return g;
    const cssW = opts.width || canvas.clientWidth || 200, cssH = opts.height || canvas.clientHeight || 400;
    const dpr = opts.dpr || Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(cssW * dpr); canvas.height = Math.round(cssH * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);
    if (opts.bg) { ctx.fillStyle = opts.bg; ctx.fillRect(0, 0, cssW, cssH); }
    const pad = opts.pad ?? 10, topRoom = g.H * 0.05, guideRoom = opts.guides ? 84 : 0;
    const sc = Math.min((cssH - pad * 2) / (g.H + topRoom + 1), (cssW - pad * 2 - guideRoom) / (g.width + 4));
    ctx.translate((cssW - guideRoom) / 2, pad + topRoom * sc + ((cssH - pad * 2) - (g.H + topRoom + 1) * sc) / 2);
    ctx.scale(sc, sc);
    const c = colors(), lw = (opts.line || 1.4) / sc;

    const fillStroke = (d, fill = c.skin) => { const p = new Path2D(d); ctx.fillStyle = fill; ctx.fill(p); ctx.lineWidth = lw; ctx.strokeStyle = c.line; ctx.lineJoin = 'round'; ctx.stroke(p); };
    const order = { bottom: 1, shoes: 2, top: 3, dress: 3, outer: 4, jewel: 6, acc: 6, bag: 7 };
    const sock = p => p.cat === 'acc' && p.sub === 'socks'; // socks go on before bottoms and shoes
    const rank = p => (sock(p) ? 0.5 : order[p.cat] || 5);
    const worn = looksIn.filter(Boolean).sort((x, y) => rank(x) - rank(y));
    const placed = worn.map(p => ({ ...p, at: place(g, p.a, p) }));
    const torso = placed.filter(p => p.at && p.cat !== 'bottom');
    const firstSleeved = torso.findIndex(p => p.at.sleeves);
    let armsDone = false;
    const arms = () => { if (armsDone) return; armsDone = true; fillStroke(P.armR); fillStroke(P.armL); };

    fillStroke(P.body);
    if (!opts.guides) { // a dress-form seam down the middle
      ctx.save(); ctx.setLineDash([2 / sc * 1.5, 3 / sc * 1.5]); ctx.strokeStyle = c.soft; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(0, g.L.neckBase + 1); ctx.lineTo(0, g.L.crotch - 2); ctx.stroke(); ctx.restore();
    }
    if (firstSleeved < 0 && !torso.length) arms();
    for (const p of placed) {
      if (p.at && p.cat !== 'bottom' && (firstSleeved < 0 ? false : torso.indexOf(p) === firstSleeved)) arms();
      if (sock(p)) {
        // knee-high from just under the knee to the floor, foot turned out; a photo of a pair gives one sock to each leg
        const pair = aspect(p.a) > 0.55, top = g.L.knee + 3, ht = g.L.floor - top + 0.3, cx = (g.legs.lk + g.legs.la) / 2;
        for (const sd of [-1, 1]) drawWhole(ctx, p.a, sd * cx, top, g.W.calf * 1.35, ht, !pair && sd > 0, true, pair ? (sd < 0 ? 'L' : 'R') : null, false);
        continue;
      }
      if ((p.cat === 'bag' || p.cat === 'acc' || p.cat === 'jewel') && !armsDone) arms();
      if (p.at) { drawGarment(ctx, p.a, p.at); continue; }
      if (p.cat === 'shoes') {
        const r = p.a.rows[Math.round((p.a.first + p.a.last) / 2)];
        const ht = (SHOE_H[p.sub] || 0.08) * g.H;
        if (r && r.n >= 2) drawWhole(ctx, p.a, 0, g.L.floor - ht + 0.4, g.legs.la * 2 + 14, ht, false);
        else for (const sd of [1, -1]) drawWhole(ctx, p.a, sd * g.legs.la, g.L.floor - ht + 0.4, Math.min(ht * 1.9, 24), ht, sd < 0);
      } else if (p.cat === 'bag') {
        const ht = ({ tote: 0.2, backpack: 0.24, crossbody: 0.14, clutch: 0.075 })[p.sub] || 0.16;
        const hx = g.hand[0] + 2;
        drawWhole(ctx, p.a, hx, g.wrist[1] - 4, ht * g.H * 1.2, ht * g.H, false);
      } else if (p.cat === 'acc') {
        const hw = g.W.head, hh = g.L.chin;
        const box = ({
          hat: hatBox(p.a, hw, hh), sunglasses: [0, hh * 0.32, hw * 0.98, hh * 0.22],
          jewelry: [0, g.L.neckBase - 1, g.W.neck * 2, g.H * 0.07], scarf: [0, g.L.neckBase - 3, g.W.shoulder * 0.62, g.H * 0.2],
          belt: [0, g.L.waist - 2, g.W.waist + 4, 4],
        })[p.sub] || [0, g.L.neckBase - 1, g.W.neck * 2, g.H * 0.07];
        p.late = [box];
        // A headband seen from the front: the near half of its ring, turned over into an arch across the crown.
        if (p.sub === 'headband') p.late = [[0, -hh * 0.07, hw * 1.1, hh * 0.52, false, true, null, false, 'arch']];
        // A claw clip sits at the back of the head, so from the front it peeks out at one side.
        if (p.sub === 'hairclip') p.late = [[hw * 0.47, -hh * 0.05, hw * 0.42, hh * 0.48, false, true]];
        if (p.sub === 'gloves') { // one glove on each hand, fingers down
          const pair = aspect(p.a) > 0.7, cx = (g.wrist[0] + g.hand[0]) / 2, top = g.wrist[1] - 5, ht = g.hand[1] - g.wrist[1] + 6.5, wd = g.W.wrist * 2.6;
          p.late = [[cx, top, wd, ht, false, true, pair ? 'L' : null, true], [-cx, top, wd, ht, true, true, pair ? 'R' : null, true]];
        } // drawn after the head so hats and glasses sit on top (a box may say to hang from its top)
        continue;
      } else if (p.cat === 'jewel') {
        // Earrings hang from the ears, necklaces from the neck; bracelets, watches and rings go on the hand without the bag.
        const hw = g.W.head, hh = g.L.chin;
        const mid = p.a.rows[Math.round((p.a.first + p.a.last) / 2)];
        const wx = -g.wrist[0], wy = g.wrist[1];
        if (p.sub === 'earrings') {
          // a pair side by side gives one earring to each ear; a single one is worn on both
          const pair = mid && mid.n >= 2, ex = hw * 0.47, ey = hh * 0.56, ew = hw * 0.22, eh = hh * 0.27;
          p.late = [[-ex, ey, ew, eh, false, true, pair ? 'L' : null], [ex, ey, ew, eh, !pair, true, pair ? 'R' : null]];
        } else if (p.sub === 'bracelet' || p.sub === 'watch') {
          p.late = [[wx, wy - 4.4, g.W.wrist * 1.8, p.sub === 'watch' ? 5.5 : 4.6, false, true]];
        } else if (p.sub === 'ring') {
          const t = 0.55;
          p.late = [[-(g.wrist[0] + (g.hand[0] - g.wrist[0]) * t), wy + (g.hand[1] - wy) * t - 1.3, 2.6, 2.6, false, true]];
        } else {
          p.late = [[0, g.L.neckBase - 1.2, g.W.neck * 2.1, g.H * 0.09, false, true]];
        }
        continue;
      }
    }
    arms();
    fillStroke(P.head);
    // neck line over collars
    for (const p of placed) for (const b of p.late || []) (b[8] === 'arch' ? drawArch : drawWhole)(ctx, p.a, b[0], b[1], b[2], b[3], !!b[4], !!b[5], b[6], !!b[7]);

    if (opts.guides) {
      const lines = [['bust', 'Bust'], ['waist', 'Waist'], ['hip', 'Hips']];
      const val = { bust: g.m.bust, waist: g.m.waist, hip: g.m.hips };
      ctx.save();
      ctx.font = `700 ${12 / sc}px ${getComputedStyle(document.body).fontFamily}`;
      ctx.textBaseline = 'middle';
      for (const [k, lab] of lines) {
        const y = g.L[k], x0 = -g.half(y) - 3, x1 = g.width / 2 + 2;
        ctx.setLineDash([3 / sc, 3 / sc]); ctx.strokeStyle = c.pop; ctx.lineWidth = lw;
        ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
        ctx.setLineDash([]); ctx.fillStyle = c.line;
        ctx.fillText(`${lab} ${Math.round(val[k])}`, x1 + 2, y);
      }
      ctx.restore();
    }
    return g;
  }

  return { FIELDS, clean, fill, geom, paths, render };
})();
