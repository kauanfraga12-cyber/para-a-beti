import React, { useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';

interface MysteriousBoxModalProps {
  onUnlock: () => void;
  onClose: () => void;
}

const BOX_SECRET = 'nao olhe para tras, beti...';

export const MysteriousBoxModal: React.FC<MysteriousBoxModalProps> = ({
  onUnlock,
  onClose,
}) => {
  const [value, setValue] = useState('');
  const [hintVisible, setHintVisible] = useState(false);
  const stepRef = useRef(0);
  const lockedRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const unlockTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (unlockTimerRef.current) window.clearTimeout(unlockTimerRef.current);
    };
  }, []);

  const advanceCode = (forceComplete = false) => {
    if (lockedRef.current) return;
    soundEngine.playType();
    setHintVisible(true);

    if (forceComplete) {
      stepRef.current = BOX_SECRET.length;
    } else {
      stepRef.current = Math.min(BOX_SECRET.length, stepRef.current + 1);
    }

    const next = BOX_SECRET.substring(0, stepRef.current);
    setValue(next);

    if (next === BOX_SECRET) {
      lockedRef.current = true;
      if (timerRef.current) window.clearInterval(timerRef.current);
      soundEngine.playHeartbeat();
      unlockTimerRef.current = window.setTimeout(onUnlock, 850);
    } else if (!timerRef.current) {
      timerRef.current = window.setInterval(() => {
        if (lockedRef.current) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          return;
        }
        stepRef.current += 1;
        const val = BOX_SECRET.substring(0, stepRef.current);
        setValue(val);
        soundEngine.playType();
        if (stepRef.current >= BOX_SECRET.length) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          lockedRef.current = true;
          soundEngine.playHeartbeat();
          unlockTimerRef.current = window.setTimeout(onUnlock, 850);
        }
      }, 75);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-5">
      <div className="w-full max-w-md bg-[#1c1624] border-3 border-[#ff6996] rounded-3xl p-7 text-center text-white shadow-2xl">
        <div className="text-4xl mb-2">📦</div>
        <h3 className="font-display font-bold text-2xl text-[#ff8da1] mb-2">
          Caixa Misteriosa
        </h3>
        <p className="text-slate-300 text-sm mb-5">
          A fechadura mágica reage aos seus pensamentos. Digite o código:
        </p>

        <input
          type="text"
          autoFocus
          autoComplete="off"
          value={value}
          onChange={() => {
            if (!lockedRef.current) advanceCode(false);
          }}
          onKeyDown={(e) => {
            if (lockedRef.current) return;
            if (e.key === 'Escape') {
              onClose();
              return;
            }
            if (e.key === 'Enter') {
              e.preventDefault();
              advanceCode(stepRef.current !== 0);
            } else {
              e.preventDefault();
              advanceCode(false);
            }
          }}
          placeholder="Tente digitar..."
          className="w-full px-5 py-3.5 rounded-2xl border-2 border-[#ff6996] bg-[#2d2238] text-[#ffb7ce] text-center text-base font-bold outline-none focus:border-[#ff9ebb]"
        />

        <p
          className={`text-xs text-[#ff8da1] mt-3 transition-opacity duration-200 ${
            hintVisible ? 'opacity-100' : 'opacity-0'
          }`}
        >
          Espere... suas mãos estão digitando sozinhas?!
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 text-xs text-slate-400 hover:text-slate-200 underline cursor-pointer"
        >
          Voltar
        </button>
      </div>
    </div>
  );
};
