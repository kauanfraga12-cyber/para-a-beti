#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(ROOT, '.env'), quiet: true });

const API_KEY = process.env.ELEVENLABS_API_KEY?.trim();
const SOURCE = path.join(ROOT, 'docs', 'voice-dialogues.md');
const ASSET_DIR = path.join(ROOT, 'public', 'voice-assets');
const MANIFEST_JSON = path.join(ROOT, 'src', 'audio', 'generatedVoiceManifest.json');
const MANIFEST_TS = path.join(ROOT, 'src', 'audio', 'generatedVoiceManifest.ts');
const VOICE_CONFIG = path.join(ROOT, 'src', 'audio', 'elevenLabsVoiceConfig.json');
const STATE_FILE = path.join(ROOT, '.cache', 'elevenlabs-generation-state.json');
const LOCAL_CHAR_BUDGET = 8000;
const ACCOUNT_RESERVE = 500;
const MIN_INTERVAL_MS = 1200;
const MAX_SPEECH_CHARS = 600;
const OUTPUT_FORMAT = 'mp3_44100_128';
const MAX_AUDIO_BYTES = 12 * 1024 * 1024;

const CHARACTERS = new Set([
  'beti', 'cat', 'goblin', 'villager_f', 'villager_m', 'mystery', 'knight', 'torchVillager',
  'ranger', 'warrior', 'witch', 'wizard', 'dwarf', 'elder', 'mayor', 'pierre', 'clint', 'gunther',
]);
const REGENERATED_CHARACTERS = new Set(['beti', 'ranger']);
const MOODS = ['normal', 'happy', 'angry', 'scared', 'blush', 'wink', 'playful', 'curious', 'sad', 'determined'];

function moodTag(mood) {
  const tags = {
    happy: '[excited] ',
    angry: '[sarcastic] ',
    scared: '[worried] ',
    blush: '[whispers] ',
    wink: '[mischievously] ',
    playful: '[mischievously] ',
    curious: '[curious] ',
    sad: '[crying] ',
    determined: '[confident] ',
  };
  return tags[mood] || '';
}

function voiceSettings(character, mood) {
  const baseStability = character === 'beti' ? 0.3 : character === 'cat' ? 0.56 : character === 'goblin' ? 0.38 : 0.48;
  const moodStability = { happy: -0.08, angry: -0.06, scared: -0.12, blush: -0.02, wink: -0.06, playful: -0.07, curious: -0.05, sad: 0.12, determined: 0.08 }[mood] || 0;
  const speed = { happy: 1.02, angry: 1.0, scared: 1.04, blush: 0.94, wink: 1.01, playful: 1.04, curious: 0.98, sad: 0.9, determined: 0.96 }[mood] || (character === 'cat' ? 0.92 : character === 'goblin' ? 1.04 : 0.97);
  return {
    stability: Math.max(0.2, Math.min(0.85, baseStability + moodStability)),
    similarity_boost: 0.78,
    speed: Math.max(0.7, Math.min(1.2, speed)),
  };
}

function argumentValue(name, fallback) {
  const prefix = `--${name}=`;
  const item = process.argv.slice(2).find((arg) => arg.startsWith(prefix));
  if (!item) return fallback;
  const value = Number(item.slice(prefix.length));
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}

function hashKey(character, mood, text) {
  const version = REGENERATED_CHARACTERS.has(character) ? 'natural-ptbr-v7' : 'natural-ptbr-v5';
  return `${version}:${character}:${mood}:${text}`;
}

function fileNameFor(key) {
  return `${crypto.createHash('sha256').update(key).digest('hex')}.mp3`;
}

