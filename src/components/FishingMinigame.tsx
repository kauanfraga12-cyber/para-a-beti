import React, { useEffect, useRef } from 'react';
import { FishSpecies } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

interface FishingMinigameProps {
  fish: FishSpecies;
  hasGoldenBobber?: boolean;
  onSuccess: (fish: FishSpecies) => void;
  onEscape: () => void;
}

const TRACK_H = 290;
const BASE_ZONE_H = 74;

export const FishingMinigame: React.FC<FishingMinigameProps> = ({
  fish,
  hasGoldenBobber = false,
  onSuccess,
  onEscape,
}) => {
  const zoneH = hasGoldenBobber ? 92 : BASE_ZONE_H;

  const zoneElRef = useRef<HTMLDivElement | null>(null);
  const fishElRef = useRef<HTMLDivElement | null>(null);
  const progressElRef = useRef<HTMLDivElement | null>(null);

  const holdRef = useRef(false);
  const doneRef = useRef(false);

  const stateRef = useRef({
    zoneY: 20,
    zoneVy: 0,
    fishY: 90,
    fishTarget: 140,
    fishTimer: 0.4,
    fishSpeed: (fish.minSpeed + fish.maxSpeed) / 2,
    progress: 32,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!doneRef.current) {
          doneRef.current = true;
          holdRef.current = false;
          soundEngine.playEscape();
          onEscape();
        }
        return;
      }
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        e.preventDefault();
        holdRef.current = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') {
        holdRef.current = false;
      }
    };
    const onPointerUp = () => {
      holdRef.current = false;
    };
    const onBlur = () => {
      holdRef.current = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('blur', onBlur);

    let rafId = 0;
    let last = performance.now();

    const loop = (now: number) => {
      if (doneRef.current) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const s = stateRef.current;

      // 1. Player catch zone physics (lift vs gravity + gentle bounce)
      if (holdRef.current) {
        s.zoneVy += 920 * dt;
      } else {
        s.zoneVy -= 760 * dt;
      }
      s.zoneVy *= Math.pow(0.94, dt * 60);
      s.zoneY += s.zoneVy * dt;

      if (s.zoneY < 0) {
        s.zoneY = 0;
        s.zoneVy = Math.abs(s.zoneVy) * 0.25;
      }
      if (s.zoneY > TRACK_H - zoneH) {
        s.zoneY = TRACK_H - zoneH;
        s.zoneVy = 0;
      }

      // 2. Fish AI target movement
      s.fishTimer -= dt;
      if (s.fishTimer <= 0 || Math.random() < fish.jitter * dt * 20) {
        s.fishTarget = 16 + Math.random() * (TRACK_H - 36);
        s.fishSpeed = fish.minSpeed + Math.random() * (fish.maxSpeed - fish.minSpeed);
        s.fishTimer = 0.45 + Math.random() * 0.9;
      }

      const diff = s.fishTarget - s.fishY;
      if (Math.abs(diff) > 2) {
        s.fishY += Math.sign(diff) * Math.min(Math.abs(diff), s.fishSpeed * dt);
      }
      s.fishY = Math.max(14, Math.min(TRACK_H - 18, s.fishY));

      // 3. Check overlap between fish and catch zone
      const fishInZone = s.fishY >= s.zoneY - 4 && s.fishY <= s.zoneY + zoneH + 4;
      if (fishInZone) {
        s.progress += 29 * dt;
      } else {
        s.progress -= 16 * dt;
      }
      s.progress = Math.max(0, Math.min(100, s.progress));

      if (zoneElRef.current) {
        zoneElRef.current.style.bottom = `${s.zoneY}px`;
        zoneElRef.current.style.backgroundColor = fishInZone
          ? 'rgba(94, 186, 134, 0.5)'
          : 'rgba(64, 130, 96, 0.28)';
        zoneElRef.current.style.borderColor = fishInZone ? '#a7f3d0' : '#3d8b63';
      }
      if (fishElRef.current) {
        fishElRef.current.style.bottom = `${s.fishY}px`;
      }
      if (progressElRef.current) {
        progressElRef.current.style.height = `${s.progress}%`;
      }

      if (s.progress >= 100) {
        doneRef.current = true;
        soundEngine.playCatchSuccess();
        onSuccess(fish);
        return;
      }
      if (s.progress <= 0) {
        doneRef.current = true;
        soundEngine.playEscape();
        onEscape();
        return;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [fish, zoneH, onSuccess, onEscape]);

  return (
    <div
      onPointerDown={() => {
        holdRef.current = true;
      }}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#04070e]/82 p-4 select-none touch-none"
    >
      <div className="flex items-center gap-5 bg-[#0c121b] border-3 border-[#8f4c62] rounded-3xl p-5 shadow-[0_18px_45px_rgba(0,0,0,0.85)]">
        {/* Vertical Bar Track (Nocturnal Deep Water) */}
        <div
          className="relative w-12 rounded-2xl border-2 border-[#6e5a47] overflow-hidden shrink-0"
          style={{
            height: `${TRACK_H}px`,
            background: 'linear-gradient(180deg, #102536 0%, #06101a 100%)',
          }}
        >
          {/* Subtle murky depth lines */}
          <div className="absolute inset-x-0 top-1/3 h-px bg-sky-200/10 pointer-events-none" />
          <div className="absolute inset-x-0 top-2/3 h-px bg-sky-200/10 pointer-events-none" />

          {/* Catch Zone */}
          <div
            ref={zoneElRef}
            className="absolute left-1 right-1 rounded-xl border-2 transition-colors duration-75"
            style={{
              height: `${zoneH}px`,
              bottom: '20px',
              backgroundColor: 'rgba(64, 130, 96, 0.28)',
              borderColor: '#3d8b63',
            }}
          />

          {/* Bobbing Fish Target */}
          <div
            ref={fishElRef}
            className="absolute left-1/2 -translate-x-1/2 translate-y-1/2 text-2xl pointer-events-none drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
            style={{ bottom: '90px' }}
          >
            {fish.emoji}
          </div>
        </div>

        {/* Catch Progress Meter */}
        <div
          className="w-5 rounded-xl bg-[#070b12] border-2 border-[#6e5a47] overflow-hidden flex flex-col justify-end shrink-0"
          style={{ height: `${TRACK_H}px` }}
        >
          <div
            ref={progressElRef}
            className="w-full"
            style={{
              height: '32%',
              background: 'linear-gradient(180deg, #f5d07a 0%, #3d9a6a 100%)',
            }}
          />
        </div>

        {/* Fish Info & Hold Control */}
        <div className="max-w-[185px] flex flex-col gap-3 text-left">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#d4a373]">
              Algo puxou a linha...
            </span>
            <h3 className="font-display font-bold text-lg text-[#f1dce4] leading-tight mt-0.5">
              {fish.emoji} {fish.name}
            </h3>
            <p className="text-xs text-slate-400 mt-1 leading-snug">
              Raridade: <strong className="text-[#e9c46a]">{fish.rarity}</strong>
            </p>
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            Segure <b>Espaço</b> ou <b>Clique</b> em silêncio — não deixe escapar para o fundo escuro.
          </p>

          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              holdRef.current = true;
            }}
            onPointerUp={(e) => {
              e.stopPropagation();
              holdRef.current = false;
            }}
            className="min-h-12 px-4 py-2.5 rounded-xl bg-[#b83b64] hover:bg-[#a13257] active:bg-[#882747] text-white font-display font-bold text-sm shadow-[0_4px_0_#59162e] cursor-pointer"
          >
            SEGURAR LINHA
          </button>
        </div>
      </div>
    </div>
  );
};
