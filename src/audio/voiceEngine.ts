import { Mood, NpcId } from '../types/game';
import { soundEngine } from './soundEngine';
import { GENERATED_VOICE_CLIPS } from './generatedVoiceManifest';

export type VoiceCharacterId =
  | 'beti'
  | 'cat'
  | 'goblin'
  | 'villager_f'
  | 'villager_m'
  | 'mystery'
  | 'knight' | 'torchVillager' | 'ranger' | 'warrior' | 'witch' | 'wizard' | 'dwarf' | 'elder' | 'mayor' | 'pierre' | 'clint' | 'gunther';

export type VoiceStatus = 'idle' | 'loading' | 'speaking' | 'fallback' | 'quota' | 'error';

export function resolveVoiceCharacter(speaker: string, npcId?: NpcId): VoiceCharacterId {
  const lower = speaker.toLowerCase();
  if (lower.includes('beti')) return 'beti';
  if (lower.includes('gato')) return 'cat';
  if (npcId === 'goblin' || lower.includes('goblin')) return 'goblin';
  if (lower.includes('?') || lower.includes('vulto')) return 'mystery';
  if (npcId) return npcId;
  if (/bruxa|mulher|aldeã/i.test(speaker)) return 'villager_f';
  return 'villager_m';
}

interface StoredVoiceClip {
  key: string;
  dataUrl: string;
  updatedAt: number;
}

const IDB_NAME = 'beti_voice_cache_v2';
const IDB_STORE = 'clips';
const MAX_IDB_CLIPS = 120;
const NETWORK_DEBOUNCE_MS = 140;

function shouldRequestRemoteVoice(character: VoiceCharacterId, mood: Mood, text: string): boolean {
  // Packaged dialogue is checked before this function. Unrecorded short lines use the
  // same-origin backend when online; cache hits prevent repeated API charges.
  void character;
  void mood;
  return text.length <= 600;
}

class PersistentVoiceStore {
  private dbPromise: Promise<IDBDatabase | null> | null = null;

