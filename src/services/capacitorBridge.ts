import type { OrientationPreference } from '../types/music';

interface CapacitorPluginWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    Plugins?: {
      App?: {
        addListener: (
          event: string,
          cb: (data: { isActive?: boolean }) => void
        ) => Promise<{ remove: () => void }>;
        exitApp: () => void;
      };
      Haptics?: {
        impact: (opts: { style: 'LIGHT' | 'MEDIUM' | 'HEAVY' }) => Promise<void>;
      };
      ScreenOrientation?: {
        lock: (opts: { orientation: 'portrait' | 'landscape' }) => Promise<void>;
        unlock: () => Promise<void>;
      };
      KeepAwake?: {
        keepAwake: () => Promise<void>;
        allowSleep: () => Promise<void>;
      };
    };
  };
}

function capWin(): CapacitorPluginWindow | null {
  return typeof window !== 'undefined' ? (window as CapacitorPluginWindow) : null;
}

export function isNativeAndroid(): boolean {
  return Boolean(capWin()?.Capacitor?.isNativePlatform?.());
}

export async function applyOrientationPreference(pref: OrientationPreference): Promise<void> {
  const orientationPlugin = capWin()?.Capacitor?.Plugins?.ScreenOrientation;
  try {
    if (orientationPlugin) {
      if (pref === 'auto') await orientationPlugin.unlock();
      else await orientationPlugin.lock({ orientation: pref });
      return;
    }
    const scr = window.screen as Screen & {
      orientation?: { lock?: (mode: string) => Promise<void>; unlock?: () => void };
    };
    if (scr?.orientation) {
      if (pref === 'auto') scr.orientation.unlock?.();
      else await scr.orientation.lock?.(pref);
    }
  } catch {
    // Web previews may restrict screen orientation lock without fullscreen
  }
}

export function requestImmersiveFullscreenSafe(): void {
  try {
    const doc = document as Document & { fullscreenElement?: Element | null };
    if (doc.fullscreenElement) return;
    const el = document.documentElement as HTMLElement & {
      requestFullscreen?: () => Promise<void>;
    };
    if (typeof el.requestFullscreen === 'function') {
      void el.requestFullscreen().catch(() => {
        // Browsers ignore fullscreen if blocked by policy — fail silently
      });
    }
  } catch {
    // Safe ignore
  }
}

export function triggerHapticPulse(
  kind: 'perfect_plus' | 'perfect' | 'great' | 'miss' | 'ui',
  enabled: boolean
): void {
  if (!enabled) return;
  const haptics = capWin()?.Capacitor?.Plugins?.Haptics;
  if (haptics) {
    const style = kind === 'miss' ? 'HEAVY' : kind === 'perfect_plus' ? 'MEDIUM' : 'LIGHT';
    void haptics.impact({ style }).catch(() => {});
    return;
  }
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      const pattern =
        kind === 'miss' ? [35, 25, 45] : kind === 'perfect_plus' ? 14 : kind === 'perfect' ? 10 : 6;
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore
  }
}

export function setKeepAwake(keep: boolean): void {
  const plugin = capWin()?.Capacitor?.Plugins?.KeepAwake;
  if (!plugin) return;
  try {
    if (keep) void plugin.keepAwake();
    else void plugin.allowSleep();
  } catch {
    // Ignore
  }
}

export function registerAppLifecycle(callbacks: {
  onBackButton: () => void;
  onPauseBackground: () => void;
}): () => void {
  const removers: Array<() => void> = [];
  const appPlugin = capWin()?.Capacitor?.Plugins?.App;

  if (appPlugin) {
    void appPlugin.addListener('backButton', () => callbacks.onBackButton()).then((h) => {
      removers.push(() => h.remove());
    });
    void appPlugin
      .addListener('appStateChange', (state) => {
        if (state.isActive === false) callbacks.onPauseBackground();
      })
      .then((h) => {
        removers.push(() => h.remove());
      });
  }

  const onVis = () => {
    if (document.hidden) callbacks.onPauseBackground();
  };
  document.addEventListener('visibilitychange', onVis);
  removers.push(() => document.removeEventListener('visibilitychange', onVis));

  return () => {
    removers.forEach((fn) => fn());
  };
}

export function exitNativeApp(): void {
  try {
    capWin()?.Capacitor?.Plugins?.App?.exitApp();
  } catch {
    // Preview web does not close tab programmatically
  }
}
