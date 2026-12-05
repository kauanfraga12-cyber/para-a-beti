#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
dotenv.config({ path: path.join(ROOT, '.env'), quiet: true });

const API_KEY = process.env.ELEVENLABS_API_KEY?.trim();
const CONFIG_FILE = path.join(ROOT, 'src', 'audio', 'elevenLabsVoiceConfig.json');
const SOURCE = path.join(ROOT, 'docs', 'voice-dialogues.md');
const MANIFEST = path.join(ROOT, 'src', 'audio', 'generatedVoiceManifest.json');
const PREVIEW_DIR = path.join(ROOT, 'docs', 'voice-previews', 'elevenlabs');
const VOICE_DESIGN_MODEL = 'eleven_ttv_v3';
const CUSTOM_CHARACTERS = ['beti', 'cat', 'goblin'];
const REQUIRED_COVERAGE_RESERVE = 500;
const CUSTOM_PROFILES = {
  beti: {
    name: 'Para a Beti — Beti',
    description: 'A fictional young female video-game character speaking Brazilian Portuguese. Light, soft, youthful and clearly higher-pitched, sweet and emotionally expressive, with natural breath, clear Brazilian Portuguese vowels, believable pauses, and quick changes from curiosity to alarm, playful drama and shy warmth. Human and intimate, never robotic or squeaky. Do not imitate any real person.',
    text: 'Onde é que eu tô...? A vila na névoa parece quieta demais. Kyo, você podia ter deixado um mapa! Tá, eu consigo explorar sozinha... acho. Só não conta pra ninguém que eu fiquei com medo.',
    seed: 41011,
  },
  cat: {
    name: 'Para a Beti — Gato da Pedra',
    description: 'A fictional talking cat character speaking Brazilian Portuguese in a low, warm, relaxed masculine voice. Languid and clever, with subtle dry humor, clean natural vowels and elegant pauses. Expressive but understated; human speech, not a meowing sound effect. Do not imitate any real person.',
    text: 'Miau... não precisa correr, baixinha. As melhores histórias aparecem quando a gente fica quietinho e espera. Agora, se tiver peixe fresco no Lago Sereno, aí eu posso pensar em ajudar.',
    seed: 41012,
  },
  goblin: {
    name: 'Para a Beti — Goblin do Beco',
    description: 'A fictional mischievous goblin character speaking Brazilian Portuguese. Youthful medium-high and androgynous timbre, nimble phrasing, breathy conspiratorial whispers, lively playful energy and short natural chuckles. Clear and expressive, not harsh or shrill. Do not imitate any real person.',
    text: 'Psiu! Fala baixo, Beti. Eu escondi folhas mágicas perto do arbusto, mas elas só funcionam se você correr depressa e não fizer barulho. Hehe, segredo nosso!',
    seed: 41013,
  },
};

const CHARACTERS = new Set(Object.keys(CUSTOM_PROFILES).concat([
  'villager_f', 'villager_m', 'mystery', 'knight', 'torchVillager', 'ranger', 'warrior', 'witch', 'wizard', 'dwarf', 'elder', 'mayor', 'pierre', 'clint', 'gunther',
]));
const MOODS = ['normal', 'happy', 'angry', 'scared', 'blush', 'wink', 'playful', 'curious', 'sad', 'determined'];
const MAX_SPEECH_CHARS = 600;

function moodTag(mood) {
  const tags = {
    happy: '[excited] ',
    angry: '[sarcastic] ',
    scared: '[whispers] ',
    wink: '[mischievously] ',
    playful: '[mischievously] ',
    curious: '[curious] ',
    sad: '[crying] ',
  };
  return tags[mood] || '';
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
    fixed.push({ cacheKey: `natural-ptbr-v5:${currentCharacter}:${mood}:${text}`, mood, text });
  }
  const unique = new Map();
  for (const item of fixed) unique.set(item.cacheKey, item);
  return [...unique.values()];
}

async function readJson(file, fallback) {
  try { return JSON.parse(await fs.readFile(file, 'utf8')); } catch { return fallback; }
}

async function writeConfig(config) {
  await fs.writeFile(CONFIG_FILE, `${JSON.stringify(config, null, 2)}\n`, { mode: 0o644 });
}

