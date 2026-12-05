import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Modality, type LiveServerMessage, type Session } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type VoiceCharacterId = 'beti' | 'cat' | 'goblin' | 'villager_f' | 'villager_m' | 'mystery' | 'knight' | 'torchVillager' | 'ranger' | 'warrior' | 'witch' | 'wizard' | 'dwarf' | 'elder' | 'mayor' | 'pierre' | 'clint' | 'gunther';
type MoodId =
  | 'normal'
  | 'happy'
  | 'angry'
  | 'scared'
  | 'blush'
  | 'wink'
  | 'playful'
  | 'curious'
  | 'sad'
  | 'determined';
type LiveCharacterId = 'beti' | 'cat' | 'goblin';

const ALLOWED_CHARACTERS = new Set<VoiceCharacterId>(['beti', 'cat', 'goblin', 'villager_f', 'villager_m', 'mystery', 'knight', 'torchVillager', 'ranger', 'warrior', 'witch', 'wizard', 'dwarf', 'elder', 'mayor', 'pierre', 'clint', 'gunther']);

const ALLOWED_MOODS = new Set<MoodId>([
  'normal',
  'happy',
  'angry',
  'scared',
  'blush',
  'wink',
  'playful',
  'curious',
  'sad',
  'determined',
]);

const LIVE_CHARACTERS = new Set<LiveCharacterId>(['beti', 'cat', 'goblin']);

const VOICE_PRESETS: Record<VoiceCharacterId, { voiceName: string; baseStyle: string }> = {
  beti: { voiceName: 'Leda', baseStyle: 'light, high-pitched, sweet, youthful' },
  cat: { voiceName: 'Algieba', baseStyle: 'low, dry, languid' },
  goblin: { voiceName: 'Puck', baseStyle: 'mischievous, nimble, bright' },
  mystery: { voiceName: 'Enceladus', baseStyle: 'low, breathy, distant' },
  villager_f: { voiceName: 'Aoede', baseStyle: 'warm, breezy, reassuring' },
  villager_m: { voiceName: 'Achird', baseStyle: 'friendly, casual, grounded' },
  knight: { voiceName: 'Alnilam', baseStyle: 'calm, resonant, steady' },
  torchVillager: { voiceName: 'Umbriel', baseStyle: 'weary, hushed, understated' },
  ranger: { voiceName: 'Vindemiatrix', baseStyle: 'curious, clear, outdoorsy' },
  warrior: { voiceName: 'Laomedeia', baseStyle: 'bright, confident, energetic' },
  witch: { voiceName: 'Gacrux', baseStyle: 'knowing, smoky, theatrical' },
  wizard: { voiceName: 'Rasalgethi', baseStyle: 'measured, thoughtful, mellow' },
  dwarf: { voiceName: 'Sadachbia', baseStyle: 'lively, textured, gruff' },
  elder: { voiceName: 'Schedar', baseStyle: 'patient, gentle, mature' },
  mayor: { voiceName: 'Orus', baseStyle: 'firm, warm, authoritative' },
  pierre: { voiceName: 'Zubenelgenubi', baseStyle: 'friendly, practical, brisk' },
  clint: { voiceName: 'Algenib', baseStyle: 'reserved, gravelly, quiet' },
  gunther: { voiceName: 'Charon', baseStyle: 'clear, measured, scholarly' },
};

const MOOD_STYLE_HINTS: Record<MoodId, string> = {
  normal: 'soft, sweet, conversational',
  happy: 'bright, cute, smiling',
  angry: 'cute, mock-angry, dramatic',
  scared: 'higher, breathy, startled',
  blush: 'shy, sweet, hesitating',
  wink: 'playful, light, teasing',
  playful: 'lively, cute, teasing',
  curious: 'curious, light, rising',
  sad: 'tender, tearful, slower',
  determined: 'focused, bright, resolute',
};

