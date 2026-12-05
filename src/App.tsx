import { useCallback, useEffect, useState } from 'react';
import { Volume2, VolumeX, RotateCcw } from 'lucide-react';
import { BETI_PORTRAIT_SCARED, GamePhase } from './types/game';
import { soundEngine } from './audio/soundEngine';
import { preloadBetiAssets } from './utils/spriteLoader';
import { TitleScreen } from './components/TitleScreen';
import { CuteChallenges } from './components/CuteChallenges';
import { ForestRpg } from './components/ForestRpg';
import { CinematicEnding } from './components/CinematicEnding';
import type { ChapterEndingContext } from './features/story-progression/storyProgression';
import { GAME_SAVE_KEY, loadGameSave, SaveLoadResult } from './features/save-system/saveSystem';

const PHASE_HUD_META: Record<GamePhase, { step: number; title: string; dark: boolean }> = {
  TITLE: { step: 0, title: '', dark: false },
  CHALLENGE_1: { step: 1, title: 'O Segredo', dark: false },
  CHALLENGE_2: { step: 2, title: 'Alcance de Pouca Perna', dark: false },
  CHALLENGE_3: { step: 3, title: 'Teste de Sinceridade', dark: false },
  CHALLENGE_4: { step: 4, title: 'Caça aos Corações', dark: false },
  CHALLENGE_5: { step: 5, title: 'Desafio dos Copos', dark: false },
  PENALTY: { step: 5, title: 'Penalidade', dark: true },
  FOREST_RPG: { step: 6, title: 'A Vila na Névoa', dark: true },
  CINEMATIC: { step: 10, title: 'O Que Foi Que Ela Viu', dark: true },
  POST_CREDITS: { step: 10, title: 'Capítulo 1 Concluído', dark: true },
};

