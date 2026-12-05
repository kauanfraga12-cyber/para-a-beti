import React, { useEffect, useRef, useState } from 'react';
import { GamePhase, getBetiMoodMeta, getBetiPortraitByMood, Mood } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { loadBetiChibiSprite, ProcessedSprite } from '../utils/spriteLoader';

interface CuteChallengesProps {
  phase: GamePhase;
  onAdvancePhase: (next: GamePhase) => void;
}

const PASS_1 = 'porque o kyo fez isso..';

const REACH_MSGS = [
  'Quase... falta só um metro e meio!',
  'Pula mais alto, pouca perna!',
  'Calma, não fica brava que você não tem tamanho pra isso!',
  'Tá quase alcançando o rodapé da estante!',
  'Mais um pulinho!',
];

const BRAVA_MSGS = [
  'Nem adianta clicar aí, Beti!',
  'Olha ela ficando brava sem tamanho nenhum!',
  'Pode apertar no Sim logo, vai!',
  'Esse botão tem pernas maiores que as suas!',
];

const CUP_RAGES = [
  'VAZIO! O ursinho já ficou irritado!',
  'ERROU DE NOVO?! Ele tá ficando vermelho de raiva!!',
  'ACABARAM AS CHANCES!! O URSINHO PERDEU A PACIÊNCIA!!',
];

const HEART_REACTIONS = [
  'Ele virou pétalas... a névoa suspirou.',
  'Esse coração fez um barulho de risada.',
  'Por que eles estão piscando pra mim?',
  'A vila inteira está olhando, né?',
  'Pronto! Não vou admitir que foi divertido.',
];

