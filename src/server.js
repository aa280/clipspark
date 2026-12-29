import express from 'express';
import cors from 'cors';
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import * as r2 from './r2.js';
import { probe, extractAudio, burn, outputSize } from './media.js';
import { transcribe, polish, LANGUAGES } from './ai.js';
import { buildAss } from './captions.js';
import { normalizeStyle, TEMPLATES } from './templates.js';

const required = ['GROQ_API_KEY', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET', 'FRONTEND_ORIGIN'];
const missing = required.filter((k) => !process.env[k]);
if (missing.length) { console.error('Missing environment variables:', missing.join(', ')); process.exit(1); }

const MAX_SECONDS = Number(process.env.MAX_SECONDS || 60);
const MAX_MB = Number(process.env.MAX_MB || 50);
const DAILY_LIMIT = Number(process.env.DAILY_LIMIT || 5);
const MAX_SIDE = Number(process.env.MAX_SIDE || 1280);
const TYPES = { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm', 'video/x-msvideo': 'avi' };

const db = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const app = express();
app.use(cors({ origin: process.env.FRONTEND_ORIGIN.split(',').map((s) => s.trim().replace(/\/$/, '')) }));
app.use(express.json({ limit: '1mb' }));

const fail = (status, message) => Object.assign(new Error(message), { status });
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const must = ({ data, error }) => { if (error) throw new Error(error.message); return data; };

// ---- one job at a time, so the small free server does not run out of memory ----
let queue = Promise.resolve();
const active = new Set();
function enqueue(id, work) {
  active.add(id);
  queue = queue.then(async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'cap-'));
    try {
      await work(dir);
    } catch (err) {
      console.error(id, err);
      const msg = err.stderr ? 'The video could not be processed.' : err.message;
      await db.from('projects').update({ status: 'error', error: msg.slice(0, 300) }).eq('id', id);
    } finally {
      await rm(dir, { recursive: true, force: true });
      active.delete(id);
    }
  }).catch((e) => console.error(e));
}
const update = async (id, values) => must(await db.from('projects').update(values).eq('id', id));

async function fetchVideo(project, dir) {
  if ((await r2.sizeOf(project.video_key)) > MAX_MB * 1024 * 1024) {
    await r2.remove([project.video_key]);
    throw new Error(`Video is larger than ${MAX_MB} MB.`);
  }
  const input = path.join(dir, 'input');
  await r2.download(project.video_key, input);
  const info = await probe(input);
  if (!(info.duration <= MAX_SECONDS + 1)) throw new Error(`Video must be ${MAX_SECONDS} seconds or shorter.`);
  return { input, info };
}

// ---- routes ----
app.get('/health', (_req, res) => res.json({ ok: true }));

app.use('/api', async (req, _res, next) => {
  try {
    const token = req.headers.authorization?.replace(/^Bearer /, '');
    if (!token) throw fail(401, 'Please log in.');
    const { data, error } = await db.auth.getUser(token);
    if (error || !data.user) throw fail(401, 'Please log in again.');
    req.user = data.user;
    next();
  } catch (err) {
    next(err);
  }
});

async function mine(req) {
  if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) throw fail(404, 'Project not found.');
  const row = must(await db.from('projects').select('*').eq('id', req.params.id).eq('user_id', req.user.id).maybeSingle());
  if (!row) throw fail(404, 'Project not found.');
  // A restart (deploy or sleep) loses running jobs: show that instead of spinning forever.
  if (['processing', 'exporting'].includes(row.status) && !active.has(row.id)) {
    row.status = row.words ? 'ready' : 'error';
    row.error = 'The server restarted during this job. Please try again.';
    await update(row.id, { status: row.status, error: row.error });
  }
  return row;
}

app.get('/api/projects', wrap(async (req, res) => {
  res.json(must(await db.from('projects').select('id,title,status,created_at').eq('user_id', req.user.id).order('created_at', { ascending: false }).limit(50)));
}));

