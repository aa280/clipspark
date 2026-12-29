import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FX } from './templates.js';

const FONT_DIR = fileURLToPath(new URL('../fonts', import.meta.url)).replace(/\\/g, '/').replace(/:/g, '\\\\:');

const run = promisify(execFile);
const opts = { maxBuffer: 10 * 1024 * 1024, timeout: 30 * 60 * 1000 };
// Only read local files, so a crafted upload cannot make FFmpeg open network addresses.
const SAFE = ['-protocol_whitelist', 'file,pipe,crypto,data'];
const FORMATS = ['mov,mp4,m4a,3gp,3g2,mj2', 'matroska,webm', 'avi'];

export async function probe(file) {
  const { stdout } = await run('ffprobe', [
    '-v', 'error', ...SAFE, '-print_format', 'json', '-show_format', '-show_streams', file,
  ], opts);
  const info = JSON.parse(stdout);
  if (!FORMATS.includes(info.format?.format_name)) throw new Error('Use an MP4, MOV, WebM or AVI video.');
  const video = info.streams.find((s) => s.codec_type === 'video');
  if (!video) throw new Error('This file has no video.');
  const rotation = Number(video.side_data_list?.find((d) => d.rotation !== undefined)?.rotation ?? video.tags?.rotate ?? 0);
  const turned = Math.abs(rotation) % 180 === 90;
  return {
    duration: Number(info.format.duration),
    width: turned ? video.height : video.width,
    height: turned ? video.width : video.height,
    hasAudio: info.streams.some((s) => s.codec_type === 'audio'),
  };
}

export async function extractAudio(input, output) {
  await run('ffmpeg', ['-y', '-v', 'error', ...SAFE, '-i', input, '-vn', '-ac', '1', '-af', 'highpass=f=70,loudnorm', '-ar', '16000', '-c:a', 'flac', output], opts);
}

export function outputSize({ width, height }, maxSide) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const even = (n) => Math.max(2, Math.round((n * scale) / 2) * 2);
  return { width: even(width), height: even(height) };
}

const asset = (file) => fileURLToPath(new URL(`../assets/${file}`, import.meta.url));

// passes = { text, light, mask } ASS files. light is blurred and screen-blended onto the video
// (a real bloom); the texture is soft-light blended inside the letters only.
export async function burn(input, output, passes, size, dir, fxName = 'grain') {
  const fx = FX[fxName] || FX.grain;
  for (const [name, ass] of Object.entries(passes)) if (ass) await writeFile(path.join(dir, `${name}.ass`), ass);
  const { width: w, height: h } = size;
  const even = (v) => Math.max(2, Math.round(v / 2) * 2);
  const ass = (name) => `ass=${name}.ass:fontsdir=${FONT_DIR}`;
  const textured = passes.mask !== null && passes.mask !== undefined;
  const bloom = (inName, out, div, sigma) =>
    `[${inName}]scale=${even(w / div)}:${even(h / div)},gblur=sigma=${sigma}:steps=2,scale=${w}:${h}:flags=bicubic,format=gbrp[${out}]`;
  const graph = [
    `[0:v]scale=${w}:${h},format=gbrp,split=${textured ? 3 : 2}[base][k1]${textured ? '[k2]' : ''}`,
    `[k1]lutrgb=r=0:g=0:b=0,format=rgb24,${ass('light')},split=3[l1][l2][l3]`,
    bloom('l1', 'tight', 3, (Math.min(w, h) * 0.006).toFixed(1)),
    bloom('l2', 'wide', 6, (Math.min(w, h) * 0.008).toFixed(1)),
    bloom('l3', 'haze', 10, (Math.min(w, h) * 0.013).toFixed(1)),
    '[base][tight]blend=all_mode=screen:shortest=1[s1]',
    '[s1][wide]blend=all_mode=screen:shortest=1[s1b]',
    '[s1b][haze]blend=all_mode=screen:shortest=1[s2]',
    `[s2]format=rgb24,${ass('text')},format=gbrp${textured ? ',split[t1][t2]' : '[out]'}`,
    ...(textured ? [
      `[k2]lutrgb=r=0:g=0:b=0,format=rgb24,${ass('mask')},format=gbrp[m]`,
      // the texture drifts slowly, so the light inside the letters moves
      `[1:v]scale=${even(Math.max(w, h))}:${even(Math.max(w, h))},crop=${w}:${h},scroll=horizontal=0.0009:vertical=0.0004,format=gbrp[tx]`,
      // order matters for dodge: the light (texture) first, the letters second
      '[t2]split[s3][s4]',
      `[tx][s3]blend=all_mode=${fx.blend}:shortest=1[soft]`,
      `[soft][s4]blend=all_mode=normal:all_opacity=${fx.opacity}[tt]`,
      '[t1][tt][m]maskedmerge,format=yuv420p[out]',
    ] : []),
  ].join(';');
  // cwd = dir, so the filters need no path escaping
  await run('ffmpeg', [
    '-y', '-v', 'error', ...SAFE, '-i', input,
    ...(textured ? ['-loop', '1', '-framerate', '30', '-i', asset(fx.file)] : []),
    '-filter_complex', graph, '-map', '[out]', '-map', '0:a?', '-shortest',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p',
    '-threads', '1', '-filter_complex_threads', '1', '-x264-params', 'rc-lookahead=10:ref=2',
    '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', output,
  ], { ...opts, cwd: dir });
}