async function getSubscription() {
  const response = await fetch('https://api.elevenlabs.io/v1/user/subscription', {
    headers: { 'xi-api-key': API_KEY },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`SUBSCRIPTION_HTTP_${response.status}`);
  return response.json();
}

async function postJson(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'xi-api-key': API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(45000),
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const detail = payload?.detail && typeof payload.detail === 'object' ? payload.detail : payload;
    const safeField = (value) => String(value ?? '').replace(/[^a-zA-Z0-9_.-]/g, '').slice(0, 80);
    const type = safeField(detail?.type);
    const code = safeField(detail?.code || detail?.status);
    const requestId = safeField(detail?.request_id);
    const diagnostic = [type && `type=${type}`, code && `code=${code}`, requestId && `request_id=${requestId}`]
      .filter(Boolean)
      .join(' ');
    throw new Error(`ELEVENLABS_HTTP_${response.status}${diagnostic ? ` ${diagnostic}` : ''}`);
  }
  return response.json();
}

async function main() {
  const apply = process.argv.includes('--create');
  if (!API_KEY) throw new Error('ELEVENLABS_API_KEY não configurada no ambiente local do servidor.');

  const config = await readJson(CONFIG_FILE, null);
  if (!config || typeof config !== 'object' || !config.voices) throw new Error('Configuração de vozes ElevenLabs inválida.');
  for (const [character, profile] of Object.entries(CUSTOM_PROFILES)) {
    if (profile.text.length < 100 || profile.text.length > 1000) throw new Error(`A amostra de ${character} precisa ter de 100 a 1000 caracteres.`);
  }

  const markdown = await fs.readFile(SOURCE, 'utf8');
  const manifest = await readJson(MANIFEST, { entries: [] });
  const existingKeys = new Set((Array.isArray(manifest.entries) ? manifest.entries : []).map((item) => item.cacheKey));
  const pending = parseFixedLines(markdown).filter((item) => !existingKeys.has(item.cacheKey));
  const coverageReserve = pending.reduce((sum, item) => sum + (item.text.length + moodTag(item.mood).length), 0) + REQUIRED_COVERAGE_RESERVE;
  const missing = CUSTOM_CHARACTERS.filter((character) => !config.voices[character]);
  const estimatedDesignChars = missing.reduce((sum, character) => sum + CUSTOM_PROFILES[character].text.length * 3, 0);
  const subscription = await getSubscription();
  const available = Math.max(0, Number(subscription.character_limit) - Number(subscription.character_count));
  const freeSlots = Math.max(0, Number(subscription.voice_limit) - Number(subscription.voice_slots_used));
  const editsLeft = Math.max(0, Number(subscription.max_voice_add_edits ?? 0) - Number(subscription.voice_add_edit_counter ?? 0));
  const summary = {
    tier: subscription.tier,
    charactersAvailable: available,
    customVoicesToCreate: missing.length,
    voiceSlotsAvailable: freeSlots,
    estimatedPreviewCharactersUpperBound: estimatedDesignChars,
    charactersReservedForMissingFixedLines: coverageReserve,
    overageWillBeUsed: false,
  };
  console.log(JSON.stringify(summary));
  if (!apply) {
    console.log('Simulação somente leitura. Para criar as três vozes conforme autorizado, execute com --create.');
    return;
  }
  if (config.operationInFlight) {
    const pending = config.operationInFlight;
    throw new Error(`OPERATION_RESULT_UNCERTAIN_${pending.type}_${pending.character}; confira o painel da conta antes de continuar, sem repetir automaticamente.`);
  }
  if (freeSlots < missing.length || editsLeft < missing.length) throw new Error('A conta não tem slots/edições suficientes para os perfis pendentes; nenhuma criação adicional foi iniciada.');
  if (available < estimatedDesignChars + coverageReserve) throw new Error('Saldo insuficiente para as prévias mantendo a reserva do pacote offline; nenhuma voz foi criada.');
  if (subscription.can_extend_character_limit === true || Number(subscription.max_credit_limit_extension) > 0 || subscription.max_credit_limit_extension === 'unlimited') {
    console.log('Overage está habilitado na conta, mas este script não fará uso dele.');
  }

  await fs.mkdir(PREVIEW_DIR, { recursive: true });
  for (const character of CUSTOM_CHARACTERS) {
    if (config.voices[character]) {
      console.log(`Perfil ${character}: já configurado; nenhuma operação repetida.`);
      continue;
    }
    const profile = CUSTOM_PROFILES[character];
    let candidates = config.previewCandidates?.[character];
    if (!Array.isArray(candidates) || !candidates.length) {
      config.operationInFlight = { type: 'design', character, startedAt: Date.now() };
      await writeConfig(config);
      const designed = await postJson('https://api.elevenlabs.io/v1/text-to-voice/design', {
        voice_description: profile.description,
        model_id: 'eleven_ttv_v3',
        text: profile.text,
        seed: profile.seed,
        guidance_scale: 4,
        should_enhance: true,
        stream_previews: false,
      });
      if (!Array.isArray(designed.previews) || designed.previews.length < 1) throw new Error(`VOICE_DESIGN_EMPTY_${character}`);
      candidates = [];
      for (let i = 0; i < designed.previews.length; i += 1) {
        const preview = designed.previews[i];
        if (typeof preview.generated_voice_id !== 'string' || typeof preview.audio_base_64 !== 'string') continue;
        const bytes = Buffer.from(preview.audio_base_64, 'base64');
        const isMp3 = bytes.subarray(0, 3).toString('ascii') === 'ID3' || (bytes.length > 1 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
        if (!isMp3 || bytes.length === 0 || bytes.length > 8 * 1024 * 1024) throw new Error(`VOICE_PREVIEW_INVALID_${character}_${i + 1}`);
        const previewPath = path.join(PREVIEW_DIR, `${character}-candidate-${i + 1}.mp3`);
        await fs.writeFile(previewPath, bytes, { mode: 0o644 });
        candidates.push({ generatedVoiceId: preview.generated_voice_id, previewFile: path.relative(ROOT, previewPath) });
      }
      if (!candidates.length) throw new Error(`VOICE_DESIGN_NO_VALID_CANDIDATE_${character}`);
      config.previewCandidates ??= {};
      config.previewCandidates[character] = candidates;
      config.selectedPreviewIndex ??= {};
      config.selectedPreviewIndex[character] = 0;
      delete config.operationInFlight;
      await writeConfig(config);
    }

    const refreshed = await getSubscription();
    const slotsNow = Math.max(0, Number(refreshed.voice_limit) - Number(refreshed.voice_slots_used));
    const editsNow = Math.max(0, Number(refreshed.max_voice_add_edits ?? 0) - Number(refreshed.voice_add_edit_counter ?? 0));
    const remainingChars = Math.max(0, Number(refreshed.character_limit) - Number(refreshed.character_count));
    if (slotsNow < 1 || editsNow < 1) throw new Error(`SLOTS_EXHAUSTED_BEFORE_CREATE_${character}`);
    if (remainingChars < coverageReserve) throw new Error(`COVERAGE_RESERVE_UNAVAILABLE_AFTER_PREVIEW_${character}`);

    const selectedIndex = Number(config.selectedPreviewIndex?.[character]) || 0;
    const selected = candidates[Math.min(selectedIndex, candidates.length - 1)];
    config.operationInFlight = { type: 'create', character, startedAt: Date.now() };
    await writeConfig(config);
    const created = await postJson('https://api.elevenlabs.io/v1/text-to-voice', {
      voice_name: profile.name,
      voice_description: profile.description,
      generated_voice_id: selected.generatedVoiceId,
    });
    if (typeof created.voice_id !== 'string' || !created.voice_id) throw new Error(`VOICE_CREATE_MISSING_ID_${character}`);

    config.voices[character] = created.voice_id;
    config.modelIds ??= {};
    const compatible = Array.isArray(created.high_quality_base_model_ids) ? created.high_quality_base_model_ids : [];
    config.modelIds[character] = compatible.includes('eleven_v4') ? 'eleven_v4' : 'eleven_v3';
    delete config.operationInFlight;
    await writeConfig(config);
    console.log(`Perfil ${character} criado; modelo compatível selecionado: ${config.modelIds[character]}.`);
  }

  const finalSubscription = await getSubscription();
  console.log(JSON.stringify({
    customVoicesCreatedOrPresent: CUSTOM_CHARACTERS.filter((character) => Boolean(config.voices[character])).length,
    charactersUsed: finalSubscription.character_count,
    characterLimit: finalSubscription.character_limit,
    voiceSlotsUsed: finalSubscription.voice_slots_used,
    voiceLimit: finalSubscription.voice_limit,
    overageUsed: false,
  }));
}

main().catch(async (error) => {
  const message = error instanceof Error ? error.message : 'erro desconhecido';
  if (/^ELEVENLABS_HTTP_4\d{2}\b/.test(message)) {
    const config = await readJson(CONFIG_FILE, null);
    if (config?.operationInFlight) {
      delete config.operationInFlight;
      await writeConfig(config).catch(() => {});
    }
  }
  console.error(`Voice Design interrompido sem retry automático: ${message}`);
  process.exitCode = 1;
});
