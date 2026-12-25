import { ACCOUNT_XP_PER_LEVEL, PASS_XP_PER_PAGE, SAVE_STORAGE_KEY } from '../data/constants';
import { CATALOG_SONGS } from '../data/songsCatalog';
import type { LaneCount, SaveData } from '../types/music';

const DEFAULT_UNLOCKED = CATALOG_SONGS.filter((s) => s.unlockCurrency === 'free').map((s) => s.id);

export function createDefaultSave(): SaveData {
  return {
    schemaVersion: 2,
    playerName: 'Artista ERRO',
    level: 1,
    accountXp: 0,
    journeyXp: 120,
    journeyClaims: 0,
    erBalance: 1600,
    erPremiumBalance: 35,
    passXp: 850,
    passPremiumUnlocked: false,
    claimedFreePages: [],
    claimedPremiumPages: [],
    ownedThemeIds: ['theme-studio-pop'],
    equippedThemeId: 'theme-studio-pop',
    unlockedSongIds: [...DEFAULT_UNLOCKED],
    songRecords: {},
    purchasesCount: 0,
    settings: {
      orientation: 'auto',
      hapticsEnabled: true,
      performanceMode: '120',
      musicVolume: 0.9,
      sfxVolume: 0.55,
      latencyOffsetMs: 0,
      swipeEnabled: false,
      showAlbumInGauge: true,
      laneCount: 3,
      highwaySkinId: 'skin-06-classic',
    },
    lastUpdatedIso: new Date().toISOString(),
  };
}

export function loadSave(): SaveData {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (!parsed || parsed.schemaVersion !== 2) return createDefaultSave();
    const def = createDefaultSave();
    return {
      ...def,
      ...parsed,
      settings: {
        orientation: parsed.settings?.orientation ?? def.settings.orientation,
        hapticsEnabled: parsed.settings?.hapticsEnabled ?? def.settings.hapticsEnabled,
        performanceMode: parsed.settings?.performanceMode ?? def.settings.performanceMode,
        musicVolume:
          typeof parsed.settings?.musicVolume === 'number'
            ? Math.max(0, Math.min(1, parsed.settings.musicVolume))
            : def.settings.musicVolume,
        sfxVolume:
          typeof parsed.settings?.sfxVolume === 'number'
            ? Math.max(0, Math.min(1, parsed.settings.sfxVolume))
            : def.settings.sfxVolume,
        latencyOffsetMs:
          typeof parsed.settings?.latencyOffsetMs === 'number'
            ? Math.max(-200, Math.min(200, Math.round(parsed.settings.latencyOffsetMs)))
            : def.settings.latencyOffsetMs,
        swipeEnabled:
          typeof parsed.settings?.swipeEnabled === 'boolean'
            ? parsed.settings.swipeEnabled
            : def.settings.swipeEnabled,
        showAlbumInGauge:
          typeof parsed.settings?.showAlbumInGauge === 'boolean'
            ? parsed.settings.showAlbumInGauge
            : def.settings.showAlbumInGauge,
        laneCount: ([3, 4, 5, 6].includes(Number(parsed.settings?.laneCount))
          ? Number(parsed.settings?.laneCount)
          : 3) as LaneCount,
        highwaySkinId:
          typeof parsed.settings?.highwaySkinId === 'string' && parsed.settings.highwaySkinId.length > 0
            ? parsed.settings.highwaySkinId
            : 'skin-06-classic',
      },
      claimedFreePages: Array.isArray(parsed.claimedFreePages) ? parsed.claimedFreePages : [],
      claimedPremiumPages: Array.isArray(parsed.claimedPremiumPages) ? parsed.claimedPremiumPages : [],
      ownedThemeIds: Array.isArray(parsed.ownedThemeIds)
        ? Array.from(new Set(['theme-studio-pop', ...parsed.ownedThemeIds]))
        : def.ownedThemeIds,
      unlockedSongIds: Array.isArray(parsed.unlockedSongIds)
        ? Array.from(new Set([...DEFAULT_UNLOCKED, ...parsed.unlockedSongIds]))
        : [...DEFAULT_UNLOCKED],
      songRecords:
        parsed.songRecords && typeof parsed.songRecords === 'object' ? parsed.songRecords : {},
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSave(data: SaveData): void {
  try {
    const payload: SaveData = {
      ...data,
      schemaVersion: 2,
      lastUpdatedIso: new Date().toISOString(),
    };
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function resetSave(): SaveData {
  const fresh = createDefaultSave();
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
  persistSave(fresh);
  return fresh;
}

export function getLevelInfo(totalXp: number) {
  const safe = Math.max(0, Math.floor(totalXp));
  return {
    level: Math.floor(safe / ACCOUNT_XP_PER_LEVEL) + 1,
    xpInLevel: safe % ACCOUNT_XP_PER_LEVEL,
    xpForNext: ACCOUNT_XP_PER_LEVEL,
  };
}

export function getPassPageInfo(passXp: number, maxPages: number) {
  const safe = Math.max(0, Math.floor(passXp));
  return {
    currentPage: Math.min(maxPages, Math.floor(safe / PASS_XP_PER_PAGE) + 1),
    xpInPage: safe % PASS_XP_PER_PAGE,
    xpForNext: PASS_XP_PER_PAGE,
  };
}
