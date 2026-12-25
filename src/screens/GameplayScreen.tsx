import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { FastForward, Home, Palette, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { HighwaySkinPickerModal } from '../components/HighwaySkinPickerModal';
import { StarMedalRow } from '../components/StarMedalRow';
import { getHighwaySkinById } from '../data/highwaySkins';
import { getStagePaletteById } from '../data/highwayThemes';
import { BeatstarCanvasEngine } from '../engine/BeatstarCanvasEngine';
import { setKeepAwake } from '../services/capacitorBridge';
import type {
  BeatmapNote,
  GameplayResult,
  GameSettings,
  LaneCount,
  SongCatalogItem,
} from '../types/music';

interface GameplayScreenProps {
  song: SongCatalogItem;
  buffer: AudioBuffer;
  notes: BeatmapNote[];
  speedMultiplier: number;
  equippedThemeId: string;
  settings: GameSettings;
  pauseSignal: number;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResultCommitted: (result: GameplayResult) => void;
  onExit: () => void;
}

const LANE_OPTIONS: LaneCount[] = [3, 4, 5, 6];
const CONFETTI_COLORS = ['#FACC15', '#FEF08A', '#38BDF8', '#84FF38', '#F43B57', '#FFFFFF'];

export function GameplayScreen({
  song,
  buffer,
  notes,
  speedMultiplier,
  equippedThemeId,
  settings,
  pauseSignal,
  onUpdateSettings,
  onResultCommitted,
  onExit,
}: GameplayScreenProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BeatstarCanvasEngine | null>(null);
  const initialSpeedRef = useRef(speedMultiplier);
  const initialLaneCountRef = useRef(settings.laneCount);
  const initialSkinIdRef = useRef(settings.highwaySkinId);

  const [activeSpeed, setActiveSpeed] = useState(speedMultiplier);
  const [paused, setPaused] = useState(false);
  const [skinPickerOpen, setSkinPickerOpen] = useState(false);
  const [failResult, setFailResult] = useState<GameplayResult | null>(null);
  const [clearResult, setClearResult] = useState<GameplayResult | null>(null);

  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 24 }, (_, idx) => {
        const left = ((idx * 37) % 94) + 3;
        const delay = (idx % 8) * 0.24;
        const duration = 2.0 + (idx % 5) * 0.32;
        const drift = ((idx % 2 === 0 ? 1 : -1) * (10 + (idx % 4) * 10));
        const rot = (idx % 2 === 0 ? 1 : -1) * (360 + (idx % 3) * 180);
        const w = idx % 3 === 0 ? 10 : 7;
        const h = idx % 2 === 0 ? 6 : 11;
        return {
          id: idx,
          style: {
            left: `${left}%`,
            top: '-10px',
            width: `${w}px`,
            height: `${h}px`,
            backgroundColor: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
            animationDelay: `${delay}s`,
            animationDuration: `${duration}s`,
            '--cf-drift': `${drift}px`,
            '--cf-rot': `${rot}deg`,
          } as CSSProperties,
        };
      }),
    []
  );

  useEffect(() => {
    setKeepAwake(true);
    return () => setKeepAwake(false);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const palette = getStagePaletteById(equippedThemeId);

    const engine = new BeatstarCanvasEngine({
      canvas,
      song,
      buffer,
      notes,
      palette,
      speedMultiplier: initialSpeedRef.current,
      latencyOffsetMs: settings.latencyOffsetMs,
      hapticsEnabled: settings.hapticsEnabled,
      showAlbumInGauge: settings.showAlbumInGauge,
      targetFps: settings.performanceMode,
      laneCount: initialLaneCountRef.current,
      highwaySkinId: initialSkinIdRef.current,
      callbacks: {
        onFail: (res) => {
          setFailResult(res);
          onResultCommitted(res);
        },
        onClear: (res) => {
          setClearResult(res);
          onResultCommitted(res);
        },
      },
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [
    song,
    buffer,
    notes,
    equippedThemeId,
    settings.latencyOffsetMs,
    settings.hapticsEnabled,
    settings.showAlbumInGauge,
    settings.performanceMode,
    onResultCommitted,
  ]);

  // Apply skin changes live without restarting the song
  useEffect(() => {
    engineRef.current?.setHighwaySkin(settings.highwaySkinId);
  }, [settings.highwaySkinId]);

  // Auto-pause when app goes background / back button pressed
  useEffect(() => {
    if (pauseSignal === 0) return;
    if (!paused && !failResult && !clearResult) {
      engineRef.current?.pause();
      setPaused(true);
    }
  }, [pauseSignal, paused, failResult, clearResult]);

  const handlePauseToggle = () => {
    if (failResult || clearResult) return;
    if (paused) {
      setSkinPickerOpen(false);
      setPaused(false);
      engineRef.current?.resumeWithCountdown();
    } else {
      engineRef.current?.pause();
      setPaused(true);
    }
  };

  const handleRetry = () => {
    setFailResult(null);
    setClearResult(null);
    setPaused(false);
    setSkinPickerOpen(false);
    engineRef.current?.restart();
  };

  const handleContinueFaster = () => {
    const next = Math.min(4.0, Math.round(activeSpeed * 1.4 * 100) / 100);
    setActiveSpeed(next);
    initialSpeedRef.current = next;
    setClearResult(null);
    setFailResult(null);
    setPaused(false);
    setSkinPickerOpen(false);
    // Instant restart at accelerated speed — no loading screen
    engineRef.current?.restartWithSpeed(next);
  };

  const handleSelectLaneCount = (count: LaneCount) => {
    if (count === settings.laneCount) return;
    initialLaneCountRef.current = count;
    onUpdateSettings({ laneCount: count });
    setPaused(false);
    setSkinPickerOpen(false);
    engineRef.current?.setLaneCount(count);
  };

  const handleSelectSkin = (skinId: string) => {
    initialSkinIdRef.current = skinId;
    onUpdateSettings({ highwaySkinId: skinId });
    engineRef.current?.setHighwaySkin(skinId);
  };

  const currentSkin = getHighwaySkinById(settings.highwaySkinId);
  const nextSpeed = Math.min(4.0, Math.round(activeSpeed * 1.4 * 100) / 100);
  const speedAtCap = activeSpeed >= 4.0;

  return (
    <div
      className="relative h-[100dvh] w-[100dvw] overflow-hidden bg-[#091843] touch-none select-none"
      style={{
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        overscrollBehavior: 'none',
      }}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        style={{
          transform: 'translate3d(0, 0, 0)',
          willChange: 'transform',
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
      />

      {/* Properly centered circular Pause button in top-right safe area */}
      <button
        type="button"
        onClick={handlePauseToggle}
        aria-label="Pausar"
        style={{
          marginTop: 'max(14px, var(--sat))',
          marginRight: 'max(14px, var(--sar))',
        }}
        className="absolute top-0 right-0 z-30 flex h-11 w-11 items-center justify-center rounded-full bs-btn-secondary"
      >
        <Pause className="w-5 h-5 fill-[#1E293B] text-[#1E293B]" />
      </button>

      {/* Pause Modal */}
      {paused && !failResult && !clearResult && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#0f3454]/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="ui-panel w-full max-w-xs overflow-hidden">
            <div className="ui-header-blue px-4 py-3 text-center">
              <h3 className="font-display text-lg font-black uppercase">Pausado</h3>
              <p className="text-xs text-white/90 font-semibold truncate">{song.title}</p>
            </div>
            <div className="p-4 space-y-3">
              {/* Lane count selector inside pause menu */}
              <div className="ui-inset p-2.5 space-y-1.5">
                <div className="flex items-center justify-between text-[10px] font-display font-black uppercase text-[#526071]">
                  <span>Modo de Linhas</span>
                  <span className="font-tabular text-[#0C72B5]">{settings.laneCount} linhas</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {LANE_OPTIONS.map((count) => {
                    const active = settings.laneCount === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => handleSelectLaneCount(count)}
                        className={`rounded-lg py-1.5 font-tabular text-xs font-black transition ${
                          active ? 'bs-btn-blue' : 'bs-btn-secondary'
                        }`}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Highway skin selector trigger */}
              <button
                type="button"
                onClick={() => setSkinPickerOpen(true)}
                className="w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left bs-btn-secondary"
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <Palette className="w-4 h-4 shrink-0 text-[#1EA1F2]" />
                  <span className="truncate font-display text-xs font-extrabold text-[#1E293B]">
                    Esteira #{String(currentSkin.number).padStart(2, '0')} · {currentSkin.name}
                  </span>
                </span>
                <span className="text-[10px] font-display font-black uppercase text-[#0C72B5] shrink-0">
                  Trocar
                </span>
              </button>

              <div className="space-y-2 pt-0.5">
                <button
                  type="button"
                  onClick={handlePauseToggle}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl py-3 font-display text-sm font-black uppercase bs-btn-green"
                >
                  <Play className="w-4 h-4 fill-white" />
                  <span>Continuar (3-2-1)</span>
                </button>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 font-display text-xs font-bold uppercase bs-btn-gold"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Recomeçar</span>
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl py-2.5 font-display text-xs font-bold uppercase bs-btn-secondary"
                >
                  <Home className="w-4 h-4" />
                  <span>Voltar para o Álbum</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Instant Fail Modal */}
      {failResult && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f3454]/70 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="ui-panel w-full max-w-xs overflow-hidden text-center">
            <div className="ui-header-red px-4 py-3">
              <h3 className="font-display text-xl font-black uppercase">Errou!</h3>
              <p className="text-xs font-semibold text-white/90 truncate">{song.title}</p>
            </div>
            <div className="p-4 space-y-4">
              <div className="ui-inset p-3 flex flex-col items-center gap-1.5 border-[#FACC15]">
                <div className="font-tabular text-3xl font-black text-[#1E293B]">
                  {failResult.score.toLocaleString('pt-BR')}
                </div>
                <StarMedalRow stars={failResult.stars} medal="none" size="md" />
                <div className="text-[11px] font-tabular font-bold text-[#526071]">
                  Precisão {failResult.accuracy}% · Combo máx {failResult.maxCombo}x
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onExit}
                  className="rounded-xl py-3 font-display text-xs font-bold uppercase bs-btn-secondary"
                >
                  Sair
                </button>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl py-3 font-display text-xs font-black uppercase bs-btn-gold"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Tentar</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Celebratory Victory Modal matching ERROU! beveled style */}
      {clearResult && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f3454]/72 backdrop-blur-sm p-4 overflow-hidden"
          role="dialog"
          aria-modal="true"
        >
          {/* Celebratory golden confetti overlay */}
          <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
            {confettiPieces.map((piece) => (
              <span
                key={piece.id}
                className="confetti-piece absolute rounded-[2px] shadow-sm"
                style={piece.style}
              />
            ))}
          </div>

          <div className="victory-card relative z-10 ui-panel w-full max-w-xs overflow-hidden text-center">
            <div className="ui-header-gold px-4 py-3.5 relative">
              <div className="inline-flex items-center gap-1 text-[10px] font-display font-black uppercase tracking-widest text-[#78350f]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Vitória!</span>
                <Sparkles className="w-3.5 h-3.5" />
              </div>
              <h3 className="font-display text-xl font-black uppercase text-[#451a03] mt-0.5 leading-tight truncate">
                {song.title}
              </h3>
            </div>

            <div className="p-4 space-y-4">
              <div className="ui-inset p-3.5 flex flex-col items-center gap-2 border-2 border-[#FACC15] bg-gradient-to-b from-[#fffef0] to-[#fef9c3]/45">
                <StarMedalRow stars={clearResult.stars} medal={clearResult.medal} size="lg" />
                <div className="font-tabular text-3xl font-black text-[#1E293B]">
                  {clearResult.score.toLocaleString('pt-BR')}
                </div>
                <div className="text-[11px] font-tabular font-bold text-[#526071]">
                  Precisão {clearResult.accuracy}% · Combo máx {clearResult.maxCombo}x
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={handleContinueFaster}
                  className="w-full flex flex-col items-center justify-center rounded-xl py-3 px-3 bs-btn-green"
                >
                  <span className="inline-flex items-center gap-1.5 font-display text-sm font-black uppercase">
                    <FastForward className="w-4 h-4 fill-white" />
                    <span>Continuar</span>
                  </span>
                  <span className="font-tabular text-[10px] font-extrabold uppercase tracking-wide text-[#fef08a]">
                    {speedAtCap
                      ? `Velocidade Máxima (${activeSpeed.toFixed(2)}x)`
                      : `Mais Rápido · ${activeSpeed.toFixed(2)}x → ${nextSpeed.toFixed(2)}x`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onExit}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 font-display text-xs font-black uppercase bs-btn-secondary"
                >
                  <Home className="w-4 h-4" />
                  <span>Voltar para o Álbum</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <HighwaySkinPickerModal
        open={skinPickerOpen}
        selectedSkinId={settings.highwaySkinId}
        onSelect={handleSelectSkin}
        onClose={() => setSkinPickerOpen(false)}
      />
    </div>
  );
}