const LIVE_INSTRUCTIONS: Record<LiveCharacterId, { voiceName: string; instruction: string }> = {
  beti: {
    voiceName: 'Leda',
    instruction:
      'Você é a Beti, uma garota brasileira de 14 anos e meio, de cabelo vermelho, laços rosas e olhos azuis, explorando a misteriosa Vila da Névoa e a acolhedora Vila Pelicano. Fale em português do Brasil com timbre feminino bem leve, fino, fofo e claramente agudo, sem peso ou grave. Seja doce e emotiva, com ritmo e pausas naturais. Assustada, fique mais aérea e trêmula; brava, dramática e fofa; corada, tímida e hesitante; triste, com delicadeza chorosa. Brinque com o Kyo e com o fato de estar dentro do jogo, sem perder espontaneidade. Responda em 1 a 3 frases, como conversa próxima, nunca como locutora.',
  },
  cat: {
    voiceName: 'Algieba',
    instruction:
      'Você é o Gato da Pedra da Vila da Névoa, um gato falante misterioso, preguiçoso e esperto que adora peixinhos frescos do Lago Sereno. Fale português do Brasil com calma felina, humor irônico suave e pausas elegantes. Dê dicas sutis sobre o Papel, o Sino, o Graveto e o arbusto do beco quando perguntarem. Seja breve (1 a 3 frases) e muito natural.',
  },
  goblin: {
    voiceName: 'Puck',
    instruction:
      'Você é o Goblin do Beco, um duende travesso, ágil e cochichador que se esconde perto dos arbustos da Vila da Névoa. Você ajuda a Beti com camuflagem de folhas mágicas e adora segredinhos. Fale português do Brasil de um jeito esperto, empolgado e sussurrado, com risadinhas curtas e frases de 1 a 3 sentenças.',
  },
};

function createAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) return null;
  return new GoogleGenAI({
    apiKey: apiKey.trim(),
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function ttsAiVoiceFor(character: VoiceCharacterId): string {
  return ['beti', 'villager_f', 'ranger', 'warrior', 'witch'].includes(character)
    ? 'pf_dora'
    : 'pm_alex';
}

function ttsAiInstructions(character: VoiceCharacterId, mood: MoodId): string {
  const persona: Record<VoiceCharacterId, string> = {
    beti: 'Voz feminina jovem, leve, fina e aguda; doce e emotiva, com ritmo natural.',
    cat: 'Voz masculina baixa e calma, preguiçosa, com ironia suave.',
    goblin: 'Voz masculina ligeira, travessa e cochichada, com energia brincalhona.',
    villager_f: 'Voz feminina acolhedora e tranquila.',
    villager_m: 'Voz masculina amigável e natural.',
    mystery: 'Voz masculina muito baixa, distante e sussurrada, criando suspense.',
    knight: 'Voz masculina firme, calma e ressonante.',
    torchVillager: 'Voz masculina cansada, baixa e contida.',
    ranger: 'Voz feminina clara, curiosa e atenta.',
    warrior: 'Voz feminina confiante, enérgica e direta.',
    witch: 'Voz feminina teatral, misteriosa e serena.',
    wizard: 'Voz masculina ponderada, lenta e sábia.',
    dwarf: 'Voz masculina vivaz, rouca e brincalhona.',
    elder: 'Voz masculina madura, paciente e gentil.',
    mayor: 'Voz masculina calorosa, segura e autoritária.',
    pierre: 'Voz masculina prática, cordial e ligeiramente apressada.',
    clint: 'Voz masculina reservada, grave e discreta.',
    gunther: 'Voz masculina clara, estudiosa e medida.',
  };
  const emotion: Record<MoodId, string> = {
    normal: 'Fale com naturalidade e suavidade.',
    happy: 'Soa alegre, radiante e sorridente.',
    angry: 'Soa irritado de forma dramática, sem gritar.',
    scared: 'Soa assustado, com voz trêmula e respiração leve.',
    blush: 'Soa tímido, doce e hesitante.',
    wink: 'Soa leve, provocador e divertido.',
    playful: 'Soa brincalhão, animado e travesso.',
    curious: 'Soa curioso, com entonação ascendente.',
    sad: 'Soa delicado, triste e um pouco choroso.',
    determined: 'Soa focado, firme e esperançoso.',
  };
  return `${persona[character]} ${emotion[mood]}`.slice(0, 500);
}

type ElevenLabsVoiceConfig = {
  defaultModelId?: string;
  voices?: Partial<Record<VoiceCharacterId, string | null>>;
  stockFallbackVoiceIds?: Partial<Record<VoiceCharacterId, string>>;
  modelIds?: Partial<Record<VoiceCharacterId, string>>;
};

let elevenLabsVoiceConfig: ElevenLabsVoiceConfig = {};

function elevenLabsMoodTag(mood: MoodId): string {
  const tags: Partial<Record<MoodId, string>> = {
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

function elevenLabsVoiceSettings(character: VoiceCharacterId, mood: MoodId) {
  const baseStability = character === 'beti' ? 0.3 : character === 'cat' ? 0.56 : character === 'goblin' ? 0.38 : 0.48;
  const moodStability: Partial<Record<MoodId, number>> = {
    happy: -0.08, angry: -0.06, scared: -0.12, blush: -0.02, wink: -0.06,
    playful: -0.07, curious: -0.05, sad: 0.12, determined: 0.08,
  };
  const moodSpeed: Partial<Record<MoodId, number>> = {
    happy: 1.02, angry: 1.0, scared: 1.04, blush: 0.94, wink: 1.01,
    playful: 1.04, curious: 0.98, sad: 0.9, determined: 0.96,
  };
  const speed = moodSpeed[mood] ?? (character === 'cat' ? 0.92 : character === 'goblin' ? 1.04 : 0.97);
  return {
    stability: Math.max(0.2, Math.min(0.85, baseStability + (moodStability[mood] || 0))),
    similarity_boost: 0.78,
    speed: Math.max(0.7, Math.min(1.2, speed)),
  };
}

async function generateWithElevenLabs(
  text: string,
  character: VoiceCharacterId,
  mood: MoodId,
): Promise<CachedTtsEntry> {
  const apiKey = process.env.ELEVENLABS_API_KEY?.trim();
  if (!apiKey) throw new Error('ELEVENLABS_NOT_CONFIGURED');
  const voiceId = elevenLabsVoiceConfig.voices?.[character] || elevenLabsVoiceConfig.stockFallbackVoiceIds?.[character];
  if (!voiceId) throw new Error(`ELEVENLABS_VOICE_NOT_CONFIGURED_${character}`);

  const allowedModels = new Set(['eleven_v3', 'eleven_v4']);
  const requestedModel = elevenLabsVoiceConfig.modelIds?.[character] || elevenLabsVoiceConfig.defaultModelId || 'eleven_v4';
  const modelId = allowedModels.has(requestedModel) ? requestedModel : 'eleven_v4';
  const response = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg',
      },
      body: JSON.stringify({
        text: `${elevenLabsMoodTag(mood)}${shapeNaturalPortugueseSpeech(text)}`,
        model_id: modelId,
        language_code: 'pt',
        voice_settings: elevenLabsVoiceSettings(character, mood),
      }),
      signal: AbortSignal.timeout(45000),
    },
  );
  if (!response.ok) {
    const retryAfter = Number(response.headers.get('retry-after'));
    throw new Error(`ELEVENLABS_HTTP_${response.status}${retryAfter > 0 ? ` retryDelay=${retryAfter}s` : ''}`);
  }

  const bytes = Buffer.from(await response.arrayBuffer());
  const contentType = response.headers.get('content-type')?.split(';')[0].trim() || 'audio/mpeg';
  const signature = bytes.subarray(0, 3).toString('ascii');
  const frameSync = bytes.length > 1 && bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;
  if (!bytes.length || bytes.length > 12 * 1024 * 1024 || (!signature.startsWith('ID3') && !frameSync) || !/^audio\/(mpeg|mp3|octet-stream)$/i.test(contentType)) {
    throw new Error('ELEVENLABS_INVALID_AUDIO');
  }
  return { audioBase64: bytes.toString('base64'), mimeType: contentType };
}

async function generateWithTtsAi(
  text: string,
  character: VoiceCharacterId,
  mood: MoodId,
): Promise<CachedTtsEntry> {
  const apiKey = process.env.TTS_AI_API_KEY?.trim();
  if (!apiKey) throw new Error('TTS_AI_NOT_CONFIGURED');

  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  };
  const start = await fetch('https://api.tts.ai/v1/tts/', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: 'kokoro',
      text,
      voice: ttsAiVoiceFor(character),
      language: 'pt',
      format: 'mp3',
      speed: character === 'mystery' ? 0.88 : character === 'goblin' ? 1.08 : 0.96,
      instructions: ttsAiInstructions(character, mood),
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!start.ok) {
    const detail = await start.text().catch(() => '');
    throw new Error(`TTS_AI_HTTP_${start.status}:${detail.slice(0, 300)}`);
  }

  const job = (await start.json()) as { uuid?: string; status?: string; result_url?: string; error?: string };
  if (job.status === 'completed' && job.result_url) {
    return downloadTtsAiAudio(job.result_url, headers);
  }
  if (!job.uuid) throw new Error(job.error || 'TTS_AI_INVALID_JOB');

  const deadline = Date.now() + 45000;
  while (Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    const result = await fetch(
      `https://api.tts.ai/v1/speech/results/?uuid=${encodeURIComponent(job.uuid)}`,
      { headers: { Authorization: headers.Authorization }, signal: AbortSignal.timeout(10000) },
    );
    if (!result.ok) {
      const detail = await result.text().catch(() => '');
      throw new Error(`TTS_AI_POLL_HTTP_${result.status}:${detail.slice(0, 200)}`);
    }
    const state = (await result.json()) as { status?: string; result_url?: string; error?: string };
    if (state.status === 'completed' && state.result_url) {
      return downloadTtsAiAudio(state.result_url, headers);
    }
    if (state.status === 'failed') throw new Error(state.error || 'TTS_AI_JOB_FAILED');
  }
  throw new Error('TTS_AI_TIMEOUT');
}

