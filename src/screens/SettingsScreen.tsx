import { useRef, useState } from 'react';
import {
  AudioLines,
  Gauge,
  Palette,
  RefreshCcw,
  ShieldCheck,
  Smartphone,
  Sliders,
  Volume2,
} from 'lucide-react';
import { HighwaySkinPickerModal } from '../components/HighwaySkinPickerModal';
import {
  ANDROID_APP_ID,
  APP_NAME,
  CREATOR_CREDIT,
  STUDIO_BRAND,
  STUDIO_SUBBRAND,
} from '../data/constants';
import { getHighwaySkinById } from '../data/highwaySkins';
import { realAudioEngine } from '../services/realAudioEngine';
import type { GameSettings, LaneCount, OrientationPreference } from '../types/music';

const LANE_OPTIONS: LaneCount[] = [3, 4, 5, 6];

interface SettingsScreenProps {
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onRestorePurchases: () => void;
  onResetAllData: () => void;
}

export function SettingsScreen({
  settings,
  onUpdateSettings,
  onRestorePurchases,
  onResetAllData,
}: SettingsScreenProps) {
  const [confirmStep, setConfirmStep] = useState<0 | 1 | 2>(0);
  const [calibrating, setCalibrating] = useState(false);
  const [calibStep, setCalibStep] = useState(0);
  const [skinPickerOpen, setSkinPickerOpen] = useState(false);
  const beatTimesRef = useRef<number[]>([]);
  const offsetsRef = useRef<number[]>([]);
  const timerRef = useRef<number | null>(null);
  const currentSkin = getHighwaySkinById(settings.highwaySkinId);

  const orientations: Array<{ id: OrientationPreference; label: string }> = [
    { id: 'auto', label: 'Automático' },
    { id: 'portrait', label: 'Vertical' },
    { id: 'landscape', label: 'Horizontal' },
  ];

  const stopCalibration = () => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setCalibrating(false);
    setCalibStep(0);
  };

  const startCalibration = () => {
    stopCalibration();
    realAudioEngine.ensureContext();
    beatTimesRef.current = [];
    offsetsRef.current = [];
    setCalibrating(true);
    setCalibStep(1);

    let count = 0;
    const intervalMs = 550;
    const tick = () => {
      count++;
      setCalibStep(count);
      const now = performance.now();
      beatTimesRef.current.push(now);
      realAudioEngine.playMetronomeClick(count % 4 === 1);
      if (count >= 8) {
        window.setTimeout(() => {
          stopCalibration();
          if (offsetsRef.current.length >= 3) {
            const avg =
              offsetsRef.current.reduce((a, b) => a + b, 0) / offsetsRef.current.length;
            const clamped = Math.max(-200, Math.min(200, Math.round(avg)));
            onUpdateSettings({ latencyOffsetMs: clamped });
          }
        }, 420);
      }
    };
    tick();
    timerRef.current = window.setInterval(tick, intervalMs);
  };

  const handleCalibrationTap = () => {
    const now = performance.now();
    const beats = beatTimesRef.current;
    if (beats.length === 0) return;
    const nearest = beats.reduce((best, b) =>
      Math.abs(b - now) < Math.abs(best - now) ? b : best
    );
    const diff = now - nearest;
    if (Math.abs(diff) <= 220) {
      offsetsRef.current.push(diff);
    }
  };

  return (
    <div className="app-scroll h-full w-full px-3.5 sm:px-6 py-4">
      <div className="mx-auto max-w-3xl space-y-4 pb-8">
        {/* Main Options Title Panel matching Kenney green Options box */}
        <div className="ui-panel overflow-hidden">
          <div className="ui-header-green px-4 py-3">
            <h2 className="font-display text-lg font-black tracking-tight uppercase">
              Configurações
            </h2>
            <p className="text-[11px] font-semibold text-white/90">
              Áudio, calibração de latência, tela e conta no aparelho
            </p>
          </div>

          <div className="p-4 space-y-4">
            {/* Audio & Latency Calibration */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-display text-xs font-black uppercase text-[#109451]">
                <Volume2 className="w-4 h-4" />
                <span>Áudio e Sincronização</span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#1E293B]">
                  <span className="font-bold">Volume da Música</span>
                  <span className="font-tabular font-bold text-[#0C72B5]">
                    {Math.round(settings.musicVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.musicVolume * 100)}
                  onChange={(e) => onUpdateSettings({ musicVolume: Number(e.target.value) / 100 })}
                  className="w-full music-slider"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#1E293B]">
                  <span className="font-bold">Volume de Efeitos (SFX)</span>
                  <span className="font-tabular font-bold text-[#0C72B5]">
                    {Math.round(settings.sfxVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(settings.sfxVolume * 100)}
                  onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 })}
                  className="w-full music-slider"
                />
              </div>

              <div className="space-y-2 pt-2 border-t border-[#CBD5E1]">
                <div className="flex items-center justify-between text-xs text-[#1E293B]">
                  <span className="font-bold inline-flex items-center gap-1.5">
                    <AudioLines className="w-3.5 h-3.5 text-[#1EA1F2]" />
                    Latência de Áudio
                  </span>
                  <span className="font-tabular font-extrabold text-[#0C72B5]">
                    {settings.latencyOffsetMs > 0
                      ? `+${settings.latencyOffsetMs}`
                      : settings.latencyOffsetMs}{' '}
                    ms
                  </span>
                </div>
                <input
                  type="range"
                  min={-200}
                  max={200}
                  step={5}
                  value={settings.latencyOffsetMs}
                  onChange={(e) => onUpdateSettings({ latencyOffsetMs: Number(e.target.value) })}
                  className="w-full music-slider"
                />

                {!calibrating ? (
                  <button
                    type="button"
                    onClick={startCalibration}
                    className="w-full rounded-xl py-2.5 px-3 font-display text-xs font-black uppercase bs-btn-blue"
                  >
                    Calibrar com Metrônomo (8 batidas)
                  </button>
                ) : (
                  <button
                    type="button"
                    onPointerDown={handleCalibrationTap}
                    className="w-full rounded-xl py-3 px-3 font-display text-sm font-black uppercase bs-btn-green"
                  >
                    Toque na Batida ({calibStep}/8)
                  </button>
                )}
              </div>
            </div>

            {/* Gameplay Controls */}
            <div className="pt-3 border-t border-[#CBD5E1] space-y-3">
              <div className="flex items-center gap-2 font-display text-xs font-black uppercase text-[#0C72B5]">
                <Sliders className="w-4 h-4" />
                <span>Jogabilidade</span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#1E293B]">Setas de Deslize (Swipe)</div>
                  <div className="text-[11px] text-[#526071] leading-snug">
                    Opcional: desativado mantém apenas Toque (Tap) e Segurar (Hold)
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.swipeEnabled}
                  onClick={() => onUpdateSettings({ swipeEnabled: !settings.swipeEnabled })}
                  className={`relative h-7 w-12 shrink-0 rounded-full border-2 transition ${
                    settings.swipeEnabled
                      ? 'bg-[#1DC871] border-[#109451]'
                      : 'bg-[#CBD5E1] border-[#94A3B8]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      settings.swipeEnabled ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#1E293B]">Capa no Medidor Superior</div>
                  <div className="text-[11px] text-[#526071] leading-snug">
                    Exibe a arte do gênero dentro do círculo de progresso
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.showAlbumInGauge}
                  onClick={() => onUpdateSettings({ showAlbumInGauge: !settings.showAlbumInGauge })}
                  className={`relative h-7 w-12 shrink-0 rounded-full border-2 transition ${
                    settings.showAlbumInGauge
                      ? 'bg-[#1DC871] border-[#109451]'
                      : 'bg-[#CBD5E1] border-[#94A3B8]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      settings.showAlbumInGauge ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#CBD5E1]">
                <div className="flex items-center justify-between text-xs text-[#1E293B]">
                  <span className="font-bold">Modo de Linhas (Pistas)</span>
                  <span className="font-tabular font-extrabold text-[#0C72B5]">
                    {settings.laneCount} linhas
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {LANE_OPTIONS.map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => onUpdateSettings({ laneCount: count })}
                      className={`rounded-xl py-2 font-tabular text-xs font-black transition ${
                        settings.laneCount === count ? 'bs-btn-blue' : 'bs-btn-secondary'
                      }`}
                    >
                      {count} Linhas
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#CBD5E1]">
                <div className="text-xs font-bold text-[#1E293B]">Estilo da Esteira (30 Skins)</div>
                <button
                  type="button"
                  onClick={() => setSkinPickerOpen(true)}
                  className="w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left bs-btn-secondary"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Palette className="w-4 h-4 shrink-0 text-[#1EA1F2]" />
                    <span className="truncate font-display text-xs font-extrabold text-[#1E293B]">
                      #{String(currentSkin.number).padStart(2, '0')} · {currentSkin.name}
                    </span>
                  </span>
                  <span className="text-[10px] font-display font-black uppercase text-[#0C72B5] shrink-0">
                    Escolher
                  </span>
                </button>
              </div>
            </div>

            {/* Orientation Selector */}
            <div className="pt-3 border-t border-[#CBD5E1] space-y-2.5">
              <div className="flex items-center gap-2 font-display text-xs font-black uppercase text-[#0C72B5]">
                <Smartphone className="w-4 h-4" />
                <span>Orientação da Tela</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {orientations.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdateSettings({ orientation: opt.id })}
                    className={`rounded-xl py-2 px-2 font-display text-xs font-extrabold transition ${
                      settings.orientation === opt.id ? 'bs-btn-blue' : 'bs-btn-secondary'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* System Preferences */}
            <div className="pt-3 border-t border-[#CBD5E1] space-y-3">
              <div className="flex items-center gap-2 font-display text-xs font-black uppercase text-[#B45309]">
                <Gauge className="w-4 h-4" />
                <span>Sistema e Desempenho</span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#1E293B]">Vibração (Haptics)</div>
                  <div className="text-[11px] text-[#526071] leading-snug">
                    Retorno tátil nos acertos e erros
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.hapticsEnabled}
                  onClick={() => onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
                  className={`relative h-7 w-12 shrink-0 rounded-full border-2 transition ${
                    settings.hapticsEnabled
                      ? 'bg-[#1DC871] border-[#109451]'
                      : 'bg-[#CBD5E1] border-[#94A3B8]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                      settings.hapticsEnabled ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[#1E293B]">Taxa de Quadros</div>
                  <div className="text-[11px] text-[#526071]">Ideal 120 FPS em telas compatíveis</div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(['60', '120'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onUpdateSettings({ performanceMode: m })}
                      className={`rounded-lg px-3 py-1.5 font-tabular text-xs font-bold ${
                        settings.performanceMode === m ? 'bs-btn-blue' : 'bs-btn-secondary'
                      }`}
                    >
                      {m} FPS
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-3 border-t border-[#CBD5E1] space-y-2.5">
              <button
                type="button"
                onClick={onRestorePurchases}
                className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 px-4 font-display text-xs font-black uppercase bs-btn-secondary"
              >
                <ShieldCheck className="w-4 h-4 text-[#1EA1F2]" />
                <span>Restaurar Compras (Google Play)</span>
              </button>

              {confirmStep === 0 && (
                <button
                  type="button"
                  onClick={() => setConfirmStep(1)}
                  className="w-full flex items-center justify-center gap-2 rounded-xl py-2.5 px-4 font-display text-xs font-black uppercase bs-btn-primary"
                >
                  <RefreshCcw className="w-4 h-4" />
                  <span>Zerar Progresso Local</span>
                </button>
              )}
              {confirmStep === 1 && (
                <div className="rounded-xl border-2 border-[#F43B57] bg-[#FFE4E6] p-3 space-y-2">
                  <p className="text-xs text-[#881337] font-bold text-center">
                    Tem certeza? Isso apagará recordes, saldo e páginas do passe salvos neste aparelho.
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmStep(0)}
                      className="rounded-lg py-2 text-xs font-bold bs-btn-secondary"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmStep(2)}
                      className="rounded-lg py-2 text-xs font-black uppercase bs-btn-primary"
                    >
                      Confirmar
                    </button>
                  </div>
                </div>
              )}
              {confirmStep === 2 && (
                <div className="rounded-xl border-2 border-[#BE123C] bg-[#FECDD3] p-3 space-y-2">
                  <p className="text-xs text-[#881337] font-black text-center">
                    Confirmação final: zerar tudo agora?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmStep(0)}
                      className="rounded-lg py-2 text-xs font-bold bs-btn-secondary"
                    >
                      Voltar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmStep(0);
                        onResetAllData();
                      }}
                      className="rounded-lg py-2 text-xs font-black uppercase bs-btn-primary"
                    >
                      Apagar Agora
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Studio Credits */}
        <footer className="ui-panel p-4 text-center space-y-1">
          <div className="font-display text-sm font-black tracking-wide uppercase text-[#1E293B]">
            {APP_NAME} · {STUDIO_BRAND} ({STUDIO_SUBBRAND})
          </div>
          <div className="text-xs font-semibold text-[#526071]">Criado por {CREATOR_CREDIT}</div>
          <div className="text-[10px] font-tabular text-[#64748B]">
            {ANDROID_APP_ID} · UI inspirada em Kenney (CC0)
          </div>
        </footer>
      </div>

      <HighwaySkinPickerModal
        open={skinPickerOpen}
        selectedSkinId={settings.highwaySkinId}
        onSelect={(skinId) => onUpdateSettings({ highwaySkinId: skinId })}
        onClose={() => setSkinPickerOpen(false)}
      />
    </div>
  );
}