function parseFixedLines(markdown) {
  const fixed = [];
  let currentCharacter = null;
  let active = false;
  for (const line of markdown.split(/\r?\n/)) {
    if (line.startsWith('## ')) {
      const candidate = line.match(/`([^`]+)`/)?.[1];
      currentCharacter = candidate && CHARACTERS.has(candidate) ? candidate : null;
      active = Boolean(currentCharacter);
      continue;
    }
    if (line.startsWith('### ')) { active = false; continue; }
    if (!active) continue;
    const match = line.match(/^\s*\d+\.\s+\*\*\[([^\]]+)\]\*\*\s+(.+?)\s*$/);
    if (!match) continue;
    const moodLabel = match[1].trim().toLowerCase();
    const mood = MOODS.find((value) => moodLabel === value || moodLabel.startsWith(`${value} `));
    const text = match[2].trim();
    if (!mood || !text || text.length > MAX_SPEECH_CHARS || /[{}]/.test(text)) continue;
    fixed.push({ character: currentCharacter, mood, text, cacheKey: hashKey(currentCharacter, mood, text) });
  }
  const unique = new Map();
  for (const item of fixed) unique.set(item.cacheKey, item);
  return [...unique.values()];
}

function prioritize(items) {
  const order = ['beti', 'cat', 'goblin'];
  return [...items].sort((a, b) => {
    const ai = order.indexOf(a.character);
    const bi = order.indexOf(b.character);
    const ap = ai === -1 ? order.length : ai;
    const bp = bi === -1 ? order.length : bi;
    return ap - bp;
  });
}

async function readJson(file, fallback) {
  try { return JSON.parse(await fs.readFile(file, 'utf8')); } catch { return fallback; }
}

async function persistManifest(entries) {
  const ordered = [...entries].sort((a, b) => a.cacheKey.localeCompare(b.cacheKey));
  await fs.writeFile(MANIFEST_JSON, `${JSON.stringify({ version: 1, entries: ordered }, null, 2)}\n`, { mode: 0o644 });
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

function isMp3(bytes, contentType) {
  const signature = bytes.subarray(0, 3).toString('ascii');
  const frameSync = bytes.length > 1 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;
  const mimeOk = !contentType || /audio\/(mpeg|mp3|octet-stream)/i.test(contentType);
  return mimeOk && (signature === 'ID3' || frameSync) && bytes.length > 0 && bytes.length <= MAX_AUDIO_BYTES;
}

async function getSubscription() {
  const response = await fetch('https://api.elevenlabs.io/v1/user/subscription', {
    headers: { 'xi-api-key': API_KEY },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`SUBSCRIPTION_HTTP_${response.status}`);
  return response.json();
}

async function synthesize(item, speechText, voiceId, modelId) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=${OUTPUT_FORMAT}`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'xi-api-key': API_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
    body: JSON.stringify({
      text: speechText,
      model_id: modelId,
      language_code: 'pt',
      voice_settings: voiceSettings(item.character, item.mood),
    }),
    signal: AbortSignal.timeout(60000),
  });
  if (!response.ok) {
    const retryAfter = response.headers.get('retry-after');
    throw new Error(`ELEVENLABS_HTTP_${response.status}${retryAfter ? `_RETRY_AFTER_${retryAfter}` : ''}`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  const contentType = response.headers.get('content-type') || '';
  if (!isMp3(bytes, contentType)) throw new Error('ELEVENLABS_INVALID_MP3');
  return { bytes, contentType: contentType.split(';')[0] || 'audio/mpeg' };
}

async function main() {
  if (!API_KEY) throw new Error('ELEVENLABS_API_KEY não configurada no ambiente local do servidor.');
  const config = await readJson(VOICE_CONFIG, null);
  if (!config || !config.voices || !config.modelIds) throw new Error('Configuração ElevenLabs ausente; execute voice:eleven:setup --create primeiro.');
  const stockFallbackVoiceIds = config.stockFallbackVoiceIds || {};
  const voiceIdFor = (character) => config.voices[character] || stockFallbackVoiceIds[character] || null;
  const missingCharacters = [...CHARACTERS].filter((character) => typeof voiceIdFor(character) !== 'string' || !voiceIdFor(character).trim());
  const configuredCharacters = new Set([...CHARACTERS].filter((character) => !missingCharacters.includes(character)));
  if (!configuredCharacters.size) throw new Error('Nenhum personagem tem ID de voz ElevenLabs configurado; nenhuma síntese foi iniciada.');
  if (missingCharacters.length) console.log(`Personagens sem voz custom ou fallback stock ignorados; suas falas continuam pendentes: ${missingCharacters.join(', ')}.`);

  const markdown = await fs.readFile(SOURCE, 'utf8');
  const candidates = prioritize(parseFixedLines(markdown).filter((item) => configuredCharacters.has(item.character)));
  const manifest = await readJson(MANIFEST_JSON, { version: 1, entries: [] });
  const entries = Array.isArray(manifest.entries) ? manifest.entries : [];
  const byKey = new Map(entries.map((entry) => [entry.cacheKey, entry]));
  const state = await readJson(STATE_FILE, { uncertainKeys: [], haltedFor429: false });
  if (state.haltedFor429 && !process.argv.includes('--reset-429-halt')) {
    console.error('Geração pausada: uma execução anterior recebeu HTTP 429. Investigue o limite e use --reset-429-halt para liberar novo lote manualmente.');
    return;
  }
  if (process.argv.includes('--reset-429-halt')) {
    state.haltedFor429 = false;
    await saveState(state);
  }

  const uncertain = new Set(Array.isArray(state.uncertainKeys) ? state.uncertainKeys : []);
  if (state.inFlight?.cacheKey) {
    const interruptedKey = state.inFlight.cacheKey;
    if (!byKey.has(interruptedKey)) {
      const interruptedItem = candidates.find((item) => item.cacheKey === interruptedKey);
      const interruptedPath = interruptedItem
        ? path.join(ASSET_DIR, fileNameFor(interruptedItem.cacheKey))
        : null;
      let recoverableAudio = false;
      if (interruptedPath) {
        try {
          recoverableAudio = isMp3(await fs.readFile(interruptedPath), 'audio/mpeg');
        } catch { /* The request may have stopped before a complete file was saved. */ }
      }
      if (!recoverableAudio) {
        uncertain.add(interruptedKey);
        console.error('Uma síntese anterior foi interrompida sem MP3 válido; marquei a fala como incerta e não vou cobrar novamente sem revisão manual.');
      } else {
        console.log('Uma execução anterior deixou MP3 válido sem manifesto; será recuperado do disco sem nova síntese.');
      }
    } else {
      console.log('Uma execução anterior gravou o clipe no manifesto antes de ser interrompida; nenhum áudio será repetido.');
    }
    state.inFlight = null;
    state.uncertainKeys = [...uncertain];
    await saveState(state);
  }
  const pending = candidates.filter((item) => !byKey.has(item.cacheKey) && !uncertain.has(item.cacheKey));
  const requestedCap = Math.min(LOCAL_CHAR_BUDGET, argumentValue('max-chars', LOCAL_CHAR_BUDGET));
  if (!pending.length) {
    console.log(`Pacote completo: ${entries.length} clipes; nenhuma chamada necessária.`);
    return;
  }

  await fs.mkdir(ASSET_DIR, { recursive: true });
  let subscription = await getSubscription();
  if (subscription.can_extend_character_limit === true || Number(subscription.max_credit_limit_extension) > 0 || subscription.max_credit_limit_extension === 'unlimited') {
    console.log('Overage está habilitado na conta, mas o gerador ignora qualquer saldo além do limite incluído.');
  }
  let accountRemaining = Math.max(0, Number(subscription.character_limit) - Number(subscription.character_count));
  let localRemaining = Math.max(0, Math.min(requestedCap, accountRemaining - ACCOUNT_RESERVE));
  let lastRequestAt = 0;
  let generated = 0;
  let stopped = false;
  const totalOriginalChars = pending.reduce((sum, item) => sum + item.text.length, 0);
  const totalRequestChars = pending.reduce((sum, item) => sum + item.text.length + moodTag(item.mood).length, 0);
  console.log(JSON.stringify({
    fixedLinesInSource: candidates.length,
    alreadyPackaged: entries.length,
    pending: pending.length,
    originalCharacters: totalOriginalChars,
    requestCharactersIncludingMoodTags: totalRequestChars,
    monthlyCharactersAvailable: accountRemaining,
    hardCharacterReserve: ACCOUNT_RESERVE,
    thisRunBudget: localRemaining,
    willUseOverage: false,
  }));

  for (const item of pending) {
    const speechText = `${moodTag(item.mood)}${item.text}`;
    const cost = speechText.length;
    if (cost > localRemaining) continue;

    const fileName = fileNameFor(item.cacheKey);
    const target = path.join(ASSET_DIR, fileName);
    try {
      const existingBytes = await fs.readFile(target);
      if (isMp3(existingBytes, 'audio/mpeg')) {
        const voiceId = voiceIdFor(item.character);
        const modelId = config.modelIds[item.character] || config.defaultModelId || 'eleven_v4';
        const recovered = {
          cacheKey: item.cacheKey, character: item.character, mood: item.mood, text: item.text,
          provider: 'ElevenLabs', voiceId, modelId, characters: item.text.length,
          billableCharactersEstimate: cost, url: `/voice-assets/${fileName}`,
        };
        entries.push(recovered);
        byKey.set(item.cacheKey, recovered);
        await persistManifest(entries);
        generated += 1;
        console.log(`Recuperado do disco: ${item.character}/${item.mood}; nenhum novo pedido enviado.`);
        continue;
      }
    } catch { /* File missing; synthesize below. */ }

    const waitMs = Math.max(0, MIN_INTERVAL_MS - (Date.now() - lastRequestAt));
    if (waitMs) await new Promise((resolve) => setTimeout(resolve, waitMs));
    const voiceId = voiceIdFor(item.character);
    const modelId = config.modelIds[item.character] || config.defaultModelId || 'eleven_v4';
    state.inFlight = { cacheKey: item.cacheKey, billableCharactersEstimate: cost, startedAt: Date.now() };
    state.uncertainKeys = [...uncertain];
    await saveState(state);

    let result;
    try {
      result = await synthesize(item, speechText, voiceId, modelId);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'erro desconhecido';
      if (/HTTP_429/.test(message)) {
        state.haltedFor429 = true;
        state.inFlight = null;
        state.lastError = 'HTTP_429';
        await saveState(state);
        console.error('ElevenLabs respondeu HTTP 429. Lote interrompido imediatamente, sem retry; nenhum clipe novo será enviado nesta execução.');
      } else {
        uncertain.add(item.cacheKey);
        state.uncertainKeys = [...uncertain];
        state.inFlight = null;
        state.lastError = message.replace(/RETRY_AFTER_.*/, 'RETRY_AFTER_REDACTED');
        await saveState(state);
        console.error(`Falha em ${item.character}/${item.mood}; parei sem retry para evitar cobrança duplicada (${message}).`);
      }
      stopped = true;
      break;
    }

    localRemaining -= cost;
    accountRemaining = Math.max(0, accountRemaining - cost);
    lastRequestAt = Date.now();
    try {
      await fs.writeFile(target, result.bytes, { mode: 0o644 });
    } catch {
      uncertain.add(item.cacheKey);
      state.uncertainKeys = [...uncertain];
      state.inFlight = null;
      await saveState(state);
      console.error('Áudio gerado, mas não foi possível gravá-lo no projeto; marquei a fala como incerta e não farei retry automático.');
      stopped = true;
      break;
    }

    const entry = {
      cacheKey: item.cacheKey, character: item.character, mood: item.mood, text: item.text,
      provider: 'ElevenLabs', voiceId, modelId, characters: item.text.length,
      billableCharactersEstimate: cost, url: `/voice-assets/${fileName}`,
    };
    entries.push(entry);
    byKey.set(item.cacheKey, entry);
    await persistManifest(entries);
    generated += 1;
    state.inFlight = null;
    state.uncertainKeys = [...uncertain];
    state.lastCompletedAt = Date.now();
    await saveState(state);
    console.log(`Empacotado ${generated}; ${item.character}/${item.mood}; ${item.text.length} caracteres de fala, ${cost} estimados incluindo tag emocional; saldo local restante ${localRemaining}.`);
  }

  const finalManifest = await readJson(MANIFEST_JSON, { entries });
  const packagedCount = Array.isArray(finalManifest.entries) ? finalManifest.entries.length : entries.length;
  const finalSubscription = await getSubscription().catch(() => null);
  console.log(JSON.stringify({
    newClipsThisRun: generated,
    fixedLinesPackaged: packagedCount,
    fixedLinesInSource: candidates.length,
    uncertainClipsNeedingManualReview: uncertain.size,
    monthlyCharactersUsed: finalSubscription?.character_count ?? null,
    monthlyCharacterLimit: finalSubscription?.character_limit ?? null,
    interrupted: stopped,
    overageUsed: false,
  }));
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : 'erro desconhecido';
  console.error(`Empacotamento ElevenLabs interrompido sem retry automático: ${message}`);
  process.exitCode = 1;
});
