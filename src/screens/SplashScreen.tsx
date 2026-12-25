import { useState } from 'react';
import { Play, Settings } from 'lucide-react';
import { APP_NAME, SPLASH_HERO_IMAGE, STUDIO_BRAND } from '../data/constants';

interface SplashScreenProps {
  onPlay: () => void;
  onSettings: () => void;
}

export function SplashScreen({ onPlay, onSettings }: SplashScreenProps) {
  const [videoFailed, setVideoFailed] = useState(false);

  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bs-bg select-none">
      {/* Subtle hero backdrop behind crisp sky-blue tint */}
      {!videoFailed ? (
        <video
          src="/assets/video/intro.mp4"
          poster={SPLASH_HERO_IMAGE}
          autoPlay
          muted
          loop
          playsInline
          onError={() => setVideoFailed(true)}
          className="absolute inset-0 h-full w-full object-cover opacity-35 mix-blend-luminosity"
        />
      ) : (
        <img
          src={SPLASH_HERO_IMAGE}
          alt="ERRO MUSIC palco"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-30 mix-blend-luminosity"
          style={{ animation: 'heroFloatZoom 16s ease-in-out infinite alternate' }}
        />
      )}

      {/* Bright sky-blue arcade vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 50% 28%, rgba(56,189,248,0.22) 0%, rgba(28,129,198,0.52) 55%, rgba(18,95,152,0.86) 100%)',
        }}
      />

      {/* Responsive layout: stacked on Portrait, balanced side-by-side on Landscape */}
      <div className="relative z-10 flex h-full w-full flex-col landscape:flex-row items-center justify-center landscape:justify-around gap-6 px-6 pt-safe pb-safe pl-safe pr-safe">
        <div className="flex flex-col items-center justify-center text-center">
          <img
            src="/assets/aistudio/launcher_192_2be43c5e.png"
            alt={STUDIO_BRAND}
            className="mb-3 h-20 w-20 sm:h-24 sm:w-24 rounded-2xl object-cover border-4 border-white shadow-[0_6px_0_rgba(12,66,107,0.38),0_14px_26px_rgba(0,0,0,0.25)]"
          />
          <h1 className="font-display text-[48px] sm:text-[62px] landscape:text-[52px] font-black leading-[0.95] tracking-tight text-white uppercase drop-shadow-[0_5px_0_rgba(12,66,107,0.55)]">
            {APP_NAME}
          </h1>
          <p className="mt-2 text-xs font-display font-bold tracking-[0.22em] text-white/90 uppercase drop-shadow">
            {STUDIO_BRAND}
          </p>
        </div>

        {/* Crisp Kenney-style framed menu panel with strictly ONLY 2 buttons */}
        <div className="ui-panel w-full max-w-xs landscape:max-w-[278px] overflow-hidden">
          <div className="ui-header-red px-4 py-2.5 text-center">
            <span className="font-display text-sm font-black tracking-wide uppercase">
              Menu Principal
            </span>
          </div>
          <div className="p-4 flex flex-col gap-3">
            <button
              type="button"
              onClick={onPlay}
              className="w-full flex items-center justify-center gap-2.5 rounded-xl py-3.5 px-6 font-display text-lg font-black tracking-wider uppercase bs-btn-primary"
            >
              <Play className="w-5 h-5 fill-white" />
              <span>TOCAR</span>
            </button>

            <button
              type="button"
              onClick={onSettings}
              className="w-full flex items-center justify-center gap-2.5 rounded-xl py-3 px-6 font-display text-sm font-extrabold tracking-wide uppercase bs-btn-secondary"
            >
              <Settings className="w-4 h-4 text-[#1EA1F2]" />
              <span>CONFIGURAÇÕES</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
