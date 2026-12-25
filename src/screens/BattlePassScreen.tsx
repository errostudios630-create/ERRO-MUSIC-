import { useMemo, useState } from 'react';
import { Check, Crown, Gift, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { CurrencyIcon } from '../components/CurrencyIcon';
import { FREE_PASS_REWARDS, PREMIUM_PASS_REWARDS } from '../data/battlePassData';
import {
  EXPECTED_FREE_PASS_ER_PREMIUM,
  EXPECTED_PREMIUM_PASS_ER_PREMIUM,
  FREE_PASS_TOTAL_PAGES,
  PASS_PREMIUM_PRICE_BRL,
  PASS_PREMIUM_PRICE_ER_PREMIUM,
  PREMIUM_PASS_TOTAL_PAGES,
} from '../data/constants';
import { getPassPageInfo } from '../services/saveService';
import type { BattlePassReward, PassTrackType, SaveData } from '../types/music';

interface BattlePassScreenProps {
  save: SaveData;
  onClaimReward: (reward: BattlePassReward) => void;
  onClaimAllAvailable: (track: PassTrackType) => void;
  onUnlockPremiumWithErp: () => void;
  onRequestGooglePlayPass: () => void;
}

export function BattlePassScreen({
  save,
  onClaimReward,
  onClaimAllAvailable,
  onUnlockPremiumWithErp,
  onRequestGooglePlayPass,
}: BattlePassScreenProps) {
  const [track, setTrack] = useState<PassTrackType>('free');

  const maxPages = track === 'free' ? FREE_PASS_TOTAL_PAGES : PREMIUM_PASS_TOTAL_PAGES;
  const rewards = track === 'free' ? FREE_PASS_REWARDS : PREMIUM_PASS_REWARDS;
  const claimedSet = useMemo(
    () => new Set(track === 'free' ? save.claimedFreePages : save.claimedPremiumPages),
    [track, save.claimedFreePages, save.claimedPremiumPages]
  );

  const pageInfo = getPassPageInfo(save.passXp, maxPages);
  const progressPct = Math.min(100, Math.round((pageInfo.xpInPage / pageInfo.xpForNext) * 100));

  const claimableCount = useMemo(() => {
    if (track === 'premium' && !save.passPremiumUnlocked) return 0;
    return rewards.filter((r) => r.page <= pageInfo.currentPage && !claimedSet.has(r.page)).length;
  }, [track, save.passPremiumUnlocked, rewards, pageInfo.currentPage, claimedSet]);

  return (
    <div className="h-full w-full flex flex-col overflow-hidden">
      {/* Header & Summary */}
      <div className="shrink-0 px-3.5 sm:px-6 pt-3 pb-3">
        <div className="mx-auto max-w-4xl ui-panel overflow-hidden">
          <div className="ui-header-blue px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base sm:text-lg font-black tracking-tight uppercase">
                Passe de Batalha
              </h2>
              <p className="text-[11px] font-semibold text-white/90">
                Gratuito: {FREE_PASS_TOTAL_PAGES} págs ({EXPECTED_FREE_PASS_ER_PREMIUM} ER Premium) ·
                Premium: {PREMIUM_PASS_TOTAL_PAGES} págs ({EXPECTED_PREMIUM_PASS_ER_PREMIUM} ER Premium)
              </p>
            </div>

            {claimableCount > 0 && (
              <button
                type="button"
                onClick={() => onClaimAllAvailable(track)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-display text-[11px] font-black uppercase bs-btn-green"
              >
                <Gift className="w-3.5 h-3.5" />
                <span>Resgatar tudo ({claimableCount})</span>
              </button>
            )}
          </div>

          <div className="p-3 space-y-2.5">
            {/* Progress Bar */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-display font-extrabold text-[#1E293B]">
                  Página {pageInfo.currentPage} / {maxPages}
                </span>
                <span className="font-tabular font-bold text-[#526071]">
                  {pageInfo.xpInPage} / {pageInfo.xpForNext} XP
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-[#cbd5e1] border border-[#94a3b8]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#1dc871] to-[#1ea1f2] transition-all"
                  style={{ width: `${Math.max(4, progressPct)}%` }}
                />
              </div>
            </div>

            {/* Track Switcher */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTrack('free')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-3 font-display text-xs font-black uppercase transition ${
                  track === 'free' ? 'bs-btn-blue' : 'bs-btn-secondary'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Gratuito · 50 págs</span>
              </button>
              <button
                type="button"
                onClick={() => setTrack('premium')}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2 px-3 font-display text-xs font-black uppercase transition ${
                  track === 'premium' ? 'bs-btn-gold' : 'bs-btn-secondary'
                }`}
              >
                <Crown className="w-3.5 h-3.5" />
                <span>Premium · 150 págs</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Page Rewards List */}
      <div className="app-scroll flex-1 px-3.5 sm:px-6 pb-4">
        <div className="mx-auto max-w-4xl space-y-2.5 pb-6">
          {track === 'premium' && !save.passPremiumUnlocked && (
            <div className="ui-panel overflow-hidden mb-3">
              <div className="ui-header-gold px-4 py-2 flex items-center gap-1.5">
                <Crown className="w-4 h-4" />
                <span className="font-display text-xs font-black uppercase">
                  Passe Premium Bloqueado
                </span>
              </div>
              <div className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs font-semibold text-[#334155]">
                  Libere 150 páginas com exatamente <strong>400 ER Premium</strong>, temas exclusivos e caixas especiais.
                </p>
                <div className="flex flex-col sm:flex-row gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={onUnlockPremiumWithErp}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-display font-black uppercase bs-btn-secondary"
                  >
                    <CurrencyIcon kind="er_premium" size={16} />
                    <span>{PASS_PREMIUM_PRICE_ER_PREMIUM} ER Premium</span>
                  </button>
                  <button
                    type="button"
                    onClick={onRequestGooglePlayPass}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-display font-black uppercase bs-btn-green"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{PASS_PREMIUM_PRICE_BRL} · Google Play</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {rewards.map((reward) => {
              const claimed = claimedSet.has(reward.page);
              const unlockedByXp = reward.page <= pageInfo.currentPage;
              const lockedByPass = track === 'premium' && !save.passPremiumUnlocked;
              const canClaim = unlockedByXp && !lockedByPass && !claimed;

              return (
                <div
                  key={`${reward.track}-${reward.page}`}
                  className={`ui-panel flex items-center gap-3 p-2.5 ${
                    canClaim ? 'ring-2 ring-[#1DC871]' : claimed ? 'opacity-75' : ''
                  }`}
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl border-2 font-tabular ${
                      canClaim
                        ? 'bg-[#1DC871] border-white text-white'
                        : 'bg-white border-[#CBD5E1] text-[#334155]'
                    }`}
                  >
                    <span className="text-[8px] font-bold uppercase leading-none opacity-80">
                      Pág
                    </span>
                    <span className="text-sm font-black leading-tight">{reward.page}</span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      {reward.category === 'ER Premium' && <CurrencyIcon kind="er_premium" size={14} />}
                      {reward.category === 'Moeda ER' && <CurrencyIcon kind="er" size={14} />}
                      <span className="font-display text-xs font-extrabold text-[#1E293B] truncate">
                        {reward.itemName}
                      </span>
                    </div>
                    <div className="text-[10px] font-semibold text-[#526071] truncate mt-0.5">
                      {reward.category} · {reward.quantity.toLocaleString('pt-BR')} {reward.unitLabel}
                    </div>
                  </div>

                  {claimed ? (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#DCFCE7] border border-[#86EFAC] text-[#15803D]">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </span>
                  ) : lockedByPass || !unlockedByXp ? (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E2E8F0] border border-[#CBD5E1] text-[#64748B]">
                      <Lock className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onClaimReward(reward)}
                      className="rounded-lg px-2.5 py-1.5 font-display text-[10px] font-black uppercase bs-btn-green shrink-0"
                    >
                      Resgatar
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
