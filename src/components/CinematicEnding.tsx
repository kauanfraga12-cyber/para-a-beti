import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import {
  CohesiveEffectsSprites,
  EnvSprites,
  InteriorSprites,
  ProcessedSprite,
  loadBetiPixelFrames,
  loadCohesiveEffectsSprites,
  loadEnvSprites,
  loadInteriorSprites,
  loadMonsterFrames,
} from '../utils/spriteLoader';
import type { ChapterEndingContext } from '../features/story-progression/storyProgression';

interface CinematicEndingProps {
  ending: ChapterEndingContext;
  onFinish: () => void;
}

export const CinematicEnding: React.FC<CinematicEndingProps> = ({ ending, onFinish }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [subtitle, setSubtitle] = useState(
    'Beti abre a caixa brilhante com cuidado...'
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let betiSprite: ProcessedSprite | null = null;
    let monsterFrames: ProcessedSprite[] | null = null;
    let envSprites: EnvSprites | null = null;
    let interiorSprites: InteriorSprites | null = null;
    let cohesiveFx: CohesiveEffectsSprites | null = null;

    loadBetiPixelFrames()
      .then((frames) => {
        betiSprite = frames.down[0];
      })
      .catch(() => {});

    loadMonsterFrames()
      .then((frames) => {
        monsterFrames = frames;
      })
      .catch(() => {});

    loadEnvSprites()
      .then((env) => {
        envSprites = env;
      })
      .catch(() => {});

    loadInteriorSprites()
      .then((isp) => {
        interiorSprites = isp;
      })
      .catch(() => {});

    loadCohesiveEffectsSprites()
      .then((fx) => {
        cohesiveFx = fx;
      })
      .catch(() => {});

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    soundEngine.stopRain();

    const particles = Array.from({ length: 40 }, () => ({
      x: (Math.random() - 0.5) * 90,
      y: 0,
      vy: 28 + Math.random() * 48,
      r: 1.5 + Math.random() * 2.5,
      phase: Math.random() * Math.PI * 2,
    }));

    let elapsed = 0;
    let thunderPlayed = false;
    let heartPlayed = false;
    let finished = false;
    let rafId = 0;
    let last = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      elapsed += dt;

      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2 + 28;

      if (elapsed < 2.6) {
        setSubtitle('Beti abre a caixa brilhante sob o arco de pedra da vila...');
      } else if (elapsed < 4.6) {
        setSubtitle(ending.memoryLine);
      } else if (elapsed < 6.6) {
        setSubtitle(ending.bondLine);
      } else if (elapsed < 8.2) {
        setSubtitle('“Para você nunca esquecer que eu sempre cuido de você, baixinha.”');
      } else if (elapsed < 10.5) {
        if (!thunderPlayed) {
          thunderPlayed = true;
          soundEngine.playThunder();
        }
        setSubtitle(ending.revealLine);
      } else {
        if (!heartPlayed) {
          heartPlayed = true;
          soundEngine.playHeartbeat();
        }
        setSubtitle('O cursor pisca uma vez. A próxima linha não estava no roteiro.');
      }

      if (elapsed >= 13.0 && !finished) {
        finished = true;
        onFinish();
        return;
      }

      ctx.imageSmoothingEnabled = false;

      // Nocturnal storm sky
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#05070e');
      sky.addColorStop(0.55, '#0e141f');
      sky.addColorStop(1, '#141a24');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Modular pixel-art broken stone terrace beneath Beti
      if (envSprites) {
        const stone = envSprites.tiles.brokenStoneVert;
        const tileS = 64;
        for (let gx = 0; gx < w; gx += tileS) {
          for (let gy = Math.floor(cy + 10); gy < h; gy += tileS) {
            ctx.drawImage(stone.canvas, gx, gy, tileS, tileS);
          }
        }
      } else {
        ctx.fillStyle = '#252936';
        ctx.fillRect(0, cy + 12, w, h - cy);
      }

      // Pixel-art Northern Cave Archway behind the altar
      if (envSprites) {
        const cave = envSprites.props.cave;
        const ch = 220;
        const cw = (cave.width / cave.height) * ch;
        ctx.drawImage(cave.canvas, Math.round(cx - cw / 2), Math.round(cy - ch + 28), Math.round(cw), ch);
      }

      // Lightning flash in Phase 3
      let flash = 0;
      if (elapsed >= 8.2 && elapsed <= 8.65) {
        flash = Math.max(0, 1 - (elapsed - 8.2) / 0.45);
      } else if (elapsed >= 8.9 && elapsed <= 9.3) {
        flash = Math.max(0, 0.7 - (elapsed - 8.9) / 0.4);
      }

      if (flash > 0) {
        ctx.fillStyle = `rgba(215, 228, 255, ${flash * 0.55})`;
        ctx.fillRect(0, 0, w, h);
      }

      // Looming Shadow Monster pixel sprite emerging behind Beti
      if (elapsed >= 7.9) {
        const entityAlpha =
          elapsed < 8.2 ? 0.3 : Math.min(1, 0.68 + flash * 0.32);
        ctx.save();
        ctx.globalAlpha = entityAlpha;
        const ex = cx + 82;
        const ey = cy + 28;
        const mFrame =
            elapsed >= 9.6 && cohesiveFx?.monsterReachBox
            ? cohesiveFx.monsterReachBox
            : monsterFrames && monsterFrames.length >= 2
            ? elapsed > 9.4
              ? monsterFrames[1]
              : monsterFrames[0]
            : null;
        if (mFrame) {
          const mh = 176;
          const mw = (mFrame.width / mFrame.height) * mh;
          ctx.drawImage(mFrame.canvas, Math.round(ex - mw / 2), Math.round(ey - mh), Math.round(mw), mh);
        } else {
          ctx.fillStyle = '#030407';
          ctx.fillRect(ex - 20, ey - 130, 40, 130);
        }
        ctx.restore();
      }

      // Warm golden glow from the opened Mystery Box
      const boxGlow = ctx.createRadialGradient(cx - 28, cy + 24, 6, cx - 28, cy + 24, 135);
      boxGlow.addColorStop(0, 'rgba(255, 214, 102, 0.55)');
      boxGlow.addColorStop(0.5, 'rgba(255, 141, 161, 0.18)');
      boxGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = boxGlow;
      ctx.beginPath();
      ctx.arc(cx - 28, cy + 24, 135, 0, Math.PI * 2);
      ctx.fill();

      if (interiorSprites) {
        const box = interiorSprites.mysteryBox;
        const bh = 62;
        const bw = (box.width / box.height) * bh;
        ctx.drawImage(box.canvas, Math.round(cx - 28 - bw / 2), Math.round(cy + 42 - bh), Math.round(bw), bh);
      } else {
        ctx.fillStyle = '#d94370';
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2.5;
        ctx.fillRect(cx - 44, cy + 16, 32, 22);
        ctx.strokeRect(cx - 44, cy + 16, 32, 22);
      }

      for (const p of particles) {
        p.y += p.vy * dt;
        p.phase += dt * 3;
        if (p.y > 140) p.y = 0;
        ctx.fillStyle = `rgba(255, 224, 125, ${1 - p.y / 140})`;
        ctx.beginPath();
        ctx.arc(cx - 28 + p.x * 0.4 + Math.sin(p.phase) * 8, cy + 16 - p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (betiSprite) {
        const drawH = 98;
        const drawW = (betiSprite.width / betiSprite.height) * drawH;
        ctx.drawImage(betiSprite.canvas, Math.round(cx - 6), Math.round(cy - 44), Math.round(drawW), drawH);
      } else {
        ctx.fillStyle = '#d92638';
        ctx.beginPath();
        ctx.arc(cx + 22, cy + 12, 22, 0, Math.PI * 2);
        ctx.fill();
      }

      if (elapsed > 11.8) {
        const fade = Math.min(1, (elapsed - 11.8) / 1.0);
        ctx.fillStyle = `rgba(0, 0, 0, ${fade})`;
        ctx.fillRect(0, 0, w, h);
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [onFinish]);

  return (
    <div className="fixed inset-0 z-50 bg-black flex flex-col">
      <div className="h-[11vh] bg-black w-full shrink-0" />
      <div className="relative flex-1 w-full overflow-hidden">
        <canvas ref={canvasRef} className="w-full h-full block" style={{ imageRendering: 'pixelated' }} />
      </div>
      <div className="h-[13vh] bg-black w-full shrink-0 flex items-center justify-center px-6">
        <p className="text-white text-center text-base sm:text-xl font-medium max-w-2xl">
          {subtitle}
        </p>
      </div>
    </div>
  );
};
