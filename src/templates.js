// Shared caption engine. frontend/templates.js and backend/src/templates.js must be identical,
// so the browser preview and the exported MP4 use the same layout.

const W_NOTO = [260,286,472,646,572,901,750,266,339,339,545,572,285,322,285,413,572,572,572,572,572,572,572,572,572,572,285,285,572,572,572,477,897,690,672,637,740,560,549,724,765,389,331,664,565,943,813,796,628,796,660,551,579,756,650,967,667,624,579,331,413,331,572,411,362,604,633,514,633,591,387,633,657,305,305,620,305,982,657,619,633,633,454,497,434,657,569,856,578,569,488,394,551,394,572];

// a / d = the font's ascent and descent (in em). libass sizes text by a + d.
export const FONTS = {
  tight: { ass: 'CS Tight', css: 'CS Tight', weight: 400, a: 1.105, d: 0.3193, w: [188,334,564,628,632,847,656,329,354,354,559,658,343,443,327,373,681,414,610,639,662,633,650,563,653,650,327,334,658,658,658,554,1034,743,636,732,702,589,557,738,720,257,551,674,542,896,701,760,624,762,634,632,649,697,743,1035,710,717,652,354,373,354,466,457,447,562,610,568,610,573,369,612,610,256,256,566,256,900,608,591,610,610,393,547,369,607,567,834,557,567,554,460,361,460,658] },
  tighti: { ass: 'CS Tight Italic', css: 'CS Tight Italic', weight: 400, a: 1.105, d: 0.3193, w: [188,334,564,628,632,847,656,329,354,348,559,658,343,443,330,373,681,417,610,639,662,633,649,563,654,649,330,335,658,658,658,554,1034,744,636,732,702,589,557,738,720,258,551,674,542,896,701,760,624,763,642,632,649,697,744,1035,710,717,652,354,370,354,466,457,448,562,610,569,610,574,366,611,610,255,256,566,256,900,608,591,611,610,394,547,369,607,567,834,557,567,556,460,361,460,658] },
  tightm: { ass: 'CS Tight Medium', css: 'CS Tight Medium', weight: 400, a: 1.105, d: 0.3193, w: [211,292,489,606,611,806,625,289,334,334,506,635,297,428,282,341,630,385,584,614,628,594,609,540,610,609,282,292,635,635,635,507,962,686,620,707,687,570,548,717,706,237,523,640,528,871,704,737,606,738,613,611,622,696,686,972,652,667,615,334,341,334,444,431,417,540,586,541,586,553,341,587,577,223,223,531,223,862,574,570,586,586,359,511,343,571,539,800,525,539,524,417,321,417,635] },
  mont: { ass: 'CS Mont', css: 'CS Mont', weight: 400, a: 1.109, d: 0.453, w: [291,301,462,730,647,897,752,242,369,369,453,609,283,388,283,415,685,405,599,603,700,607,649,632,669,649,283,283,609,609,609,597,1036,786,769,730,826,672,642,770,806,339,557,752,610,954,806,846,737,846,740,647,635,786,766,1184,737,693,679,389,415,389,610,500,600,628,695,603,698,642,406,705,696,313,320,677,313,1045,696,666,695,695,443,547,447,692,620,956,619,620,556,414,314,414,609] },
  monti: { ass: 'CS Mont Italic', css: 'CS Mont Italic', weight: 400, a: 1.109, d: 0.453, w: [291,301,462,730,648,897,752,242,369,369,453,609,283,388,283,415,685,405,599,603,700,607,649,632,669,649,283,283,609,609,609,597,1036,786,769,738,826,672,642,770,806,339,550,752,610,954,806,846,737,846,740,647,635,772,766,1172,737,710,679,389,415,389,610,500,600,695,695,606,698,638,406,705,696,312,319,673,313,1045,696,665,695,695,443,547,448,692,620,961,619,620,556,414,314,414,609] },
  serif: { ass: 'CS Serif', css: 'CS Serif', weight: 400, a: 1.159, d: 0.251, w: [256,331,422,621,629,806,879,242,408,409,481,572,298,506,290,458,640,381,545,528,542,476,580,509,585,568,322,328,591,645,593,502,868,661,694,700,787,632,596,750,828,406,699,761,611,933,843,793,661,848,726,598,688,698,670,1008,755,755,660,383,490,384,525,744,325,570,561,474,591,483,348,479,581,329,310,565,308,871,611,543,594,566,484,433,359,607,522,678,578,483,470,380,386,379,644] },
  script: { ass: 'CS Script', css: 'CS Script', weight: 400, a: 0.9717, d: 0.3013, w: [208,327,338,543,434,667,451,191,366,366,366,415,238,317,232,378,427,228,376,411,439,388,411,342,400,399,338,343,342,429,342,536,718,587,684,568,785,602,581,632,750,280,642,717,721,772,647,638,722,680,733,668,567,740,668,896,589,665,615,366,378,366,500,385,400,407,373,365,412,317,360,418,393,203,221,368,258,608,391,366,391,409,349,368,215,396,364,554,371,390,359,439,375,439,387] },
  anton: { ass: 'CS Anton', css: 'CS Anton', weight: 400, a: 1.4043, d: 0.3291, w: [234,229,429,546,462,1057,520,214,291,291,452,355,236,311,229,405,494,331,494,494,494,494,494,494,494,494,242,245,321,311,321,492,864,485,479,474,493,412,399,485,499,227,466,472,397,746,498,486,472,494,477,461,396,474,469,712,484,446,410,318,405,318,474,365,317,483,501,491,498,488,280,504,505,243,263,491,248,758,499,497,501,498,347,475,305,499,461,696,459,461,386,340,216,340,493] },
  antoni: null,
  noto:   { ass: 'Noto Sans', css: 'Noto Sans', weight: 700, bold: true, a: 1.069, d: 0.293, w: W_NOTO },
  deva:   { ass: 'Noto Sans Devanagari', css: 'Noto Sans Devanagari', weight: 700, bold: true, a: 0.896, d: 0.408, w: W_NOTO },
  telugu: { ass: 'Noto Sans Telugu', css: 'Noto Sans Telugu', weight: 700, bold: true, a: 0.869, d: 0.483, w: W_NOTO },
};
FONTS.antoni = { ...FONTS.anton, italic: true };