  private open(): Promise<IDBDatabase | null> {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      return Promise.resolve(null);
    }
    if (this.dbPromise) return this.dbPromise;
    this.dbPromise = new Promise((resolve) => {
      try {
        const req = window.indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            const store = db.createObjectStore(IDB_STORE, { keyPath: 'key' });
            store.createIndex('updatedAt', 'updatedAt', { unique: false });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
        req.onblocked = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return this.dbPromise;
  }

  public async get(key: string): Promise<string | undefined> {
    const db = await this.open();
    if (!db) return undefined;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const store = tx.objectStore(IDB_STORE);
        const req = store.get(key);
        req.onsuccess = () => {
          const record = req.result as StoredVoiceClip | undefined;
          resolve(record?.dataUrl);
        };
        req.onerror = () => resolve(undefined);
      } catch {
        resolve(undefined);
      }
    });
  }

  public async set(key: string, dataUrl: string): Promise<void> {
    const db = await this.open();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        const store = tx.objectStore(IDB_STORE);
        store.put({ key, dataUrl, updatedAt: Date.now() } satisfies StoredVoiceClip);
        const countReq = store.count();
        countReq.onsuccess = () => {
          const excess = countReq.result - MAX_IDB_CLIPS;
          if (excess > 0 && store.indexNames.contains('updatedAt')) {
            let remaining = excess;
            const cursorReq = store.index('updatedAt').openCursor();
            cursorReq.onsuccess = () => {
              const cursor = cursorReq.result;
              if (cursor && remaining > 0) {
                cursor.delete();
                remaining -= 1;
                cursor.continue();
              }
            };
          }
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
}

class VoiceEngine {
  private cache = new Map<string, string>();
  private maxCache = 100;
  private persistentStore = new PersistentVoiceStore();
  private inFlight = new Map<string, Promise<{ dataUrl?: string; quotaRetrySec?: number; errorMsg?: string }>>();
  private enabled = true;
  private status: VoiceStatus = 'idle';
  private activeAudio: HTMLAudioElement | null = null;
  private fadingAudio: HTMLAudioElement | null = null;
  private fadeTimer: number | null = null;
  private debounceTimer: number | null = null;
  private debounceResolve: (() => void) | null = null;
  private nativeUtterance: SpeechSynthesisUtterance | null = null;
  private audioContext: AudioContext | null = null;
  private activeAudioSource: MediaElementAudioSourceNode | null = null;
  private activeAudioFilter: BiquadFilterNode | null = null;
  private activeAudioCompressor: DynamicsCompressorNode | null = null;
  private lastFallback: { text: string; character: VoiceCharacterId; mood: Mood; seq: number } | null = null;
  private activeController: AbortController | null = null;
  private requestSeq = 0;
  private quotaCooldownUntil = 0;
  private errorMessage = '';
  private listeners = new Set<(status: VoiceStatus, enabled: boolean) => void>();

  constructor() {
    soundEngine.subscribeMute((muted) => {
      if (muted) {
        this.stop();
      }
    });
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getStatus(): VoiceStatus {
    return this.status;
  }

  public getErrorMessage(): string {
    return this.errorMessage;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (!next) {
      this.stop();
    } else {
      // Re-enabling voice must not reset the server-provided quota cooldown.
      if (this.status === 'quota' || this.status === 'error') this.status = 'idle';
      this.emit();
    }
  }

  public subscribe(listener: (status: VoiceStatus, enabled: boolean) => void): () => void {
    this.listeners.add(listener);
    listener(this.status, this.enabled);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    this.listeners.forEach((cb) => cb(this.status, this.enabled));
  }

  private setStatus(next: VoiceStatus): void {
    if (this.status === next) return;
    this.status = next;
    this.emit();
  }

  private getCached(key: string): string | undefined {
    const val = this.cache.get(key);
    if (!val) return undefined;
    this.cache.delete(key);
    this.cache.set(key, val);
    return val;
  }

  private setCached(key: string, dataUrl: string): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxCache) {
      const oldest = this.cache.keys().next().value;
      if (oldest) this.cache.delete(oldest);
    }
    this.cache.set(key, dataUrl);
    void this.persistentStore.set(key, dataUrl);
  }

  private clearPendingTimers(): void {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
      this.debounceResolve?.();
      this.debounceResolve = null;
    }
  }

  private cleanupAudioElement(audio: HTMLAudioElement): void {
    try {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.src = '';
    } catch {
      // Ignore cleanup errors
    }
  }

  private fadeOutAudio(audio: HTMLAudioElement): void {
    if (this.fadeTimer !== null) {
      window.clearInterval(this.fadeTimer);
      this.fadeTimer = null;
    }
    if (this.fadingAudio && this.fadingAudio !== audio) {
      this.cleanupAudioElement(this.fadingAudio);
      this.fadingAudio = null;
    }

    if (audio.paused || audio.ended || audio.volume <= 0.05) {
      this.cleanupAudioElement(audio);
      return;
    }

    this.fadingAudio = audio;
    audio.onended = null;
    audio.onerror = null;
    const step = Math.max(0.18, audio.volume / 3);
    this.fadeTimer = window.setInterval(() => {
      if (!this.fadingAudio) {
        if (this.fadeTimer !== null) {
          window.clearInterval(this.fadeTimer);
          this.fadeTimer = null;
        }
        return;
      }
      const nextVol = this.fadingAudio.volume - step;
      if (nextVol <= 0.04) {
        if (this.fadeTimer !== null) {
          window.clearInterval(this.fadeTimer);
          this.fadeTimer = null;
        }
        const target = this.fadingAudio;
        this.fadingAudio = null;
        this.cleanupAudioElement(target);
      } else {
        this.fadingAudio.volume = nextVol;
      }
    }, 15);
  }

  public stop(): void {
    this.requestSeq += 1;
    this.clearPendingTimers();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel();
    this.nativeUtterance = null;
    if (this.activeController) {
      this.activeController.abort();
      this.activeController = null;
    }
    if (this.activeAudio) {
      const target = this.activeAudio;
      this.activeAudio = null;
      this.fadeOutAudio(target);
    }
    this.disconnectAudioNodes();
    if (this.status === 'quota' && Date.now() < this.quotaCooldownUntil) {
      this.emit();
    } else {
      this.setStatus('idle');
    }
  }

  public async speakLine(
    text: string,
    speaker: string,
    mood: Mood,
    npcId?: NpcId
  ): Promise<void> {
    this.stop();
    if (!this.enabled || soundEngine.isMuted()) return;

    const clean = text.trim();
    if (!clean) return;

    const character = resolveVoiceCharacter(speaker, npcId);
    const refreshedVoice = character === 'beti' || character === 'ranger';
    const cacheVersion = refreshedVoice ? 'v7' : 'v6';
    const cacheKey = `natural-ptbr-${cacheVersion}:${character}:${mood}:${clean}`;
    const previousPackagedKey = `natural-ptbr-v6:${character}:${mood}:${clean}`;
    const legacyPackagedKey = `natural-ptbr-v5:${character}:${mood}:${clean}`;
    const seq = ++this.requestSeq;
    this.lastFallback = { text: clean, character, mood, seq };

    // 1. Packaged recordings are authoritative, including legacy v5 manifest clips.
    const packagedUrl = GENERATED_VOICE_CLIPS[cacheKey] || GENERATED_VOICE_CLIPS[previousPackagedKey] || GENERATED_VOICE_CLIPS[legacyPackagedKey];
    if (packagedUrl) {
      this.setCached(cacheKey, packagedUrl);
      this.playDataUrl(packagedUrl, seq);
      return;
    }

    // 2. Instant RAM hit for dynamic lines that have no packaged recording.
    const cachedUrl = this.getCached(cacheKey);
    if (cachedUrl) {
      this.playDataUrl(cachedUrl, seq);
      return;
    }

    // 3. Persistent IndexedDB hit (zero API quota across reloads)
    const storedUrl = await this.persistentStore.get(cacheKey);
    if (seq !== this.requestSeq || !this.enabled || soundEngine.isMuted()) return;
    if (storedUrl) {
      this.cache.set(cacheKey, storedUrl);
      this.playDataUrl(storedUrl, seq);
      return;
    }

    // Opening the single-file game with file:// cannot reach the TTS endpoint.
    // Unrecorded short lines use the backend online; packaged clips and offline fallback cost no API quota.
    if (
      window.location.protocol === 'file:' ||
      typeof navigator !== 'undefined' && !navigator.onLine ||
      !shouldRequestRemoteVoice(character, mood, clean)
    ) {
      this.speakBrowser(clean, character, mood, seq);
      return;
    }

    // 4. Respect active quota cooldown without spamming backend
    if (Date.now() < this.quotaCooldownUntil) {
      this.setStatus('quota');
      this.speakBrowser(clean, character, mood, seq);
      return;
    }

    // 5. Debounce network fetch so rapid dialogue skipping never burns TTS quota
    this.errorMessage = '';
    this.setStatus('loading');

    await new Promise<void>((resolve) => {
      this.debounceResolve = resolve;
      this.debounceTimer = window.setTimeout(() => {
        this.debounceTimer = null;
        this.debounceResolve = null;
        resolve();
      }, NETWORK_DEBOUNCE_MS);
    });

    if (seq !== this.requestSeq || !this.enabled || soundEngine.isMuted()) return;

    const controller = new AbortController();
    this.activeController = controller;

    try {
      const result = await this.fetchTtsWithDedup(cacheKey, clean, character, mood, controller.signal);
      if (seq !== this.requestSeq || !this.enabled || soundEngine.isMuted()) return;

      if (result.quotaRetrySec) {
        this.quotaCooldownUntil = Date.now() + result.quotaRetrySec * 1000;
        this.errorMessage =
          result.errorMsg ||
          'Cota gratuita de voz atingida. Selecione uma chave faturada em Settings > Secrets ou tente mais tarde.';
        this.setStatus('quota');
        this.speakBrowser(clean, character, mood, seq);
        return;
      }

      if (!result.dataUrl) {
        this.errorMessage = result.errorMsg || 'Voz indisponível no momento.';
        this.setStatus('error');
        this.speakBrowser(clean, character, mood, seq);
        return;
      }

      this.setCached(cacheKey, result.dataUrl);
      this.playDataUrl(result.dataUrl, seq);
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      if (seq === this.requestSeq) {
        this.errorMessage = 'Voz indisponível no momento.';
        this.setStatus('error');
        this.speakBrowser(clean, character, mood, seq);
      }
    } finally {
      if (this.activeController === controller) {
        this.activeController = null;
      }
    }
  }

  private fetchTtsWithDedup(
    cacheKey: string,
    text: string,
    character: VoiceCharacterId,
    mood: Mood,
    _signal: AbortSignal
  ): Promise<{ dataUrl?: string; quotaRetrySec?: number; errorMsg?: string }> {
    void _signal;
    const existing = this.inFlight.get(cacheKey);
    if (existing) return existing;

    const task = (async () => {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Shared requests are independent from one dialogue's AbortSignal, so other waiters can benefit.
        body: JSON.stringify({ text, character, mood }),
      });

      if (res.status === 429) {
        const errData = (await res.json().catch(() => ({}))) as {
          error?: string;
          retryAfterSeconds?: number;
        };
        const retrySec = Math.min(Math.max(Number(errData.retryAfterSeconds) || 120, 1), 900);
        return { quotaRetrySec: retrySec, errorMsg: errData.error };
      }

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string };
        return { errorMsg: errData.error || 'Voz indisponível no momento.' };
      }

      const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
      if (!data.audioBase64) {
        return { errorMsg: 'Modelo de voz não retornou áudio.' };
      }

      const mime = data.mimeType || 'audio/wav';
      return { dataUrl: `data:${mime};base64,${data.audioBase64}` };
    })();

    this.inFlight.set(cacheKey, task);
    const cleanup = () => {
      if (this.inFlight.get(cacheKey) === task) this.inFlight.delete(cacheKey);
    };
    void task.then(cleanup, cleanup);

    return task;
  }

  private speakBrowser(text: string, character: VoiceCharacterId, mood: Mood, seq: number): void {
    if (seq !== this.requestSeq || !this.enabled || soundEngine.isMuted()) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      this.setStatus('error');
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'pt-BR';
      const feminine = new Set<VoiceCharacterId>(['beti', 'ranger', 'warrior', 'witch', 'villager_f']);
      const localVoices = window.speechSynthesis.getVoices().filter((item) => item.lang.toLowerCase().startsWith('pt-br'));
      const femaleName = /female|femin|mulher|luciana|francisca|bruna|camila|helena|isabela|maria|raquel|julia|sofia|clara|gabriela|vit[oó]ria/i;
      const maleName = /male|mascul|homem|daniel|felipe|ant[oô]nio|jorge|paulo|ricardo|thiago/i;
      const preferred = localVoices.filter((item) => (feminine.has(character) ? femaleName.test(item.name) : maleName.test(item.name)));
      const pool = preferred.length ? preferred : localVoices;
      const voiceBias: Partial<Record<VoiceCharacterId, RegExp>> = {
        beti: /francisca|luciana|bruna|female|femin/i,
        cat: /male|mascul|daniel|felipe|jorge/i,
        goblin: /male|mascul|puck|felipe/i,
        mystery: /male|mascul|daniel|jorge/i,
        knight: /male|mascul|paulo|daniel/i,
        torchVillager: /male|mascul|daniel/i,
        ranger: /female|femin|francisca|luciana/i,
        warrior: /female|femin|bruna|camila/i,
        witch: /female|femin|maria|helena/i,
        wizard: /male|mascul|jorge|ricardo/i,
        dwarf: /male|mascul|felipe|paulo/i,
        elder: /male|mascul|antonio|jorge/i,
        mayor: /male|mascul|paulo|ricardo/i,
        pierre: /male|mascul|felipe|daniel/i,
        clint: /male|mascul|ricardo|jorge/i,
        gunther: /male|mascul|antonio|paulo/i,
        villager_f: /female|femin|isabela|maria/i,
        villager_m: /male|mascul|thiago|daniel/i,
      };
      const bestMatch = pool.find((voice) => voiceBias[character]?.test(voice.name));
      if (bestMatch) utterance.voice = bestMatch;
      else if (pool.length) utterance.voice = pool[[...character].reduce((n, c) => n + c.charCodeAt(0), 0) % pool.length];

      const baseRate: Record<VoiceCharacterId, number> = {
        beti: 0.91, cat: 0.87, goblin: 1.06, villager_f: 0.96, villager_m: 0.94,
        mystery: 0.82, knight: 0.9, torchVillager: 0.91, ranger: 0.98, warrior: 1.02,
        witch: 0.91, wizard: 0.88, dwarf: 0.98, elder: 0.85, mayor: 0.92,
        pierre: 0.99, clint: 0.86, gunther: 0.9,
      };
      const basePitch: Record<VoiceCharacterId, number> = {
        beti: 1.28, cat: 0.82, goblin: 1.12, villager_f: 1.07, villager_m: 0.94,
        mystery: 0.76, knight: 0.87, torchVillager: 0.9, ranger: 1.02, warrior: 1.12,
        witch: 0.93, wizard: 0.83, dwarf: 1.03, elder: 0.79, mayor: 0.88,
        pierre: 0.96, clint: 0.8, gunther: 0.86,
      };
      const moodRate: Record<Mood, number> = {
        normal: 0, happy: 0.03, angry: 0.02, scared: 0.09, blush: -0.04,
        wink: 0.03, playful: 0.06, curious: 0.02, sad: -0.07, determined: -0.02,
      };
      const moodPitch: Record<Mood, number> = {
        normal: 0, happy: 0.04, angry: -0.01, scared: 0.1, blush: 0.05,
        wink: 0.03, playful: 0.04, curious: 0.06, sad: -0.08, determined: -0.02,
      };
      utterance.rate = Math.max(0.72, Math.min(1.2, baseRate[character] + moodRate[mood]));
      utterance.pitch = Math.max(0.55, Math.min(1.65, basePitch[character] + moodPitch[mood]));
      utterance.volume = 0.96;
      this.nativeUtterance = utterance;
      utterance.onend = () => {
        if (this.nativeUtterance === utterance && seq === this.requestSeq) {
          this.nativeUtterance = null;
          this.setStatus('idle');
        }
      };
      utterance.onerror = () => {
        if (this.nativeUtterance === utterance && seq === this.requestSeq) {
          this.nativeUtterance = null;
          this.setStatus('error');
        }
      };
      this.setStatus('fallback');
      window.speechSynthesis.speak(utterance);
    } catch {
      this.nativeUtterance = null;
      this.setStatus('error');
    }
  }

  private playDataUrl(dataUrl: string, seq: number): void {
    if (seq !== this.requestSeq || !this.enabled || soundEngine.isMuted()) return;
    try {
      const audio = new Audio(dataUrl);
      audio.volume = 1;
      audio.preload = 'auto';
      this.activeAudio = audio;
      this.setStatus('speaking');

      // Voice-specific tonal shaping for cached/generated clips; browser SpeechSynthesis
      // cannot be routed through Web Audio, so its pitch/rate profile is set separately.
      try {
        const AudioContextCtor = window.AudioContext;
        if (AudioContextCtor) {
          this.audioContext ??= new AudioContextCtor();
          const ctx = this.audioContext;
          void ctx.resume().catch(() => {});
          const source = ctx.createMediaElementSource(audio);
          const filter = ctx.createBiquadFilter();
          filter.type = 'highshelf';
          filter.frequency.value = 2800;
          filter.gain.value = this.lastFallback?.character === 'beti' ? 0.8 : 0.3;
          const compressor = ctx.createDynamicsCompressor();
          compressor.threshold.value = -20;
          compressor.knee.value = 18;
          compressor.ratio.value = 2.2;
          compressor.attack.value = 0.008;
          compressor.release.value = 0.16;
          source.connect(filter).connect(compressor).connect(ctx.destination);
          this.activeAudioSource = source;
          this.activeAudioFilter = filter;
          this.activeAudioCompressor = compressor;
        }
      } catch {
        // If Web Audio is blocked by browser policy, play the cached clip directly.
      }

      audio.onended = () => {
        if (this.activeAudio === audio) {
          this.activeAudio = null;
          this.disconnectAudioNodes();
          this.setStatus('idle');
        }
      };
      audio.onerror = () => {
        if (this.activeAudio === audio) {
          this.activeAudio = null;
          this.disconnectAudioNodes();
          this.errorMessage = 'Áudio remoto falhou; tentando a voz disponível no navegador.';
          this.setStatus('error');
          const fallback = this.lastFallback;
          if (fallback) this.speakBrowser(fallback.text, fallback.character, fallback.mood, fallback.seq);
        }
      };

      void audio.play().catch(() => {
        if (this.activeAudio === audio) {
          this.activeAudio = null;
          this.disconnectAudioNodes();
          this.errorMessage = 'Reprodução remota indisponível; tentando voz do navegador.';
          this.setStatus('error');
          const fallback = this.lastFallback;
          if (fallback) this.speakBrowser(fallback.text, fallback.character, fallback.mood, fallback.seq);
        }
      });
    } catch {
      this.setStatus('error');
    }
  }

  private disconnectAudioNodes(): void {
    try { this.activeAudioSource?.disconnect(); } catch { /* already disconnected */ }
    try { this.activeAudioFilter?.disconnect(); } catch { /* already disconnected */ }
    try { this.activeAudioCompressor?.disconnect(); } catch { /* already disconnected */ }
    this.activeAudioSource = null;
    this.activeAudioFilter = null;
    this.activeAudioCompressor = null;
  }
}

export const voiceEngine = new VoiceEngine();
