import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { CurrencyIcon } from './components/CurrencyIcon';
import { PillBottomNav } from './components/PillBottomNav';
import { ToastBar } from './components/ToastBar';
import { FREE_PASS_REWARDS, PREMIUM_PASS_REWARDS } from './data/battlePassData';
import {
  APP_NAME,
  ER_PREMIUM_TO_ER_RATE,
  FREE_PASS_TOTAL_PAGES,
  PASS_PREMIUM_PRICE_ER_PREMIUM,
  PREMIUM_PASS_TOTAL_PAGES,
} from './data/constants';
import { CATALOG_SONGS } from './data/songsCatalog';
import { BattlePassScreen } from './screens/BattlePassScreen';
import { BoxesScreen } from './screens/BoxesScreen';
import { CollectionScreen } from './screens/CollectionScreen';
import { GameplayScreen } from './screens/GameplayScreen';
import { RewardScreen } from './screens/RewardScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { SplashScreen } from './screens/SplashScreen';
import { StoreScreen } from './screens/StoreScreen';
import { analyzeRealAudioToBeatmap } from './services/audioAnalyzer';
import { billingService, GOOGLE_PLAY_REQUIRED_MESSAGE } from './services/billingService';
import {
  applyOrientationPreference,
  exitNativeApp,
  registerAppLifecycle,
  requestImmersiveFullscreenSafe,
  triggerHapticPulse,
} from './services/capacitorBridge';
import { realAudioEngine } from './services/realAudioEngine';
import {
  getLevelInfo,
  getPassPageInfo,
  loadSave,
  persistSave,
  resetSave,
} from './services/saveService';
import type {
  AppRoute,
  BattlePassReward,
  BeatmapNote,
  GameplayResult,
  GameSettings,
  LobbyTab,
  MedalType,
  PassTrackType,
  SaveData,
  SongCatalogItem,
  SongGenre,
  StagePaletteDef,
  StoreRealPackage,
} from './types/music';

interface ActiveSession {
  song: SongCatalogItem;
  buffer: AudioBuffer;
  notes: BeatmapNote[];
  speedMultiplier: number;
}

const MEDAL_RANK: Record<MedalType, number> = {
  none: 0,
  gold: 1,
  platinum: 2,
  diamond: 3,
};

