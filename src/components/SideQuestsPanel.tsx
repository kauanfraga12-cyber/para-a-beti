import React from 'react';
import { X, CheckCircle2, Circle, Fish } from 'lucide-react';
import { FishId, SideQuestProgress } from '../types/game';
import { SocialSnapshot } from '../features/social-life/socialLife';
import { FISH_POOL, SIDE_QUESTS_META } from '../world/villageData';

interface SideQuestsPanelProps {
  sideQuests: SideQuestProgress;
  caughtFish: Record<FishId, number>;
  cropsCollected: number;
  oresCollected: number;
  pelicanHousesVisited: number;
  social: SocialSnapshot;
  onClose: () => void;
}

export const SideQuestsPanel: React.FC<SideQuestsPanelProps> = ({
  sideQuests,
  caughtFish,
  cropsCollected,
  oresCollected,
  pelicanHousesVisited,
  social,
  onClose,
}) => {
  const uniqueCaught = FISH_POOL.filter((f) => (caughtFish[f.id] || 0) > 0).length;
  const completedCount = Object.values(sideQuests).filter((s) => s === 'done').length;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[88vh] overflow-y-auto bg-[#15111e]/90 backdrop-blur-lg border-2 border-[#ff8da1] rounded-3xl p-6 text-slate-100 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display font-bold text-2xl text-[#ffb7ce]">
              Missões das Vilas &amp; Diário de Pesca
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Explore Vila da Névoa e Vila Pelicano ({completedCount}/{SIDE_QUESTS_META.length} missões concluídas).
            </p>
            <p className="text-xs text-amber-200/80 mt-2">
              Ajudar moradores desperta as relíquias: Sino em 4 missões ({Math.min(completedCount, 4)}/4) ·
              {' '}Graveto em 6 ({Math.min(completedCount, 6)}/6). O Papel é a primeira pista da jornada.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar painel de missões"
            className="w-11 h-11 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 8 Side Quests */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
          {SIDE_QUESTS_META.map((q) => {
            const status = sideQuests[q.id];
            const isDone = status === 'done';

            let statusLabel = 'Converse com o morador';
            if (status === 'done') {
              statusLabel = 'Concluída';
            } else if (status === 'has_hammer') {
              statusLabel = 'Martelo encontrado! Volte ao Anão';
            } else if (status === 'has_shorts') {
              statusLabel = 'Calção encontrado! Entregue ao Prefeito Lewis';
            } else if (status === 'has_fossil') {
              statusLabel = `Fóssil coletado! Casas de Pelicano: ${Math.min(6, pelicanHousesVisited)}/6`;
            } else if (status === 'ready') {
              statusLabel =
                q.id === 'pierre_crops'
                  ? '3 colheitas prontas! Volte ao Pierre'
                  : '3 minérios prontos! Volte ao Clint';
            } else if (status === 'active') {
              if (q.id === 'pierre_crops') {
                statusLabel = `Em andamento (${cropsCollected}/3 colheitas)`;
              } else if (q.id === 'clint_ore') {
                statusLabel = `Em andamento (${oresCollected}/3 minérios)`;
              } else if (q.id === 'gunther_museum') {
                statusLabel = `Em andamento (Casas: ${Math.min(6, pelicanHousesVisited)}/6)`;
              } else if (q.id === 'master_angler') {
                statusLabel = `Em andamento (${uniqueCaught}/${FISH_POOL.length} espécies)`;
              } else {
                statusLabel = 'Em andamento';
              }
            }

            return (
              <div
                key={q.id}
                className={`rounded-2xl border p-4 transition-colors ${
                  isDone
                    ? 'bg-emerald-950/45 border-emerald-500/60'
                    : 'bg-[#1e182a]/82 border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <h3 className="font-display font-bold text-base text-white">{q.title}</h3>
                  {isDone ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-500 shrink-0" />
                  )}
                </div>
                <p className="text-[11px] font-semibold text-[#f9a8d4] mb-1.5">{q.giver}</p>
                <p className="text-xs text-slate-300 leading-relaxed mb-2.5">{q.description}</p>
                <div className="text-[11px] text-amber-300/90 font-medium">
                  Recompensa: {q.reward}
                </div>
                <div className="font-mono-tabular text-[11px] text-slate-400 mt-1">
                  Status: {statusLabel}
                </div>
              </div>
            );
          })}
        </div>

        <section className="border-t border-slate-700/80 pt-4 mb-6" aria-labelledby="social-bonds-title">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h3 id="social-bonds-title" className="font-display font-bold text-lg text-[#ffb7ce]">
                Laços da Vila
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                Dia {social.day} · {social.phaseLabel}. Uma conversa por dia e favores concluídos fortalecem cada vínculo.
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">O progresso social desta versão dura apenas durante a sessão.</p>
            </div>
            <span className="text-[11px] font-mono-tabular text-slate-400">Laços individuais · até 5 corações</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {social.relationships.map((relationship) => (
              <article
                key={relationship.id}
                className="rounded-xl border border-slate-700/80 bg-[#1e182a]/75 backdrop-blur-sm p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-white truncate">{relationship.name}</h4>
                    <p className="text-[10px] text-slate-400 truncate">{relationship.village}</p>
                    <p className="text-[10px] text-emerald-200/90 truncate mt-1" title={`${social.phaseLabel}: ${relationship.activity} · ${relationship.location}`}>
                      {relationship.location} · {relationship.activity}
                    </p>
                  </div>
                  <span
                    className="text-[11px] tracking-tight text-rose-300 shrink-0"
                    aria-label={`${relationship.hearts} de 5 corações`}
                  >
                    {Array.from({ length: 5 }, (_, index) => (
                      <span key={index} aria-hidden="true">{index < relationship.hearts ? '♥' : '♡'}</span>
                    ))}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label={`Afinidade com ${relationship.name}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={relationship.affinity}
                  className="h-1.5 rounded-full bg-slate-950/80 overflow-hidden mt-2"
                >
                  <div className="h-full rounded-full bg-rose-400 transition-[width] duration-300" style={{ width: `${relationship.affinity}%` }} />
                </div>
                <p className="text-[10px] text-slate-300 mt-1.5">
                  {relationship.affinity}/100 · {relationship.talkedToday ? 'Conversa de hoje feita' : 'Converse para fortalecer o laço'}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Fish Collection (6 species) */}
        <div className="border-t border-slate-700/80 pt-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-bold text-lg text-[#7dd3fc] flex items-center gap-2">
              <Fish className="w-5 h-5" />
              <span>Diário do Lago Sereno</span>
            </h3>
            <span className="font-mono-tabular text-xs text-slate-300">
              {uniqueCaught} / {FISH_POOL.length} espécies
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {FISH_POOL.map((f) => {
              const count = caughtFish[f.id] || 0;
              return (
                <div
                  key={f.id}
                  className={`rounded-xl border p-3 text-center ${
                    count > 0
                      ? 'bg-[#172638] border-[#38bdf8]/60 text-white'
                      : 'bg-[#14131c] border-slate-800 text-slate-500'
                  }`}
                >
                  <div className="text-2xl mb-1">{count > 0 ? f.emoji : '❓'}</div>
                  <div className="text-xs font-bold leading-tight">
                    {count > 0 ? f.name : 'Espécie Desconhecida'}
                  </div>
                  <div className="font-mono-tabular text-[11px] text-slate-400 mt-1">
                    {count > 0 ? `${count} pescado(s)` : f.rarity}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