export const CuteChallenges: React.FC<CuteChallengesProps> = ({
  phase,
  onAdvancePhase,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Challenge 1 state
  const [passValue, setPassValue] = useState('');
  const [passHintVisible, setPassHintVisible] = useState(false);
  const passStepRef = useRef(0);
  const passLockedRef = useRef(false);
  const autoTimerRef = useRef<number | null>(null);
  const pendingTimersRef = useRef<number[]>([]);
  const mountedRef = useRef(true);

  const scheduleTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      if (mountedRef.current) fn();
    }, ms);
    pendingTimersRef.current.push(id);
    return id;
  };

  // Challenge 2 state
  const [reachPct, setReachPct] = useState(10);
  const [reachClicks, setReachClicks] = useState(0);
  const [reachMsg, setReachMsg] = useState('');
  const [reachDone, setReachDone] = useState(false);
  const [jumpKey, setJumpKey] = useState(0);
  const chibiRef = useRef<ProcessedSprite | null>(null);
  const betiJumpCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Challenge 3 state
  const [runawayPos, setRunawayPos] = useState<{ left: string; top: string } | null>(null);
  const [bravaMsg, setBravaMsg] = useState('');
  const [admittedBlush, setAdmittedBlush] = useState(false);
  const runCountRef = useRef(0);

  // Challenge 4 state
  const heartArenaRef = useRef<HTMLCanvasElement | null>(null);
  const [heartsCaught, setHeartsCaught] = useState(0);
  const [heartReaction, setHeartReaction] = useState('A névoa está brincando com você...');

  // Challenge 5 state
  const bearCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const hkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cupTries, setCupTries] = useState(3);
  const [cupsBusy, setCupsBusy] = useState(true);
  const [liftedCup, setLiftedCup] = useState<number | null>(null);
  const [showBall, setShowBall] = useState<boolean>(true);
  const [cupOffsets, setCupOffsets] = useState<{ x: number; y: number }[]>([
    { x: 0, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ]);
  const [cupFeedback, setCupFeedback] = useState('Observa bem...');
  const [bearRageState, setBearRageState] = useState(0);
  const bearRageRef = useRef(0);
  const cupShuffleIvRef = useRef<number | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    loadBetiChibiSprite()
      .then((sprite) => {
        if (mountedRef.current) chibiRef.current = sprite;
      })
      .catch(() => {});
    return () => {
      mountedRef.current = false;
      if (cupShuffleIvRef.current !== null) {
        window.clearInterval(cupShuffleIvRef.current);
        cupShuffleIvRef.current = null;
      }
      pendingTimersRef.current.forEach((id) => window.clearTimeout(id));
      pendingTimersRef.current = [];
    };
  }, []);

  // Determine Beti's live reaction mood for each mini-game beat
  const currentMood: Mood = (() => {
    switch (phase) {
      case 'CHALLENGE_1':
        return passHintVisible ? 'curious' : 'wink';
      case 'CHALLENGE_2':
        if (reachDone) return 'blush';
        return reachClicks >= 3 ? 'angry' : 'determined';
      case 'CHALLENGE_3':
        if (admittedBlush) return 'blush';
        return bravaMsg ? 'angry' : 'playful';
      case 'CHALLENGE_4':
        return heartsCaught >= 4 ? 'determined' : 'wink';
      case 'CHALLENGE_5':
        if (bearRageState >= 2) return 'scared';
        return bearRageState === 1 ? 'sad' : 'curious';
      case 'PENALTY':
        return 'sad';
      default:
        return 'happy';
    }
  })();

  // Draw background falling hearts/petals smoothly on canvas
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

    const items = Array.from({ length: 28 }, () => ({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      vy: 45 + Math.random() * 55,
      sway: Math.random() * Math.PI * 2,
      size: 7 + Math.random() * 6,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 1.4,
    }));

    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      for (const it of items) {
        it.y += it.vy * dt;
        it.sway += dt * 1.8;
        it.rot += it.vrot * dt;
        if (it.y > h + 25) {
          it.y = -25;
          it.x = Math.random() * w;
        }
        const px = it.x + Math.sin(it.sway) * 14;
        ctx.save();
        ctx.translate(px, it.y);
        ctx.rotate(it.rot);
        ctx.fillStyle = phase === 'PENALTY' ? 'rgba(255, 77, 109, 0.28)' : 'rgba(255, 105, 150, 0.35)';
        ctx.beginPath();
        const s = it.size;
        ctx.moveTo(0, s * 0.35);
        ctx.bezierCurveTo(-s, -s * 0.4, -s * 0.6, -s * 1.1, 0, -s * 0.35);
        ctx.bezierCurveTo(s * 0.6, -s * 1.1, s, -s * 0.4, 0, s * 0.35);
        ctx.fill();
        ctx.restore();
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [phase]);

  // Draw Hello Kitty emblem on Challenge 1
  useEffect(() => {
    if (phase !== 'CHALLENGE_1') return;
    const c = hkCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 120, 100);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(26, 36);
    ctx.lineTo(22, 12);
    ctx.lineTo(44, 24);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(94, 36);
    ctx.lineTo(98, 12);
    ctx.lineTo(76, 24);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(60, 56, 40, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.ellipse(43, 58, 3.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(77, 58, 3.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.ellipse(60, 65, 4.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, 52);
    ctx.lineTo(28, 55);
    ctx.moveTo(12, 62);
    ctx.lineTo(27, 62);
    ctx.moveTo(106, 52);
    ctx.lineTo(92, 55);
    ctx.moveTo(108, 62);
    ctx.lineTo(93, 62);
    ctx.stroke();
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.ellipse(82, 28, 10, 8, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(98, 34, 10, 8, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(90, 31, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }, [phase]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (autoTimerRef.current) window.clearInterval(autoTimerRef.current);
      for (const id of pendingTimersRef.current) {
        window.clearTimeout(id);
      }
      pendingTimersRef.current = [];
    };
  }, []);

  const advancePassOne = (forceComplete = false) => {
    if (passLockedRef.current) return;
    soundEngine.playType();
    setPassHintVisible(true);

    if (forceComplete) {
      passStepRef.current = PASS_1.length;
    } else {
      passStepRef.current = Math.min(PASS_1.length, passStepRef.current + 1);
    }
    const nextVal = PASS_1.substring(0, passStepRef.current);
    setPassValue(nextVal);

    if (nextVal === PASS_1) {
      passLockedRef.current = true;
      if (autoTimerRef.current) {
        window.clearInterval(autoTimerRef.current);
        autoTimerRef.current = null;
      }
      soundEngine.playPop();
      scheduleTimeout(() => onAdvancePhase('CHALLENGE_2'), 650);
    } else if (!autoTimerRef.current) {
      autoTimerRef.current = window.setInterval(() => {
        if (passLockedRef.current) {
          if (autoTimerRef.current) window.clearInterval(autoTimerRef.current);
          return;
        }
        passStepRef.current += 1;
        const val = PASS_1.substring(0, passStepRef.current);
        setPassValue(val);
        soundEngine.playType();
        if (passStepRef.current >= PASS_1.length) {
          if (autoTimerRef.current) window.clearInterval(autoTimerRef.current);
          autoTimerRef.current = null;
          passLockedRef.current = true;
          soundEngine.playPop();
          scheduleTimeout(() => onAdvancePhase('CHALLENGE_2'), 650);
        }
      }, 80);
    }
  };

  const reachPctRef = useRef(reachPct);
  const jumpKeyRef = useRef(jumpKey);
  reachPctRef.current = reachPct;
  jumpKeyRef.current = jumpKey;
  const smoothRiseRef = useRef(0);
  const jumpAnimRef = useRef(1);

  useEffect(() => {
    if (jumpKey > 0) {
      jumpAnimRef.current = 0;
    }
  }, [jumpKey]);

  useEffect(() => {
    if (phase !== 'CHALLENGE_2') return;
    const canvas = betiJumpCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      jumpAnimRef.current = Math.min(1, jumpAnimRef.current + dt * 4);
      const targetRise = ((reachPctRef.current - 10) / 90) * 52;
      smoothRiseRef.current += (targetRise - smoothRiseRef.current) * Math.min(1, dt * 10);

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      ctx.fillStyle = '#c97a95';
      ctx.fillRect(36, 18, w - 72, 10);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(w / 2, 12, 7, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#ffadc3';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(20, h - 10);
      ctx.lineTo(w - 20, h - 10);
      ctx.stroke();

      const arc = jumpKeyRef.current > 0 ? Math.sin(jumpAnimRef.current * Math.PI) * 28 : 0;
      const yOffset = smoothRiseRef.current + arc;

      const sprite = chibiRef.current;
      const drawH = 68;
      const drawW = sprite ? (sprite.width / sprite.height) * drawH : 54;
      const dx = w / 2 - drawW / 2;
      const dy = h - 14 - drawH - yOffset;

      ctx.fillStyle = 'rgba(184, 93, 121, 0.25)';
      ctx.beginPath();
      ctx.ellipse(w / 2, h - 10, Math.max(10, 22 - yOffset * 0.14), 5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (sprite) {
        ctx.drawImage(sprite.canvas, dx, dy, drawW, drawH);
      } else {
        ctx.fillStyle = '#ff4d6d';
        ctx.beginPath();
        ctx.arc(w / 2, dy + 32, 18, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [phase]);

  const handleTryReach = () => {
    if (reachDone) return;
    soundEngine.playPop();
    const nextClicks = reachClicks + 1;
    setReachClicks(nextClicks);
    setJumpKey((k) => k + 1);

    if (nextClicks < 6) {
      const nextPct = Math.min(48, reachPct + 8);
      setReachPct(nextPct);
      setReachMsg(REACH_MSGS[nextClicks - 1]);
    } else {
      setReachPct(100);
      setReachMsg('Pronto, o Kyo pegou pra você e deu cafuné!');
      setReachDone(true);
      scheduleTimeout(() => onAdvancePhase('CHALLENGE_3'), 1400);
    }
  };

  const moveRunaway = () => {
    soundEngine.playError();
    runCountRef.current += 1;
    setRunawayPos({
      left: `${Math.floor(Math.random() * 48 + 6)}%`,
      top: `${Math.floor(Math.random() * 46 + 6)}%`,
    });
    setBravaMsg(BRAVA_MSGS[runCountRef.current % BRAVA_MSGS.length]);
  };

  useEffect(() => {
    if (phase !== 'CHALLENGE_4') return;
    const canvas = heartArenaRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    setHeartsCaught(0);
    setHeartReaction('A névoa está brincando com você...');
    const w = canvas.width;
    const h = canvas.height;

    const targets = Array.from({ length: 5 }, (_, i) => ({
      id: i,
      x: 44 + i * 68,
      y: 65 + (i % 2) * 70,
      vx: (Math.random() > 0.5 ? 1 : -1) * (115 + i * 18),
      vy: (Math.random() > 0.5 ? 1 : -1) * (95 + i * 14),
      radius: 22,
      alive: true,
      pulse: Math.random() * Math.PI * 2,
    }));

    const bursts: { x: number; y: number; vx: number; vy: number; life: number; color: string }[] = [];
    let caught = 0;
    let rafId = 0;
    let last = performance.now();

    const drawHeart = (cx: number, cy: number, size: number, color: string) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = color;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, size * 0.4);
      ctx.bezierCurveTo(-size, -size * 0.35, -size * 0.65, -size * 1.15, 0, -size * 0.4);
      ctx.bezierCurveTo(size * 0.65, -size * 1.15, size, -size * 0.35, 0, size * 0.4);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };

    const handlePointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const px = (e.clientX - rect.left) * scaleX;
      const py = (e.clientY - rect.top) * scaleY;

      for (const t of targets) {
        if (!t.alive) continue;
        if (Math.hypot(px - t.x, py - t.y) <= t.radius + 14) {
          t.alive = false;
          caught += 1;
          setHeartsCaught(caught);
          setHeartReaction(HEART_REACTIONS[Math.min(caught - 1, HEART_REACTIONS.length - 1)]);
          soundEngine.playPop();

          for (let p = 0; p < 12; p++) {
            const ang = (Math.PI * 2 * p) / 12;
            const spd = 70 + Math.random() * 90;
            bursts.push({
              x: t.x,
              y: t.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              life: 0.45,
              color: p % 2 === 0 ? '#ff4d79' : '#ffd166',
            });
          }

          if (caught >= 5) {
            scheduleTimeout(() => onAdvancePhase('CHALLENGE_5'), 550);
          }
          break;
        }
      }
    };

    canvas.addEventListener('pointerdown', handlePointerDown);

    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      ctx.clearRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(255, 141, 161, 0.18)';
      ctx.lineWidth = 1;
      for (let gx = 40; gx < w; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 40; gy < h; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      for (const t of targets) {
        if (!t.alive) continue;
        t.x += t.vx * dt;
        t.y += t.vy * dt;
        t.pulse += dt * 5;
        if (t.x < 28 || t.x > w - 28) {
          t.vx *= -1;
          t.x = Math.max(28, Math.min(w - 28, t.x));
        }
        if (t.y < 28 || t.y > h - 28) {
          t.vy *= -1;
          t.y = Math.max(28, Math.min(h - 28, t.y));
        }
        const s = 17 + Math.sin(t.pulse) * 2;
        drawHeart(t.x, t.y + 4, s, '#ff4d79');
      }

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
        if (b.life <= 0) {
          bursts.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, b.life * 2);
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [phase, onAdvancePhase]);

  useEffect(() => {
    if (phase !== 'CHALLENGE_5') return;
    setCupTries(3);
    bearRageRef.current = 0;
    setBearRageState(0);
    setCupsBusy(true);
    setShowBall(true);
    setLiftedCup(1);
    setCupFeedback('Olha a bolinha aqui no meio...');

    let t2: number | null = null;
    const t1 = window.setTimeout(() => {
      setLiftedCup(null);
      t2 = window.setTimeout(() => {
        runCupShuffle();
      }, 420);
    }, 1000);

    return () => {
      window.clearTimeout(t1);
      if (t2 !== null) window.clearTimeout(t2);
      if (cupShuffleIvRef.current !== null) {
        window.clearInterval(cupShuffleIvRef.current);
        cupShuffleIvRef.current = null;
      }
    };
  }, [phase]);

  const runCupShuffle = () => {
    if (!mountedRef.current) return;
    if (cupShuffleIvRef.current !== null) {
      window.clearInterval(cupShuffleIvRef.current);
      cupShuffleIvRef.current = null;
    }
    setCupFeedback('Embaralhando...');
    let swaps = 0;
    const iv = window.setInterval(() => {
      if (!mountedRef.current) {
        window.clearInterval(iv);
        return;
      }
      soundEngine.playStep();
      setCupOffsets([
        { x: (Math.random() - 0.5) * 30, y: (Math.random() - 0.5) * 10 },
        { x: (Math.random() - 0.5) * 30, y: (Math.random() - 0.5) * 10 },
        { x: (Math.random() - 0.5) * 30, y: (Math.random() - 0.5) * 10 },
      ]);
      swaps += 1;
      if (swaps >= 7) {
        window.clearInterval(iv);
        if (cupShuffleIvRef.current === iv) {
          cupShuffleIvRef.current = null;
        }
        setCupOffsets([
          { x: 0, y: 0 },
          { x: 0, y: 0 },
          { x: 0, y: 0 },
        ]);
        setCupsBusy(false);
        setCupFeedback('Escolha um copo, Beti!');
      }
    }, 155);
    cupShuffleIvRef.current = iv;
  };

  const handlePickCup = (idx: number) => {
    if (cupsBusy || cupTries <= 0) return;
    setCupsBusy(true);
    soundEngine.playError();
    setShowBall(false);
    setLiftedCup(idx);

    const remaining = cupTries - 1;
    setCupTries(remaining);
    bearRageRef.current += 1;
    setBearRageState(bearRageRef.current);
    setCupFeedback(CUP_RAGES[3 - remaining - 1]);

    scheduleTimeout(() => {
      setLiftedCup(null);
      if (remaining <= 0) {
        scheduleTimeout(() => onAdvancePhase('PENALTY'), 650);
      } else {
        scheduleTimeout(() => runCupShuffle(), 350);
      }
    }, 900);
  };

  useEffect(() => {
    if (phase !== 'CHALLENGE_5') return;
    const c = bearCanvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const iv = window.setInterval(() => {
      const rage = bearRageRef.current;
      ctx.clearRect(0, 0, 110, 100);
      const shakeX = rage >= 2 ? (Math.random() - 0.5) * (rage * 2.5) : 0;
      const cx = 55 + shakeX;
      const cy = 56;
      if (rage >= 2) {
        ctx.fillStyle = `rgba(255, 50, 50, ${0.15 * rage})`;
        ctx.beginPath();
        ctx.arc(cx, cy, 44, 0, Math.PI * 2);
        ctx.fill();
      }
      const fur = rage === 0 ? '#b07d62' : rage === 1 ? '#a44a3f' : '#9b2226';
      ctx.fillStyle = fur;
      ctx.strokeStyle = '#3d1e10';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx - 24, cy - 22, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 24, cy - 22, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f3d5b5';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 8, 13, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2b1409';
      ctx.beginPath();
      ctx.arc(cx, cy + 4, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rage >= 2 ? '#fff' : '#111';
      ctx.beginPath();
      ctx.arc(cx - 11, cy - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 11, cy - 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
      if (rage > 0) {
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 18, cy - 13);
        ctx.lineTo(cx - 5, cy - 7);
        ctx.moveTo(cx + 18, cy - 13);
        ctx.lineTo(cx + 5, cy - 7);
        ctx.stroke();
        ctx.fillStyle = '#590d22';
        ctx.beginPath();
        ctx.arc(cx, cy + 13, 5 + rage, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#2b1409';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy + 9, 5, 0.1 * Math.PI, 0.9 * Math.PI);
        ctx.stroke();
      }
      if (rage >= 1) {
        ctx.strokeStyle = '#ffccd5';
        ctx.lineWidth = 2.5;
        const vx = cx + 20;
        const vy = cy - 16;
        ctx.beginPath();
        ctx.moveTo(vx - 4, vy - 2);
        ctx.lineTo(vx - 1, vy - 1);
        ctx.lineTo(vx - 2, vy - 5);
        ctx.moveTo(vx + 4, vy + 2);
        ctx.lineTo(vx + 1, vy + 1);
        ctx.lineTo(vx + 2, vy + 5);
        ctx.stroke();
      }
    }, 80);

    return () => window.clearInterval(iv);
  }, [phase]);

  const reactionPortraitUrl = getBetiPortraitByMood(currentMood);
  const moodMeta = getBetiMoodMeta(currentMood);

  return (
    <div
      className={`relative w-full h-full flex flex-col items-center justify-center p-5 transition-colors duration-500 ${
        phase === 'PENALTY' ? 'bg-[#1a0a10]' : 'bg-[#ffe4ec]'
      }`}
    >
      <canvas ref={bgCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* Live Expressive Beti Reaction Portrait Floating Above Challenge Card */}
      <div className="relative z-20 -mb-7">
        <div
          key={currentMood}
          className={`relative w-28 h-28 rounded-2xl border-4 overflow-hidden shadow-lg bg-[#231726] ${moodMeta.borderClass} ${moodMeta.animClass}`}
        >
          <img
            src={reactionPortraitUrl}
            alt={`Beti ${moodMeta.label}`}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain p-1.5 pb-4"
            style={{
              imageRendering: 'pixelated',
            }}
          />
          <span className="absolute inset-x-0 bottom-0 py-0.5 bg-[#1a0e1d]/90 text-[10px] font-bold tracking-wider uppercase text-center text-[#ffd1e3]">
            {moodMeta.label}
          </span>
        </div>
      </div>

      {/* Challenge 1 */}
      {phase === 'CHALLENGE_1' && (
        <div className="challenge-enter relative z-10 w-full max-w-md bg-[#fff0f5] border-4 border-[#ff8da1] rounded-3xl pt-10 px-7 pb-7 text-center shadow-[0_10px_0_#ff8da1,0_18px_32px_rgba(255,105,150,0.22)]">
          <canvas ref={hkCanvasRef} width={120} height={100} className="mx-auto mb-1 animate-float-slow" />
          <h1 className="font-display font-bold text-3xl text-[#ff4d79] mb-2">Olá, Beti!</h1>
          <p className="text-[#8e4760] text-sm mb-5">
            Digite a senha secreta para destravar o portal do Kyo:
          </p>
          <input
            type="text"
            autoFocus
            autoComplete="off"
            value={passValue}
            onChange={() => {
              if (!passLockedRef.current) advancePassOne(false);
            }}
            onKeyDown={(e) => {
              if (passLockedRef.current) return;
              if (e.key === 'Enter') {
                e.preventDefault();
                advancePassOne(passStepRef.current !== 0);
              } else {
                e.preventDefault();
                advancePassOne(false);
              }
            }}
            placeholder="Digite qualquer coisa..."
            className="w-full px-5 py-3.5 rounded-2xl border-3 border-[#ff8da1] bg-white text-center text-base font-bold text-[#d94370] outline-none focus:border-[#ff4d79]"
          />
          <p
            className={`text-sm font-medium text-[#ff4d79] mt-3 transition-opacity duration-200 ${
              passHintVisible ? 'opacity-100' : 'opacity-0'
            }`}
          >
            Ei... não é você que está digitando isso?!
          </p>
        </div>
      )}

      {/* Challenge 2 */}
      {phase === 'CHALLENGE_2' && (
        <div className="challenge-enter relative z-10 w-full max-w-md bg-[#fff0f5] border-4 border-[#ff8da1] rounded-3xl pt-10 px-7 pb-7 text-center shadow-[0_10px_0_#ff8da1,0_18px_32px_rgba(255,105,150,0.22)]">
          <h2 className="font-display font-bold text-2xl text-[#ff4d79] mb-1">Verificação de Segurança</h2>
          <p className="text-[#8e4760] text-sm mb-3">
            Clique rápido para tentar alcançar a prateleira de cima!
          </p>
          <canvas
            ref={betiJumpCanvasRef}
            width={260}
            height={145}
            className="mx-auto mb-3 rounded-2xl bg-[#ffe6f0] border-2 border-[#ffb7ce]"
          />
          <div role="progressbar" aria-label="Progresso do salto" aria-valuemin={10} aria-valuemax={100} aria-valuenow={reachPct} className="w-full h-6 bg-[#ffd6e4] rounded-full overflow-hidden border-2 border-[#ff8da1] mb-4">
            <div
              key={reachClicks}
              className="challenge-feedback h-full bg-gradient-to-r from-[#ff8da1] to-[#ff4d6d] transition-all duration-150"
              style={{ width: `${reachPct}%` }}
            />
          </div>
          <button
            onClick={handleTryReach}
            disabled={reachDone}
            className="min-h-12 px-7 py-3 rounded-2xl bg-[#ff5c8a] hover:bg-[#ff477b] active:translate-y-0.5 text-white font-display font-bold text-base shadow-[0_4px_0_#d94370] cursor-pointer disabled:opacity-60"
          >
            Pular bem alto!
          </button>
          <p className="text-[#d94370] font-semibold min-h-6 mt-3 text-sm">{reachMsg}</p>
        </div>
      )}

      {/* Challenge 3 */}
      {phase === 'CHALLENGE_3' && (
        <div className="challenge-enter relative z-10 w-full max-w-md bg-[#fff0f5] border-4 border-[#ff8da1] rounded-3xl pt-10 px-7 pb-7 text-center shadow-[0_10px_0_#ff8da1,0_18px_32px_rgba(255,105,150,0.22)] min-h-[300px] flex flex-col justify-between overflow-hidden">
          <div>
            <h2 className="font-display font-bold text-2xl text-[#ff4d79] mb-2">Pergunta Sincera</h2>
            <p className="text-[#8e4760] text-base mb-6">
              Você admite que gosta quando o Kyo cuida de você?
            </p>
          </div>

          <div className="relative flex justify-center items-center gap-4 min-h-[110px]">
            <button
              type="button"
              disabled={admittedBlush}
              onClick={() => {
                soundEngine.playPop();
                setAdmittedBlush(true);
                scheduleTimeout(() => onAdvancePhase('CHALLENGE_4'), 950);
              }}
              className="min-h-12 px-6 py-3 rounded-2xl bg-[#ff5c8a] hover:bg-[#ff477b] active:translate-y-0.5 text-white font-display font-bold text-base shadow-[0_4px_0_#d94370] cursor-pointer whitespace-nowrap"
            >
              Sim, admito
            </button>
            <button
              type="button"
              onMouseEnter={moveRunaway}
              onTouchStart={(e) => {
                e.preventDefault();
                moveRunaway();
              }}
              onClick={moveRunaway}
              style={
                runawayPos
                  ? { position: 'absolute', left: runawayPos.left, top: runawayPos.top }
                  : undefined
              }
              className="min-h-12 px-5 py-3 rounded-2xl bg-slate-400 text-white font-display font-bold text-base shadow-[0_4px_0_#64748b] cursor-pointer whitespace-nowrap transition-all duration-100"
            >
              Não, sou brava
            </button>
          </div>

          <p className="text-[#d94370] font-medium text-sm min-h-6 mt-2">
            {admittedBlush ? 'Hmph... não que eu goste muito, entendeu?!' : bravaMsg}
          </p>
        </div>
      )}

      {/* Challenge 4 */}
      {phase === 'CHALLENGE_4' && (
        <div className="challenge-enter relative z-10 w-full max-w-md bg-[#fff0f5] border-4 border-[#ff8da1] rounded-3xl pt-10 px-7 pb-7 text-center shadow-[0_10px_0_#ff8da1,0_18px_32px_rgba(255,105,150,0.22)]">
          <h2 className="font-display font-bold text-2xl text-[#ff4d79] mb-1">Capture 5 Corações!</h2>
          <p aria-live="polite" className="text-[#8e4760] text-sm mb-3 min-h-5">
            {heartsCaught === 0 ? 'Antes que a paciência da “pouca perna” acabe…' : heartReaction}{' '}
            <span key={heartsCaught} className="challenge-feedback inline-block font-mono-tabular font-bold text-[#d94370]">{heartsCaught} / 5</span>
          </p>
          <canvas
            ref={heartArenaRef}
            width={380}
            height={220}
            className="w-full h-[220px] bg-[#ffeaf2] border-2 border-dashed border-[#ff8da1] rounded-2xl cursor-crosshair touch-none"
          />
        </div>
      )}

      {/* Challenge 5 */}
      {phase === 'CHALLENGE_5' && (
        <div className="challenge-enter relative z-10 w-full max-w-md bg-[#fff0f5] border-4 border-[#ff8da1] rounded-3xl pt-10 px-7 pb-7 text-center shadow-[0_10px_0_#ff8da1,0_18px_32px_rgba(255,105,150,0.22)]">
          <h2 className="font-display font-bold text-2xl text-[#ff4d79] mb-1">Onde está a bolinha?</h2>
          <p className="text-[#8e4760] text-sm mb-4">
            Preste atenção... Tentativas:{' '}
            <span className="font-mono-tabular font-bold text-[#d94370]">{cupTries} / 3</span>
          </p>

          <div className="flex justify-center items-end gap-5 h-32 mb-3">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="relative w-20 h-28 flex items-end justify-center">
                {showBall && idx === 1 && (
                  <div
                    className="w-6 h-6 rounded-full border-2 border-[#d4af37] absolute bottom-1.5 z-0"
                    style={{ background: 'radial-gradient(circle at 30% 30%, #fff, #ffd700)' }}
                  />
                )}
                <button
                  onClick={() => handlePickCup(idx)}
                  disabled={cupsBusy}
                  aria-label={`Copo ${idx + 1}`}
                  style={{
                    transform: `translate(${cupOffsets[idx].x}px, ${
                      liftedCup === idx ? -52 : cupOffsets[idx].y
                    }px) ${liftedCup === idx ? 'rotate(-8deg)' : ''}`,
                  }}
                  className="w-[72px] h-[94px] rounded-t-[36px] rounded-b-lg border-3 border-white bg-gradient-to-br from-[#ff8da1] to-[#ff5c8a] shadow-[0_6px_0_#d94370] absolute bottom-0 z-10 flex items-center justify-center text-2xl text-white transition-transform duration-200 cursor-pointer"
                >
                  🎀
                </button>
              </div>
            ))}
          </div>

          <canvas ref={bearCanvasRef} width={110} height={100} className="mx-auto block" />
          <p className="text-[#d94370] font-bold text-sm min-h-6 mt-1">{cupFeedback}</p>
        </div>
      )}

      {/* Penalty Screen */}
      {phase === 'PENALTY' && (
        <div className="challenge-enter relative z-10 w-full max-w-md bg-[#fff5f7] border-4 border-[#ff4d6d] rounded-3xl pt-10 px-8 pb-8 text-center shadow-[0_12px_0_#9b2226,0_25px_50px_rgba(0,0,0,0.65)] -rotate-1">
          <h2 className="font-display font-bold text-3xl text-[#e63946] mb-3">Penalidade!</h2>
          <p className="text-slate-700 text-base leading-relaxed mb-6">
            Você perdeu nos copos, <b>Beti</b>! Como punição, você foi enviada para a{' '}
            <b>Vila na Névoa</b>. Entre nas cabanas, converse com os moradores, encontre os <b>3 itens antigos</b> e leve-os até o arco de pedra ao norte... se tiver coragem!
          </p>
          <button
            onClick={() => {
              soundEngine.playThunder();
              onAdvancePhase('FOREST_RPG');
            }}
            className="min-h-12 px-8 py-3.5 rounded-2xl bg-[#e63946] hover:bg-[#d62828] active:translate-y-0.5 text-white font-display font-bold text-base shadow-[0_4px_0_#9b2226] cursor-pointer"
          >
            Entrar na Vila
          </button>
        </div>
      )}
    </div>
  );
};
