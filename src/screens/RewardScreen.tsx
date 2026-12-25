import { ArrowLeft, Gift, Sparkles } from 'lucide-react';
import { CurrencyIcon } from '../components/CurrencyIcon';
import { GENRE_BOXES } from '../data/boxesData';
import { JOURNEY_XP_STEP } from '../data/constants';
import type { SaveData, SongGenre } from '../types/music';

interface RewardScreenProps {
  save: SaveData;
  onClaimReward: (genre: SongGenre, erReward: number, passXpReward: number) => void;
  onBack: () => void;
}

export function RewardScreen({ save, onClaimReward, onBack }: RewardScreenProps) {
  const pendingCount = Math.max(0, Math.floor(save.journeyXp / JOURNEY_XP_STEP) - save.journeyClaims);
  const progress = save.journeyXp % JOURNEY_XP_STEP;
  const pct = Math.min(100, Math.round((progress / JOURNEY_XP_STEP) * 100));

  return (
    <div className="h-full w-full flex flex-col bs-bg pt-safe pb-safe pl-safe pr-safe overflow-hidden">
      <header className="shrink-0 flex items-center gap-3 px-4 py-3 ui-header-blue shadow-md">
        <button
          type="button"
          onClick={onBack}
          className="flex h-10 w-10 items-center justify-center rounded-xl bs-btn-secondary shrink-0"
          aria-label="Voltar"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="font-display text-lg font-black tracking-tight uppercase">
            Escolher Recompensa
          </h1>
          <p className="text-xs font-semibold text-white/90">
            {pendingCount > 0
              ? `Você tem ${pendingCount} recompensa(s) pronta(s) para resgatar!`
              : 'Avance sua jornada para liberar a próxima caixa de prêmio'}
          </p>
        </div>
      </header>

      <div className="app-scroll flex-1 p-4 sm:p-6">
        <div className="mx-auto max-w-4xl space-y-5">
          {/* Journey bar */}
          <div className="ui-panel p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold uppercase tracking-wider text-[#0C72B5]">
                <Sparkles className="w-4 h-4 text-[#F59E0B]" />
                Progresso da Jornada
              </span>
              <span className="font-tabular text-xs font-extrabold text-[#1E293B]">
                {progress} / {JOURNEY_XP_STEP} XP
              </span>
            </div>
            <div className="h-3.5 w-full rounded-full bg-[#cbd5e1] border border-[#94a3b8] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1dc871] to-[#1ea1f2] transition-all"
                style={{ width: `${pendingCount > 0 ? 100 : pct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {GENRE_BOXES.map((box, idx) => {
              const erReward = 250 + (idx % 3) * 100;
              const passXpReward = 150;
              return (
                <button
                  key={box.id}
                  type="button"
                  disabled={pendingCount <= 0}
                  onClick={() => onClaimReward(box.genre, erReward, passXpReward)}
                  className="bs-box-gloss flex flex-col justify-between rounded-2xl border-2 border-white p-4 text-left shadow-[0_0_0_2px_rgba(15,76,122,0.28),0_6px_0_rgba(12,66,107,0.38)] transition active:translate-y-[3px] disabled:opacity-60"
                  style={{
                    background: `linear-gradient(155deg, ${box.gradientTop} 0%, ${box.gradientBottom} 100%)`,
                  }}
                >
                  <div className="relative z-10 flex items-center justify-between w-full">
                    <img
                      src={box.coverUrl}
                      alt={box.label}
                      referrerPolicy="no-referrer"
                      className="h-12 w-12 rounded-xl object-cover border-2 border-white shadow"
                    />
                    <Gift className="w-5 h-5 text-white drop-shadow" />
                  </div>
                  <div className="relative z-10 mt-3 w-full">
                    <div className="font-display text-base font-black text-white drop-shadow">
                      {box.label}
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5 text-xs font-tabular font-bold text-[#FEF08A]">
                      <CurrencyIcon kind="er" size={15} />
                      <span>+{erReward} ER</span>
                    </div>
                    <div className="text-[11px] font-bold text-white/90">+{passXpReward} XP Passe</div>
                    <div className="mt-2.5 rounded-lg bg-white/95 py-1.5 text-center font-display text-[11px] font-black uppercase tracking-wider text-[#1E293B] shadow">
                      {pendingCount > 0 ? 'Resgatar' : 'Bloqueada'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