const WHITE = '#FFFFFF';
// Sizes are fractions of the video's short side. overlap = how far a line tucks into the one above (in em of the smaller line).
// kind: hero = one big word with small words around it, stack = two lines, line = one flowing line
// fx = the texture inside the letters
export const FX = {
  grain: { file: 'texture.png', blend: 'grainmerge', css: 'overlay', opacity: 0.85 },
  dodge: { file: 'dodge.png', blend: 'dodge', css: 'color-dodge', opacity: 1 },
  slice: { file: 'slice.png', blend: 'grainmerge', css: 'overlay', opacity: 0.9 },
};

export const TEMPLATES = {
  editorial:{ name: 'Editorial', kind: 'stack', per: 5, accent: '#FF1E1E', overlap: 0.34, flag: true,
              top: { font: 'serif', size: 0.16 }, bottom: { font: 'tight', size: 0.098 } },
  lime:     { name: 'Lime', kind: 'hero', per: 2, accent: '#8CF21A', fx: 'dodge', big: { font: 'tight', size: 0.32, gradient: ['#8CF500', '#9CF59A'], glow: 0.12 },
              small: { font: 'tightm', size: 0.065 } },
  sunny:    { name: 'Sunny', kind: 'hero', per: 8, accent: '#FFC400', overlap: 0.62, big: { font: 'tighti', size: 0.26, gradient: ['#FFE21A', '#FFB000'], glow: 0.05 },
              small: { font: 'tight', size: 0.083 }, lower: true, align: ['left', 'right'] },
  friends:  { name: 'Dot', kind: 'hero', per: 3, accent: '#FF7A1A', overlap: 0.34, big: { font: 'tighti', size: 0.2, color: WHITE },
              small: { font: 'tight', size: 0.11 }, lower: true, dot: true },
  neon:     { name: 'Neon', kind: 'hero', per: 3, accent: '#17FF05', overlap: -0.1, big: { font: 'tight', size: 0.22, glow: 0.16, upper: true },
              small: { font: 'tightm', size: 0.078, glow: 0.07, glowColor: WHITE }, lower: true, align: ['left', 'right'] },
  impact:   { name: 'Impact', kind: 'hero', per: 2, accent: '#FF5F00', overlap: 0.66, big: { font: 'tight', size: 0.34, gradient: ['#FF7A00', '#FF5200'] },
              small: { font: 'tight', size: 0.17 }, align: ['left', 'right'], bigOnTop: true },
  duo:      { name: 'Duo', kind: 'stack', per: 6, accent: '#E9E93A', overlap: 0.1,
              top: { font: 'anton', size: 0.12, upper: true, accent: true, glow: 0.14, gradient: 'soft' },
              bottom: { font: 'script', size: 0.135, glow: 0.12, glowColor: WHITE } },
  amber:    { name: 'Amber', kind: 'stack', per: 3, accent: '#FFB000', overlap: 0.06, shortTop: true, fx: 'slice',
              top: { font: 'antoni', size: 0.085, upper: true, accent: true, glow: 0.2, glowColor: '#FF4A00', gradient: ['#FFD21E', '#F08000'] },
              bottom: { font: 'anton', size: 0.14, upper: true, accent: true, glow: 0.2, glowColor: '#FF5500', gradient: ['#FFD81E', '#E89000'] } },
  hooks:    { name: 'Hooks', kind: 'stack', per: 6, accent: '#4A3CFF', overlap: 0.04,
              top: { font: 'mont', size: 0.105, upper: true, gradient: ['#FFFFFF', '#D9DCFF'], glow: 0.07, glowColor: '#8F9BFF' },
              bottom: { font: 'monti', size: 0.105, upper: true, accent: true, gradient: ['#6B25FF', '#2FA8FF'], glow: 0.1, glowColor: '#3A35FF' } },
  gradient: { name: 'Gradient', kind: 'hero', per: 3, accent: '#4FBF26', overlap: 0.55, big: { font: 'tight', size: 0.29, gradient: ['#0B2A6B', '#57C51C'], sideways: true },
              small: { font: 'tightm', size: 0.082 }, lower: true, align: ['left', 'center'] },
  pop:      { name: 'Pop', kind: 'line', per: 3, accent: '#FFD60A', line: { font: 'tight', size: 0.09, upper: true, glow: 0.05 } },
  karaoke:  { name: 'Karaoke', kind: 'line', per: 5, accent: '#3B9BFF', line: { font: 'tight', size: 0.068, glow: 0.05 } },
  reveal:   { name: 'Reveal', kind: 'line', per: 4, accent: '#47F5A1', line: { font: 'mont', size: 0.066, glow: 0.05 } },
  single:   { name: 'One word', kind: 'line', per: 1, accent: '#FF5C93', line: { font: 'anton', size: 0.17, upper: true, glow: 0.12 } },
  clean:    { name: 'Clean', kind: 'line', per: 6, accent: '#9CC3FF', line: { font: 'tightm', size: 0.058 } },
};

