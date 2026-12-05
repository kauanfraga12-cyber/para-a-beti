import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Play } from 'lucide-react';
import {
  BETI_EXPRESSION_SPRITES,
  BETI_HERO_PORTRAIT,
  BETI_PORTRAIT_WINK,
  BETI_SPRITE_URL,
} from '../types/game';
import { loadBetiChibiSprite } from '../utils/spriteLoader';

interface TitleScreenProps {
  onStart: () => void;
  onContinue: () => void;
  hasSave: boolean;
  saveNotice: string | null;
  muted: boolean;
  onToggleMute: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStart,
  onContinue,
  hasSave,
  saveNotice,
  muted,
  onToggleMute,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [chibiBadgeUrl, setChibiBadgeUrl] = useState<string | null>(null);
  const [badgeExpression, setBadgeExpression] = useState<keyof typeof BETI_EXPRESSION_SPRITES>('piscando');

  useEffect(() => {
    let active = true;
    loadBetiChibiSprite()
      .then((sp) => {
        if (active) {
          setChibiBadgeUrl(sp.dataUrl || sp.canvas.toDataURL('image/png'));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const motes = Array.from({ length: 40 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: 1.5 + Math.random() * 2.5,
      vx: (Math.random() - 0.5) * 14,
      vy: -8 - Math.random() * 14,
      phase: Math.random() * Math.PI * 2,
      pink: Math.random() > 0.35,
    }));

    let last = performance.now();
    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Handcrafted 2.5D twilight village skyline silhouette behind title
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, '#140b18');
      skyGrad.addColorStop(0.65, '#25152b');
      skyGrad.addColorStop(1, '#18101c');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle moon & distant hills
      ctx.fillStyle = 'rgba(255, 224, 178, 0.14)';
      ctx.beginPath();
      ctx.arc(w * 0.82, h * 0.22, 46, 0, Math.PI * 2);
      ctx.fill();

      // Distant storybook village roofs + glowing warm windows
      const baseH = h * 0.84;
      const roofs = [
        { x: 0.05, width: 140, height: 110, gable: 55 },
        { x: 0.16, width: 170, height: 145, gable: 70 },
        { x: 0.31, width: 130, height: 95, gable: 48 },
        { x: 0.62, width: 160, height: 135, gable: 65 },
        { x: 0.76, width: 180, height: 150, gable: 74 },
        { x: 0.89, width: 140, height: 105, gable: 52 },
      ];
      for (const rf of roofs) {
        const bx = w * rf.x;
        const by = baseH - rf.height;
        ctx.fillStyle = '#1b1122';
        ctx.fillRect(bx, by, rf.width, rf.height + h * 0.2);
        ctx.beginPath();
        ctx.moveTo(bx - 12, by);
        ctx.lineTo(bx + rf.width / 2, by - rf.gable);
        ctx.lineTo(bx + rf.width + 12, by);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = 'rgba(253, 211, 102, 0.38)';
        ctx.fillRect(bx + rf.width * 0.26, by + 26, 20, 22);
        ctx.fillRect(bx + rf.width * 0.6, by + 26, 20, 22);
      }

      for (const m of motes) {
        m.x += m.vx * dt;
        m.y += m.vy * dt;
        m.phase += dt * 2.2;
        if (m.y < -20) {
          m.y = h + 20;
          m.x = Math.random() * w;
        }
        if (m.x < -20) m.x = w + 20;
        if (m.x > w + 20) m.x = -20;

        const alpha = 0.28 + 0.35 * (0.5 + 0.5 * Math.sin(m.phase));
        ctx.fillStyle = m.pink ? `rgba(255, 130, 175, ${alpha})` : `rgba(255, 232, 160, ${alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden bg-[#1a0f1c]">
      <canvas ref={bgCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
      <div className="ui-vignette absolute inset-0 pointer-events-none" aria-hidden="true" />
      <div className="ui-scanlines absolute inset-0 pointer-events-none" aria-hidden="true" />

      {/* Top-right mute toggle */}
      <div className="absolute top-5 right-5 z-20">
        <button
          onClick={onToggleMute}
          aria-label={muted ? 'Ativar som' : 'Silenciar som'}
          className="h-11 px-4 rounded-xl bg-[#251529]/90 border border-[#ff8da1]/60 text-[#ffd6e4] hover:border-[#ff8da1] transition-colors flex items-center gap-2 text-sm font-semibold shadow-sm cursor-pointer"
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          <span>{muted ? 'Som desligado' : 'Som ligado'}</span>
        </button>
      </div>

      {/* Main Title Composition with generous negative space */}
      <main className="relative z-10 max-w-4xl w-full px-6 flex flex-col md:flex-row items-center justify-center gap-10 md:gap-14">
        {/* Character Art Showcase */}
        <div className="relative shrink-0 flex flex-col items-center">
          <div className="w-56 h-56 sm:w-64 sm:h-64 rounded-3xl border-4 border-[#ff8da1] bg-[#2a1729] shadow-[0_12px_0_#a63458,0_22px_45px_rgba(0,0,0,0.55)] overflow-hidden animate-float-slow">
            <img
              src={BETI_HERO_PORTRAIT}
              alt="Retrato da Beti"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          {/* Wink reaction sticker badge */}
          <div className="absolute -top-4 -left-4 w-18 h-18 rounded-2xl border-3 border-[#ffd166] bg-[#2a1729] shadow-lg overflow-hidden -rotate-6 p-1">
            <img
              src={BETI_EXPRESSION_SPRITES[badgeExpression] || BETI_PORTRAIT_WINK}
              alt="Reação da Beti"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
          {/* Chibi companion */}
          <div
            className={`absolute -bottom-4 -right-4 w-20 h-20 rounded-2xl border-3 border-white shadow-lg overflow-hidden rotate-3 p-1 ${
              chibiBadgeUrl ? 'bg-[#2a1729]' : 'bg-[#fff5f9]'
            }`}
          >
            <img
              src={chibiBadgeUrl || BETI_SPRITE_URL}
              alt="Sprite chibi da Beti"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>
        </div>

        {/* Bespoke SVG Title Lockup + CTA */}
        <div className="flex flex-col items-center md:items-start text-center md:text-left max-w-md">
          <p className="text-xs font-semibold tracking-widest uppercase text-[#ffb7ce] mb-2">
            Capítulo 1 · Aventura do Kyo
          </p>

          <svg
            viewBox="0 0 420 110"
            className="w-64 sm:w-96 h-auto mb-3 drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)]"
            role="img"
            aria-label="Para a Beti — Edição Indie"
          >
            <path
              d="M16 26 C16 14, 28 14, 34 22 C40 14, 52 14, 52 26 C52 38, 34 48, 34 48 C34 48, 16 38, 16 26 Z"
              fill="#ff5c8a"
            />
            <text
              x="66"
              y="46"
              fill="#ffe4ec"
              fontFamily="Fredoka, sans-serif"
              fontWeight="700"
              fontSize="44"
              letterSpacing="-0.5"
            >
              Para a Beti
            </text>
            <line x1="18" y1="64" x2="390" y2="64" stroke="#ff8da1" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="6 6" />
            <text
              x="20"
              y="92"
              fill="#ffb7ce"
              fontFamily="Plus Jakarta Sans, sans-serif"
              fontWeight="700"
              fontSize="20"
              letterSpacing="3"
            >
              EDIÇÃO INDIE
            </text>
          </svg>

          <p className="text-[#f3d8e2] text-base leading-relaxed mb-7 max-w-sm">
            Desbloqueie o portal fofo, enfrente o ursinho nos copos e explore a vila pixelada na névoa cheia de segredos.
          </p>

          <div className="flex flex-col gap-3 w-full sm:w-auto">
            {hasSave && (
              <button
                onClick={onContinue}
                onMouseEnter={() => setBadgeExpression('feliz')}
                onMouseLeave={() => setBadgeExpression('piscando')}
                onFocus={() => setBadgeExpression('feliz')}
                onBlur={() => setBadgeExpression('piscando')}
                className="min-h-12 px-8 py-3.5 rounded-2xl bg-[#ff4d79] hover:bg-[#f03a68] active:translate-y-0.5 text-white font-display font-bold text-lg shadow-[0_5px_0_#a61d42] transition-all flex items-center justify-center gap-3 cursor-pointer whitespace-nowrap"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Continuar Jornada</span>
              </button>
            )}
            <button
              onClick={onStart}
              onMouseEnter={() => setBadgeExpression(hasSave ? 'determinada' : 'surpresa')}
              onMouseLeave={() => setBadgeExpression('piscando')}
              onFocus={() => setBadgeExpression(hasSave ? 'determinada' : 'surpresa')}
              onBlur={() => setBadgeExpression('piscando')}
              className={`min-h-12 px-8 py-3.5 rounded-2xl active:translate-y-0.5 text-white font-display font-bold text-lg transition-all flex items-center justify-center gap-3 cursor-pointer whitespace-nowrap ${hasSave ? 'bg-[#38253a] hover:bg-[#49304c] border border-[#ff8da1]/60' : 'bg-[#ff4d79] hover:bg-[#f03a68] shadow-[0_5px_0_#a61d42]'}`}
            >
              {!hasSave && <Play className="w-5 h-5 fill-current" />}
              <span>{hasSave ? 'Nova Jornada' : 'Começar Aventura'}</span>
            </button>
          </div>
          {saveNotice && <p role="status" className="mt-3 max-w-sm text-xs leading-relaxed text-[#ffd6e4]">{saveNotice}</p>}

          <p className="mt-6 text-xs font-medium text-[#d8b4c4] tracking-wide">
            WASD / Setas Mover · E / Espaço Interagir · Esc Pausa
          </p>
        </div>
      </main>
    </div>
  );
};
