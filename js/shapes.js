/* Drawn garment illustrations, used for pieces that have no photo.
   Each shape is drawn in a 100x100 box. The shape is picked from the
   category, then refined by words in the piece's name ("skirt", "boots"…). */
const Shapes = (() => {
  // f: filled in the garment colour (or pattern)
  // s: [path, width] stroked in the garment colour (straps, chains)
  // sole: filled in a darker tone
  // x: detail lines (seams, laces) drawn faintly
  const LONG = 'M36 12 L22 16 Q12 20 10 34 L6 84 L18 86 L24 46 L26 90 L74 90 L76 46 L82 86 L94 84 L90 34 Q88 20 78 16 L64 12 Q50 22 36 12 Z';
  const DEF = {
    tee: { f: ['M35 12 L20 18 L6 34 L17 44 L26 37 L26 90 L74 90 L74 37 L83 44 L94 34 L80 18 L65 12 Q50 24 35 12 Z'], x: 'M38 13.5 Q50 22.5 62 13.5 M26 84 L74 84' },
    tank: { f: ['M34 8 L40 8 Q42 24 50 24 Q58 24 60 8 L66 8 Q66 26 76 36 L78 90 L22 90 L24 36 Q34 26 34 8 Z'], x: 'M23 84 L77 84' },
    long: { f: [LONG], x: 'M7 79 L19 81 M81 81 L93 79 M26 85 L74 85 M39 13.5 Q50 21 61 13.5' },
    shirt: { f: [LONG], x: 'M50 21 L50 90 M36 12 L44 25 L50 21 L56 25 L64 12 M7 79 L19 81 M81 81 L93 79' },
    hoodie: { f: [LONG], x: 'M36 12 Q34 0 50 1 Q66 0 64 12 M46 22 L45 36 M54 22 L55 36 M34 62 L66 62 L62 78 L38 78 Z M26 85 L74 85' },
    pants: { f: ['M28 8 L72 8 L78 92 L57 92 L50 32 L43 92 L22 92 Z'], x: 'M28 15 L72 15 M50 15 L50 30 M34 15 Q36 24 29 27 M66 15 Q64 24 71 27' },
    shorts: { f: ['M25 18 L75 18 L81 68 L56 70 L50 42 L44 70 L19 68 Z'], x: 'M25 25 L75 25 M50 25 L50 40' },
    skirt: { f: ['M33 12 L67 12 L84 84 Q50 92 16 84 Z'], x: 'M33 19 L67 19 M43 20 L37 86 M57 20 L63 86' },
    dress: { f: ['M38 6 L43 6 Q50 15 57 6 L62 6 L63 26 Q59 34 61 40 L82 92 Q50 99 18 92 L39 40 Q41 34 37 26 Z'], x: 'M38 31 Q50 36 62 31' },
    jacket: { f: ['M36 10 L20 16 Q12 20 10 32 L6 82 L18 84 L24 44 L24 88 L76 88 L76 44 L82 84 L94 82 L90 32 Q88 20 80 16 L64 10 L50 42 Z'], x: 'M36 10 L44 30 L50 42 M64 10 L56 30 L50 42 M50 42 L50 88 M30 64 L40 64 M60 64 L70 64' },
    coat: { f: ['M36 6 L20 12 Q12 16 10 28 L6 80 L18 82 L24 40 L19 96 L81 96 L76 40 L82 82 L94 80 L90 28 Q88 16 80 12 L64 6 L50 36 Z'], x: 'M36 6 L44 26 L50 36 M64 6 L56 26 L50 36 M50 36 L50 96 M23 58 L77 58' },
    sneaker: { f: ['M9 66 L11 44 Q12 37 20 37 Q26 41 32 39 L42 33 L52 27 Q57 25 61 30 L70 43 Q86 47 93 57 Q96 61 95 66 Z'], sole: 'M7 66 L96 66 Q97 74 92 77 L12 77 Q6 77 7 70 Z', x: 'M45 32 L52 40 M51 28 L58 36 M39 36 L46 43 M70 43 Q82 51 94 60 M24 58 Q44 49 62 52' },
    boot: { f: ['M28 10 L58 10 L60 52 Q84 56 92 68 L92 82 L24 82 L26 50 Z'], sole: 'M22 82 L94 82 L94 90 L22 90 Z', x: 'M28 18 L58 18' },
    tallboot: { f: ['M34 3 L60 3 L61 67 Q80 69 89 78 L89 87 L30 87 L32 68 Z'], sole: 'M28 87 L91 87 L91 95 L28 95 Z', x: 'M57 7 L58 64 M34 9 L60 9' },
    snowboot: { f: ['M22 8 Q32 2 42 7 Q52 2 62 7 Q72 2 76 9 L74 30 Q80 35 75 41 L75 62 Q91 64 93 76 L93 85 L19 85 L21 60 L21 41 Q16 35 22 30 Z'], sole: 'M17 85 L95 85 L94 94 L18 94 Z', x: 'M22 30 Q48 37 75 30 M21 41 Q48 47 75 41 M38 46 L58 58 M58 46 L38 58 M30 16 L30 24 M44 14 L44 24 M58 15 L58 24 M68 16 L68 24' },
    heel: { f: ['M6 80 Q4 70 16 68 Q30 66 40 60 Q60 48 70 46 Q80 44 86 38 Q92 34 92 42 L90 52 L86 90 L81 90 L80 58 Q62 62 50 72 Q38 82 20 82 Q8 82 6 80 Z'], x: 'M30 66 Q52 58 84 41' },
    flat: { f: ['M6 76 Q6 64 20 62 Q36 60 52 63 Q70 65 86 60 Q94 58 95 66 L95 74 Q94 80 86 80 L12 80 Q6 80 6 76 Z'], x: 'M20 63 Q40 70 60 64' },
    tote: { f: ['M14 38 L86 38 L80 92 L20 92 Z'], s: [['M32 38 Q32 12 50 12 Q68 12 68 38', 5]], x: 'M15 46 L85 46' },
    cross: { f: ['M18 48 Q18 40 26 40 L74 40 Q82 40 82 48 L82 84 Q82 90 76 90 L24 90 Q18 90 18 84 Z'], s: [['M22 43 L50 6 L78 43', 2.5]], x: 'M18 52 Q50 76 82 52' },
    hat: { f: ['M28 58 Q28 22 50 22 Q72 22 72 58 Z', 'M4 62 Q50 46 96 62 Q50 78 4 62 Z'], x: 'M29 50 Q50 45 71 50' },
    glasses: { f: ['M8 40 L44 40 L42 58 Q40 70 26 70 Q12 70 10 58 Z', 'M56 40 L92 40 L90 58 Q88 70 74 70 Q60 70 58 58 Z'], s: [['M44 45 Q50 38 56 45', 3], ['M8 41 L2 36 M92 41 L98 36', 3]] },
    scarf: { f: ['M30 6 L50 6 L52 92 L32 92 Z', 'M50 6 L70 6 L68 80 L50 82 Z'], x: 'M35 92 L35 98 M40 92 L40 98 M45 92 L45 98 M50 92 L50 98 M30 14 L70 14' },
    necklace: { f: ['M50 66 L58 76 L50 88 L42 76 Z'], s: [['M20 8 Q22 60 50 66 Q78 60 80 8', 2.5]] },
    earrings: { f: ['M30 36 C19 52 19 70 30 74 C41 70 41 52 30 36 Z', 'M70 36 C59 52 59 70 70 74 C81 70 81 52 70 36 Z'], s: [['M30 36 L30 22 Q30 13 37 15', 2.5], ['M70 36 L70 22 Q70 13 77 15', 2.5]], x: 'M26 56 Q30 50 34 56 M66 56 Q70 50 74 56' },
    bracelet: { f: ['M8 52 A42 24 0 1 1 92 52 A42 24 0 1 1 8 52 Z M20 52 A30 14 0 1 0 80 52 A30 14 0 1 0 20 52 Z'], x: 'M50 28 L50 38 M22 38 L28 44 M78 38 L72 44' },
    ring: { f: ['M18 64 A32 26 0 1 1 82 64 A32 26 0 1 1 18 64 Z M28 64 A22 17 0 1 0 72 64 A22 17 0 1 0 28 64 Z', 'M50 12 L63 25 L50 40 L37 25 Z'], x: 'M37 25 L63 25 M44 25 L50 13 L56 25' },
    watch: { f: ['M38 4 L62 4 L60 96 L40 96 Z', 'M28 50 A22 22 0 1 1 72 50 A22 22 0 1 1 28 50 Z'], x: 'M50 50 L50 37 M50 50 L59 55 M50 30 L50 32 M50 68 L50 70 M30 50 L32 50 M68 50 L70 50 M44 12 L56 12 M44 88 L56 88' },
    gloves: { f: ['M10 96 L10 60 L4 47 Q1 41 6 39 Q9 38 12 42 L16 50 L16 18 Q16 13 20 13 Q24 13 24 18 L24 38 L25 10 Q25 5 29 5 Q33 5 33 10 L33 38 L34 13 Q34 8 38 8 Q42 8 42 13 L42 40 L43 25 Q43 21 46 21 Q49 21 49 25 L48 62 L44 96 Z', 'M90 96 L90 60 L96 47 Q99 41 94 39 Q91 38 88 42 L84 50 L84 18 Q84 13 80 13 Q76 13 76 18 L76 38 L75 10 Q75 5 71 5 Q67 5 67 10 L67 38 L66 13 Q66 8 62 8 Q58 8 58 13 L58 40 L57 25 Q57 21 54 21 Q51 21 51 25 L52 62 L56 96 Z'], x: 'M10 86 L45 86 M90 86 L55 86' },
    socks: { f: ['M24 4 L44 4 L44 70 Q45 84 36 90 L24 96 Q14 99 10 93 Q7 87 14 83 L24 76 Z', 'M76 4 L56 4 L56 70 Q55 84 64 90 L76 96 Q86 99 90 93 Q93 87 86 83 L76 76 Z'], x: 'M24 13 L44 13 M24 17 L44 17 M76 13 L56 13 M76 17 L56 17' },
    headband: { f: ['M8 90 Q6 14 50 12 Q94 14 92 90 L78 90 Q78 30 50 28 Q22 30 22 90 Z'], x: 'M15 70 Q16 22 50 20 Q84 22 85 70' },
    clip: { f: ['M18 30 Q18 16 32 16 L68 16 Q82 16 82 30 L82 50 Q82 60 72 60 L28 60 Q18 60 18 50 Z', 'M22 58 L28 88 L36 58 Z M40 58 L45 92 L52 58 Z M56 58 L61 92 L68 58 Z M72 58 L76 86 L80 58 Z'], x: 'M24 30 L76 30' },
    bikinitop: { f: ['M12 74 Q14 46 37 22 L47 72 Q30 80 12 74 Z', 'M53 72 L63 22 Q86 46 88 74 Q70 80 53 72 Z'], s: [['M37 22 L31 4 M63 22 L69 4', 2.5], ['M12 74 L2 76 M88 74 L98 76 M46 70 L54 70', 2.5]] },
    brief: { f: ['M8 30 L92 30 Q84 46 62 56 L56 80 L44 80 L38 56 Q16 46 8 30 Z'], x: 'M10 35 L90 35' },
    belt: { f: ['M4 42 L96 42 L96 58 L4 58 Z'], s: [['M58 36 L76 36 L76 64 L58 64 Z', 3.5]], x: 'M84 50 L84 50.5 M90 50 L90 50.5' },
  };

  function pick(item) {
    if (item.shape && DEF[item.shape]) return item.shape;
    const n = (item.name || '').toLowerCase();
    const has = re => re.test(n);
    switch (item.cat) {
      case 'top':
        if (has(/bikini|swim|bandeau/)) return 'bikinitop';
        if (has(/tank|cami|halter|bralette|crop top/)) return 'tank';
        if (has(/hood/)) return 'hoodie';
        if (has(/\btee\b|t-?shirt|t shirt|tshirt/)) return 'tee';
        if (has(/shirt|blouse|button/)) return 'shirt';
        if (has(/sweat|knit|jumper|cardigan|turtle|long ?sleeve|pullover|crew/)) return 'long';
        return 'tee';
      case 'bottom':
        if (has(/bikini|swim/)) return 'brief';
        if (has(/skirt/)) return 'skirt';
        if (has(/short/)) return 'shorts';
        return 'pants';
      case 'dress': return 'dress';
      case 'outer':
        if (has(/hood|zip-?up/)) return 'hoodie';
        if (has(/coat|trench|parka|overcoat|puffer/)) return 'coat';
        return 'jacket';
      case 'shoes':
        if (has(/moon|snow|apr[eè]s|fur|ugg|shearling/)) return 'snowboot';
        if (has(/knee|tall|riding|thigh|high boot/)) return 'tallboot';
        if (has(/boot/)) return 'boot';
        if (has(/heel|pump|stiletto|sandal|mule|slingback/)) return 'heel';
        if (has(/flat|loafer|ballet|mary|slipper|moccasin/)) return 'flat';
        return 'sneaker';
      case 'bag':
        if (has(/cross|clutch|purse|shoulder|mini|baguette|wallet/)) return 'cross';
        return 'tote';
      case 'jewel':
        if (has(/earring|stud|hoop|drop/)) return 'earrings';
        if (has(/bracelet|bangle|cuff|anklet/)) return 'bracelet';
        if (has(/watch/)) return 'watch';
        if (has(/\bring|signet|band/)) return 'ring';
        return 'necklace';
      case 'acc':
        if (has(/glass|sunnies|shades|goggle/)) return 'glasses';
        if (has(/scarf|shawl|wrap/)) return 'scarf';
        if (has(/headband|hairband|alice band|hair hoop/)) return 'headband';
        if (has(/claw|hair ?clip|barrette|hairpin|bobby pin|scrunchie/)) return 'clip';
        if (has(/belt/)) return 'belt';
        if (has(/glove|mitten|mitt\b/)) return 'gloves';
        if (has(/sock|tights|stocking|legging warmer|leg warmer/)) return 'socks';
        if (has(/neck|jewel|earring|bracelet|ring|chain|pendant|watch/)) return 'necklace';
        return 'hat';
    }
    return 'tee';
  }

  const HEX = /^#[0-9a-f]{6}$/i;
  const safe = (c, d) => (HEX.test(c || '') ? c : d);
  function rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
  function hex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
  function lum(h) { const [r, g, b] = rgb(h); return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }
  function mixc(h, t, k) { const a = rgb(h), b = rgb(t); return hex(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k); }
  // An outline that reads against both the garment and the card behind it.
  function outline(c) { return lum(c) < 0.22 ? mixc(c, '#ffffff', 0.28) : mixc(c, '#1b1020', 0.38); }

  let n = 0;
  function patternDef(id, pat, c, c2) {
    if (pat === 'stripes') return `<pattern id="${id}" width="100" height="9" patternUnits="userSpaceOnUse"><rect width="100" height="9" fill="${c}"/><rect y="5" width="100" height="4" fill="${c2}"/></pattern>`;
    if (pat === 'checks') return `<pattern id="${id}" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${c}"/><rect width="12" height="4" fill="${c2}" opacity=".55"/><rect width="4" height="12" fill="${c2}" opacity=".55"/></pattern>`;
    if (pat === 'dots') return `<pattern id="${id}" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="${c}"/><circle cx="4.5" cy="4.5" r="1.7" fill="${c2}"/></pattern>`;
    return '';
  }

  function svg(item, cls = '') {
    const key = pick(item);
    const s = DEF[key];
    const c = safe(item.color, '#9b9ba0');
    const c2 = safe(item.color2, lum(c) > 0.5 ? '#1f2c4c' : '#f7f7f4');
    const line = outline(c);
    const id = 'g' + (++n);
    const pat = ['stripes', 'checks', 'dots'].includes(item.pattern) ? item.pattern : '';
    const fill = pat ? `url(#${id}p)` : c;
    const soleC = lum(c) < 0.22 ? mixc(c, '#ffffff', 0.18) : mixc(c, '#2a1a1f', 0.45);
    let out = `<svg class="shape ${cls}" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><defs>${patternDef(id + 'p', pat, c, c2)}<linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient></defs><g stroke="${line}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">`;
    for (const d of s.f) out += `<path d="${d}" fill="${fill}"/><path d="${d}" fill="url(#${id}s)" stroke="none"/>`;
    if (s.sole) out += `<path d="${s.sole}" fill="${soleC}"/>`;
    for (const [d, w] of s.s || []) out += `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
    if (s.x) out += `<path d="${s.x}" fill="none" stroke-opacity=".55" stroke-width="1.1"/>`;
    return out + '</g></svg>';
  }

  return { svg, pick, rgb, hex, lum, mixc };
})();