export function App() {
  const [save, setSave] = useState<SaveData>(() => loadSave());
  const [route, setRoute] = useState<AppRoute>('splash');
  const [lobbyTab, setLobbyTab] = useState<LobbyTab>('songs');
  const [genreFilter, setGenreFilter] = useState<SongGenre | 'ALL'>('ALL');
  const [loadingSongId, setLoadingSongId] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [pauseSignal, setPauseSignal] = useState(0);

  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [billingBlockMessage, setBillingBlockMessage] = useState<string | null>(null);
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  const fullscreenRequestedRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2900);
  }, []);

  const updateSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSave(next);
      return next;
    });
  }, []);

  useEffect(() => {
    realAudioEngine.setVolumes(save.settings.musicVolume, save.settings.sfxVolume);
  }, [save.settings.musicVolume, save.settings.sfxVolume]);

  useEffect(() => {
    void applyOrientationPreference(save.settings.orientation);
  }, [save.settings.orientation]);

  useEffect(() => {
    return registerAppLifecycle({
      onBackButton: () => {
        if (billingBlockMessage) {
          setBillingBlockMessage(null);
          return;
        }
        if (route === 'playing') {
          setPauseSignal((n) => n + 1);
          return;
        }
        if (route === 'rewards') {
          setRoute('lobby');
          return;
        }
        if (route === 'lobby') {
          if (lobbyTab !== 'songs') setLobbyTab('songs');
          else setRoute('splash');
          return;
        }
        setExitConfirmOpen(true);
      },
      onPauseBackground: () => {
        if (route === 'playing') {
          setPauseSignal((n) => n + 1);
        }
      },
    });
  }, [route, lobbyTab, billingBlockMessage]);

  useEffect(() => {
    const unlock = () => {
      realAudioEngine.unlockAudio();
    };
    window.addEventListener('touchstart', unlock, { passive: true, capture: true });
    window.addEventListener('pointerdown', unlock, { passive: true, capture: true });
    return () => {
      window.removeEventListener('touchstart', unlock, true);
      window.removeEventListener('pointerdown', unlock, true);
    };
  }, []);

  const handleFirstGesture = () => {
    realAudioEngine.unlockAudio();
    if (!fullscreenRequestedRef.current) {
      fullscreenRequestedRef.current = true;
      requestImmersiveFullscreenSafe();
    }
  };

  const hasClaimablePass = useMemo(() => {
    const freePage = getPassPageInfo(save.passXp, FREE_PASS_TOTAL_PAGES).currentPage;
    const freeClaimed = new Set(save.claimedFreePages);
    if (FREE_PASS_REWARDS.some((r) => r.page <= freePage && !freeClaimed.has(r.page))) {
      return true;
    }
    if (save.passPremiumUnlocked) {
      const premPage = getPassPageInfo(save.passXp, PREMIUM_PASS_TOTAL_PAGES).currentPage;
      const premClaimed = new Set(save.claimedPremiumPages);
      if (PREMIUM_PASS_REWARDS.some((r) => r.page <= premPage && !premClaimed.has(r.page))) {
        return true;
      }
    }
    return false;
  }, [save.passXp, save.claimedFreePages, save.claimedPremiumPages, save.passPremiumUnlocked]);

  const levelInfo = useMemo(() => getLevelInfo(save.accountXp), [save.accountXp]);

  const handlePlaySong = async (song: SongCatalogItem, speedMultiplier: number) => {
    if (loadingSongId) return;
    handleFirstGesture();
    realAudioEngine.ensureContext();
    setLoadingSongId(song.id);
    try {
      const buffer = await realAudioEngine.loadAudioUrl(song.id, song.audioUrl);
      const notes = analyzeRealAudioToBeatmap(
        buffer,
        song.difficulty,
        song.bpm,
        save.settings.swipeEnabled
      );
      if (notes.length < 4) {
        showToast('Não foi possível detectar batidas suficientes neste áudio.');
        return;
      }
      setActiveSession({ song, buffer, notes, speedMultiplier });
      setRoute('playing');
    } catch {
      showToast('Erro ao carregar o arquivo MP3. Tente novamente.');
    } finally {
      setLoadingSongId(null);
    }
  };

  const handleResultCommitted = useCallback(
    (result: GameplayResult) => {
      updateSave((prev) => {
        const cur = prev.songRecords[result.songId];
        const betterMedal =
          !cur || MEDAL_RANK[result.medal] > MEDAL_RANK[cur.bestMedal]
            ? result.medal
            : cur.bestMedal;
        const nextRecord = {
          songId: result.songId,
          bestScore: Math.max(cur?.bestScore ?? 0, result.score),
          bestStars: Math.max(cur?.bestStars ?? 0, result.stars),
          bestMedal: betterMedal,
          bestAccuracy: Math.max(cur?.bestAccuracy ?? 0, result.accuracy),
          bestCombo: Math.max(cur?.bestCombo ?? 0, result.maxCombo),
          cleared: Boolean(cur?.cleared || result.cleared),
          plays: (cur?.plays ?? 0) + 1,
          lastSpeed: result.speedMultiplier,
        };
        return {
          ...prev,
          erBalance: prev.erBalance + result.erEarned,
          passXp: prev.passXp + result.passXpEarned,
          accountXp: prev.accountXp + result.accountXpEarned,
          journeyXp: prev.journeyXp + result.journeyXpEarned,
          songRecords: {
            ...prev.songRecords,
            [result.songId]: nextRecord,
          },
        };
      });
    },
    [updateSave]
  );

  const applyRewardToSave = (prev: SaveData, reward: BattlePassReward): SaveData => {
    const claimedFree =
      reward.track === 'free'
        ? Array.from(new Set([...prev.claimedFreePages, reward.page]))
        : prev.claimedFreePages;
    const claimedPremium =
      reward.track === 'premium'
        ? Array.from(new Set([...prev.claimedPremiumPages, reward.page]))
        : prev.claimedPremiumPages;
    const ownedThemes = reward.grantThemeId
      ? Array.from(new Set([...prev.ownedThemeIds, reward.grantThemeId]))
      : prev.ownedThemeIds;

    return {
      ...prev,
      erBalance: prev.erBalance + (reward.erAmount ?? 0),
      erPremiumBalance: prev.erPremiumBalance + (reward.erPremiumAmount ?? 0),
      accountXp: prev.accountXp + (reward.xpAmount ?? 0),
      claimedFreePages: claimedFree,
      claimedPremiumPages: claimedPremium,
      ownedThemeIds: ownedThemes,
    };
  };

  const handleClaimPassReward = (reward: BattlePassReward) => {
    triggerHapticPulse('perfect', save.settings.hapticsEnabled);
    updateSave((prev) => applyRewardToSave(prev, reward));
    showToast(`Resgatado: ${reward.itemName}`);
  };

  const handleClaimAllPassRewards = (track: PassTrackType) => {
    const list = track === 'free' ? FREE_PASS_REWARDS : PREMIUM_PASS_REWARDS;
    const maxPages = track === 'free' ? FREE_PASS_TOTAL_PAGES : PREMIUM_PASS_TOTAL_PAGES;
    const curPage = getPassPageInfo(save.passXp, maxPages).currentPage;
    const claimedSet = new Set(track === 'free' ? save.claimedFreePages : save.claimedPremiumPages);
    const ready = list.filter((r) => r.page <= curPage && !claimedSet.has(r.page));
    if (ready.length === 0) return;

    updateSave((prev) => ready.reduce((acc, r) => applyRewardToSave(acc, r), prev));
    showToast(`${ready.length} recompensa(s) resgatada(s)!`);
  };

  const handleUnlockPremiumPassWithErp = () => {
    if (save.erPremiumBalance < PASS_PREMIUM_PRICE_ER_PREMIUM) {
      showToast(
        `Você precisa de ${PASS_PREMIUM_PRICE_ER_PREMIUM} ER Premium para liberar o Passe.`
      );
      setLobbyTab('store');
      return;
    }
    updateSave((prev) => ({
      ...prev,
      erPremiumBalance: prev.erPremiumBalance - PASS_PREMIUM_PRICE_ER_PREMIUM,
      passPremiumUnlocked: true,
    }));
    showToast('Passe Premium desbloqueado!');
  };

  const handlePurchaseRealPackage = async (pkg: StoreRealPackage) => {
    const res = await billingService.purchasePackage(pkg);
    if (!res.success || res.blocked) {
      setBillingBlockMessage(res.message || GOOGLE_PLAY_REQUIRED_MESSAGE);
      return;
    }
    updateSave((prev) => ({
      ...prev,
      passPremiumUnlocked: pkg.isPass ? true : prev.passPremiumUnlocked,
      erPremiumBalance: prev.erPremiumBalance + pkg.erPremiumAmount,
      purchasesCount: prev.purchasesCount + 1,
    }));
    showToast(res.message);
  };

  const handleRestorePurchases = async () => {
    const res = await billingService.restorePurchases();
    if (res.blocked) {
      setBillingBlockMessage(res.message);
      return;
    }
    if (res.restoredSkus.includes('com.errostudios.erotiles.pass_premium')) {
      updateSave((prev) => ({ ...prev, passPremiumUnlocked: true }));
    }
    showToast(res.message);
  };

  const handleConvertErPremiumToEr = (amountErp: number) => {
    if (save.erPremiumBalance < amountErp) {
      showToast('ER Premium insuficiente para esta conversão.');
      return;
    }
    const gainedEr = amountErp * ER_PREMIUM_TO_ER_RATE;
    updateSave((prev) => ({
      ...prev,
      erPremiumBalance: prev.erPremiumBalance - amountErp,
      erBalance: prev.erBalance + gainedEr,
    }));
    showToast(`Convertido: +${gainedEr.toLocaleString('pt-BR')} ER`);
  };

  const handleBuyOrEquipTheme = (theme: StagePaletteDef) => {
    if (save.ownedThemeIds.includes(theme.id)) {
      updateSave((prev) => ({ ...prev, equippedThemeId: theme.id }));
      showToast(`Tema "${theme.name}" equipado!`);
      return;
    }
    if (theme.currency === 'er_premium') {
      if (save.erPremiumBalance < theme.price) {
        showToast('ER Premium insuficiente.');
        return;
      }
      updateSave((prev) => ({
        ...prev,
        erPremiumBalance: prev.erPremiumBalance - theme.price,
        ownedThemeIds: [...prev.ownedThemeIds, theme.id],
        equippedThemeId: theme.id,
      }));
    } else if (theme.currency === 'er') {
      if (save.erBalance < theme.price) {
        showToast('Saldo ER insuficiente.');
        return;
      }
      updateSave((prev) => ({
        ...prev,
        erBalance: prev.erBalance - theme.price,
        ownedThemeIds: [...prev.ownedThemeIds, theme.id],
        equippedThemeId: theme.id,
      }));
    }
    showToast(`Tema "${theme.name}" desbloqueado e equipado!`);
  };

  const handleUpdateSettings = (patch: Partial<GameSettings>) => {
    updateSave((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  };

  const handleClaimJourneyReward = (genre: SongGenre, erReward: number, passXpReward: number) => {
    updateSave((prev) => ({
      ...prev,
      erBalance: prev.erBalance + erReward,
      passXp: prev.passXp + passXpReward,
      journeyClaims: prev.journeyClaims + 1,
    }));
    showToast(`Caixa ${genre} aberta: +${erReward} ER e +${passXpReward} XP!`);
  };

  const handleResetAll = () => {
    const fresh = resetSave();
    setSave(fresh);
    showToast('Progresso local redefinido.');
  };

  return (
    <div
      className="relative h-[100dvh] w-[100dvw] overflow-hidden bs-bg text-[#1E293B]"
      onPointerDown={handleFirstGesture}
    >
      {route === 'splash' && (
        <SplashScreen
          onPlay={() => {
            handleFirstGesture();
            setLobbyTab('songs');
            setRoute('lobby');
          }}
          onSettings={() => {
            handleFirstGesture();
            setLobbyTab('config');
            setRoute('lobby');
          }}
        />
      )}

      {route === 'playing' && activeSession && (
        <GameplayScreen
          song={activeSession.song}
          buffer={activeSession.buffer}
          notes={activeSession.notes}
          speedMultiplier={activeSession.speedMultiplier}
          equippedThemeId={save.equippedThemeId}
          settings={save.settings}
          pauseSignal={pauseSignal}
          onUpdateSettings={handleUpdateSettings}
          onResultCommitted={handleResultCommitted}
          onExit={() => {
            setActiveSession(null);
            setRoute('lobby');
            setLobbyTab('songs');
          }}
        />
      )}

      {route === 'rewards' && (
        <RewardScreen
          save={save}
          onClaimReward={handleClaimJourneyReward}
          onBack={() => setRoute('lobby')}
        />
      )}

      {route === 'lobby' && (
        <div className="flex h-full w-full flex-col overflow-hidden">
          <header className="shrink-0 pt-safe pl-safe pr-safe ui-header-blue z-20 shadow-[0_4px_12px_rgba(8,42,74,0.18)]">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-3.5 sm:px-6 py-2">
              <button
                type="button"
                onClick={() => setRoute('splash')}
                className="flex items-center gap-2 min-w-0 text-left whitespace-nowrap shrink-0"
              >
                <img
                  src="/assets/aistudio/launcher_192_2be43c5e.png"
                  alt={APP_NAME}
                  className="h-8 w-8 rounded-lg object-cover border-2 border-white shadow shrink-0"
                />
                <span className="font-display text-base font-black tracking-tight text-white drop-shadow-[0_1.5px_0_rgba(12,66,107,0.6)]">
                  {APP_NAME}
                </span>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden sm:inline text-xs font-display font-bold text-white/90 mr-1">
                  Nível {levelInfo.level}
                </span>
                <button
                  type="button"
                  onClick={() => setLobbyTab('store')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#cbd5e1] px-2.5 py-1 text-xs font-tabular font-extrabold text-[#1E293B] shadow-[0_2px_0_rgba(12,66,107,0.3)] active:translate-y-[1px]"
                  title="Moeda ER"
                >
                  <CurrencyIcon kind="er" size={16} />
                  <span>{save.erBalance.toLocaleString('pt-BR')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLobbyTab('store')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-[#cbd5e1] px-2.5 py-1 text-xs font-tabular font-extrabold text-[#1E293B] shadow-[0_2px_0_rgba(12,66,107,0.3)] active:translate-y-[1px]"
                  title="ER Premium"
                >
                  <CurrencyIcon kind="er_premium" size={16} />
                  <span>{save.erPremiumBalance.toLocaleString('pt-BR')}</span>
                </button>
              </div>
            </div>
          </header>

          <main className="flex-1 min-h-0 overflow-hidden pl-safe pr-safe">
            {lobbyTab === 'boxes' && (
              <BoxesScreen
                save={save}
                songs={CATALOG_SONGS}
                onOpenRewards={() => setRoute('rewards')}
                onOpenGenre={(g) => {
                  setGenreFilter(g);
                  setLobbyTab('songs');
                }}
              />
            )}

            {lobbyTab === 'songs' && (
              <CollectionScreen
                songs={CATALOG_SONGS}
                save={save}
                settings={save.settings}
                initialGenreFilter={genreFilter}
                loadingSongId={loadingSongId}
                onPlaySong={(song, speed) => void handlePlaySong(song, speed)}
                onClearGenreFilter={() => setGenreFilter('ALL')}
                onUpdateSettings={handleUpdateSettings}
              />
            )}

            {lobbyTab === 'pass' && (
              <BattlePassScreen
                save={save}
                onClaimReward={handleClaimPassReward}
                onClaimAllAvailable={handleClaimAllPassRewards}
                onUnlockPremiumWithErp={handleUnlockPremiumPassWithErp}
                onRequestGooglePlayPass={() =>
                  void handlePurchaseRealPackage({
                    id: 'pass-premium',
                    sku: 'com.errostudios.erotiles.pass_premium',
                    title: 'Passe Premium',
                    description: '150 páginas com +400 ER Premium',
                    priceBrl: 'R$ 19,90',
                    erPremiumAmount: 0,
                    equivalentEr: 40000,
                    isPass: true,
                  })
                }
              />
            )}

            {lobbyTab === 'store' && (
              <StoreScreen
                save={save}
                onPurchaseRealPackage={(pkg) => void handlePurchaseRealPackage(pkg)}
                onConvertErPremiumToEr={handleConvertErPremiumToEr}
                onBuyOrEquipTheme={handleBuyOrEquipTheme}
              />
            )}

            {lobbyTab === 'config' && (
              <SettingsScreen
                settings={save.settings}
                onUpdateSettings={handleUpdateSettings}
                onRestorePurchases={() => void handleRestorePurchases()}
                onResetAllData={handleResetAll}
              />
            )}
          </main>

          <PillBottomNav
            activeTab={lobbyTab}
            onSelect={(tab) => setLobbyTab(tab)}
            hasClaimablePass={hasClaimablePass}
          />
        </div>
      )}

      {billingBlockMessage && (
        <div
          className="fixed inset-0 z-[68] flex items-center justify-center bg-[#0f3454]/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative ui-panel w-full max-w-sm overflow-visible">
            <button
              type="button"
              onClick={() => setBillingBlockMessage(null)}
              className="ui-close-btn absolute -top-3 -right-3 flex h-9 w-9 items-center justify-center"
              aria-label="Fechar"
            >
              <X className="w-4 h-4 stroke-[3]" />
            </button>
            <div className="ui-header-blue rounded-t-[16px] px-4 py-3 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 shrink-0" />
              <h3 className="font-display text-sm font-black uppercase">
                Google Play Obrigatório
              </h3>
            </div>
            <div className="p-4 space-y-4">
              <p className="text-xs text-[#334155] leading-relaxed font-medium">
                {billingBlockMessage}
              </p>
              <button
                type="button"
                onClick={() => setBillingBlockMessage(null)}
                className="w-full rounded-xl py-3 font-display text-xs font-black uppercase bs-btn-blue"
              >
                Entendi
              </button>
            </div>
          </div>
        </div>
      )}

      {exitConfirmOpen && (
        <div
          className="fixed inset-0 z-[68] flex items-center justify-center bg-[#0f3454]/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative ui-panel w-full max-w-xs overflow-hidden">
            <div className="ui-header-red px-4 py-3 text-center">
              <h3 className="font-display text-base font-black uppercase">Sair do {APP_NAME}?</h3>
            </div>
            <div className="p-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setExitConfirmOpen(false)}
                className="rounded-xl py-2.5 font-display text-xs font-bold bs-btn-secondary"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setExitConfirmOpen(false);
                  exitNativeApp();
                }}
                className="rounded-xl py-2.5 font-display text-xs font-black uppercase bs-btn-primary"
              >
                Sair
              </button>
            </div>
          </div>
        </div>
      )}

      <ToastBar message={toast} />
    </div>
  );
}

export default App;