async function downloadTtsAiAudio(
  url: string,
  headers: { Authorization: string; 'Content-Type': string },
): Promise<CachedTtsEntry> {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'api.tts.ai') {
    throw new Error('TTS_AI_INVALID_RESULT_URL');
  }
  const response = await fetch(parsed, {
    headers: { Authorization: headers.Authorization },
    signal: AbortSignal.timeout(20000),
  });
  if (!response.ok) throw new Error(`TTS_AI_DOWNLOAD_HTTP_${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (!bytes.length || bytes.length > 12 * 1024 * 1024) throw new Error('TTS_AI_INVALID_AUDIO_SIZE');
  return {
    audioBase64: bytes.toString('base64'),
    mimeType: response.headers.get('content-type')?.split(';')[0] || 'audio/mpeg',
  };
}

type FreeTtsVoicePreset = { voice: string; rate: number; pitch: number };

const FREETTS_VOICE_PRESETS: Record<VoiceCharacterId, FreeTtsVoicePreset> = {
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

const FREETTS_MOOD_RATE: Record<MoodId, number> = {
  normal: 0,
  happy: 5,
  angry: 3,
  scared: 8,
  blush: -6,
  wink: 4,
  playful: 6,
  curious: 3,
  sad: -8,
  determined: -2,
};

const FREETTS_MOOD_PITCH: Record<MoodId, number> = {
  normal: 0,
  happy: 3,
  angry: 1,
  scared: 5,
  blush: 3,
  wink: 2,
  playful: 3,
  curious: 4,
  sad: -2,
  determined: 1,
};

function formatSigned(value: number, suffix: string): string {
  return `${value >= 0 ? '+' : ''}${value}${suffix}`;
}

async function generateWithFreeTts(text: string, character: VoiceCharacterId, mood: MoodId): Promise<CachedTtsEntry> {
  const apiKey = process.env.FREETTS_API_KEY?.trim();
  if (!apiKey) throw new Error('FREETTS_NOT_CONFIGURED');

  const preset = FREETTS_VOICE_PRESETS[character];
  const rate = Math.max(-50, Math.min(100, preset.rate + FREETTS_MOOD_RATE[mood]));
  const pitch = Math.max(-20, Math.min(20, preset.pitch + FREETTS_MOOD_PITCH[mood]));
  const response = await fetch('https://freetts.org/api/v1/tts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
    },
    body: JSON.stringify({
      text,
      voice: preset.voice,
      rate: formatSigned(rate, '%'),
      pitch: formatSigned(pitch, 'Hz'),
      output_format: 'mp3',
    }),
    signal: AbortSignal.timeout(35000),
  });
  if (!response.ok) throw new Error(`FREETTS_HTTP_${response.status}`);

  const job = (await response.json().catch(() => null)) as { file_id?: string } | null;
  const fileId = job?.file_id;
  if (!fileId || !/^[a-f0-9-]{20,40}$/i.test(fileId)) throw new Error('FREETTS_INVALID_FILE_ID');

  const audioResponse = await fetch(`https://freetts.org/api/audio/${encodeURIComponent(fileId)}`, {
    signal: AbortSignal.timeout(20000),
  });
  if (!audioResponse.ok) throw new Error(`FREETTS_DOWNLOAD_HTTP_${audioResponse.status}`);

  const mimeType = audioResponse.headers.get('content-type')?.split(';')[0].trim() || 'audio/mpeg';
  if (!mimeType.startsWith('audio/') && mimeType !== 'application/octet-stream') {
    throw new Error('FREETTS_INVALID_AUDIO_TYPE');
  }
  const bytes = Buffer.from(await audioResponse.arrayBuffer());
  if (!bytes.length || bytes.length > 12 * 1024 * 1024) throw new Error('FREETTS_INVALID_AUDIO_SIZE');
  return { audioBase64: bytes.toString('base64'), mimeType };
}

function shapeNaturalPortugueseSpeech(rawText: string): string {
  let text = rawText.replace(/\s+/g, ' ').trim();
  // Clean mechanical bracket hints so the voice reads naturally
  text = text.replace(/\(Dica:([^)]+)\)/gi, '... Dica: $1');
  // Convert em-dashes and long ellipses into natural spoken pauses
  text = text.replace(/\.{2,}/g, '... ');
  text = text.replace(/—/g, ', ');
  return text.replace(/\s+/g, ' ').trim();
}

