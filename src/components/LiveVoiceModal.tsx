import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Volume2, X } from 'lucide-react';
import { BETI_PORTRAIT_BLUSH, BETI_PORTRAIT_NORMAL } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { voiceEngine } from '../audio/voiceEngine';

export type LiveCharacterId = 'beti' | 'cat' | 'goblin';

interface LiveVoiceModalProps {
  initialCharacter?: LiveCharacterId;
  onClose: () => void;
}

interface TranscriptEntry {
  id: number;
  role: 'user' | 'character' | 'system';
  speaker: string;
  text: string;
}

const CHARACTER_PROFILES: Record<
  LiveCharacterId,
  {
    name: string;
    subtitle: string;
    accent: string;
    badge: string;
    greetingHint: string;
  }
> = {
  beti: {
    name: 'Beti',
    subtitle: '14 anos · Exploradora da Vila',
    accent: '#ff8da1',
    badge: 'Voz calma e emotiva',
    greetingHint: 'Pergunte o que ela achou da vila, do gato ou do Kyo...',
  },
  cat: {
    name: 'Gato da Pedra',
    subtitle: 'Guardião Felino da Névoa',
    accent: '#fde047',
    badge: 'Miau misterioso',
    greetingHint: 'Peça dicas das relíquias ou prometa um peixinho...',
  },
  goblin: {
    name: 'Goblin do Beco',
    subtitle: 'Mestre da Camuflagem no Arbusto',
    accent: '#4ade80',
    badge: 'Cochicho travesso',
    greetingHint: 'Converse baixinho sobre segredos e como enganar o vulto...',
  },
};