export function groupWords(words, per) {
  const out = [];
  let group = [];
  for (const w of words) {
    const prev = group[group.length - 1];
    if (prev && (group.length >= per || w.start - prev.end > 0.6 || /[.?!।]$/.test(prev.text))) { out.push(group); group = []; }
    group.push(w);
  }
  if (group.length) out.push(group);
  return out;
}

// The bundled fonts are Latin only, so Indian and Arabic scripts use Noto.
const fontFor = (key, text) => {
  if (/[\u0C00-\u0C7F]/.test(text)) return 'telugu';
  if (/[\u0900-\u097F]/.test(text)) return 'deva';
  if (/[\u0980-\u0DFF\u0600-\u06FF]/.test(text)) return 'noto';
  return key;
};

export function measure(text, fontKey, em, tight = 0) {
  let units = 0, n = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0);
    if (/\p{M}/u.test(ch)) continue;
    units += c >= 32 && c < 127 ? FONTS[fontKey].w[c - 32] : c < 0x250 ? 560 : c >= 0x0C00 && c <= 0x0D7F ? 1080 : 760;
    n++;
  }
  return (units / 1000 + tight * n) * em;
}

export function mix(hex, other, p) {
  const a = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const b = [1, 3, 5].map((i) => parseInt(other.slice(i, i + 2), 16));
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * p).toString(16).padStart(2, '0')).join('').toUpperCase();
}