export default function App() {
  const [phase, setPhase] = useState<GamePhase>('TITLE');
  const [muted, setMuted] = useState(false);
  const [rpgStep, setRpgStep] = useState<{ step: number; title: string }>({
    step: 6,
    title: 'A Vila na Névoa',
  });
  const [runId, setRunId] = useState(0);
  const [endingContext, setEndingContext] = useState<ChapterEndingContext | null>(null);
  const [saveResult, setSaveResult] = useState<SaveLoadResult>(() => loadGameSave());
  const [initialSave, setInitialSave] = useState<Extract<SaveLoadResult, { status: 'available' }>['data'] | null>(null);

  useEffect(() => {
    preloadBetiAssets();
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  const handleStart = useCallback(() => {
    const currentSave = loadGameSave();
    if (currentSave.status === 'available' || currentSave.status === 'invalid') {
      if (!window.confirm('Iniciar uma nova jornada apagará o progresso salvo neste navegador. Deseja continuar?')) return;
      try {
        window.localStorage.removeItem(GAME_SAVE_KEY);
      } catch {
        window.alert('Não foi possível apagar o save local. A jornada existente foi preservada.');
        return;
      }
    }
    setInitialSave(null);
    setSaveResult(loadGameSave());
    soundEngine.playPop();
    setPhase('CHALLENGE_1');
  }, []);

  const handleContinue = useCallback(() => {
    if (saveResult.status !== 'available') return;
    setInitialSave(saveResult.data);
    soundEngine.playPop();
    setPhase('FOREST_RPG');
  }, [saveResult]);

  const handleSaveError = useCallback(() => {
    setSaveResult((current) => current.status === 'unavailable' ? current : { status: 'unavailable' });
  }, []);

  const handleRestart = useCallback(() => {
    soundEngine.stopRain();
    soundEngine.stopCaveDrone();
    soundEngine.stopNostalgicMusic();
    soundEngine.playPop();
    setRpgStep({ step: 6, title: 'A Vila na Névoa' });
    setEndingContext(null);
    setInitialSave(null);
    setSaveResult(loadGameSave());
    setRunId((id) => id + 1);
    setPhase('TITLE');
  }, []);

  const handleHudStepChange = useCallback((step: number, title: string) => {
    setRpgStep({ step, title });
  }, []);

  const isCutePhase =
    phase === 'CHALLENGE_1' ||
    phase === 'CHALLENGE_2' ||
    phase === 'CHALLENGE_3' ||
    phase === 'CHALLENGE_4' ||
    phase === 'CHALLENGE_5' ||
    phase === 'PENALTY';

  const currentMeta =
    phase === 'FOREST_RPG'
      ? { step: rpgStep.step, title: rpgStep.title, dark: true }
      : PHASE_HUD_META[phase];

  return (
    <div key={runId} className="w-screen h-screen overflow-hidden relative">
      {/* Perimeter Progress Indicator (clean unboxed text during active stages) */}
      {(isCutePhase || phase === 'FOREST_RPG') && (
        <div
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none ${
            phase === 'FOREST_RPG' ? 'hidden lg:block' : ''
          }`}
        >
          <div
            className={`px-4 py-1.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 whitespace-nowrap shadow-lg backdrop-blur-sm ${
              currentMeta.dark
                ? 'bg-[#0f1412]/88 border-[#33413a] text-[#f9a8d4]'
                : 'bg-white/90 border-[#ff8da1] text-[#d9386a]'
            }`}
          >
            <span className="font-mono-tabular">Desafio {currentMeta.step}/10</span>
            <span aria-hidden="true">·</span>
            <span className="font-normal opacity-90">{currentMeta.title}</span>
          </div>
        </div>
      )}

      {/* Top-right Mute toggle during Cute Challenges */}
      {isCutePhase && (
        <div className="fixed top-4 right-4 z-30">
          <button
            onClick={handleToggleMute}
            aria-label={muted ? 'Ativar som' : 'Silenciar som'}
            className={`w-11 h-11 rounded-xl border flex items-center justify-center cursor-pointer transition-colors ${
              currentMeta.dark
                ? 'bg-[#0f1412]/88 border-[#33413a] text-slate-200 hover:border-[#f472b6]'
                : 'bg-white/90 border-[#ff8da1] text-[#b83b64] hover:bg-white'
            }`}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      )}

      {phase === 'TITLE' && (
        <TitleScreen
          onStart={handleStart}
          onContinue={handleContinue}
          hasSave={saveResult.status === 'available'}
          saveNotice={saveResult.status === 'invalid' ? 'O save local está inválido; ele não será apagado sem sua confirmação.' : saveResult.status === 'unavailable' ? 'O armazenamento local não está disponível neste navegador.' : null}
          muted={muted}
          onToggleMute={handleToggleMute}
        />
      )}

      {isCutePhase && (
        <CuteChallenges
          phase={phase}
          onAdvancePhase={(next) => setPhase(next)}
        />
      )}

      {phase === 'FOREST_RPG' && (
        <ForestRpg
          muted={muted}
          onToggleMute={handleToggleMute}
          onReachCinematic={(context) => {
            soundEngine.stopRain();
            setEndingContext(context);
            setPhase('CINEMATIC');
          }}
          onExitToTitle={handleRestart}
          onHudStepChange={handleHudStepChange}
          initialSave={initialSave}
          onSaveError={handleSaveError}
        />
      )}

      {phase === 'CINEMATIC' && endingContext && (
        <CinematicEnding ending={endingContext} onFinish={() => setPhase('POST_CREDITS')} />
      )}

      {phase === 'POST_CREDITS' && (
        <div className="w-full h-full bg-[#050508] text-slate-100 flex flex-col items-center justify-center p-6 text-center">
          <p className="font-mono-tabular text-xs sm:text-sm tracking-widest text-slate-400 mb-5">
            Fim do Capítulo 1 · Feito por Kyo
          </p>

          <div className="w-24 h-24 rounded-2xl border-2 border-[#ff4d6d] bg-[#181020] overflow-hidden mb-5 shadow-lg p-1">
            <img
              src={BETI_PORTRAIT_SCARED}
              alt="Beti surpresa"
              referrerPolicy="no-referrer"
              className="w-full h-full object-contain"
              style={{ imageRendering: 'pixelated' }}
            />
          </div>

          <h2 className="font-display font-bold text-2xl sm:text-4xl text-[#ff4d6d] mb-6 animate-glitch text-balance">
            O QUE FOI QUE ELA VIU...?!
          </h2>

          <div className="w-full max-w-lg bg-[#11121a] border border-slate-700 rounded-2xl p-6 text-left mb-7">
            <p className="font-mono-tabular text-xs text-[#ff8da1] mb-2">
              Registro do sistema
            </p>
            <p className="text-base sm:text-lg text-slate-100 leading-relaxed">
              &ldquo;{endingContext?.postCreditLine ?? 'Droga... isso não estava no script. Aquele vulto atrás dela não fui eu que programei...'}&rdquo;
            </p>
            {endingContext && (
              <p className="text-[11px] text-slate-400 leading-relaxed mt-3">
                {endingContext.journeyRecap}
              </p>
            )}
          </div>

          <p className="font-mono-tabular text-xs tracking-widest text-[#ff8da1] mb-7 animate-float-slow">
            CONTINUA NO CAPÍTULO 2...
          </p>

          <button
            onClick={handleRestart}
            className="min-h-12 px-7 py-3 rounded-2xl bg-slate-800 hover:bg-slate-700 text-white font-display font-semibold text-base border border-slate-600 flex items-center gap-2.5 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Jogar Novamente</span>
          </button>
        </div>
      )}
    </div>
  );
}
