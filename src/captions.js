// Turns the shared layout into an ASS subtitle file, burned into the video by FFmpeg/libass.
import { layout, mix, lightColor, normalizeStyle, FONTS } from './templates.js';

const col = (hex) => `&H${hex.slice(5, 7)}${hex.slice(3, 5)}${hex.slice(1, 3)}&`.toUpperCase(); // ASS is BGR
const time = (s) => {
  const cs = Math.max(0, Math.round(s * 100));
  const p = (n) => String(n).padStart(2, '0');
  return `${Math.floor(cs / 360000)}:${p(Math.floor(cs / 6000) % 60)}:${p(Math.floor(cs / 100) % 60)}.${p(cs % 100)}`;
};
const clean = (t) => String(t).replace(/[{}\\\r\n]/g, ''); // these would be read as ASS commands
const n = (v) => Math.round(v * 10) / 10;

// pass: 'text' (shadow + letters), 'light' (what glows) or 'mask' (where the texture goes)
export function buildAss(words, style, width, height, pass = 'text') {
  const strength = normalizeStyle(style).glow;
  const out = [
    '[Script Info]', 'ScriptType: v4.00+', `PlayResX: ${width}`, `PlayResY: ${height}`,
    'WrapStyle: 2', 'ScaledBorderAndShadow: yes', '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    'Style: Cap,Noto Sans,40,&H00FFFFFF,&H00FFFFFF,&H00FFFFFF,&H00000000,0,0,0,0,100,100,0,0,1,1,0,5,0,0,0,1',
    '', '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
  ];

  for (const group of layout(words, style, width, height)) {
    const ms = (t) => Math.max(0, Math.round((t - group.start) * 1000));
    const change = (at, len, tags) => `\\t(${ms(at)},${ms(at) + len},${tags})`;

    for (const row of group.rows) {
      const f = FONTS[row.font];
      const head = (dy) => [
        `\\an5\\pos(${n(row.x)},${n(row.y + dy)})`, `\\fn${f.ass}\\fs${n(row.em * (f.a + f.d))}`,
        `\\b${f.bold ? 1 : 0}\\i${f.italic ? 1 : 0}\\shad0`,
        row.popAt !== undefined ? `\\fscx${row.popFrom * 100}\\fscy${row.popFrom * 100}${change(row.popAt, 160, '\\fscx100\\fscy100')}` : '',
        row.fadeAt !== undefined ? '\\fad(180,0)' : '',
      ].join('');

      // a = transparency of this layer (00 solid, FF invisible)
      const body = (color, a) => row.segs.map((s, i) => {
        const on = s.active;
        const show = `\\1a&H${a}&\\3a&H${a}&`;
        let tags = `\\1c${col(color || s.color)}\\3c${col(color || s.color)}`;
        tags += s.show > group.start + 0.005 ? `\\1a&HFF&\\3a&HFF&${change(s.show, 90, show)}` : show;
        if (on) {
          tags += '\\fscx100\\fscy100';
          if (on.color && !color) tags += change(on.from, 1, `\\1c${col(on.color)}\\3c${col(on.color)}`);
          if (on.scale) tags += change(on.from, 1, '\\fscx125\\fscy125') + `\\t(${ms(on.from) + 1},${ms(on.from) + 140},\\fscx108\\fscy108)`;
          if (on.to < group.end) tags += change(on.to, 1, `${color ? '' : `\\1c${col(s.color)}\\3c${col(s.color)}`}\\fscx100\\fscy100`);
        }
        return `${i && !s.glue ? ' ' : ''}{${tags}}${clean(s.text)}`;
      }).join('');

      let layer = row.z * 10;
      const event = (extra, color, a = '00', dy = 0) =>
        out.push(`Dialogue: ${layer},${time(group.start)},${time(group.end)},Cap,,0,0,0,,{${head(dy)}${extra}}${body(color, a)}`);

      if (pass !== 'text') {
        // light: each segment keeps its own hue; mask: plain white
        const color = pass === 'mask' ? '#FFFFFF' : row.glow ? lightColor(row, row.segs[0].color, strength) : null;
        if (color) event('\\bord0', color);
        else {
          for (const seg of row.segs) seg.light = lightColor(row, seg.color, strength);
          const keep = row.segs.map((seg) => seg.color);
          row.segs.forEach((seg) => (seg.color = seg.light));
          event('\\bord0', null);
          row.segs.forEach((seg, k) => (seg.color = keep[k]));
        }
        continue;
      }

      // soft shadow (no outline)
      event(`\\bord${n(row.em * 0.02)}\\blur${n(row.em * 0.07)}`, '#000000', '98', row.em * 0.025);
      layer += 2;
      const soften = `\\bord0\\blur${n(Math.max(0.4, row.em * 0.004))}`;
      if (!row.gradient) { event(soften, null); continue; }

      const bands = 18;
      const span = row.sideways ? row.width : row.em * 0.8;
      const from = row.sideways ? row.x - row.width / 2 : row.y - row.em * 0.42;
      for (let i = 0; i < bands; i++) {
        const lo = i === 0 ? 0 : Math.round(from + (i * span) / bands);
        const hi = i === bands - 1 ? (row.sideways ? width : height) : Math.round(from + ((i + 1) * span) / bands);
        const clip = row.sideways ? `\\clip(${lo},0,${hi},${height})` : `\\clip(0,${lo},${width},${hi})`;
        event(`\\bord0${clip}`, mix(row.gradient[0], row.gradient[1], i / (bands - 1)));
      }
    }
  }
  return out.join('\n') + '\n';
}