const clampNum = (v, lo, hi, def) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.min(hi, Math.max(lo, Number(v))) : def);
// Colour of the light a line gives off (black = none). Used by the preview and the export.
export function lightColor(row, color, strength) {
  const power = row.glow ? Math.min(1, 0.6 + row.glow.size * 5) : 0.36;
  const base = row.glow ? row.glow.color : color;
  return mix('#000000', base, Math.min(1, power * strength));
}

export function normalizeStyle(s = {}) {
  return {
    style: Object.hasOwn(TEMPLATES, s.style) ? s.style : 'gradient',
    position: clampNum(s.position, 10, 90, 72),
    scale: clampNum(s.scale, 0.6, 1.5, 1),
    glow: clampNum(s.glow, 0, 2, 1),
    texture: s.texture !== false,
    accent: /^#[0-9a-f]{6}$/i.test(s.accent || '') ? s.accent.toUpperCase() : null,
  };
}

const joined = (segs) => segs.map((s, i) => (i && !s.glue ? ' ' : '') + s.text).join('');

// Returns caption groups: { start, end, rows: [{ font, em, x, y, width, z, segs, ... }] } in video pixels.
export function layout(words, style, width, height) {
  const opt = normalizeStyle(style);
  const t = TEMPLATES[opt.style];
  const unit = Math.min(width, height) * opt.scale;
  const accent = opt.accent || t.accent;
  const custom = opt.accent && opt.accent !== t.accent.toUpperCase();
  const maxW = width * 0.94;
  const groups = groupWords(words.filter((w) => w.text.trim()), t.per);

  return groups.map((g, gi) => {
    const start = g[0].start;
    const end = Math.max(start + 0.05, Math.min(g[g.length - 1].end + 0.35, groups[gi + 1]?.[0].start ?? Infinity));
    const rows = [];

    const addRow = (list, spec, extra = {}) => {
      const segs = list.map((w) => {
        let text = w.text.trim();
        if (t.lower && !spec.upper) text = text.toLowerCase();
        if (spec.upper) text = text.toUpperCase();
        return { text, color: spec.color || (spec.accent ? accent : WHITE), show: w.start, hl: w.hl };
      });
      const font = fontFor(spec.font, joined(segs));
      let em = unit * spec.size;
      const wide = measure(joined(segs), font, em);
      if (t.kind !== 'line' && wide > maxW) em *= maxW / wide;
      let gradient = null;
      if (spec.gradient) {
        if (spec.gradient === 'soft') gradient = [mix(accent, WHITE, 0.25), mix(accent, '#8A7A00', 0.25)];
        else if (custom && (spec.accent || spec === t.big)) gradient = [mix(accent, spec.sideways ? '#000000' : WHITE, spec.sideways ? 0.55 : 0.35), accent];
        else gradient = spec.gradient;
      }
      const glow = spec.glow ? { color: spec.glowColor || (gradient ? gradient[0] : spec.color || accent), size: spec.glow } : null;
      const row = { font, em, segs, gradient, sideways: !!spec.sideways, glow, z: 1, overlap: 0, align: 'center', ...extra };
      rows.push(row);
      return row;
    };

    if (t.kind === 'hero') {
      let h = g.findIndex((w) => w.hl);
      if (h < 0) h = g.reduce((best, w, i) => (w.text.length > g[best].text.length ? i : best), 0);
      const [left, right] = t.align || ['center', 'center'];
      if (h > 0) addRow(g.slice(0, h), t.small, { align: left, z: t.bigOnTop ? 1 : 3 });
      const big = addRow([g[h]], { ...t.big, color: t.big.color || accent }, { big: true, popAt: g[h].start, popFrom: 0.7, z: 2 });
      if (t.big.gradient) big.gradient = custom ? [mix(accent, t.big.sideways ? '#000000' : WHITE, t.big.sideways ? 0.55 : 0.35), accent] : t.big.gradient;
      if (t.dot) big.segs.push({ text: '.', color: accent, show: g[h].start, glue: true });
      if (h < g.length - 1) addRow(g.slice(h + 1), t.small, { align: right, z: 3 });
      rows.forEach((r, i) => { if (i) r.overlap = t.overlap || 0; });
    } else if (t.kind === 'stack') {
      const cut = g.length === 1 ? 1 : t.shortTop ? 1 : Math.ceil(g.length / 2);
      const top = addRow(g.slice(0, cut), t.top, { popAt: start, popFrom: 0.85, z: 1 });
      if (t.flag) {
        const red = top.segs.findIndex((s) => s.hl);
        top.segs[red < 0 ? top.segs.length - 1 : red].color = accent;
      }
      if (cut < g.length) {
        const bottom = addRow(g.slice(cut), t.bottom, { popAt: g[cut].start, popFrom: 0.85, z: 2, overlap: t.overlap });
        if (t.flag) {
          // two-colour keyword in the second line
          const i = bottom.segs.findIndex((s) => s.hl);
          const s = bottom.segs[i];
          if (s && /^[\x20-\x7E]+$/.test(s.text) && s.text.length > 3) {
            const half = Math.ceil(s.text.length / 2);
            bottom.segs.splice(i, 1, { ...s, text: s.text.slice(0, half), color: '#FFB21A' }, { ...s, text: s.text.slice(half), color: '#2FD43A', glue: true });
          }
        }
      }
    } else {
      // One flowing line, wrapped by hand so the preview and the export break in the same place.
      const size = unit * t.line.size;
      const lines = [[]];
      for (const w of g) {
        const cur = lines[lines.length - 1];
        const next = [...cur, w].map((x) => (t.line.upper ? x.text.toUpperCase() : x.text)).join(' ');
        if (cur.length && measure(next, t.line.font, size * 1.08) > maxW) lines.push([w]); else cur.push(w);
      }
      lines.forEach((line) => {
        const r = addRow(line, t.line);
        const wide = measure(joined(r.segs), r.font, r.em * 1.08);
        if (wide > maxW) r.em *= maxW / wide;
        r.segs.forEach((s, i) => {
          const w = line[i];
          const next = g[g.indexOf(w) + 1];
          const span = { from: w.start, to: next ? next.start : end };
          s.color = w.hl ? accent : WHITE;
          s.show = start;
          if (opt.style === 'karaoke') { s.color = WHITE; s.active = { from: w.start, to: end, color: accent }; }
          if (opt.style === 'reveal') { s.show = w.start; s.active = { ...span, color: accent, scale: 1.08 }; }
          if (opt.style === 'pop') s.active = { ...span, color: accent, scale: 1.08 };
        });
        if (opt.style === 'single') { r.popAt = start; r.popFrom = 0.55; if (r.glow) r.glow.color = r.segs[0].color; }
        else if (r.glow) r.glow.color = accent;
        if (opt.style === 'clean') r.fadeAt = start;
      });
    }

    // vertical placement, with overlapping lines
    for (const r of rows) {
      r.width = measure(joined(r.segs), r.font, r.em);
      const indic = ['telugu', 'deva', 'noto'].includes(r.font);
      r.lh = r.em * (indic ? 1.35 : r.font.startsWith('anton') ? 1.14 : r.font === 'script' ? 1.0 : 0.98);
      if (indic) r.overlap = Math.min(r.overlap, 0.05);
    }
    let y = 0;
    rows.forEach((r, i) => {
      if (i) y -= Math.min(r.em, rows[i - 1].em) * r.overlap;
      r.y = y + r.lh / 2;
      y += r.lh;
    });
    const blockW = Math.min(maxW, Math.max(...rows.map((r) => r.width)));
    const top = Math.max(0, Math.min(height - y, (height * opt.position) / 100 - y / 2));
    for (const r of rows) {
      const free = Math.max(0, blockW - r.width) / 2;
      r.x = width / 2 + (r.align === 'left' ? -free : r.align === 'right' ? free : 0);
      r.y += top;
    }
    return { start, end, rows };
  });
}
