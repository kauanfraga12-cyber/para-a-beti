#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(ROOT, '.env'), quiet: true });

const API_KEY = process.env.FREETTS_API_KEY?.trim();
const SOURCE = path.join(ROOT, 'docs', 'voice-dialogues.md');
const ASSET_DIR = path.join(ROOT, 'public', 'voice-assets');
const MANIFEST_JSON = path.join(ROOT, 'src', 'audio', 'generatedVoiceManifest.json');
const MANIFEST_TS = path.join(ROOT, 'src', 'audio', 'generatedVoiceManifest.ts');
const STATE_FILE = path.join(ROOT, '.cache', 'freetts-generation-state.json');
const DEFAULT_CHARACTER_BUDGET = 4700;
const DAILY_LIMIT = 5000;
const MIN_INTERVAL_MS = 6200;
const MAX_SPEECH_CHARS = 600;

const VOICE_PRESETS = {
  beti: { voice: 'pt-BR-FranciscaNeural', rate: -8, pitch: 14 },
  cat: { voice: 'pt-BR-HumbertoNeural', rate: -14, pitch: -8 },
  goblin: { voice: 'pt-BR-JulioNeural', rate: 8, pitch: 5 },
  villager_f: { voice: 'pt-BR-BrendaNeural', rate: -2, pitch: 4 },
  villager_m: { voice: 'pt-BR-AntonioNeural', rate: -3, pitch: 0 },
  mystery: { voice: 'pt-BR-DonatoNeural', rate: -16, pitch: -15 },
  knight: { voice: 'pt-BR-FabioNeural', rate: -7, pitch: -2 },
  torchVillager: { voice: 'pt-BR-ValerioNeural', rate: -12, pitch: -7 },
  ranger: { voice: 'pt-BR-YaraNeural', rate: 1, pitch: 4 },
  warrior: { voice: 'pt-BR-ManuelaNeural', rate: 6, pitch: 6 },
  witch: { voice: 'pt-BR-LeilaNeural', rate: -7, pitch: -1 },
  wizard: { voice: 'pt-BR-NicolauNeural', rate: -10, pitch: -8 },
  dwarf: { voice: 'pt-BR-MacerioMultilingualNeural', rate: 4, pitch: -4 },
  elder: { voice: 'pt-BR-HumbertoNeural', rate: -14, pitch: -10 },
  mayor: { voice: 'pt-BR-ValerioNeural', rate: -3, pitch: 0 },
  pierre: { voice: 'pt-BR-AntonioNeural', rate: 4, pitch: 0 },
  clint: { voice: 'pt-BR-DonatoNeural', rate: -10, pitch: -6 },
  gunther: { voice: 'pt-BR-FabioNeural', rate: -6, pitch: -2 },
};

const MOOD_RATE = {
  normal: 0, happy: 5, angry: 3, scared: 8, blush: -6,
  wink: 4, playful: 6, curious: 3, sad: -8, determined: -2,
};
const MOOD_PITCH = {
  normal: 0, happy: 3, angry: 1, scared: 5, blush: 3,
  wink: 2, playful: 3, curious: 4, sad: -2, determined: 1,
};
const MOODS = Object.keys(MOOD_RATE);
const CHARACTERS = new Set(Object.keys(VOICE_PRESETS));
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function argumentValue(name, fallback) {
  const prefix = `--${name}=`;
  const item = process.argv.slice(2).find((arg) => arg.startsWith(prefix));
  if (!item) return fallback;
  const value = Number(item.slice(prefix.length));
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}

function hashKey(character, mood, text) {
  return `natural-ptbr-v5:${character}:${mood}:${text}`;
}

function fileNameFor(key) {
  return `${crypto.createHash('sha256').update(key).digest('hex')}.mp3`;
}

