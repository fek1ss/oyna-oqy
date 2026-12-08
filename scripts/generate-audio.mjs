#!/usr/bin/env node
// Озвучка content.json через Azure Text-to-Speech (REST API).
//
//   npm run gen:audio                      казахский, только недостающие файлы
//   npm run gen:audio -- --ru              плюс русский
//   npm run gen:audio -- --force           перегенерировать всё
//   npm run gen:audio -- --only shanyrak   один id (фраза, категория или предмет)
//
// Ключи: AZURE_SPEECH_KEY и AZURE_SPEECH_REGION в .env.local (см. .env.example).

import { readFile, writeFile, mkdir, rename, access } from 'node:fs/promises';
import { dirname, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC_DIR = resolve(ROOT, 'public');
const CONTENT = resolve(ROOT, 'src/data/content.json');

const OUTPUT_FORMAT = 'audio-24khz-48kbitrate-mono-mp3';
const VOICES = {
  kk: { voice: 'kk-KZ-AigulNeural', lang: 'kk-KZ' },
  ru: { voice: 'ru-RU-SvetlanaNeural', lang: 'ru-RU' },
};
const SLOW_RATE = '-30%';
const MAX_RETRIES = 3;

// ---------- аргументы ----------

function parseArgs(argv) {
  const opts = { force: false, ru: false, only: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--force') opts.force = true;
    else if (a === '--ru') opts.ru = true;
    else if (a === '--only') {
      opts.only = argv[++i];
      if (!opts.only || opts.only.startsWith('--')) fail('После --only укажите id, например: --only shanyrak');
    } else if (a.startsWith('--only=')) opts.only = a.slice('--only='.length);
    else if (a === '--help' || a === '-h') {
      console.log('Использование: node scripts/generate-audio.mjs [--ru] [--force] [--only <id>]');
      process.exit(0);
    } else fail(`Неизвестный аргумент: ${a}`);
  }
  return opts;
}

function fail(msg) {
  console.error(`Ошибка: ${msg}`);
  process.exit(1);
}

// ---------- окружение ----------

async function loadEnv() {
  const file = resolve(ROOT, '.env.local');
  let text = '';
  try {
    text = await readFile(file, 'utf8');
  } catch {
    // файла нет — возможно, переменные заданы в окружении
  }
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m) continue;
    let value = m[2];
    if (/^(['"]).*\1$/.test(value)) value = value.slice(1, -1);
    else value = value.replace(/\s+#.*$/, '');
    if (process.env[m[1]] === undefined) process.env[m[1]] = value;
  }
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!key || !region) {
    fail('не заданы AZURE_SPEECH_KEY и/или AZURE_SPEECH_REGION. Скопируйте .env.example в .env.local и заполните.');
  }
  return { key, region };
}

// ---------- задания ----------

/** Собирает список файлов для озвучки из content.json. */
function collectJobs(content, langs) {
  const jobs = [];
  const add = (id, kind, entry) => {
    for (const lang of langs) {
      const path = entry.audio?.[lang];
      const text = entry.label?.[lang];
      if (!path || !text) continue;
      jobs.push({ id, kind, lang, path, text, slow: false });
      if (kind === 'item') {
        jobs.push({ id, kind, lang, path: path.replace(/(\.[^./]+)$/, '.slow$1'), text, slow: true });
      }
    }
  };

  for (const [id, phrase] of Object.entries(content.phrases ?? {})) add(id, 'phrase', phrase);
  for (const cat of content.categories ?? []) {
    add(cat.id, 'category', cat);
    for (const item of cat.items ?? []) add(item.id, 'item', item);
  }
  return jobs;
}

function outputFile(webPath) {
  const file = resolve(PUBLIC_DIR, webPath.replace(/^\/+/, ''));
  const rel = relative(PUBLIC_DIR, file);
  if (rel.startsWith('..') || rel.includes(`..${sep}`)) throw new Error(`путь вне public/: ${webPath}`);
  return file;
}

// ---------- Azure TTS ----------

const escapeXml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

function buildSsml({ lang, text, slow }) {
  const { voice, lang: xmlLang } = VOICES[lang];
  const body = slow ? `<prosody rate="${SLOW_RATE}">${escapeXml(text)}</prosody>` : escapeXml(text);
  return (
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${xmlLang}">` +
    `<voice name="${voice}">${body}</voice></speak>`
  );
}

async function synthesize(ssml, { key, region }) {
  const url = `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': OUTPUT_FORMAT,
        'User-Agent': 'oyna-oqy-audio-generator',
      },
      body: ssml,
    });
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length === 0) throw new Error('пустой ответ от Azure');
      return buf;
    }
    const retryable = res.status === 429 || res.status >= 500;
    if (retryable && attempt < MAX_RETRIES) {
      const wait = Number(res.headers.get('retry-after')) * 1000 || 1000 * 2 ** attempt;
      await new Promise((r) => setTimeout(r, wait));
      continue;
    }
    const detail = (await res.text().catch(() => '')).trim().slice(0, 200);
    throw new Error(`HTTP ${res.status} ${res.statusText}${detail ? `: ${detail}` : ''}`);
  }
}

const exists = (f) => access(f).then(() => true, () => false);

// ---------- main ----------

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const content = JSON.parse(await readFile(CONTENT, 'utf8'));
  const langs = opts.ru ? ['kk', 'ru'] : ['kk'];

  let jobs = collectJobs(content, langs);
  if (opts.only) {
    jobs = jobs.filter((j) => j.id === opts.only);
    if (jobs.length === 0) fail(`id «${opts.only}» не найден среди phrases, categories и items`);
  }

  const created = [];
  const skipped = [];
  const failed = [];

  // Ключи нужны, только если есть что генерировать.
  const pending = [];
  for (const job of jobs) {
    const file = outputFile(job.path);
    if (!opts.force && (await exists(file))) skipped.push(job.path);
    else pending.push({ ...job, file });
  }
  const creds = pending.length ? await loadEnv() : null;

  for (const [i, job] of pending.entries()) {
    const label = `[${i + 1}/${pending.length}] ${job.path}`;
    try {
      const audio = await synthesize(buildSsml(job), creds);
      await mkdir(dirname(job.file), { recursive: true });
      const tmp = `${job.file}.tmp`;
      await writeFile(tmp, audio);
      await rename(tmp, job.file);
      created.push(job.path);
      console.log(`${label}  ok (${(audio.length / 1024).toFixed(1)} КБ) — «${job.text}»${job.slow ? ' [медленно]' : ''}`);
    } catch (err) {
      failed.push({ path: job.path, error: err.message });
      console.error(`${label}  ОШИБКА: ${err.message}`);
      if (/HTTP 401|HTTP 403/.test(err.message)) {
        console.error('Проверьте AZURE_SPEECH_KEY и AZURE_SPEECH_REGION. Остальные файлы не обрабатываются.');
        for (const rest of pending.slice(i + 1)) failed.push({ path: rest.path, error: 'пропущено после ошибки авторизации' });
        break;
      }
    }
  }

  console.log('\n=== Итог ===');
  console.log(`Создано (${created.length}):`);
  for (const p of created) console.log(`  + ${p}`);
  console.log(`Пропущено, файл уже есть (${skipped.length}):`);
  for (const p of skipped) console.log(`  = ${p}`);
  console.log(`Ошибки (${failed.length}):`);
  for (const f of failed) console.log(`  ! ${f.path} — ${f.error}`);
  if (skipped.length && !opts.force) console.log('\nЧтобы перезаписать существующие файлы, добавьте --force.');

  process.exitCode = failed.length ? 1 : 0;
}

main().catch((err) => fail(err.stack || err.message));