function isQuotaExhaustedError(err: unknown): { isQuota: boolean; retrySeconds: number; message: string } {
  const message = err instanceof Error ? err.message : String(err ?? '');
  const lower = message.toLowerCase();
  const isQuota =
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota exceeded') ||
    lower.includes('rate limit') ||
    lower.includes('insufficient credits') ||
    lower.includes('credits exhausted');
  let retrySeconds = 300;
  const retryMatch =
    message.match(/retryDelay["']?\s*[:=]\s*["']?(\d+)s/i) ||
    message.match(/retry in\s+(?:\d+h)?(?:\d+m)?(\d+)/i);
  if (retryMatch && retryMatch[1]) {
    const parsed = Number.parseInt(retryMatch[1], 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      retrySeconds = parsed;
    }
  }
  return { isQuota, retrySeconds, message };
}

let elevenLabsQuotaCooldownUntil = 0;
let ttsQuotaCooldownUntil = 0;
let ttsAiQuotaCooldownUntil = 0;
let freeTtsQuotaCooldownUntil = 0;

interface CachedTtsEntry {
  audioBase64: string;
  mimeType: string;
}

// LRU Cache for TTS audio base64 responses (RAM + persistent .cache/tts disk cache)
const ttsCache = new Map<string, CachedTtsEntry>();
const inFlightTts = new Map<string, Promise<CachedTtsEntry>>();
const MAX_TTS_CACHE = 160;
const MAX_DISK_TTS_FILES = 320;
const TTS_CACHE_DIR = path.resolve(__dirname, '.cache', 'tts');
let diskCacheDirReady = false;

function hashTtsKey(key: string): string {
  return crypto.createHash('sha256').update(key).digest('hex');
}

async function ensureTtsCacheDir(): Promise<void> {
  if (diskCacheDirReady) return;
  await fs.mkdir(TTS_CACHE_DIR, { recursive: true });
  diskCacheDirReady = true;
}

async function readDiskTtsCache(keyHash: string): Promise<CachedTtsEntry | undefined> {
  try {
    const filePath = path.join(TTS_CACHE_DIR, `${keyHash}.json`);
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as Partial<CachedTtsEntry>;
    if (typeof parsed.audioBase64 === 'string' && parsed.audioBase64.length > 0) {
      return {
        audioBase64: parsed.audioBase64,
        mimeType: typeof parsed.mimeType === 'string' ? parsed.mimeType : 'audio/wav',
      };
    }
  } catch {
    // Cache miss or unreadable file
  }
  return undefined;
}

async function writeDiskTtsCache(keyHash: string, entry: CachedTtsEntry): Promise<void> {
  try {
    await ensureTtsCacheDir();
    const filePath = path.join(TTS_CACHE_DIR, `${keyHash}.json`);
    await fs.writeFile(filePath, JSON.stringify(entry), 'utf8');

    const files = await fs.readdir(TTS_CACHE_DIR);
    if (files.length > MAX_DISK_TTS_FILES) {
      const stats = await Promise.all(
        files.map(async (name) => {
          const full = path.join(TTS_CACHE_DIR, name);
          try {
            const st = await fs.stat(full);
            return { full, mtimeMs: st.mtimeMs };
          } catch {
            return null;
          }
        })
      );
      const valid = stats
        .filter((s): s is { full: string; mtimeMs: number } => s !== null)
        .sort((a, b) => a.mtimeMs - b.mtimeMs);
      const excess = valid.length - MAX_DISK_TTS_FILES;
      for (let i = 0; i < excess; i += 1) {
        await fs.unlink(valid[i].full).catch(() => {});
      }
    }
  } catch {
    // Non-fatal disk cache write failure
  }
}

function getCachedTts(key: string): CachedTtsEntry | undefined {
  const found = ttsCache.get(key);
  if (!found) return undefined;
  ttsCache.delete(key);
  ttsCache.set(key, found);
  return found;
}

function setCachedTts(key: string, entry: CachedTtsEntry): void {
  if (ttsCache.has(key)) {
    ttsCache.delete(key);
  } else if (ttsCache.size >= MAX_TTS_CACHE) {
    const oldest = ttsCache.keys().next().value;
    if (oldest) ttsCache.delete(oldest);
  }
  ttsCache.set(key, entry);
}

async function startServer() {
  const app = express();
  try {
    const rawVoiceConfig = await fs.readFile(path.resolve(__dirname, 'src', 'audio', 'elevenLabsVoiceConfig.json'), 'utf8');
    const parsedVoiceConfig = JSON.parse(rawVoiceConfig) as ElevenLabsVoiceConfig;
    elevenLabsVoiceConfig = parsedVoiceConfig;
  } catch {
    console.warn('[ElevenLabs] Configuração de vozes indisponível; o provedor será ignorado.');
  }
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      ttsConfigured: Boolean(
        process.env.ELEVENLABS_API_KEY?.trim() || process.env.TTS_AI_API_KEY?.trim() || process.env.FREETTS_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim()
      ),
      elevenLabsConfigured: Boolean(process.env.ELEVENLABS_API_KEY?.trim()),
      ttsAiConfigured: Boolean(process.env.TTS_AI_API_KEY?.trim()),
      freeTtsConfigured: Boolean(process.env.FREETTS_API_KEY?.trim()),
      geminiFallbackConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/tts', async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Corpo da requisição inválido.' });
      return;
    }

    const rawText = typeof body.text === 'string' ? body.text.trim() : '';
    if (!rawText || rawText.length > 600) {
      res.status(400).json({ error: 'Texto deve ter entre 1 e 600 caracteres.' });
      return;
    }

    const character: VoiceCharacterId =
      typeof body.character === 'string' && ALLOWED_CHARACTERS.has(body.character as VoiceCharacterId)
        ? (body.character as VoiceCharacterId)
        : 'beti';

    const mood: MoodId =
      typeof body.mood === 'string' && ALLOWED_MOODS.has(body.mood as MoodId)
        ? (body.mood as MoodId)
        : 'normal';

    const cacheVersion = character === 'beti' || character === 'ranger' ? 'v7' : 'v6';
    const cacheKey = `natural-ptbr-${cacheVersion}:${character}:${mood}:${rawText}`;
    const keyHash = hashTtsKey(cacheKey);
    const cached = getCachedTts(cacheKey);
    if (cached) {
      res.json({ audioBase64: cached.audioBase64, mimeType: cached.mimeType, cached: true });
      return;
    }

    const diskCached = await readDiskTtsCache(keyHash);
    if (diskCached) {
      setCachedTts(cacheKey, diskCached);
      res.json({ audioBase64: diskCached.audioBase64, mimeType: diskCached.mimeType, cached: true });
      return;
    }

    if (Date.now() < ttsQuotaCooldownUntil) {
      const remaining = Math.max(1, Math.ceil((ttsQuotaCooldownUntil - Date.now()) / 1000));
      res.status(429).json({
        code: 'QUOTA_EXCEEDED',
        retryAfterSeconds: remaining,
        error:
          'Cota gratuita de síntese de voz atingida no momento. Para maior cota, selecione uma chave faturada em Settings > Secrets.',
      });
      return;
    }

    const ai = createAiClient();
    const elevenLabsConfigured = Boolean(process.env.ELEVENLABS_API_KEY?.trim());
    const ttsAiConfigured = Boolean(process.env.TTS_AI_API_KEY?.trim());
    const freeTtsConfigured = Boolean(process.env.FREETTS_API_KEY?.trim());
    if (!ai && !elevenLabsConfigured && !ttsAiConfigured && !freeTtsConfigured) {
      res.status(503).json({
        error: 'Configure ELEVENLABS_API_KEY, TTS_AI_API_KEY, FREETTS_API_KEY ou GEMINI_API_KEY no servidor para síntese de voz.',
      });
      return;
    }

    const preset = VOICE_PRESETS[character];
    const moodHint = MOOD_STYLE_HINTS[mood];
    const styledPrompt = shapeNaturalPortugueseSpeech(rawText);

    try {
      let pending = inFlightTts.get(cacheKey);
      if (!pending) {
        pending = (async (): Promise<CachedTtsEntry> => {
          let lastProviderError: unknown;
          let quotaError: unknown;
          const rememberProviderError = (provider: string, error: unknown) => {
            lastProviderError = error;
            const quota = isQuotaExhaustedError(error);
            if (quota.isQuota) {
              quotaError = error;
              const cooldownMs = provider === 'FreeTTS'
                ? 60_000
                : Math.min(Math.max(quota.retrySeconds, 60), 900) * 1000;
              if (provider === 'FreeTTS') freeTtsQuotaCooldownUntil = Date.now() + cooldownMs;
              else if (provider === 'ElevenLabs') elevenLabsQuotaCooldownUntil = Date.now() + cooldownMs;
              else if (provider === 'TTS.ai') ttsAiQuotaCooldownUntil = Date.now() + cooldownMs;
            }
            console.warn(`[${provider}] Falha; tentando o próximo provedor configurado.`);
          };
          const cacheGenerated = (entry: CachedTtsEntry) => {
            setCachedTts(cacheKey, entry);
            void writeDiskTtsCache(keyHash, entry);
            return entry;
          };

          if (elevenLabsConfigured) {
            if (Date.now() < elevenLabsQuotaCooldownUntil) {
              quotaError ??= new Error('ELEVENLABS_429_PROVIDER_COOLDOWN');
            } else {
              try {
                return cacheGenerated(await generateWithElevenLabs(styledPrompt, character, mood));
              } catch (elevenLabsError) {
                rememberProviderError('ElevenLabs', elevenLabsError);
              }
            }
          }

          if (ttsAiConfigured) {
            if (Date.now() < ttsAiQuotaCooldownUntil) {
              quotaError ??= new Error('TTS_AI_429_PROVIDER_COOLDOWN');
            } else {
              try {
                return cacheGenerated(await generateWithTtsAi(styledPrompt, character, mood));
              } catch (ttsAiError) {
                rememberProviderError('TTS.ai', ttsAiError);
              }
            }
          }

          if (freeTtsConfigured) {
            if (Date.now() < freeTtsQuotaCooldownUntil) {
              quotaError ??= new Error('FREETTS_429_PROVIDER_COOLDOWN');
            } else {
              try {
                return cacheGenerated(await generateWithFreeTts(styledPrompt, character, mood));
              } catch (freeTtsError) {
                rememberProviderError('FreeTTS', freeTtsError);
              }
            }
          }
          if (ai) {
            try {
              const response = await ai.models.generateContent({
                model: 'gemini-3.8-flash-tts',
                contents: [
                  {
                    role: 'user',
                    parts: [
                      {
                        text: styledPrompt,
                        speechMetadata: {
                          style: `${preset.baseStyle}, ${moodHint}`,
                        },
                      },
                    ],
                  },
                ],
                config: {
                  responseModalities: ['AUDIO'],
                  speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: {
                        voiceName: preset.voiceName,
                      },
                    },
                  },
                },
              });

              const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
              const audioBase64 = inlineData?.data;
              if (!audioBase64) throw new Error('EMPTY_TTS_AUDIO');
              return cacheGenerated({
                audioBase64,
                mimeType: inlineData?.mimeType || 'audio/wav',
              });
            } catch (geminiError) {
              if (quotaError) throw quotaError;
              throw geminiError;
            }
          }

          if (quotaError) throw quotaError;
          if (lastProviderError) throw lastProviderError;
          throw new Error('NO_TTS_PROVIDER_AVAILABLE');
        })();
        inFlightTts.set(cacheKey, pending);
        const cleanup = () => {
          if (inFlightTts.get(cacheKey) === pending) inFlightTts.delete(cacheKey);
        };
        void pending.then(cleanup, cleanup);
      }

      const entry = await pending;
      res.json({
        audioBase64: entry.audioBase64,
        mimeType: entry.mimeType,
        cached: false,
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'EMPTY_TTS_AUDIO') {
        res.status(502).json({ error: 'Modelo de voz não retornou áudio.' });
        return;
      }
      const { isQuota, retrySeconds, message } = isQuotaExhaustedError(err);
      if (isQuota) {
        const cooldownMs = Math.min(Math.max(retrySeconds, 60), 900) * 1000;
        ttsQuotaCooldownUntil = Date.now() + cooldownMs;
        console.warn(
          `[TTS Quota] Limite de cota atingido; pausando requisições por ${Math.round(cooldownMs / 1000)}s.`
        );
        res.status(429).json({
          code: 'QUOTA_EXCEEDED',
          retryAfterSeconds: Math.round(cooldownMs / 1000),
          error:
            'Cota gratuita de síntese de voz atingida no momento. Para maior cota, selecione uma chave faturada em Settings > Secrets.',
        });
        return;
      }
      console.error('[TTS Error]', message);
      res.status(502).json({ error: 'Falha ao gerar voz natural no servidor.' });
    }
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    try {
      const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`);
      if (url.pathname !== '/api/live-voice') {
        return;
      }
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request, url);
      });
    } catch {
      socket.destroy();
    }
  });

  wss.on('connection', async (ws: WebSocket, _req: http.IncomingMessage, url: URL) => {
    const rawChar = url.searchParams.get('character') || 'beti';
    const character: LiveCharacterId = LIVE_CHARACTERS.has(rawChar as LiveCharacterId)
      ? (rawChar as LiveCharacterId)
      : 'beti';

    const ai = createAiClient();
    if (!ai) {
      ws.send(
        JSON.stringify({
          type: 'error',
          message: 'GEMINI_API_KEY não configurada no servidor.',
        })
      );
      ws.close(1011, 'Missing API key');
      return;
    }

    const profile = LIVE_INSTRUCTIONS[character];
    let liveSession: Session | null = null;
    let closed = false;

    const safeSend = (payload: Record<string, unknown>) => {
      if (!closed && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify(payload));
      }
    };

    try {
      liveSession = await ai.live.connect({
        model: 'gemini-3.8-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: profile.voiceName,
              },
            },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: profile.instruction,
        },
        callbacks: {
          onmessage: (message: LiveServerMessage) => {
            const serverContent = message.serverContent;
            if (!serverContent) return;

            if (serverContent.interrupted) {
              safeSend({ type: 'interrupted' });
            }

            if (serverContent.inputTranscription?.text) {
              safeSend({
                type: 'input_transcript',
                text: serverContent.inputTranscription.text,
              });
            }

            if (serverContent.outputTranscription?.text) {
              safeSend({
                type: 'output_transcript',
                text: serverContent.outputTranscription.text,
              });
            }

            const parts = serverContent.modelTurn?.parts;
            if (Array.isArray(parts)) {
              for (const part of parts) {
                if (part.inlineData?.data) {
                  safeSend({
                    type: 'audio',
                    data: part.inlineData.data,
                    mimeType: part.inlineData.mimeType || 'audio/pcm;rate=24000',
                  });
                }
              }
            }

            if (serverContent.turnComplete) {
              safeSend({ type: 'turn_complete' });
            }
          },
          onerror: (ev: ErrorEvent) => {
            const { isQuota, message } = isQuotaExhaustedError(ev?.message);
            if (isQuota) {
              console.warn('[Live Voice Quota] Limite de cota atingido na sessão ao vivo.');
              safeSend({
                type: 'error',
                message: 'Cota gratuita de voz ao vivo atingida no momento. Tente novamente mais tarde.',
              });
            } else {
              console.error('[Live Voice Error]', message || 'Unknown live error');
              safeSend({ type: 'error', message: 'Conexão de voz ao vivo interrompida.' });
            }
          },
          onclose: () => {
            if (!closed && ws.readyState === WebSocket.OPEN) {
              ws.close();
            }
          },
        },
      });
    } catch (err) {
      const { isQuota, message } = isQuotaExhaustedError(err);
      if (isQuota) {
        console.warn('[Live Connect Quota] Limite de cota atingido ao abrir voz ao vivo.');
        safeSend({
          type: 'error',
          message: 'Cota gratuita de voz ao vivo atingida no momento. Tente novamente mais tarde.',
        });
        ws.close(1011, 'Quota exceeded');
      } else {
        console.error('[Live Connect Failed]', message || 'Erro ao iniciar sessão de voz.');
        safeSend({ type: 'error', message: 'Não foi possível conectar ao canal de voz ao vivo.' });
        ws.close(1011, 'Live connect failed');
      }
      return;
    }

    ws.on('message', (rawData) => {
      if (closed || !liveSession) return;
      try {
        const str = typeof rawData === 'string' ? rawData : rawData.toString('utf8');
        if (str.length > 262144) return;
        const msg = JSON.parse(str) as { type?: string; data?: string; text?: string };

        if (msg.type === 'audio' && typeof msg.data === 'string' && msg.data.length > 0 && msg.data.length < 180000) {
          liveSession.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } else if (msg.type === 'text' && typeof msg.text === 'string') {
          const clean = msg.text.trim().slice(0, 500);
          if (clean) {
            liveSession.sendRealtimeInput({ text: clean });
          }
        }
      } catch {
        // Ignore malformed client frames
      }
    });

    safeSend({ type: 'ready', character });

    const cleanup = () => {
      if (closed) return;
      closed = true;
      try {
        liveSession?.close();
      } catch {
        // Ignore close errors
      }
      liveSession = null;
    };

    ws.on('close', cleanup);
    ws.on('error', cleanup);
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Strip Vite's automatic HMR WebSocket connect call when HMR/WS is disabled in middlewareMode
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const transformed = await vite.transformRequest('/@vite/client');
        if (!transformed?.code) {
          next();
          return;
        }
        const safeClientCode = transformed.code.replace(
          /transport\.connect\(createHMRHandler\([^)]*\)\);?/g,
          '/* HMR WebSocket disabled */'
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(safeClientCode);
      } catch {
        next();
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