function parseFixedLines(markdown) {
  const lines = markdown.split(/\r?\n/);
  const fixed = [];
  let currentCharacter = null;
  let inDialogueList = false;

  for (const line of lines) {
    if (line.startsWith('## ')) {
      const characterMatch = line.match(/`([^`]+)`/);
      const candidate = characterMatch?.[1];
      currentCharacter = candidate && CHARACTERS.has(candidate) ? candidate : null;
      inDialogueList = Boolean(currentCharacter);
      continue;
    }
    if (line.startsWith('### ')) {
      inDialogueList = false;
      continue;
    }
    if (!currentCharacter || !inDialogueList) continue;

    const match = line.match(/^\s*\d+\.\s+\*\*\[([^\]]+)\]\*\*\s+(.+?)\s*$/);
    if (!match) continue;
    const moodLabel = match[1].trim().toLowerCase();
    const mood = MOODS.find((value) => moodLabel === value || moodLabel.startsWith(`${value} `));
    const text = match[2].trim();
    if (!mood || !text || text.length > MAX_SPEECH_CHARS) continue;
    // Placeholders, JSX expressions, and interpolated fragments are not standalone recordings.
    if (/[{}]|\{\{|\}\}/.test(text)) continue;

    fixed.push({ character: currentCharacter, mood, text, cacheKey: hashKey(currentCharacter, mood, text) });
  }

  const unique = new Map();
  for (const item of fixed) unique.set(item.cacheKey, item);
  return [...unique.values()];
}

function prioritize(items) {
  const expressiveBeti = items.filter((item) =>
    item.character === 'beti' && ['scared', 'blush', 'sad'].includes(item.mood));
  const representatives = [];
  const represented = new Set();
  for (const item of items) {
    if (item.character === 'beti' || represented.has(item.character)) continue;
    representatives.push(item);
    represented.add(item.character);
  }
  const alreadyPrioritized = new Set([...expressiveBeti, ...representatives].map((item) => item.cacheKey));
  const betiRest = items.filter((item) => item.character === 'beti' && !alreadyPrioritized.has(item.cacheKey));
  const otherRest = items.filter((item) => item.character !== 'beti' && !alreadyPrioritized.has(item.cacheKey));
  return [...expressiveBeti, ...representatives, ...betiRest, ...otherRest];
}

async function readJson(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8'));
  } catch {
    return fallback;
  }
}

async function persistManifest(entries) {
  const ordered = [...entries].sort((a, b) => a.cacheKey.localeCompare(b.cacheKey));
  const json = { version: 1, entries: ordered };
  await fs.writeFile(MANIFEST_JSON, `${JSON.stringify(json, null, 2)}\n`, { mode: 0o644 });
  const lines = ordered.map((entry) => `  ${JSON.stringify(entry.cacheKey)}: ${JSON.stringify(entry.url)},`);
  const ts = [
    '// Generated from generatedVoiceManifest.json by the FreeTTS and ElevenLabs pack scripts. Do not edit by hand.',
    'export const GENERATED_VOICE_CLIPS: Readonly<Record<string, string>> = {',
    ...lines,
    '};',
    '',
  ].join('\n');
  await fs.writeFile(MANIFEST_TS, ts, { mode: 0o644 });
}

async function saveState(state) {
  await fs.mkdir(path.dirname(STATE_FILE), { recursive: true, mode: 0o700 });
  await fs.writeFile(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o600 });
}

function makeSafeAudioFile(filePath, bytes, contentType) {
  const signature = bytes.subarray(0, 3).toString('hex');
  const looksLikeMp3 = signature === '494433' || (bytes.length > 1 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
  if (!looksLikeMp3 || (contentType && !/audio\/(mpeg|mp3|octet-stream)/i.test(contentType))) {
    throw new Error('Resposta de áudio não reconhecida como MP3; arquivo não foi instalado.');
  }
  return fs.writeFile(filePath, bytes, { mode: 0o644 });
}

async function main() {
  if (!API_KEY) {
    console.error('FREETTS_API_KEY não está configurada no .env local. Nenhuma chamada foi feita.');
    process.exitCode = 1;
    return;
  }

  const markdown = await fs.readFile(SOURCE, 'utf8');
  const candidates = prioritize(parseFixedLines(markdown));
  const manifest = await readJson(MANIFEST_JSON, { version: 1, entries: [] });
  const entries = Array.isArray(manifest.entries) ? manifest.entries : [];
  const byKey = new Map(entries.map((entry) => [entry.cacheKey, entry]));
  const pending = candidates.filter((item) => !byKey.has(item.cacheKey));

  const today = new Date().toISOString().slice(0, 10);
  const savedState = await readJson(STATE_FILE, {});
  let usedToday = savedState.day === today ? Math.max(0, Number(savedState.charactersSent) || 0) : 0;
  let lastRequestAt = savedState.day === today ? Number(savedState.lastRequestAt) || 0 : 0;
  const requestedCap = argumentValue('max-chars', DEFAULT_CHARACTER_BUDGET);
  const budget = Math.min(DEFAULT_CHARACTER_BUDGET, requestedCap, DAILY_LIMIT);
  let remaining = Math.max(0, Math.min(budget, DAILY_LIMIT) - usedToday);

  if (!pending.length) {
    console.log(`Pacote completo: ${entries.length} clipes; nenhuma chamada necessária.`);
    return;
  }
  if (savedState.day === today && savedState.haltedForDay === true) {
    console.log('Lote pausado: FreeTTS já respondeu HTTP 429 hoje; nenhuma chamada adicional será enviada hoje.');
    return;
  }
  if (!remaining) {
    console.log(`Lote pausado: ${usedToday} caracteres já reservados hoje; nenhum pedido adicional foi enviado.`);
    return;
  }

  await fs.mkdir(ASSET_DIR, { recursive: true });
  let generated = 0;
  let stoppedOn429 = false;
  let stoppedOnError = false;

  console.log(`Falhas fixas identificadas: ${candidates.length}; já empacotadas: ${entries.length}; cota local disponível neste lote: ${remaining} caracteres.`);

  for (const item of pending) {
    const length = item.text.length;
    if (length > remaining) continue;
    const preset = VOICE_PRESETS[item.character];
    const rate = Math.max(-50, Math.min(100, preset.rate + MOOD_RATE[item.mood]));
    const pitch = Math.max(-20, Math.min(20, preset.pitch + MOOD_PITCH[item.mood]));

    const waitMs = Math.max(0, MIN_INTERVAL_MS - (Date.now() - lastRequestAt));
    if (waitMs) await sleep(waitMs);

    // Reserve quota before the outbound call so a crash or timeout cannot cause an overrun on retry.
    usedToday += length;
    remaining -= length;
    lastRequestAt = Date.now();
    await saveState({ day: today, charactersSent: usedToday, lastRequestAt, haltedForDay: false });

    let response;
    try {
      response = await fetch('https://freetts.org/api/v1/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': API_KEY },
        body: JSON.stringify({
          text: item.text,
          voice: preset.voice,
          rate: `${rate >= 0 ? '+' : ''}${rate}%`,
          pitch: `${pitch >= 0 ? '+' : ''}${pitch}Hz`,
          output_format: 'mp3',
        }),
        signal: AbortSignal.timeout(45000),
      });
    } catch {
      console.error('Geração interrompida por falha de rede/timeout; cota reservada conservadoramente e nenhum retry automático será feito.');
      stoppedOnError = true;
      break;
    }

    if (response.status === 429) {
      console.error('FreeTTS respondeu HTTP 429. Parei imediatamente, sem novas tentativas; os arquivos já salvos foram preservados.');
      await saveState({ day: today, charactersSent: usedToday, lastRequestAt, haltedForDay: true });
      stoppedOn429 = true;
      break;
    }
    if (!response.ok) {
      if (response.status >= 400 && response.status < 500) {
        // A 4xx is a rejected request, so it did not synthesize or consume text characters.
        usedToday = Math.max(0, usedToday - length);
        remaining += length;
        await saveState({ day: today, charactersSent: usedToday, lastRequestAt, haltedForDay: false });
      }
      console.error(`FreeTTS rejeitou o pedido (HTTP ${response.status}). Lote interrompido sem retry; arquivos existentes preservados.`);
      stoppedOnError = true;
      break;
    }

    let payload;
    try {
      payload = await response.json();
    } catch {
      console.error('A resposta do serviço não trouxe JSON válido; lote interrompido sem repetir a síntese.');
      stoppedOnError = true;
      break;
    }
    const fileId = payload?.file_id;
    if (typeof fileId !== 'string' || !/^[a-f0-9-]{20,40}$/i.test(fileId)) {
      console.error('A resposta não trouxe um file_id válido; lote interrompido sem repetir a síntese.');
      stoppedOnError = true;
      break;
    }

    let audioResponse;
    try {
      audioResponse = await fetch(`https://freetts.org/api/audio/${encodeURIComponent(fileId)}`, {
        signal: AbortSignal.timeout(45000),
      });
    } catch {
      console.error('Não consegui baixar um áudio recém-gerado; lote interrompido sem nova síntese.');
      stoppedOnError = true;
      break;
    }
    if (!audioResponse.ok) {
      console.error(`Download do áudio recém-gerado falhou (HTTP ${audioResponse.status}); lote interrompido sem nova síntese.`);
      stoppedOnError = true;
      break;
    }

    const bytes = Buffer.from(await audioResponse.arrayBuffer());
    const filename = fileNameFor(item.cacheKey);
    const target = path.join(ASSET_DIR, filename);
    try {
      await makeSafeAudioFile(target, bytes, audioResponse.headers.get('content-type') || '');
    } catch (error) {
      console.error(error instanceof Error ? error.message : 'MP3 inválido; arquivo não foi instalado.');
      stoppedOnError = true;
      break;
    }

    const entry = {
      cacheKey: item.cacheKey,
      character: item.character,
      mood: item.mood,
      text: item.text,
      voice: preset.voice,
      rate,
      pitch,
      characters: length,
      url: `/voice-assets/${filename}`,
    };
    entries.push(entry);
    byKey.set(item.cacheKey, entry);
    await persistManifest(entries);
    generated += 1;
    console.log(`Salvo ${generated} novo(s) clipe(s); ${item.character}/${item.mood}; ${length} caracteres; total reservado hoje ${usedToday}/${DAILY_LIMIT}.`);
  }

  const summary = `Resultado: ${generated} MP3 novo(s); ${entries.length}/${candidates.length} falas fixas agora empacotadas; ${usedToday}/${DAILY_LIMIT} caracteres locais reservados hoje.`;
  console.log(summary);
  if (stoppedOn429) console.log('A cota/rate limit foi sinalizada pelo provedor; não enviar novas sínteses hoje.');
  if (stoppedOnError) console.log('A geração foi interrompida para evitar cobranças ou duplicações adicionais.');
}

main().catch((error) => {
  console.error(`Falha local ao preparar o pacote: ${error instanceof Error ? error.message : 'erro desconhecido'}`);
  process.exitCode = 1;
});