function float32ToPcm16Base64(input: Float32Array, inputRate: number, targetRate = 16000): string {
  let samples = input;
  if (inputRate !== targetRate && inputRate > 0) {
    const ratio = inputRate / targetRate;
    const outLen = Math.max(1, Math.floor(input.length / ratio));
    const resampled = new Float32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      const srcIdx = i * ratio;
      const idx0 = Math.floor(srcIdx);
      const idx1 = Math.min(input.length - 1, idx0 + 1);
      const frac = srcIdx - idx0;
      resampled[i] = input[idx0] * (1 - frac) + input[idx1] * frac;
    }
    samples = resampled;
  }

  const pcm16 = new Int16Array(samples.length);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }

  const bytes = new Uint8Array(pcm16.buffer);
  let binary = '';
  const chunk = 0x4000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function pcm16Base64ToFloat32(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(bytes.length / 2);
  const outBuf = new ArrayBuffer(sampleCount * 4);
  const float32 = new Float32Array(outBuf);
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

export const LiveVoiceModal: React.FC<LiveVoiceModalProps> = ({
  initialCharacter = 'beti',
  onClose,
}) => {
  const [character, setCharacter] = useState<LiveCharacterId>(initialCharacter);
  const [connState, setConnState] = useState<'connecting' | 'ready' | 'error'>('connecting');
  const [micActive, setMicActive] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);

  const wsRef = useRef<WebSocket | null>(null);
  const playCtxRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef(0);
  const scheduledSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const micStreamRef = useRef<MediaStream | null>(null);
  const captureCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const entrySeqRef = useRef(1);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);
  const speakingTimerRef = useRef<number | null>(null);

  const appendTranscript = useCallback(
    (role: TranscriptEntry['role'], speaker: string, text: string, appendToLast = false) => {
      const clean = text;
      if (!clean.trim()) return;
      setTranscript((prev) => {
        if (appendToLast && prev.length > 0 && prev[prev.length - 1].role === role && prev[prev.length - 1].speaker === speaker) {
          const updated = [...prev];
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            text: `${updated[updated.length - 1].text}${clean}`,
          };
          return updated.slice(-24);
        }
        return [
          ...prev.slice(-23),
          {
            id: entrySeqRef.current++,
            role,
            speaker,
            text: clean.trimStart(),
          },
        ];
      });
    },
    []
  );

  const stopQueuedPlayback = useCallback(() => {
    scheduledSourcesRef.current.forEach((src) => {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    });
    scheduledSourcesRef.current.clear();
    if (playCtxRef.current) {
      nextStartTimeRef.current = playCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
    setSpeaking(false);
  }, []);

  const stopMicrophone = useCallback(() => {
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
        processorRef.current.onaudioprocess = null;
      } catch {
        // Ignore
      }
      processorRef.current = null;
    }
    if (captureCtxRef.current) {
      try {
        void captureCtxRef.current.close();
      } catch {
        // Ignore
      }
      captureCtxRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    setMicActive(false);
  }, []);

  // Duck background music/rain and pause scripted TTS while Live Voice Modal is open
  useEffect(() => {
    voiceEngine.stop();
    soundEngine.setLiveVoicePaused(true);
    return () => {
      soundEngine.setLiveVoicePaused(false);
    };
  }, []);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  // Connect WebSocket for selected character
  useEffect(() => {
    let cancelled = false;
    setConnState('connecting');
    setErrorMsg(null);
    setTranscript([]);
    stopMicrophone();
    stopQueuedPlayback();

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!playCtxRef.current) {
      playCtxRef.current = new AudioCtx({ sampleRate: 24000 });
    }

    const proto = window.location.protocol === 'https:' ? 'wss' : 'ws';
    const wsUrl = `${proto}://${window.location.host}/api/live-voice?character=${encodeURIComponent(character)}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      if (cancelled) return;
      try {
        const msg = JSON.parse(event.data as string) as {
          type?: string;
          data?: string;
          text?: string;
          message?: string;
        };

        if (msg.type === 'ready') {
          setConnState('ready');
          setErrorMsg(null);
        } else if (msg.type === 'interrupted') {
          stopQueuedPlayback();
        } else if (msg.type === 'input_transcript' && msg.text) {
          appendTranscript('user', 'Você', msg.text, true);
        } else if (msg.type === 'output_transcript' && msg.text) {
          appendTranscript('character', CHARACTER_PROFILES[character].name, msg.text, true);
        } else if (msg.type === 'audio' && msg.data) {
          const ctx = playCtxRef.current;
          if (!ctx) return;
          if (ctx.state === 'suspended') {
            void ctx.resume();
          }

          const floatSamples = pcm16Base64ToFloat32(msg.data);
          if (floatSamples.length === 0) return;

          const buffer = ctx.createBuffer(1, floatSamples.length, 24000);
          buffer.copyToChannel(floatSamples, 0);

          const src = ctx.createBufferSource();
          src.buffer = buffer;
          src.connect(ctx.destination);

          const startAt = Math.max(ctx.currentTime + 0.02, nextStartTimeRef.current);
          src.start(startAt);
          nextStartTimeRef.current = startAt + buffer.duration;

          scheduledSourcesRef.current.add(src);
          setSpeaking(true);
          if (speakingTimerRef.current) window.clearTimeout(speakingTimerRef.current);

          src.onended = () => {
            scheduledSourcesRef.current.delete(src);
            if (scheduledSourcesRef.current.size === 0) {
              speakingTimerRef.current = window.setTimeout(() => {
                if (scheduledSourcesRef.current.size === 0) setSpeaking(false);
              }, 160);
            }
          };
        } else if (msg.type === 'error') {
          setConnState('error');
          setErrorMsg(msg.message || 'Erro no canal de voz ao vivo. O microfone foi desligado; você ainda pode fechar e continuar pelos diálogos com voz do navegador.');
          stopMicrophone();
          stopQueuedPlayback();
        }
      } catch {
        // Ignore malformed frame
      }
    };

    ws.onerror = () => {
      if (!cancelled) {
        setConnState('error');
        setErrorMsg('Não foi possível conectar ao servidor de voz ao vivo. O microfone foi desligado; os diálogos ainda podem usar voz do navegador.');
        stopMicrophone();
        stopQueuedPlayback();
      }
    };

    ws.onclose = () => {
      if (!cancelled) {
        stopMicrophone();
        stopQueuedPlayback();
        setConnState('error');
        setErrorMsg((prev) => prev || 'A conexão ao vivo foi encerrada. Feche esta janela e use a narração dos diálogos.');
      }
    };

    return () => {
      cancelled = true;
      if (speakingTimerRef.current) window.clearTimeout(speakingTimerRef.current);
      stopMicrophone();
      stopQueuedPlayback();
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
    };
  }, [appendTranscript, character, stopMicrophone, stopQueuedPlayback]);

  // Close playback AudioContext when modal unmounts completely
  useEffect(() => {
    return () => {
      if (playCtxRef.current) {
        try {
          void playCtxRef.current.close();
        } catch {
          // Ignore
        }
        playCtxRef.current = null;
      }
    };
  }, []);

  const toggleMicrophone = async () => {
    if (micActive) {
      stopMicrophone();
      return;
    }
    if (connState !== 'ready' || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      return;
    }

    try {
      if (playCtxRef.current?.state === 'suspended') {
        void playCtxRef.current.resume();
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      micStreamRef.current = stream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const capCtx = new AudioCtx({ sampleRate: 16000 });
      captureCtxRef.current = capCtx;

      const source = capCtx.createMediaStreamSource(stream);
      const processor = capCtx.createScriptProcessor(2048, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (ev) => {
        const ws = wsRef.current;
        if (!ws || ws.readyState !== WebSocket.OPEN) return;
        const inputData = ev.inputBuffer.getChannelData(0);
        const base64 = float32ToPcm16Base64(inputData, capCtx.sampleRate, 16000);
        ws.send(JSON.stringify({ type: 'audio', data: base64 }));
      };

      const silentSink = capCtx.createGain();
      silentSink.gain.value = 0;
      source.connect(processor);
      processor.connect(silentSink);
      silentSink.connect(capCtx.destination);
      setMicActive(true);
      setErrorMsg(null);
    } catch {
      stopMicrophone();
      setErrorMsg('Permissão do microfone recusada ou indisponível. Você também pode enviar mensagens escritas abaixo!');
    }
  };

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = textInput.trim();
    if (!clean || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    if (playCtxRef.current?.state === 'suspended') {
      void playCtxRef.current.resume();
    }
    appendTranscript('user', 'Você', clean);
    wsRef.current.send(JSON.stringify({ type: 'text', text: clean }));
    setTextInput('');
  };

  const profile = CHARACTER_PROFILES[character];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-xl bg-[#16101c] border-3 border-[#ff8da1] rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 bg-[#1f1628] border-b border-[#ff8da1]/30 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-2xl border-2 overflow-hidden bg-[#120c18] flex items-center justify-center shrink-0"
              style={{ borderColor: profile.accent }}
            >
              {character === 'beti' ? (
                <img
                  src={speaking ? BETI_PORTRAIT_BLUSH : BETI_PORTRAIT_NORMAL}
                  alt="Beti"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain p-1"
                  style={{ imageRendering: 'pixelated' }}
                />
              ) : (
                <span className="text-2xl" role="img" aria-label={profile.name}>
                  {character === 'cat' ? '🐈‍⬛' : '🍃'}
                </span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display font-bold text-lg text-[#fff1f5] leading-tight">
                  Conversar ao Vivo · {profile.name}
                </h2>
                {speaking && (
                  <span className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1">
                    <Volume2 className="w-3.5 h-3.5" />
                    Falando
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300">{profile.subtitle}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Fechar conversa ao vivo"
            className="w-10 h-10 rounded-xl bg-[#2a1d35] hover:bg-[#3a2748] text-pink-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Character Selector Tabs */}
        <div className="px-5 pt-3 pb-2 flex gap-2 bg-[#140e1a] border-b border-white/10">
          {(['beti', 'cat', 'goblin'] as LiveCharacterId[]).map((id) => {
            const p = CHARACTER_PROFILES[id];
            const active = character === id;
            return (
              <button
                key={id}
                onClick={() => setCharacter(id)}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2a192e] text-white border-[#ff8da1]'
                    : 'bg-[#1a1322] text-slate-400 border-slate-700 hover:text-slate-200'
                }`}
              >
                {p.name}
              </button>
            );
          })}
        </div>

        {/* Conversation Transcript */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 min-h-[200px] max-h-[340px]">
          {connState === 'connecting' && (
            <div className="text-center text-xs text-pink-200/80 py-6">
              Conectando voz natural com {profile.name}...
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-rose-950/80 border border-rose-500/60 px-4 py-2.5 text-xs text-rose-100">
              {errorMsg}
            </div>
          )}

          {connState === 'ready' && transcript.length === 0 && (
            <div className="rounded-2xl bg-[#1f1628] border border-white/10 p-4 text-center">
              <p className="text-sm text-pink-100 font-medium mb-1">
                {profile.name} está ouvindo!
              </p>
              <p className="text-xs text-slate-400">{profile.greetingHint}</p>
            </div>
          )}

          {transcript.map((item) => (
            <div
              key={item.id}
              className={`flex flex-col ${
                item.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <span className="text-[10px] font-semibold text-slate-400 mb-0.5 px-1">
                {item.speaker}
              </span>
              <div
                className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed ${
                  item.role === 'user'
                    ? 'bg-[#ff5c8a]/25 border border-[#ff8da1]/50 text-pink-50'
                    : 'bg-[#241a2e] border border-slate-700 text-slate-100'
                }`}
              >
                {item.text}
              </div>
            </div>
          ))}
          <div ref={transcriptEndRef} />
        </div>

        {/* Controls Footer */}
        <div className="p-4 bg-[#1c1424] border-t border-white/10 space-y-3">
          <div className="flex items-center justify-center">
            <button
              onClick={toggleMicrophone}
              disabled={connState !== 'ready'}
              className={`min-h-12 px-6 py-2.5 rounded-2xl font-display font-bold text-sm flex items-center gap-2.5 cursor-pointer transition-colors disabled:opacity-50 ${
                micActive
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-2 border-emerald-300'
                  : 'bg-[#ff5c8a] hover:bg-[#ff477b] text-white border-2 border-[#ffb7ce]'
              }`}
            >
              {micActive ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              <span>{micActive ? 'Microfone Ligado (Fale agora)' : 'Falar pelo Microfone'}</span>
            </button>
          </div>

          <form onSubmit={handleSendText} className="flex items-center gap-2">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={`Ou escreva algo para ${profile.name} responder com voz...`}
              maxLength={400}
              disabled={connState !== 'ready'}
              className="flex-1 h-11 px-3.5 rounded-xl bg-[#120d18] border border-slate-700 focus:border-[#ff8da1] focus:outline-none text-sm text-white placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={connState !== 'ready' || !textInput.trim()}
              aria-label="Enviar mensagem"
              className="w-11 h-11 rounded-xl bg-[#2f203b] hover:bg-[#3f2a50] disabled:opacity-40 text-pink-100 flex items-center justify-center cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
