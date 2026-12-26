import fs from 'node:fs/promises';
import path from 'node:path';

const SOURCE_URL = 'https://raw.githubusercontent.com/dwyl/english-words/master/words_dictionary.json';
const BASE_URL = process.env.ENID_BASE_URL;
const MODEL = process.env.ENID_MODEL || 'freepi/deepseek-v4.1-flash';
const API_KEY = process.env.ENID_API_KEY;
const BATCH_SIZE = Number(process.env.ENID_BATCH_SIZE || 50);
const CONCURRENCY = Number(process.env.ENID_CONCURRENCY || 40);
const ATTEMPTS = Number(process.env.ENID_ATTEMPTS || 5);
const sourceFile = process.env.ENID_SOURCE_FILE || await fs.access('source/words_dictionary.json').then(() => 'source/words_dictionary.json').catch(() => 'words_dictionary.json');
const checkpointFile = 'checkpoint_en_id.json';
const outputFile = 'kamus-en-id.json';
let saveChain = Promise.resolve();

if (!API_KEY) throw new Error('ENID_API_KEY belum disetel.');
if (!BASE_URL) throw new Error('ENID_BASE_URL belum disetel ke base URL API OpenAI-compatible.');

async function loadJson(file) {
  return JSON.parse(await fs.readFile(file, 'utf8'));
}

async function ensureSource() {
  try { return await loadJson(sourceFile); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    console.log('Mengunduh sumber kamus...');
    const response = await fetch(SOURCE_URL);
    if (!response.ok) throw new Error(`Unduh sumber gagal: HTTP ${response.status}`);
    const text = await response.text();
    await fs.writeFile(sourceFile, text, 'utf8');
    return JSON.parse(text);
  }
}

function parseJsonValue(text) {
  const cleaned = text.trim().replace(/^```(?:json)?\s*|\s*```$/gi, '');
  try { return JSON.parse(cleaned); } catch {}
  for (let start = 0; start < cleaned.length; start++) {
    if (cleaned[start] !== '{' && cleaned[start] !== '[') continue;
    const stack = [];
    let quoted = false, escaped = false;
    for (let end = start; end < cleaned.length; end++) {
      const ch = cleaned[end];
      if (quoted) {
        if (escaped) escaped = false;
        else if (ch === '\\') escaped = true;
        else if (ch === '"') quoted = false;
        continue;
      }
      if (ch === '"') { quoted = true; continue; }
      if (ch === '{' || ch === '[') stack.push(ch);
      else if (ch === '}' || ch === ']') {
        const opening = stack.pop();
        if ((ch === '}' && opening !== '{') || (ch === ']' && opening !== '[')) break;
        if (stack.length === 0) {
          try { return JSON.parse(cleaned.slice(start, end + 1)); } catch { break; }
        }
      }
    }
  }
  throw new Error('Respons model tidak berisi JSON valid.');
}

async function translateBatch(words) {
  const prompt = `Terjemahkan setiap kata Inggris ke glosarium Indonesia paling umum dan ringkas. Jika beberapa arti umum, pisahkan dengan titik koma. Nama diri/istilah tanpa padanan lazim boleh dipertahankan. Balas HANYA array JSON berisi tepat ${words.length} string, satu terjemahan untuk tiap kata dalam URUTAN YANG SAMA. Kata: ${JSON.stringify(words)}`;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    try {
      const response = await fetch(`${BASE_URL.replace(/\/$/, '')}/chat/completions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: MODEL,
          temperature: 0,
          messages: [
            { role: 'system', content: 'Kamu penerjemah kamus Inggris ke bahasa Indonesia. Ikuti format JSON dengan tepat.' },
            { role: 'user', content: prompt },
          ],
        }),
        signal: AbortSignal.timeout(120_000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${(await response.text()).slice(0, 400)}`);
      const responseText = await response.text();
      let data;
      try { data = parseJsonValue(responseText); }
      catch { throw new Error(`Gateway returned invalid JSON: ${responseText.slice(0, 600)}`); }
      let content = data.choices?.[0]?.message?.content;
      if (Array.isArray(content)) content = content.map(part => part.text || '').join('');
      const parsed = parseJsonValue(String(content ?? ''));
      let result;
      if (Array.isArray(parsed) && parsed.length === words.length && parsed.every(value => typeof value === 'string' && value.trim())) {
        result = Object.fromEntries(words.map((word, index) => [word, parsed[index].trim()]));
      } else if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        result = {};
        for (const word of words) {
          const value = parsed[word];
          if (typeof value !== 'string' || !value.trim()) throw new Error(`Kata hilang dari hasil: ${word}`);
          result[word] = value.trim();
        }
      } else throw new Error(`Respons model harus memuat ${words.length} terjemahan.`);
      return result;
    } catch (error) {
      if (attempt + 1 === ATTEMPTS) throw error;
      await new Promise(resolve => setTimeout(resolve, Math.min(30_000, 1000 * 2 ** attempt)));
    }
  }
}

function saveCheckpoint(dict) {
  saveChain = saveChain.then(async () => {
    const temp = `${checkpointFile}.${process.pid}.${Date.now()}.tmp`;
    await fs.writeFile(temp, JSON.stringify(dict), 'utf8');
    await fs.rename(temp, checkpointFile);
  });
  return saveChain;
}

const source = await ensureSource();
const words = Object.keys(source);
let translated = {};
try {
  const prior = await loadJson(checkpointFile);
  for (const [word, value] of Object.entries(prior)) {
    if (Object.hasOwn(source, word) && typeof value === 'string') translated[word] = value;
  }
} catch (error) { if (error.code !== 'ENOENT') console.warn('Checkpoint tidak dapat dibaca; mulai ulang checkpoint.'); }
const pending = words.filter(word => !Object.hasOwn(translated, word));
const batches = [];
for (let i = 0; i < pending.length; i += BATCH_SIZE) batches.push(pending.slice(i, i + BATCH_SIZE));
const batchLimit = Number(process.env.ENID_BATCH_LIMIT || 0);
const workBatches = batchLimit > 0 ? batches.slice(0, batchLimit) : batches;
console.log(`${words.length.toLocaleString()} kata; ${Object.keys(translated).length.toLocaleString()} tersimpan; ${workBatches.length.toLocaleString()} batch ${batchLimit > 0 ? 'dipilih' : 'tersisa'}; concurrency ${CONCURRENCY}.`);

let next = 0, completed = 0, failed = 0;
async function worker() {
  while (true) {
    const index = next++;
    if (index >= workBatches.length) return;
    try { Object.assign(translated, await translateBatch(workBatches[index])); }
    catch (error) { failed++; console.error(`Batch ${index + 1} gagal: ${error.message}`); }
    completed++;
    if (completed % 100 === 0 || completed === workBatches.length) {
      await saveCheckpoint(translated);
      console.log(`Batch ${completed}/${workBatches.length}; ${Object.keys(translated).length} kata tersimpan.`);
    }
  }
}
await Promise.all(Array.from({ length: Math.min(CONCURRENCY, workBatches.length) }, worker));
await saveCheckpoint(translated);
if (failed) {
  console.error(`${failed} batch gagal. Jalankan lagi untuk melanjutkan dari checkpoint.`);
  process.exitCode = 1;
} else if (batchLimit > 0) {
  console.log('Batch terbatas selesai; checkpoint disimpan. Jalankan tanpa ENID_BATCH_LIMIT untuk menerjemahkan semua kata.');
} else {
  await fs.writeFile(outputFile, JSON.stringify(translated), 'utf8');
  console.log(`Selesai: ${path.resolve(outputFile)}`);
}