app.post('/api/projects', wrap(async (req, res) => {
  const { title, contentType, size } = req.body || {};
  const ext = TYPES[contentType];
  if (!ext) throw fail(400, 'Use an MP4, MOV, WebM or AVI video.');
  if (!(size > 0 && size <= MAX_MB * 1024 * 1024)) throw fail(400, `Video must be ${MAX_MB} MB or smaller.`);

  const used = must(await db.rpc('use_quota', { p_user: req.user.id, p_limit: DAILY_LIMIT }));
  if (!used) throw fail(429, `Daily limit of ${DAILY_LIMIT} videos reached. Try again tomorrow.`);

  const id = randomUUID();
  const video_key = `${req.user.id}/${id}/input.${ext}`;
  must(await db.from('projects').insert({ id, user_id: req.user.id, video_key, title: String(title || 'Untitled').slice(0, 120) }));
  res.json({ id, uploadUrl: await r2.uploadUrl(video_key, contentType) });
}));

app.post('/api/projects/:id/transcribe', wrap(async (req, res) => {
  const p = await mine(req);
  if (active.has(p.id)) throw fail(409, 'This project is already being processed.');
  if (p.words) throw fail(409, 'Captions already exist.');
  const language = LANGUAGES.includes(req.body?.language) ? req.body.language : 'auto';
  const hints = String(req.body?.hints || '').slice(0, 300);
  enqueue(p.id, async (dir) => {
    const { input, info } = await fetchVideo(p, dir);
    if (!info.hasAudio) throw new Error('This video has no sound.');
    const audio = path.join(dir, 'audio.flac');
    await extractAudio(input, audio);
    const words = await transcribe(audio, language, hints);
    if (!words.length) throw new Error('No speech was found.');
    await update(p.id, { words: await polish(words, language, hints), duration: info.duration, width: info.width, height: info.height, status: 'ready', error: null });
  });
  await update(p.id, { status: 'processing', error: null });
  res.json({ ok: true });
}));

app.get('/api/projects/:id', wrap(async (req, res) => {
  const p = await mine(req);
  res.json({
    ...p,
    videoUrl: await r2.downloadUrl(p.video_key),
    exportUrl: p.export_key ? await r2.downloadUrl(p.export_key, 'captioned.mp4') : null,
  });
}));

function checkWords(words, duration) {
  if (!Array.isArray(words) || !words.length || words.length > 1000) throw fail(400, 'Invalid captions.');
  return words.map((w) => {
    const start = Number(w.start), end = Number(w.end);
    const text = String(w.text ?? '').trim().slice(0, 60);
    if (!text || !(start >= 0) || !(end >= start) || end > (duration || MAX_SECONDS) + 2) throw fail(400, 'Invalid captions.');
    return { text, start, end, hl: Boolean(w.hl) };
  }).sort((a, b) => a.start - b.start);
}

app.put('/api/projects/:id', wrap(async (req, res) => {
  const p = await mine(req);
  if (p.status !== 'ready') throw fail(409, 'Wait for the current job to finish.');
  await update(p.id, { words: checkWords(req.body.words, p.duration), style: normalizeStyle(req.body.style) });
  res.json({ ok: true });
}));

app.post('/api/projects/:id/export', wrap(async (req, res) => {
  const p = await mine(req);
  if (active.has(p.id) || !p.words) throw fail(409, 'This project is not ready to export.');
  const words = checkWords(p.words, p.duration);
  const style = normalizeStyle(p.style);
  enqueue(p.id, async (dir) => {
    const { input, info } = await fetchVideo(p, dir);
    const size = outputSize(info, MAX_SIDE);
    const output = path.join(dir, 'out.mp4');
    const ass = (pass) => buildAss(words, style, size.width, size.height, pass);
    await burn(input, output, { text: ass('text'), light: ass('light'), mask: style.texture ? ass('mask') : null }, size, dir, TEMPLATES[style.style].fx);
    const key = `${p.user_id}/${p.id}/export.mp4`;
    await r2.upload(key, output, 'video/mp4');
    await update(p.id, { export_key: key, status: 'ready', error: null });
  });
  await update(p.id, { status: 'exporting', error: null, export_key: null });
  res.json({ ok: true });
}));

app.delete('/api/projects/:id', wrap(async (req, res) => {
  const p = await mine(req);
  if (active.has(p.id)) throw fail(409, 'Wait for the current job to finish.');
  await r2.remove([p.video_key, p.export_key]);
  must(await db.from('projects').delete().eq('id', p.id));
  res.json({ ok: true });
}));

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Something went wrong on the server.' : err.message });
});

app.listen(process.env.PORT || 10000, () => console.log('CapSpark API running'));
