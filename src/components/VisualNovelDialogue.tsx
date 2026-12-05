import React, { useEffect, useRef, useState } from 'react';
import { Mic, Volume2, VolumeX } from 'lucide-react';
import { DialogueLine, getBetiMoodMeta, getBetiPortraitByMood, Mood } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { resolveVoiceCharacter, voiceEngine, VoiceStatus } from '../audio/voiceEngine';
import { LiveCharacterId } from './LiveVoiceModal';
import {
  CohesiveEffectsSprites,
  NpcCutsceneAssets,
  loadCohesiveEffectsSprites,
  loadNpcCutsceneAssets,
  loadNpcSprites,
} from '../utils/spriteLoader';

interface VisualNovelDialogueProps {
  lines: DialogueLine[];
  onComplete: () => void;
  onOpenLiveVoice?: (character: LiveCharacterId) => void;
}

export const VisualNovelDialogue: React.FC<VisualNovelDialogueProps> = ({
  lines,
  onComplete,
  onOpenLiveVoice,
}) => {
  const [index, setIndex] = useState(0);
  const [displayedCount, setDisplayedCount] = useState(0);
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>(voiceEngine.getStatus());
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(voiceEngine.isEnabled());
  const [pixelReactions, setPixelReactions] = useState<CohesiveEffectsSprites['reactions'] | null>(null);
  const [cutscenes, setCutscenes] = useState<NpcCutsceneAssets['cutscenes'] | null>(null);
  const portraitCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const unsub = voiceEngine.subscribe((status, enabled) => {
      setVoiceStatus(status);
      setVoiceEnabled(enabled);
    });
    return () => {
      unsub();
      voiceEngine.stop();
    };
  }, []);

  useEffect(() => {
    let active = true;
    loadCohesiveEffectsSprites()
      .then((fx) => {
        if (active) setPixelReactions(fx.reactions);
      })
      .catch(() => {});
    loadNpcCutsceneAssets()
      .then((assets) => {
        if (active) setCutscenes(assets.cutscenes);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const currentLine = lines[index];

  // Reset dialogue index if caller swaps lines directly without unmounting
  useEffect(() => {
    setIndex(0);
    setDisplayedCount(0);
  }, [lines]);

  // Reset typewriter and speak character voice when line changes
  useEffect(() => {
    if (!currentLine) return;
    setDisplayedCount(0);
    const total = currentLine.text.length;
    let count = 0;

    void voiceEngine.speakLine(
      currentLine.text,
      currentLine.speaker,
      currentLine.mood,
      currentLine.npcId
    );

    const timer = window.setInterval(() => {
      count += 1;
      setDisplayedCount(count);
      if (
        count % 3 === 0 &&
        (!voiceEngine.isEnabled() ||
          voiceEngine.getStatus() === 'quota' ||
          voiceEngine.getStatus() === 'error')
      ) {
        soundEngine.playType();
      }
      if (count >= total) {
        window.clearInterval(timer);
      }
    }, 28);

    return () => {
      window.clearInterval(timer);
      voiceEngine.stop();
    };
  }, [currentLine, index]);

  const handleAdvance = () => {
    if (!currentLine) return;
    if (displayedCount < currentLine.text.length) {
      setDisplayedCount(currentLine.text.length);
      return;
    }
    voiceEngine.stop();
    if (index + 1 < lines.length) {
      setIndex((prev) => prev + 1);
    } else {
      onComplete();
    }
  };

  const advanceRef = useRef(handleAdvance);
  advanceRef.current = handleAdvance;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'e') {
        if (e.repeat) return;
        e.preventDefault();
        e.stopPropagation();
        advanceRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, []);

  // Draw Pixel-Art NPC sprite, Gato da Pedra, or ??? silhouette on canvas
  useEffect(() => {
    if (!currentLine || currentLine.speaker === 'Beti') return;
    const canvas = portraitCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const bg = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    bg.addColorStop(0, '#1e2538');
    bg.addColorStop(1, '#0d1018');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    if (currentLine.npcId) {
      const targetId = currentLine.npcId;
      loadNpcSprites()
        .then((sprites) => {
          const sp = sprites[targetId];
          if (!sp) return;
          ctx.clearRect(0, 0, w, h);
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);
          ctx.imageSmoothingEnabled = false;
          const drawH = h * 0.78;
          const drawW = (sp.width / sp.height) * drawH;
          ctx.drawImage(sp.canvas, (w - drawW) / 2, (h - drawH) / 2, drawW, drawH);
        })
        .catch(() => {});
      return;
    }

    const isMystery = currentLine.speaker.includes('?') || currentLine.speaker.includes('Vulto');
    const cx = w / 2;
    const cy = h / 2 + 12;

    if (isMystery) {
      ctx.fillStyle = '#07080d';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 28, 36, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, cy - 12, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff4d6d';
      ctx.beginPath();
      ctx.ellipse(cx - 8, cy - 12, 4, 2.5, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 8, cy - 12, 4, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Gato da Pedra
      ctx.fillStyle = '#2d3748';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 42, 46, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#4a5568';
      ctx.strokeStyle = '#1a202c';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(cx - 24, cy - 14);
      ctx.lineTo(cx - 28, cy - 40);
      ctx.lineTo(cx - 6, cy - 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx + 24, cy - 14);
      ctx.lineTo(cx + 28, cy - 40);
      ctx.lineTo(cx + 6, cy - 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy - 6, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.ellipse(cx - 10, cy - 8, 5, 6.5, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 10, cy - 8, 5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.fillRect(cx - 11, cy - 13, 2, 10);
      ctx.fillRect(cx + 9, cy - 13, 2, 10);

      ctx.strokeStyle = '#cbd5e0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy);
      ctx.lineTo(cx - 38, cy - 4);
      ctx.moveTo(cx - 18, cy + 4);
      ctx.lineTo(cx - 38, cy + 6);
      ctx.moveTo(cx + 18, cy);
      ctx.lineTo(cx + 38, cy - 4);
      ctx.moveTo(cx + 18, cy + 4);
      ctx.lineTo(cx + 38, cy + 6);
      ctx.stroke();
    }
  }, [currentLine]);

  if (!currentLine) return null;

  const isBeti = currentLine.speaker === 'Beti';
  const mood: Mood = currentLine.mood;
  const shownText = currentLine.text.slice(0, displayedCount);
  let portraitSrc = getBetiPortraitByMood(mood);
  if (isBeti && pixelReactions) {
    if (mood === 'scared') {
      const intense = currentLine.text.includes('!!') || currentLine.text.includes('AAAH');
      portraitSrc =
        (intense ? pixelReactions.dramatic.dataUrl : pixelReactions.scared.dataUrl) ||
        portraitSrc;
    } else if (mood === 'angry') {
      portraitSrc = pixelReactions.angry.dataUrl || portraitSrc;
    } else if (mood === 'sad') {
      portraitSrc = pixelReactions.crying.dataUrl || portraitSrc;
    }
  }
  const moodMeta = getBetiMoodMeta(mood);

  const cabinNpcIds = new Set(['witch', 'elder', 'dwarf', 'mayor', 'pierre', 'clint', 'gunther']);
  const showCutsceneVignette = Boolean(
    cutscenes && currentLine.npcId && (cutscenes.forest.dataUrl || cutscenes.cabin.dataUrl)
  );
  const vignetteSrc =
    currentLine.npcId && cabinNpcIds.has(currentLine.npcId)
      ? cutscenes?.cabin.dataUrl
      : cutscenes?.forest.dataUrl;

  return (
    <div
      onClick={handleAdvance}
      className="fixed inset-0 z-50 flex flex-col justify-end items-center p-4 sm:p-6 cursor-pointer"
      style={{
        background: 'linear-gradient(to top, rgba(6, 7, 12, 0.88) 0%, rgba(6, 7, 12, 0.25) 48%, rgba(6, 7, 12, 0.08) 100%)',
      }}
    >
      {showCutsceneVignette && vignetteSrc && (
        <div className="max-w-3xl w-full flex justify-center sm:justify-end mb-3 pointer-events-none">
          <div className="w-56 sm:w-64 rounded-2xl border-2 border-[#ff8da1]/70 bg-[#120d16] shadow-2xl overflow-hidden p-1">
            <img
              src={vignetteSrc}
              alt="Cena de diálogo na Vila da Névoa"
              referrerPolicy="no-referrer"
              className="w-full h-auto block rounded-xl"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
        </div>
      )}

      <div className="max-w-3xl w-full flex flex-col sm:flex-row items-center sm:items-end gap-4">
        {/* Character / NPC Portrait */}
        <div
          key={isBeti ? `${index}-${mood}` : `npc-${index}`}
          className={`w-28 h-28 sm:w-36 sm:h-36 shrink-0 rounded-2xl border-3 overflow-hidden shadow-2xl relative ${
            isBeti ? `${moodMeta.borderClass} ${moodMeta.animClass}` : 'border-[#ff8da1]'
          } bg-[#1c1324]`}
        >
          {isBeti ? (
            <>
              <img
                src={portraitSrc}
                alt={`Beti (${moodMeta.label})`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain p-1.5 pb-4"
                style={{ imageRendering: 'pixelated' }}
              />
              <span className="absolute bottom-1 inset-x-0 text-center text-[10px] font-bold tracking-wider uppercase text-[#ffd6e4]/90 pointer-events-none">
                {moodMeta.label}
              </span>
            </>
          ) : (
            <canvas ref={portraitCanvasRef} width={144} height={144} className="w-full h-full block" />
          )}
        </div>

        {/* Dialogue Box */}
        <div className="flex-1 w-full bg-[#16101c]/95 border-3 border-[#ff8da1] rounded-2xl px-5 py-4 shadow-2xl min-h-[132px] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="font-display font-bold text-sm tracking-wide text-[#ff9ebb]">
                  {currentLine.speaker}
                </span>
                {voiceEnabled && voiceStatus === 'speaking' && (
                  <span className="text-[11px] font-medium text-emerald-300">
                    · falando
                  </span>
                )}
                {voiceEnabled && voiceStatus === 'fallback' && (
                  <span className="text-[11px] font-medium text-amber-200/85" title="Voz do sistema; timbre varia conforme o dispositivo">
                    · voz local
                  </span>
                )}
                {voiceEnabled && voiceStatus === 'loading' && (
                  <span className="text-[11px] font-medium text-pink-200/75">
                    · voz...
                  </span>
                )}
                {voiceEnabled && voiceStatus === 'quota' && (
                  <span
                    title={voiceEngine.getErrorMessage()}
                    className="text-[11px] font-medium text-amber-300/85"
                  >
                    · cota de voz atingida
                  </span>
                )}
                {voiceEnabled && voiceStatus === 'error' && (
                  <span
                    title={voiceEngine.getErrorMessage()}
                    className="text-[11px] font-medium text-rose-300/80"
                  >
                    · voz indisponível
                  </span>
                )}
              </div>

              <div
                className="flex items-center gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => {
                    const next = !voiceEnabled;
                    voiceEngine.setEnabled(next);
                    if (next) {
                      void voiceEngine.speakLine(
                        currentLine.text,
                        currentLine.speaker,
                        currentLine.mood,
                        currentLine.npcId
                      );
                    }
                  }}
                  aria-label={voiceEnabled ? 'Desativar narração por voz' : 'Ativar narração por voz'}
                  className={`h-7 px-2.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                    voiceEnabled
                      ? 'bg-[#2a192e] border-[#ff8da1]/70 text-pink-100 hover:bg-[#38213d]'
                      : 'bg-slate-800/80 border-slate-600 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                  <span>{voiceEnabled ? 'Voz' : 'Mudo'}</span>
                </button>

                {onOpenLiveVoice && (
                  <button
                    type="button"
                    onClick={() => {
                      voiceEngine.stop();
                      const resolved = resolveVoiceCharacter(currentLine.speaker, currentLine.npcId);
                      const target: LiveCharacterId =
                        resolved === 'cat' ? 'cat' : resolved === 'goblin' ? 'goblin' : 'beti';
                      onOpenLiveVoice(target);
                    }}
                    aria-label="Conversar ao vivo por microfone"
                    className="h-7 px-2.5 rounded-lg border border-emerald-400/70 bg-emerald-950/70 hover:bg-emerald-900/80 text-emerald-100 text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>Ao Vivo</span>
                  </button>
                )}

                <span className="font-mono-tabular text-xs text-slate-400 pl-1">
                  {index + 1} / {lines.length}
                </span>
              </div>
            </div>
            <p className="text-[#fff1f5] text-base sm:text-lg leading-relaxed m-0">
              {shownText}
            </p>
          </div>
          <div className="self-end text-xs font-medium text-[#ffb7ce] mt-2">
            {displayedCount < currentLine.text.length ? 'Toque para acelerar' : 'Toque ou aperte Espaço para continuar'}
          </div>
        </div>
      </div>
    </div>
  );
};
