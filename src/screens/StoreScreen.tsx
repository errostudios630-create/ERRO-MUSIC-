import { useState } from 'react';
import { ArrowRightLeft, Check, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { CurrencyIcon } from '../components/CurrencyIcon';
import { ER_PREMIUM_TO_ER_RATE } from '../data/constants';
import { STAGE_PALETTES } from '../data/highwayThemes';
import { REAL_MONEY_PACKAGES } from '../data/storeData';
import type { SaveData, StagePaletteDef, StoreRealPackage, StoreSubTab } from '../types/music';

interface StoreScreenProps {
  save: SaveData;
  onPurchaseRealPackage: (pkg: StoreRealPackage) => void;
  onConvertErPremiumToEr: (amountErp: number) => void;
  onBuyOrEquipTheme: (theme: StagePaletteDef) => void;
}

export function StoreScreen({
  save,
  onPurchaseRealPackage,
  onConvertErPremiumToEr,
  onBuyOrEquipTheme,
}: StoreScreenProps) {
  const [subTab, setSubTab] = useState<StoreSubTab>('real');

  const premiumThemes = STAGE_PALETTES.filter((t) => t.currency === 'er_premium');
  const erThemes = STAGE_PALETTES.filter((t) => t.currency === 'free' || t.currency === 'er');

  return (
    <div className="h-full w-full flex flex-col overflow-hidden">
      <div className="shrink-0 px-3.5 sm:px-6 pt-3 pb-3">
        <div className="mx-auto max-w-4xl ui-panel overflow-hidden">
          <div className="ui-header-blue px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base sm:text-lg font-black tracking-tight uppercase">
                Loja ERROSTUDIOS
              </h2>
              <p className="text-[11px] font-semibold text-white/90">
                Conversão oficial: 1 ER Premium = {ER_PREMIUM_TO_ER_RATE} ER
              </p>
            </div>
          </div>
          <div className="p-2.5 grid grid-cols-3 gap-2">
            {(
              [
                { id: 'real', label: 'Google Play' },
                { id: 'premium', label: 'ER Premium' },
                { id: 'er', label: 'Moeda ER' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`rounded-xl py-2 px-2 font-display text-xs font-black uppercase transition ${
                  subTab === t.id ? 'bs-btn-blue' : 'bs-btn-secondary'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="app-scroll flex-1 px-3.5 sm:px-6 pb-4">
        <div className="mx-auto max-w-4xl space-y-4 pb-6">
          {subTab === 'real' && (
            <>
              <div className="ui-panel p-3.5 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-[#1EA1F2] shrink-0 mt-0.5" />
                <div className="text-xs text-[#334155] leading-relaxed font-medium">
                  <strong className="text-[#1E293B]">Pagamento oficial Google Play Billing:</strong>{' '}
                  Pix, Cartão de Crédito, Débito ou saldo Google Play. Nenhuma compra real é liberada
                  sem confirmação oficial.
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {REAL_MONEY_PACKAGES.map((pkg) => {
                  const alreadyOwned = pkg.isPass && save.passPremiumUnlocked;
                  return (
                    <div
                      key={pkg.id}
                      className="ui-panel flex flex-col justify-between p-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <CurrencyIcon kind="er_premium" size={24} />
                            <h3 className="font-display text-base font-black text-[#1E293B]">
                              {pkg.title}
                            </h3>
                          </div>
                          {pkg.highlight && (
                            <span className="font-display text-[10px] font-black uppercase text-[#B45309] shrink-0">
                              {pkg.highlight}
                            </span>
                          )}
                        </div>
                        <p className="mt-2 text-xs text-[#526071] leading-relaxed font-medium">
                          {pkg.description}
                        </p>
                        <p className="mt-1.5 text-[10px] font-tabular font-bold text-[#64748B]">
                          {pkg.sku} · eq. {pkg.equivalentEr.toLocaleString('pt-BR')} ER
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={alreadyOwned}
                        onClick={() => onPurchaseRealPackage(pkg)}
                        className={`mt-4 w-full flex items-center justify-center gap-2 rounded-xl py-3 font-display text-xs font-black uppercase disabled:opacity-60 ${
                          alreadyOwned ? 'bs-btn-secondary' : 'bs-btn-green'
                        }`}
                      >
                        {alreadyOwned ? (
                          <>
                            <Check className="w-4 h-4 text-[#15803D]" />
                            <span>Ativo</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" />
                            <span>{pkg.priceBrl} · Google Play</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {subTab === 'premium' && (
            <>
              {/* 1:100 Converter */}
              <div className="ui-panel overflow-hidden">
                <div className="ui-header-green px-4 py-2 flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4" />
                  <h3 className="font-display text-xs font-black uppercase">
                    Converter ER Premium em ER
                  </h3>
                </div>
                <div className="p-3.5 grid grid-cols-3 gap-2">
                  {[10, 50, 100].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => onConvertErPremiumToEr(amt)}
                      className="bs-btn-secondary rounded-xl p-2.5 text-center"
                    >
                      <div className="flex items-center justify-center gap-1 font-tabular text-xs font-black text-[#1E293B]">
                        <CurrencyIcon kind="er_premium" size={14} />
                        <span>{amt}</span>
                      </div>
                      <div className="text-[10px] font-tabular font-bold text-[#0C72B5] mt-0.5">
                        → {(amt * ER_PREMIUM_TO_ER_RATE).toLocaleString('pt-BR')} ER
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <h3 className="font-display text-sm font-black uppercase text-white drop-shadow flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#FDE047]" />
                <span>Palcos Exclusivos (ER Premium)</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {premiumThemes.map((t) => renderThemeCard(t, save, onBuyOrEquipTheme))}
              </div>
            </>
          )}

          {subTab === 'er' && (
            <>
              <h3 className="font-display text-sm font-black uppercase text-white drop-shadow">
                Palcos da Pista (Moeda ER)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {erThemes.map((t) => renderThemeCard(t, save, onBuyOrEquipTheme))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function renderThemeCard(
  theme: StagePaletteDef,
  save: SaveData,
  onBuyOrEquipTheme: (theme: StagePaletteDef) => void
) {
  const owned = save.ownedThemeIds.includes(theme.id);
  const equipped = save.equippedThemeId === theme.id;

  return (
    <div key={theme.id} className="ui-panel overflow-hidden flex flex-col">
      <div
        className="h-24 w-full relative flex items-end p-3 border-b-2 border-white"
        style={{
          background: `linear-gradient(135deg, ${theme.previewTop} 0%, ${theme.previewBottom} 100%)`,
        }}
      >
        <div className="flex gap-1.5">
          {(['INTRO', 'STAGE 2', 'STAGE 3', 'FINAL STAGE'] as const).map((st) => (
            <span
              key={st}
              className="h-3 w-7 rounded-full border border-white/80 shadow"
              style={{ backgroundColor: theme.stageColors[st].bar }}
              title={st}
            />
          ))}
        </div>
      </div>
      <div className="p-3.5 flex-1 flex flex-col justify-between">
        <div>
          <h4 className="font-display text-base font-black text-[#1E293B]">{theme.name}</h4>
          <p className="text-xs font-medium text-[#526071] mt-1">{theme.description}</p>
        </div>

        <button
          type="button"
          onClick={() => onBuyOrEquipTheme(theme)}
          className={`mt-3 w-full rounded-xl py-2.5 font-display text-xs font-black uppercase flex items-center justify-center gap-1.5 ${
            equipped ? 'bs-btn-green' : owned ? 'bs-btn-secondary' : 'bs-btn-blue'
          }`}
        >
          {equipped ? (
            <>
              <Check className="w-4 h-4 stroke-[3]" />
              <span>Equipado</span>
            </>
          ) : owned ? (
            <span>Equipar Palco</span>
          ) : (
            <>
              <CurrencyIcon kind={theme.currency === 'er_premium' ? 'er_premium' : 'er'} size={15} />
              <span>
                {theme.price} {theme.currency === 'er_premium' ? 'ER Premium' : 'ER'}
              </span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
