export type AppRoute = 'splash' | 'lobby' | 'rewards' | 'playing';
export type LobbyTab = 'boxes' | 'songs' | 'pass' | 'store' | 'config';
export type SongGenre = 'POP' | 'ROCK' | 'ELECTRONIC' | 'HIP HOP' | 'ALTERNATIVE' | 'BRASIL';
export type DifficultyLevel = 'Normal' | 'Hard' | 'Extreme';
export type MedalType = 'none' | 'gold' | 'platinum' | 'diamond';
export type StageName = 'INTRO' | 'STAGE 2' | 'STAGE 3' | 'FINAL STAGE';
export type OrientationPreference = 'auto' | 'portrait' | 'landscape';
export type PerformanceMode = '60' | '120';
export type PassTrackType = 'free' | 'premium';
export type StoreSubTab = 'real' | 'premium' | 'er';
export type NoteType = 'tap' | 'hold' | 'swipe';
export type SwipeDir = 'up' | 'down' | 'left' | 'right';
export type JudgementType = 'PERFECT+' | 'PERFECT' | 'GREAT' | 'MISS';

export type LaneCount = 3 | 4 | 5 | 6;

export interface HighwaySkinDef {
  id: string;
  number: number;
  name: string;
  kind: 'image' | 'classic' | 'procedural';
  isDark: boolean;
  imageUrl?: string;
  previewBg: string;
}

export interface BeatmapNote {
  id: number;
  time: number; // seconds from audio start
  lane: number; // 0 .. laneCount - 1
  type: NoteType;
  duration?: number; // seconds (for hold notes)
  swipeDir?: SwipeDir; // only used when swipe notes are enabled
  stageIndex: number; // 0..3
}

export interface SongCatalogItem {
  id: string;
  title: string;
  artist: string;
  genre: SongGenre;
  difficulty: DifficultyLevel;
  bpm: number;
  durationSec: number;
  fileSizeMb: number;
  audioUrl: string;
  coverUrl: string;
  accentColor: string;
  unlockCurrency: 'free' | 'er' | 'er_premium';
  unlockPrice: number;
}

export interface SongRecord {
  songId: string;
  bestScore: number;
  bestStars: number;
  bestMedal: MedalType;
  bestAccuracy: number;
  bestCombo: number;
  cleared: boolean;
  plays: number;
  lastSpeed: number;
}

export interface GameplayResult {
  songId: string;
  score: number;
  accuracy: number;
  maxCombo: number;
  perfectPlusCount: number;
  perfectCount: number;
  greatCount: number;
  missCount: number;
  stars: number;
  medal: MedalType;
  cleared: boolean;
  failedAtSec?: number;
  speedMultiplier: number;
  erEarned: number;
  passXpEarned: number;
  accountXpEarned: number;
  journeyXpEarned: number;
}

export interface GenreBoxDef {
  id: string;
  genre: SongGenre;
  label: string;
  subtitle: string;
  gradientTop: string;
  gradientBottom: string;
  accent: string;
  coverUrl: string;
}

export interface StagePaletteDef {
  id: string;
  name: string;
  description: string;
  currency: 'free' | 'er' | 'er_premium' | 'pass';
  price: number;
  previewTop: string;
  previewBottom: string;
  stageColors: Record<StageName, { bgLeft: string; bgRight: string; bar: string; glow: string }>;
  extremeColor: string;
}

export interface BattlePassReward {
  page: number;
  track: PassTrackType;
  itemName: string;
  category: 'Moeda ER' | 'ER Premium' | 'XP de Conta' | 'Tema de Pista' | 'Caixa de Gênero';
  quantity: number;
  unitLabel: string;
  erAmount?: number;
  erPremiumAmount?: number;
  xpAmount?: number;
  grantThemeId?: string;
}

export interface StoreRealPackage {
  id: string;
  sku: string;
  title: string;
  description: string;
  priceBrl: string;
  erPremiumAmount: number;
  equivalentEr: number;
  highlight?: string;
  isPass?: boolean;
}

export interface GameSettings {
  orientation: OrientationPreference;
  hapticsEnabled: boolean;
  performanceMode: PerformanceMode;
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  latencyOffsetMs: number; // -200..+200
  swipeEnabled: boolean;
  showAlbumInGauge: boolean;
  laneCount: LaneCount;
  highwaySkinId: string;
}

export interface SaveData {
  schemaVersion: 2;
  playerName: string;
  level: number;
  accountXp: number;
  journeyXp: number;
  journeyClaims: number;
  erBalance: number;
  erPremiumBalance: number;
  passXp: number;
  passPremiumUnlocked: boolean;
  claimedFreePages: number[];
  claimedPremiumPages: number[];
  ownedThemeIds: string[];
  equippedThemeId: string;
  unlockedSongIds: string[];
  songRecords: Record<string, SongRecord>;
  purchasesCount: number;
  settings: GameSettings;
  lastUpdatedIso: string;
}
