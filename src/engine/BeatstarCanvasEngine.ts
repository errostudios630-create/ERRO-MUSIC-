import {
  DIFFICULTY_MAX_SCORE,
  DIFFICULTY_SPEED_FACTOR,
  STAGE_SEQUENCE,
  START_DELAY_MS,
  computeStarsAndMedal,
} from '../data/constants';
import { getHighwaySkinById, getProceduralSkinCanvas } from '../data/highwaySkins';
import { triggerHapticPulse } from '../services/capacitorBridge';
import { realAudioEngine } from '../services/realAudioEngine';
import type {
  BeatmapNote,
  GameplayResult,
  HighwaySkinDef,
  JudgementType,
  LaneCount,
  SongCatalogItem,
  StagePaletteDef,
  SwipeDir,
} from '../types/music';

interface EngineNote extends BeatmapNote {
  state: 'pending' | 'holding' | 'hit' | 'missed';
  holdProgress: number; // 0..1
  pressAnim: number; // 0..1
  hitAtSec: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const PARTICLE_POOL_SIZE = 128;

interface ActivePointer {
  lane: number;
  startX: number;
  startY: number;
  startTime: number;
  holdNoteId: number | null;
  swipeNoteId: number | null;
  swiped: boolean;
}

export interface EngineCallbacks {
  onFail: (result: GameplayResult) => void;
  onClear: (result: GameplayResult) => void;
}

export interface EngineOptions {
  canvas: HTMLCanvasElement;
  song: SongCatalogItem;
  buffer: AudioBuffer;
  notes: BeatmapNote[];
  palette: StagePaletteDef;
  speedMultiplier: number;
  latencyOffsetMs: number;
  hapticsEnabled: boolean;
  showAlbumInGauge: boolean;
  targetFps: '60' | '120';
  laneCount: LaneCount;
  highwaySkinId: string;
  callbacks: EngineCallbacks;
}

// Generous Beatstar-calibrated timing windows (seconds)
const WIN_PERFECT_PLUS = 0.085;
const WIN_PERFECT = 0.17;
const WIN_GREAT = 0.28;
const MISS_PASS_SEC = 0.31;
const SWIPE_THRESHOLD_PX = 24;

// Vertical judgement factors relative to PERFECT bar height (zoneH)
const VERT_PERFECT_PLUS_FACTOR = 0.72;
const VERT_PERFECT_FACTOR = 1.55;
const VERT_GREAT_FACTOR = 2.85;
const NOTE_WIDTH_RATIO = 0.90;
const NOTE_HEIGHT_TO_ZONE_RATIO = 1.4; // strictly between 1.3x and 1.5x of PERFECT bar (~2.2x thicker)

const MAX_LANES = 6;
const SCROLL_STRIPS = 28;

/**
 * Redistribui deterministicamente as notas existentes entre 0 e laneCount - 1,
 * mantendo acordes simultâneos em pistas distintas para que todas as músicas
 * funcionem imediatamente nos modos 3, 4, 5 e 6 linhas.
 */
function redistributeNotesToLanes(sourceNotes: BeatmapNote[], laneCount: LaneCount): EngineNote[] {
  const sorted = [...sourceNotes].sort((a, b) => a.time - b.time || a.lane - b.lane);
  if (laneCount === 3) {
    return sorted.map((n) => ({
      ...n,
      lane: n.lane % 3,
      state: 'pending' as const,
      holdProgress: 0,
      pressAnim: 0,
      hitAtSec: 0,
    }));
  }

  let lastTime = -1;
  let usedLanes = new Set<number>();
  let prevLane = -1;

  return sorted.map((n, idx) => {
    if (Math.abs(n.time - lastTime) > 0.03) {
      usedLanes = new Set<number>();
      lastTime = n.time;
    }
    const hash = Math.abs(Math.floor(n.time * 17.3 + n.id * 7 + n.lane * 13 + idx * 3));
    let lane = hash % laneCount;

    if (usedLanes.has(lane) || (usedLanes.size === 0 && lane === prevLane)) {
      for (let step = 1; step < laneCount; step++) {
        const cand = (lane + step) % laneCount;
        if (!usedLanes.has(cand) && (usedLanes.size > 0 || cand !== prevLane)) {
          lane = cand;
          break;
        }
      }
    }

    usedLanes.add(lane);
    prevLane = lane;
    return {
      ...n,
      lane,
      state: 'pending' as const,
      holdProgress: 0,
      pressAnim: 0,
      hitAtSec: 0,
    };
  });
}

export class BeatstarCanvasEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private song: SongCatalogItem;
  private buffer: AudioBuffer;
  private sourceNotes: BeatmapNote[];
  private palette: StagePaletteDef;
  private speedMultiplier: number;
  private latencyOffsetSec: number;
  private hapticsEnabled: boolean;
  private showAlbumInGauge: boolean;
  private minFrameMs: number;
  private laneCount: LaneCount;
  private skin: HighwaySkinDef;
  private callbacks: EngineCallbacks;

  private skinImage: HTMLImageElement | null = null;
  private skinImageLoaded = false;

  private notes: EngineNote[] = [];
  private laneFlash = new Array<number>(MAX_LANES).fill(0);
  private lanePressed = new Array<boolean>(MAX_LANES).fill(false);
  private laneFailFlash = new Array<number>(MAX_LANES).fill(0);
  private eqBars = new Array<number>(18).fill(0);
  private particles: Particle[] = [];
  private particleCursor = 0;
  private pointers = new Map<number, ActivePointer>();
  private firstActiveNoteIdx = 0;

  private score = 0;
  private combo = 0;
  private maxCombo = 0;
  private perfectPlusCount = 0;
  private perfectCount = 0;
  private greatCount = 0;
  private missCount = 0;

  private activeJudgement: {
    label: JudgementType;
    color: string;
    atSec: number;
    lane: number;
  } | null = null;

  private stageBanner: { label: string; atSec: number } | null = null;
  private lastStageIndex = -1;

  private albumImg: HTMLImageElement | null = null;
  private albumLoaded = false;

  private rafId: number | null = null;
  private lastRenderSec = 0;
  private paused = false;
  private frozenFail = false;
  private finished = false;
  private destroyed = false;
  private countdownUntilSec = 0;
  private resumeOffsetSec = 0;

  // Layout metrics recalculated on resize (cached rect prevents layout reflow on pointerdown)
  private width = 390;
  private height = 844;
  private rectLeft = 0;
  private rectTop = 0;
  private dpr = 1;
  private topY = 120;
  private hitY = 700;
  private bottomY = 844;
  private topHalfW = 70;
  private botHalfW = 190;
  private cx = 195;
  private zoneH = 68;
  private invRoadH = 1 / 580;

  private baseScrollTimeSec = 1.65;
  private scrollPhase = 0;

  // Pre-cached Canvas gradients & offscreen note sprites (zero per-frame GC allocations)
  private cachedStageIdx = -1;
  private cachedBgGrad: CanvasGradient | null = null;
  private cachedLeftGlowLow: CanvasGradient | null = null;
  private cachedLeftGlowHigh: CanvasGradient | null = null;
  private cachedRightGlow: CanvasGradient | null = null;
  private cachedRoadGrad: CanvasGradient | null = null;
  private cachedHorizonDark: CanvasGradient | null = null;
  private cachedHorizonLight: CanvasGradient | null = null;
  private cachedFailLaneGrad: CanvasGradient | null = null;
  private cachedFlashLaneGrad: CanvasGradient | null = null;
  private normalTileSprite: HTMLCanvasElement | null = null;
  private missedTileSprite: HTMLCanvasElement | null = null;
  private reusableLaneCenter = { x: 0, w: 0 };

  constructor(opts: EngineOptions) {
    this.canvas = opts.canvas;
    const context =
      opts.canvas.getContext('2d', { alpha: false, desynchronized: true } as CanvasRenderingContext2DSettings) ||
      opts.canvas.getContext('2d', { alpha: false });
    if (!context) throw new Error('Canvas 2D não disponível.');
    this.ctx = context;

    // Pre-allocate fixed particle pool (zero .push()/.splice() GC churn during gameplay)
    this.particles = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 0.4,
      size: 4,
      color: '#ffffff',
    }));

    this.song = opts.song;
    this.buffer = opts.buffer;
    this.sourceNotes = opts.notes;
    this.palette = opts.palette;
    this.speedMultiplier = Math.max(0.85, Math.min(4.0, opts.speedMultiplier));
    this.latencyOffsetSec = opts.latencyOffsetMs / 1000;
    this.hapticsEnabled = opts.hapticsEnabled;
    this.showAlbumInGauge = opts.showAlbumInGauge;
    // Slight margin on 60Hz avoids accidental frame skipping on 60.0Hz displays; 120Hz runs fully unlocked
    this.minFrameMs = opts.targetFps === '60' ? 14.5 : 0;
    this.laneCount = opts.laneCount;
    this.skin = getHighwaySkinById(opts.highwaySkinId);
    this.callbacks = opts.callbacks;

    this.recomputeScrollSpeed();
    this.notes = redistributeNotesToLanes(this.sourceNotes, this.laneCount);
    this.loadSkinAsset(this.skin);
    this.bakeTileSprites();

    if (this.showAlbumInGauge && opts.song.coverUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        this.albumLoaded = true;
      };
      img.src = opts.song.coverUrl;
      this.albumImg = img;
    }

    this.handleResize();
    this.bindEvents();
  }

  /** Pre-renders identical 3D beveled mirrored tiles with golden #FACC15 rim into offscreen canvases. */
  private bakeTileSprites(): void {
    const build = (isMissed: boolean): HTMLCanvasElement => {
      const cw = 256;
      const ch = 148;
      const padX = 8;
      const padTop = 6;
      const depth = 16;
      const tileW = cw - padX * 2;
      const tileH = ch - padTop - depth - 8;
      const r = 18;
      const left = padX;
      const top = padTop;

      const c = document.createElement('canvas');
      c.width = cw;
      c.height = ch;
      const g = c.getContext('2d')!;

      // Floor contact shadow directly beneath the tile
      g.fillStyle = 'rgba(15, 23, 42, 0.34)';
      g.beginPath();
      g.roundRect(left + 3, top + depth + 3, tileW, tileH, r);
      g.fill();

      // 3D base / thickness edge
      g.fillStyle = isMissed ? '#7F1D1D' : '#020617';
      g.beginPath();
      g.roundRect(left, top + depth, tileW, tileH, r);
      g.fill();

      // Main beveled mirrored black body
      const bodyGrad = g.createLinearGradient(left, top, left, top + tileH);
      if (isMissed) {
        bodyGrad.addColorStop(0, '#F87171');
        bodyGrad.addColorStop(0.45, '#DC2626');
        bodyGrad.addColorStop(1, '#7F1D1D');
      } else {
        bodyGrad.addColorStop(0, '#334155');
        bodyGrad.addColorStop(0.28, '#0F172A');
        bodyGrad.addColorStop(1, '#020617');
      }
      g.fillStyle = bodyGrad;
      g.beginPath();
      g.roundRect(left, top, tileW, tileH, r);
      g.fill();

      // Diagonal glassy reflection
      g.save();
      g.beginPath();
      g.roundRect(left, top, tileW, tileH, r);
      g.clip();
      const gloss = g.createLinearGradient(left, top, left + tileW * 0.7, top + tileH);
      gloss.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
      gloss.addColorStop(0.42, 'rgba(255, 255, 255, 0.06)');
      gloss.addColorStop(1, 'rgba(255, 255, 255, 0)');
      g.fillStyle = gloss;
      g.fillRect(left, top, tileW, tileH * 0.72);
      g.restore();

      // Crisp golden highlight rim for sharp readability across all 30 highway skins
      g.strokeStyle = isMissed ? '#FECACA' : '#FACC15';
      g.lineWidth = 4.2;
      g.beginPath();
      g.roundRect(left + 1, top + 1, tileW - 2, tileH - 2, r);
      g.stroke();

      return c;
    };

    this.normalTileSprite = build(false);
    this.missedTileSprite = build(true);
  }

  private recomputeScrollSpeed(): void {
    const diffFactor = DIFFICULTY_SPEED_FACTOR[this.song.difficulty];
    // Cap visual speed compression so ultra-fast victory loops stay legible & rhythmic
    this.baseScrollTimeSec = Math.max(0.36, 1.72 / (diffFactor * this.speedMultiplier));
  }

  private loadSkinAsset(skin: HighwaySkinDef): void {
    this.skinImage = null;
    this.skinImageLoaded = false;
    if (skin.kind === 'image' && skin.imageUrl) {
      const img = new Image();
      img.onload = () => {
        if (this.skin.id === skin.id) {
          this.skinImageLoaded = true;
        }
      };
      img.src = skin.imageUrl;
      this.skinImage = img;
    } else if (skin.kind === 'procedural') {
      // Pre-warm procedural texture cache off-path
      getProceduralSkinCanvas(skin.id);
    }
  }

  public setHighwaySkin(skinId: string): void {
    const next = getHighwaySkinById(skinId);
    if (next.id === this.skin.id) return;
    this.skin = next;
    this.loadSkinAsset(next);
  }

  public setLaneCount(nextCount: LaneCount): void {
    if (nextCount === this.laneCount) return;
    this.laneCount = nextCount;
    this.notes = redistributeNotesToLanes(this.sourceNotes, this.laneCount);
    this.handleResize();
    this.restart();
  }

  public restartWithSpeed(nextSpeed: number): void {
    this.speedMultiplier = Math.max(0.85, Math.min(4.0, nextSpeed));
    this.recomputeScrollSpeed();
    this.restart();
  }

  private computeStartOffsetSec(): number {
    const firstNoteTime = this.notes[0]?.time ?? 1.4;
    const delayRealSec = Math.max(0, START_DELAY_MS / 1000);
    // Negative offset ensures highway starts completely empty and first note hits PERFECT at START_DELAY_MS
    const offset = firstNoteTime - delayRealSec * this.speedMultiplier;
    return Math.min(0, offset);
  }

  public start(): void {
    this.resetState();
    realAudioEngine.startBuffer(this.buffer, this.computeStartOffsetSec(), this.speedMultiplier);
    this.startLoop();
  }

  public restart(): void {
    this.resetState();
    realAudioEngine.startBuffer(this.buffer, this.computeStartOffsetSec(), this.speedMultiplier);
    if (this.rafId === null) this.startLoop();
  }

  public pause(): void {
    if (this.paused || this.frozenFail || this.finished) return;
    this.paused = true;
    this.resumeOffsetSec = realAudioEngine.pauseHard();
    this.pointers.clear();
    this.lanePressed.fill(false);
  }

  public resumeWithCountdown(): void {
    if (!this.paused || this.frozenFail || this.finished) return;
    this.countdownUntilSec = realAudioEngine.getHardwareTimeSec() + 2.6;
    this.paused = false;
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.unbindEvents();
    realAudioEngine.stopMusic();
  }

  private resetState(): void {
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.perfectPlusCount = 0;
    this.perfectCount = 0;
    this.greatCount = 0;
    this.missCount = 0;
    this.firstActiveNoteIdx = 0;
    this.laneFlash.fill(0);
    this.laneFailFlash.fill(0);
    this.lanePressed.fill(false);
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].active = false;
    }
    this.particleCursor = 0;
    this.pointers.clear();
    this.activeJudgement = null;
    this.stageBanner = null;
    this.lastStageIndex = -1;
    this.paused = false;
    this.frozenFail = false;
    this.finished = false;
    this.countdownUntilSec = 0;
    this.resumeOffsetSec = 0;
    this.scrollPhase = 0;
    this.lastRenderSec = realAudioEngine.getHardwareTimeSec();
    for (let i = 0; i < this.notes.length; i++) {
      const n = this.notes[i];
      n.state = 'pending';
      n.holdProgress = 0;
      n.pressAnim = 0;
      n.hitAtSec = 0;
    }
  }

  private rebuildStaticGradients(): void {
    const ctx = this.ctx;
    const roadGrad = ctx.createLinearGradient(0, this.topY, 0, this.bottomY);
    roadGrad.addColorStop(0, 'rgba(241, 245, 249, 0.24)');
    roadGrad.addColorStop(0.28, 'rgba(248, 250, 252, 0.78)');
    roadGrad.addColorStop(0.85, 'rgba(255, 255, 255, 0.90)');
    roadGrad.addColorStop(1, 'rgba(226, 232, 240, 0.95)');
    this.cachedRoadGrad = roadGrad;

    const hazeH = (this.hitY - this.topY) * 0.28;
    const hd = ctx.createLinearGradient(0, this.topY, 0, this.topY + hazeH);
    hd.addColorStop(0, 'rgba(9, 16, 36, 0.58)');
    hd.addColorStop(1, 'rgba(0, 0, 0, 0)');
    this.cachedHorizonDark = hd;

    const hl = ctx.createLinearGradient(0, this.topY, 0, this.topY + hazeH);
    hl.addColorStop(0, 'rgba(248, 250, 252, 0.52)');
    hl.addColorStop(1, 'rgba(0, 0, 0, 0)');
    this.cachedHorizonLight = hl;

    const fg = ctx.createLinearGradient(0, this.topY, 0, this.bottomY);
    fg.addColorStop(0, 'rgba(239, 68, 68, 0.05)');
    fg.addColorStop(1, 'rgba(239, 68, 68, 0.58)');
    this.cachedFailLaneGrad = fg;

    const gg = ctx.createLinearGradient(0, this.topY, 0, this.bottomY);
    gg.addColorStop(0, 'rgba(74, 222, 128, 0.08)');
    gg.addColorStop(0.55, 'rgba(132, 255, 56, 0.34)');
    gg.addColorStop(1, 'rgba(74, 222, 128, 0.65)');
    this.cachedFlashLaneGrad = gg;

    this.cachedStageIdx = -1;
  }

  private ensureStageGradients(stageIdx: number): void {
    if (this.cachedStageIdx === stageIdx && this.cachedBgGrad) return;
    this.cachedStageIdx = stageIdx;
    const stageName = STAGE_SEQUENCE[stageIdx];
    const stageColors = this.palette.stageColors[stageName];
    const ctx = this.ctx;

    const bgGrad = ctx.createLinearGradient(0, 0, this.width, this.height);
    bgGrad.addColorStop(0, stageColors.bgLeft);
    bgGrad.addColorStop(0.5, '#0c1b44');
    bgGrad.addColorStop(1, stageColors.bgRight);
    this.cachedBgGrad = bgGrad;

    const lgLow = ctx.createRadialGradient(0, this.height * 0.42, 10, 0, this.height * 0.42, this.width * 0.65);
    lgLow.addColorStop(0, stageColors.glow + '3d');
    lgLow.addColorStop(1, 'transparent');
    this.cachedLeftGlowLow = lgLow;

    const lgHigh = ctx.createRadialGradient(0, this.height * 0.42, 10, 0, this.height * 0.42, this.width * 0.65);
    lgHigh.addColorStop(0, stageColors.glow + '66');
    lgHigh.addColorStop(1, 'transparent');
    this.cachedLeftGlowHigh = lgHigh;

    const rg = ctx.createRadialGradient(this.width, this.height * 0.42, 10, this.width, this.height * 0.42, this.width * 0.65);
    rg.addColorStop(0, stageColors.bgRight + '66');
    rg.addColorStop(1, 'transparent');
    this.cachedRightGlow = rg;
  }

  private handleResize = (): void => {
    const rect = this.canvas.getBoundingClientRect();
    this.rectLeft = rect.left;
    this.rectTop = rect.top;
    this.width = Math.max(280, rect.width || window.innerWidth);
    this.height = Math.max(320, rect.height || window.innerHeight);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);

    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    const isLandscape = this.width > this.height * 1.1;
    this.cx = this.width * 0.5;
    this.topY = isLandscape ? this.height * 0.16 : this.height * 0.145;
    this.hitY = isLandscape ? this.height * 0.80 : this.height * 0.805;
    this.bottomY = this.height;
    this.invRoadH = 1 / Math.max(1, this.hitY - this.topY);

    // Slight width expansion on 4/5/6 lanes so mobile thumbs stay comfortable
    const extraRatio = this.laneCount === 3 ? 0 : (this.laneCount - 3) * 0.015;
    const highwayBotMax = isLandscape
      ? Math.min(this.width * (0.62 + extraRatio * 2.2), 540 + (this.laneCount - 3) * 40)
      : Math.min(this.width * Math.min(0.99, 0.96 + extraRatio), 520 + (this.laneCount - 3) * 20);
    this.botHalfW = highwayBotMax * 0.5;
    this.topHalfW = this.botHalfW * (isLandscape ? 0.34 : 0.38);
    // Proportioned PERFECT bar height so 1.4x equals ~2.2x taller Beatstar-style notes
    this.zoneH = Math.max(34, Math.min(78, (this.bottomY - this.topY) * 0.10));

    this.rebuildStaticGradients();
  };

  private handleTouchStart = (e: TouchEvent): void => {
    // Immediately unlock iOS/Android audio thread and cancel scroll/zoom gesture delay in play area
    realAudioEngine.unlockAudio();
    if (e.touches.length > 0 && e.touches[0].clientY - this.rectTop >= this.height * 0.5) {
      e.preventDefault();
    }
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.canvas.addEventListener('touchstart', this.handleTouchStart, { passive: false });
    this.canvas.addEventListener('pointerdown', this.handlePointerDown, { passive: false });
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.canvas.removeEventListener('touchstart', this.handleTouchStart);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
  }

  private getCurrentSongTime(): number {
    return realAudioEngine.getSongTimeSec() - this.latencyOffsetSec;
  }

  private xToLane(clientX: number): number {
    const x = clientX - this.rectLeft;
    const leftEdge = this.cx - this.botHalfW;
    const rel = (x - leftEdge) / (this.botHalfW * 2);
    const raw = Math.floor(rel * this.laneCount);
    return Math.max(0, Math.min(this.laneCount - 1, raw));
  }

  private handlePointerDown = (e: PointerEvent): void => {
    realAudioEngine.unlockAudio();
    if (this.paused || this.frozenFail || this.finished || this.countdownUntilSec > 0) return;
    const y = e.clientY - this.rectTop;
    // Ignore taps in the upper half so only lower-half column taps trigger notes
    if (y < this.height * 0.5) return;

    e.preventDefault();
    const lane = this.xToLane(e.clientX);
    this.lanePressed[lane] = true;
    const t = this.getCurrentSongTime();

    const ptr: ActivePointer = {
      lane,
      startX: e.clientX,
      startY: e.clientY,
      startTime: t,
      holdNoteId: null,
      swipeNoteId: null,
      swiped: false,
    };
    this.pointers.set(e.pointerId, ptr);

    this.processLanePress(lane, t, ptr);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    const ptr = this.pointers.get(e.pointerId);
    if (!ptr || ptr.swiped || this.paused || this.frozenFail || this.finished) return;
    if (ptr.swipeNoteId === null) return;

    const dx = e.clientX - ptr.startX;
    const dy = e.clientY - ptr.startY;
    if (dx * dx + dy * dy < SWIPE_THRESHOLD_PX * SWIPE_THRESHOLD_PX) return;

    const dir: SwipeDir =
      Math.abs(dx) > Math.abs(dy)
        ? dx > 0
          ? 'right'
          : 'left'
        : dy > 0
          ? 'down'
          : 'up';

    let note: EngineNote | undefined;
    for (let i = this.firstActiveNoteIdx; i < this.notes.length; i++) {
      if (this.notes[i].id === ptr.swipeNoteId) {
        note = this.notes[i];
        break;
      }
    }
    if (!note || note.state !== 'pending') return;
    ptr.swiped = true;

    if (note.swipeDir === dir) {
      this.registerHit(note, this.getCurrentSongTime());
    } else {
      this.triggerFail(note.lane, note);
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    const ptr = this.pointers.get(e.pointerId);
    if (!ptr) return;
    this.pointers.delete(e.pointerId);
    let stillPressed = false;
    for (const p of this.pointers.values()) {
      if (p.lane === ptr.lane) {
        stillPressed = true;
        break;
      }
    }
    this.lanePressed[ptr.lane] = stillPressed;

    if (ptr.holdNoteId !== null && !this.paused && !this.frozenFail && !this.finished) {
      for (let i = this.firstActiveNoteIdx; i < this.notes.length; i++) {
        const note = this.notes[i];
        if (note.id === ptr.holdNoteId) {
          if (note.state === 'holding') {
            const dur = note.duration ?? 0.4;
            if (note.holdProgress >= 0.65 || this.getCurrentSongTime() >= note.time + dur - 0.22) {
              note.state = 'hit';
              note.holdProgress = 1;
              this.score += this.pointsPerNote() * 0.25;
            }
          }
          break;
        }
      }
    }
  };

  private keyToLane(key: string): number | null {
    const k = key.toLowerCase();
    if (this.laneCount === 3) {
      if (k === 'a' || k === 'arrowleft') return 0;
      if (k === 's' || k === 'arrowdown' || k === ' ') return 1;
      if (k === 'd' || k === 'arrowright') return 2;
      return null;
    }
    if (this.laneCount === 4) {
      if (k === 'a' || k === 'd') return 0;
      if (k === 's' || k === 'f') return 1;
      if (k === 'k' || k === 'j') return 2;
      if (k === 'l') return 3;
      return null;
    }
    if (this.laneCount === 5) {
      if (k === 'a') return 0;
      if (k === 's') return 1;
      if (k === 'd' || k === ' ') return 2;
      if (k === 'k') return 3;
      if (k === 'l') return 4;
      return null;
    }
    // 6 lanes
    if (k === 'a') return 0;
    if (k === 's') return 1;
    if (k === 'd') return 2;
    if (k === 'j') return 3;
    if (k === 'k') return 4;
    if (k === 'l') return 5;
    return null;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat || this.paused || this.frozenFail || this.finished || this.countdownUntilSec > 0) return;
    const lane = this.keyToLane(e.key);
    if (lane === null) return;
    e.preventDefault();
    this.lanePressed[lane] = true;
    const t = this.getCurrentSongTime();

    const target = this.findCandidateNote(lane, t);
    if (target && target.type === 'swipe') {
      this.registerHit(target, t);
      return;
    }
    this.processLanePress(lane, t, null);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const lane = this.keyToLane(e.key);
    if (lane !== null) this.lanePressed[lane] = false;
  };

  private noteCenterY(note: EngineNote, t: number): number {
    const headP = 1 - (note.time - t) / this.baseScrollTimeSec;
    return this.progressToY(headP);
  }

  private findCandidateNote(lane: number, t: number): EngineNote | null {
    const maxVertDist = this.zoneH * VERT_GREAT_FACTOR;
    let bestNote: EngineNote | null = null;
    let bestDist = Infinity;

    for (let i = this.firstActiveNoteIdx; i < this.notes.length; i++) {
      const n = this.notes[i];
      if (n.lane !== lane || n.state !== 'pending') continue;
      const dt = Math.abs(n.time - t);
      if (n.time - t > WIN_GREAT + 0.18) break;

      const dy = Math.abs(this.noteCenterY(n, t) - this.hitY);
      if ((dy <= maxVertDist || dt <= WIN_GREAT) && dy < bestDist) {
        bestDist = dy;
        bestNote = n;
      }
    }
    return bestNote;
  }

  private processLanePress(lane: number, t: number, ptr: ActivePointer | null): void {
    const note = this.findCandidateNote(lane, t);
    if (!note) {
      let nearOther = false;
      for (let i = this.firstActiveNoteIdx; i < this.notes.length; i++) {
        const n = this.notes[i];
        if (n.state !== 'pending' || n.lane === lane) continue;
        if (n.time - t > 0.28) break;
        if (
          Math.abs(n.time - t) <= 0.14 ||
          Math.abs(this.noteCenterY(n, t) - this.hitY) <= this.zoneH * 0.9
        ) {
          nearOther = true;
          break;
        }
      }
      if (nearOther) {
        this.triggerFail(lane, null);
      }
      return;
    }

    if (note.type === 'swipe' && ptr) {
      ptr.swipeNoteId = note.id;
      return;
    }

    this.registerHit(note, t);
    if (note.type === 'hold' && ptr) {
      ptr.holdNoteId = note.id;
    }
  }

  private pointsPerNote(): number {
    const max = DIFFICULTY_MAX_SCORE[this.song.difficulty];
    return max / Math.max(1, this.notes.length);
  }

  private getMultiplier(): number {
    if (this.combo >= 30) return 5;
    if (this.combo >= 20) return 4;
    if (this.combo >= 10) return 3;
    if (this.combo >= 4) return 2;
    return 1;
  }

  private registerHit(note: EngineNote, t: number): void {
    const diffSec = Math.abs(t - note.time);
    const dy = Math.abs(this.noteCenterY(note, t) - this.hitY);

    let judgement: JudgementType = 'GREAT';
    let color = '#38BDF8';
    let factor = 0.6;

    if (dy <= this.zoneH * VERT_PERFECT_PLUS_FACTOR || diffSec <= WIN_PERFECT_PLUS) {
      judgement = 'PERFECT+';
      color = '#84FF38';
      factor = 1.0;
      this.perfectPlusCount++;
      triggerHapticPulse('perfect_plus', this.hapticsEnabled);
    } else if (dy <= this.zoneH * VERT_PERFECT_FACTOR || diffSec <= WIN_PERFECT) {
      judgement = 'PERFECT';
      color = '#FACC15';
      factor = 0.85;
      this.perfectCount++;
      triggerHapticPulse('perfect', this.hapticsEnabled);
    } else {
      this.greatCount++;
      triggerHapticPulse('great', this.hapticsEnabled);
    }

    note.state = note.type === 'hold' ? 'holding' : 'hit';
    note.pressAnim = 1;
    note.hitAtSec = this.getCurrentSongTime();

    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.score = Math.min(
      DIFFICULTY_MAX_SCORE[this.song.difficulty],
      this.score + this.pointsPerNote() * factor
    );

    this.laneFlash[note.lane] = 1.0;
    this.activeJudgement = {
      label: judgement,
      color,
      atSec: realAudioEngine.getHardwareTimeSec(),
      lane: note.lane,
    };
    this.spawnBurst(note.lane, color);
  }

  private triggerFail(lane: number, note: EngineNote | null): void {
    if (this.frozenFail || this.finished) return;
    this.frozenFail = true;
    const failedAt = realAudioEngine.pauseHard();
    this.missCount++;
    if (note) note.state = 'missed';
    this.laneFailFlash[lane] = 1;
    const nowSec = realAudioEngine.getHardwareTimeSec();
    this.activeJudgement = { label: 'MISS', color: '#F87171', atSec: nowSec, lane };
    realAudioEngine.playMissSfx();
    triggerHapticPulse('miss', this.hapticsEnabled);
    this.renderFrame(nowSec);
    this.callbacks.onFail(this.buildResult(false, failedAt));
  }

  private spawnBurst(lane: number, color: string): void {
    const p = this.laneCenterAt(this.hitY, lane);
    const px = p.x;
    const py = this.hitY;
    for (let i = 0; i < 16; i++) {
      const slot = this.particles[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % PARTICLE_POOL_SIZE;
      const ang = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.4;
      const spd = 95 + Math.random() * 210;
      slot.active = true;
      slot.x = px;
      slot.y = py;
      slot.vx = Math.cos(ang) * spd;
      slot.vy = Math.sin(ang) * spd - 65;
      slot.life = 0;
      slot.maxLife = 0.34 + Math.random() * 0.22;
      slot.size = 3 + Math.random() * 4.5;
      slot.color = color;
    }
  }

  private buildResult(cleared: boolean, failedAtSec?: number): GameplayResult {
    const roundedScore = Math.round(this.score);
    const total = Math.max(1, this.notes.length);
    const weighted =
      this.perfectPlusCount * 1 + this.perfectCount * 0.8 + this.greatCount * 0.55;
    const accuracy = Math.min(100, Math.round((weighted / total) * 1000) / 10);
    const { stars, medal } = computeStarsAndMedal(roundedScore, this.song.difficulty, cleared);

    const diffBonus =
      this.song.difficulty === 'Extreme' ? 1.5 : this.song.difficulty === 'Hard' ? 1.25 : 1;
    const erEarned = cleared ? Math.round((140 + stars * 35) * diffBonus) : Math.round(stars * 18);
    const passXpEarned = cleared ? Math.round(135 * diffBonus) : 35;
    const accountXpEarned = cleared ? Math.round(110 * diffBonus) : 25;
    const journeyXpEarned = cleared ? Math.round(95 * diffBonus) : 20;

    return {
      songId: this.song.id,
      score: roundedScore,
      accuracy,
      maxCombo: this.maxCombo,
      perfectPlusCount: this.perfectPlusCount,
      perfectCount: this.perfectCount,
      greatCount: this.greatCount,
      missCount: this.missCount,
      stars,
      medal,
      cleared,
      failedAtSec,
      speedMultiplier: this.speedMultiplier,
      erEarned,
      passXpEarned,
      accountXpEarned,
      journeyXpEarned,
    };
  }

  private startLoop(): void {
    this.lastRenderSec = realAudioEngine.getHardwareTimeSec();
    const tick = () => {
      if (this.destroyed) return;
      this.rafId = requestAnimationFrame(tick);

      const nowSec = realAudioEngine.getHardwareTimeSec();
      const elapsedMs = (nowSec - this.lastRenderSec) * 1000;
      if (this.minFrameMs > 0 && elapsedMs < this.minFrameMs) return;

      const dt = Math.max(0, Math.min(0.05, nowSec - this.lastRenderSec));
      this.lastRenderSec = nowSec;

      if (this.countdownUntilSec > 0 && nowSec >= this.countdownUntilSec) {
        this.countdownUntilSec = 0;
        realAudioEngine.resumeFrom(this.resumeOffsetSec);
      }

      if (!this.paused && !this.frozenFail && !this.finished && this.countdownUntilSec === 0) {
        this.update(dt, nowSec);
      }
      this.renderFrame(nowSec);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number, nowSec: number): void {
    const t = this.getCurrentSongTime();

    // Derive scrollPhase directly from hardware audio clock — mathematically zero drift on 60/90/120Hz
    this.scrollPhase = ((t / this.baseScrollTimeSec) % 1 + 1) % 1;

    // Update flashes & pooled particles (zero GC allocations)
    for (let i = 0; i < this.laneCount; i++) {
      const fl = this.laneFlash[i] - dt * 3.4;
      this.laneFlash[i] = fl > 0 ? fl : 0;
      const ff = this.laneFailFlash[i] - dt * 2.5;
      this.laneFailFlash[i] = ff > 0 ? ff : 0;
    }
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        pt.active = false;
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 260 * dt;
      }
    }

    // Equalizer real audio sampling
    realAudioEngine.sampleEqualizer(this.eqBars);

    // Stage transition banner (only once audio starts)
    const progress = Math.max(0, t / Math.max(1, this.buffer.duration));
    const stageIdx = progress < 0.25 ? 0 : progress < 0.52 ? 1 : progress < 0.78 ? 2 : 3;
    if (stageIdx !== this.lastStageIndex && t >= 0.5) {
      this.lastStageIndex = stageIdx;
      this.stageBanner = { label: STAGE_SEQUENCE[stageIdx], atSec: nowSec };
    }

    // Monotonic active note pruning + lifecycle (skips cleared notes in O(1))
    const len = this.notes.length;
    while (this.firstActiveNoteIdx < len) {
      const head = this.notes[this.firstActiveNoteIdx];
      const tailTime = head.time + (head.duration ?? 0);
      if (head.state === 'hit' && t > tailTime + 0.3) {
        this.firstActiveNoteIdx++;
      } else {
        break;
      }
    }

    for (let i = this.firstActiveNoteIdx; i < len; i++) {
      const n = this.notes[i];
      // Early exit for future notes beyond active gameplay window
      if (n.time - t > this.baseScrollTimeSec * 1.4 && n.pressAnim === 0) break;

      if (n.pressAnim > 0) n.pressAnim = Math.max(0, n.pressAnim - dt * 5.2);

      if (n.state === 'pending' && t - n.time > MISS_PASS_SEC) {
        this.triggerFail(n.lane, n);
        return;
      }

      if (n.state === 'holding') {
        const dur = n.duration ?? 0.4;
        n.holdProgress = Math.max(0, Math.min(1, (t - n.time) / dur));
        this.laneFlash[n.lane] = Math.max(this.laneFlash[n.lane], 0.52);
        if (t >= n.time + dur) {
          n.state = 'hit';
          n.holdProgress = 1;
          this.score = Math.min(
            DIFFICULTY_MAX_SCORE[this.song.difficulty],
            this.score + this.pointsPerNote() * 0.25
          );
          this.spawnBurst(n.lane, '#84FF38');
        }
      }
    }

    // Song completion check
    if (t >= this.buffer.duration - 0.15) {
      this.finished = true;
      realAudioEngine.stopMusic();
      realAudioEngine.playClearSfx();
      this.callbacks.onClear(this.buildResult(true));
    }
  }

  /** Curved highway perspective mapping: 0 = top horizon, 1 = hit zone, >1 = past hit zone */
  private progressToY(p: number): number {
    if (p < 0) {
      // Linearly extend above the visible top edge so notes slide in smoothly
      return this.topY + p * (this.hitY - this.topY) * 0.85;
    }
    const curved = Math.pow(p, 1.68);
    return this.topY + curved * (this.hitY - this.topY);
  }

  private halfWidthAtY(y: number): number {
    const u = Math.max(0, (y - this.topY) * this.invRoadH);
    return this.topHalfW + (this.botHalfW - this.topHalfW) * u;
  }

  private laneCenterAt(y: number, lane: number): { x: number; w: number } {
    const hw = this.halfWidthAtY(y);
    const laneW = (hw * 2) / this.laneCount;
    this.reusableLaneCenter.x = this.cx - hw + laneW * (lane + 0.5);
    this.reusableLaneCenter.w = laneW;
    return this.reusableLaneCenter;
  }

  private traceHighwayPath(ctx: CanvasRenderingContext2D, botHw: number): void {
    ctx.beginPath();
    ctx.moveTo(this.cx - this.topHalfW, this.topY);
    ctx.quadraticCurveTo(this.cx, this.topY - 12, this.cx + this.topHalfW, this.topY);
    ctx.lineTo(this.cx + botHw, this.bottomY);
    ctx.lineTo(this.cx - botHw, this.bottomY);
    ctx.closePath();
  }

  private drawScrollingTexture(
    ctx: CanvasRenderingContext2D,
    source: CanvasImageSource,
    srcW: number,
    srcH: number,
    energy: number
  ): void {
    const maxP = 1.24;
    for (let i = 0; i < SCROLL_STRIPS; i++) {
      const p0 = (i / SCROLL_STRIPS) * maxP;
      const p1 = ((i + 1) / SCROLL_STRIPS) * maxP;
      const y0 = this.progressToY(p0);
      const y1 = this.progressToY(p1) + 0.9; // tiny overlap prevents hairline seams
      const hw = this.halfWidthAtY((y0 + y1) * 0.5);

      // Map vertical texture coordinates continuously downward with scrollPhase
      const v0 = ((p0 - this.scrollPhase) % 1 + 1) % 1;
      const v1 = ((p1 - this.scrollPhase) % 1 + 1) % 1;
      const sy = v0 * srcH;
      const sh = Math.max(1, ((v1 >= v0 ? v1 - v0 : 1 - v0 + v1) * srcH));

      if (sy + sh <= srcH) {
        ctx.drawImage(source, 0, sy, srcW, sh, this.cx - hw, y0, hw * 2, y1 - y0);
      } else {
        const part1H = srcH - sy;
        const frac1 = part1H / sh;
        ctx.drawImage(source, 0, sy, srcW, part1H, this.cx - hw, y0, hw * 2, (y1 - y0) * frac1);
        ctx.drawImage(
          source,
          0,
          0,
          srcW,
          Math.max(1, sh - part1H),
          this.cx - hw,
          y0 + (y1 - y0) * frac1,
          hw * 2,
          (y1 - y0) * (1 - frac1)
        );
      }
    }

    // Subtle LED pulse on skin 25
    if (this.skin.id === 'skin-25-led' && energy > 0.12) {
      ctx.fillStyle = `rgba(56, 189, 248, ${Math.min(0.22, energy * 0.3)})`;
      ctx.fillRect(this.cx - this.botHalfW, this.topY, this.botHalfW * 2, this.bottomY - this.topY);
    }

    // Slight atmospheric haze at the top horizon matching the original curved depth feel
    const horizonShade = this.skin.isDark ? this.cachedHorizonDark : this.cachedHorizonLight;
    if (horizonShade) {
      ctx.fillStyle = horizonShade;
      ctx.fillRect(this.cx - this.botHalfW, this.topY - 14, this.botHalfW * 2, (this.hitY - this.topY) * 0.32);
    }
  }

  private renderFrame(nowSec: number): void {
    const ctx = this.ctx;
    const t = this.getCurrentSongTime();
    const progress = Math.max(0, Math.min(1, t / Math.max(1, this.buffer.duration)));
    const stageIdx = progress < 0.25 ? 0 : progress < 0.52 ? 1 : progress < 0.78 ? 2 : 3;
    const stageName = STAGE_SEQUENCE[stageIdx];
    const stageColors = this.palette.stageColors[stageName];

    this.ensureStageGradients(stageIdx);

    // 1. Vibrant Stage Backdrop (PRESERVED EXACTLY, zero per-frame gradient allocation)
    ctx.fillStyle = this.cachedBgGrad!;
    ctx.fillRect(0, 0, this.width, this.height);

    let energySum = 0;
    const eqLen = this.eqBars.length;
    for (let i = 0; i < eqLen; i++) energySum += this.eqBars[i];
    const energy = energySum / eqLen;

    ctx.fillStyle = energy > 0.35 ? this.cachedLeftGlowHigh! : this.cachedLeftGlowLow!;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.fillStyle = this.cachedRightGlow!;
    ctx.fillRect(0, 0, this.width, this.height);

    // 2. Curved 3D Highway Surface with Selected Scrolling Skin (clipped to exact highway silhouette)
    const botHw = this.halfWidthAtY(this.bottomY);
    ctx.save();
    this.traceHighwayPath(ctx, botHw);
    ctx.clip();

    if (this.skin.kind === 'image' && this.skinImage && this.skinImageLoaded) {
      this.drawScrollingTexture(
        ctx,
        this.skinImage,
        this.skinImage.naturalWidth || 256,
        this.skinImage.naturalHeight || 512,
        energy
      );
    } else if (this.skin.kind === 'procedural') {
      const tex = getProceduralSkinCanvas(this.skin.id);
      if (tex) {
        this.drawScrollingTexture(ctx, tex, tex.width, tex.height, energy);
      } else {
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(this.cx - botHw, this.topY - 14, botHw * 2, this.bottomY - this.topY + 14);
      }
    } else {
      // 06. Branco Clássico E-RO (original highway surface, cached gradient)
      ctx.fillStyle = this.cachedRoadGrad!;
      ctx.fillRect(this.cx - botHw, this.topY - 14, botHw * 2, this.bottomY - this.topY + 14);
    }

    // Subtle visibility tint on dark skins so dividers and golden-bordered notes pop crisply
    if (this.skin.isDark) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
      ctx.fillRect(this.cx - botHw, this.topY - 14, botHw * 2, this.bottomY - this.topY + 14);
    }

    // Clean lane glow on hit (instant green vertical beam) or fail (crimson), zero per-frame gradients
    for (let lane = 0; lane < this.laneCount; lane++) {
      const flash = this.laneFlash[lane];
      const fail = this.laneFailFlash[lane];
      if (flash <= 0.01 && fail <= 0.01 && !this.lanePressed[lane]) continue;

      const tLeft = this.cx - this.topHalfW + ((this.topHalfW * 2) / this.laneCount) * lane;
      const tRight = tLeft + (this.topHalfW * 2) / this.laneCount;
      const bLeft = this.cx - botHw + ((botHw * 2) / this.laneCount) * lane;
      const bRight = bLeft + (botHw * 2) / this.laneCount;

      ctx.beginPath();
      ctx.moveTo(tLeft, this.topY);
      ctx.lineTo(tRight, this.topY);
      ctx.lineTo(bRight, this.bottomY);
      ctx.lineTo(bLeft, this.bottomY);
      ctx.closePath();

      if (fail > 0.01 && this.cachedFailLaneGrad) {
        ctx.globalAlpha = fail;
        ctx.fillStyle = this.cachedFailLaneGrad;
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (flash > 0.01 && this.cachedFlashLaneGrad) {
        ctx.globalAlpha = flash;
        ctx.fillStyle = this.cachedFlashLaneGrad;
        ctx.fill();
        ctx.globalAlpha = 1;
      } else if (this.lanePressed[lane]) {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.fill();
      }
    }

    // Dynamic vertical lane dividers (laneCount - 1)
    ctx.strokeStyle = this.skin.isDark ? 'rgba(255, 255, 255, 0.30)' : 'rgba(100, 116, 139, 0.34)';
    ctx.lineWidth = 1.6;
    for (let i = 1; i < this.laneCount; i++) {
      const frac = i / this.laneCount;
      const tx = this.cx - this.topHalfW + this.topHalfW * 2 * frac;
      const bx = this.cx - botHw + botHw * 2 * frac;
      ctx.beginPath();
      ctx.moveTo(tx, this.topY);
      ctx.lineTo(bx, this.bottomY);
      ctx.stroke();
    }

    // 3. PERFECT Hit Zone Bar spanning entire bottom width (PRESERVED EXACTLY)
    const hitHw = this.halfWidthAtY(this.hitY);
    const zoneH = this.zoneH;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
    ctx.fillRect(this.cx - hitHw, this.hitY - zoneH * 0.5, hitHw * 2, zoneH);
    ctx.strokeStyle = stageColors.glow;
    ctx.lineWidth = 2.6;
    ctx.strokeRect(this.cx - hitHw, this.hitY - zoneH * 0.5, hitHw * 2, zoneH);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.36)';
    ctx.font = `800 ${Math.max(12, Math.round(zoneH * 0.32))}px "Outfit", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PERFECT', this.cx, this.hitY);

    // 4. Render Hold Rails first then 3D Beveled Tiles INSIDE highway clip (O(visible) with monotonic cursor)
    const leadSec = this.baseScrollTimeSec;
    const noteBorderColor = '#FACC15';
    const noteLen = this.notes.length;

    for (let i = this.firstActiveNoteIdx; i < noteLen; i++) {
      const n = this.notes[i];
      if (n.state === 'hit') continue;

      const timeToHead = n.time - t;
      const headP = 1 - timeToHead / leadSec;
      if (headP < -0.18) break; // sorted by time: all subsequent notes are even further above top edge

      const tailTime = n.time + (n.duration ?? 0);
      const tailP = 1 - (tailTime - t) / leadSec;
      if (tailP > 1.32) continue;

      if (n.type === 'hold' && n.duration) {
        this.drawHoldRail(ctx, n, Math.max(-0.15, tailP), Math.min(1.06, headP), noteBorderColor);
      }
      if (n.state === 'pending' || n.state === 'missed') {
        this.draw3DTile(ctx, n, headP);
      }
    }

    ctx.restore(); // end highway clip

    // Outer metallic rails (unclipped so edges remain crisp)
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.cx - this.topHalfW, this.topY);
    ctx.lineTo(this.cx - botHw, this.bottomY);
    ctx.moveTo(this.cx + this.topHalfW, this.topY);
    ctx.lineTo(this.cx + botHw, this.bottomY);
    ctx.stroke();

    // 5. LAYER ABOVE TILES: Pooled Particle Bursts (PRESERVED EXACTLY, zero save/restore spam)
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      const a = 1 - pt.life / pt.maxLife;
      if (a <= 0) continue;
      ctx.globalAlpha = a;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 6. LAYER ABOVE TILES: Top Circular Gauge + Equalizer Bars + Score (PRESERVED EXACTLY)
    this.drawTopHud(ctx, stageColors.glow, progress);

    // 7. LAYER ABOVE TILES: Stage transition pill (audio-clock synced)
    if (this.stageBanner && nowSec - this.stageBanner.atSec < 1.3) {
      const age = (nowSec - this.stageBanner.atSec) / 1.3;
      const alpha = age < 0.2 ? age / 0.2 : Math.max(0, 1 - (age - 0.2) / 0.8);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 18px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = stageColors.glow;
      ctx.shadowBlur = 16;
      ctx.fillText(this.stageBanner.label, this.cx, this.topY + 42);
      ctx.restore();
    }

    // 8. LAYER ABOVE TILES: Single Non-Stacking Judgement Text + Combo Multiplier (audio-clock synced)
    if (this.activeJudgement && nowSec - this.activeJudgement.atSec < 0.62) {
      const age = (nowSec - this.activeJudgement.atSec) / 0.62;
      const scale = age < 0.14 ? 0.85 + (age / 0.14) * 0.28 : 1.13 - (age - 0.14) * 0.18;
      const alpha = age < 0.65 ? 1 : Math.max(0, 1 - (age - 0.65) / 0.35);
      const yPos = this.hitY - (this.bottomY - this.topY) * 0.22 - age * 14;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(this.cx, yPos);
      ctx.scale(scale, scale);
      ctx.font = '900 30px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(7, 16, 40, 0.82)';
      ctx.strokeText(this.activeJudgement.label, 0, 0);
      ctx.fillStyle = this.activeJudgement.color;
      ctx.fillText(this.activeJudgement.label, 0, 0);

      if (this.combo >= 2 && this.activeJudgement.label !== 'MISS') {
        ctx.font = '800 15px "JetBrains Mono", monospace';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(`${this.combo}x COMBO`, 0, 26);
      }
      ctx.restore();
    }

    // 9. Countdown overlay (3-2-1 on resume, audio-clock synced)
    if (this.countdownUntilSec > 0) {
      const rem = Math.ceil((this.countdownUntilSec - nowSec) / 0.86);
      ctx.fillStyle = 'rgba(4, 12, 36, 0.45)';
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.font = '900 72px "Outfit", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(String(Math.max(1, rem)), this.cx, this.height * 0.48);
    }
  }

  private drawHoldRail(
    ctx: CanvasRenderingContext2D,
    n: EngineNote,
    tailP: number,
    headP: number,
    accentColor: string
  ): void {
    if (headP <= tailP) return;
    const yTail = this.progressToY(tailP);
    const yHead = this.progressToY(n.state === 'holding' ? 1 : headP);
    if (yHead <= yTail + 4) return;

    const cTail = this.laneCenterAt(yTail, n.lane);
    const cHead = this.laneCenterAt(yHead, n.lane);
    const wTail = cTail.w * 0.36;
    const wHead = cHead.w * 0.36;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cTail.x - wTail * 0.5, yTail);
    ctx.lineTo(cTail.x + wTail * 0.5, yTail);
    ctx.lineTo(cHead.x + wHead * 0.5, yHead);
    ctx.lineTo(cHead.x - wHead * 0.5, yHead);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, yTail, 0, yHead);
    if (n.state === 'holding') {
      grad.addColorStop(0, '#4ADE80');
      grad.addColorStop(1, '#ffffff');
    } else if (n.state === 'missed') {
      grad.addColorStop(0, '#EF4444');
      grad.addColorStop(1, '#991B1B');
    } else {
      grad.addColorStop(0, accentColor);
      grad.addColorStop(1, '#0F172A');
    }
    ctx.fillStyle = grad;
    ctx.globalAlpha = n.state === 'holding' ? 0.96 : 0.88;
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cTail.x, yTail);
    ctx.lineTo(cHead.x, yHead);
    ctx.stroke();

    if (n.state === 'holding') {
      ctx.fillStyle = '#84FF38';
      ctx.shadowColor = '#84FF38';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(cHead.x, this.hitY, Math.max(8, wHead * 0.58), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private draw3DTile(
    ctx: CanvasRenderingContext2D,
    n: EngineNote,
    p: number
  ): void {
    const y = this.progressToY(p);
    const { x, w } = this.laneCenterAt(y, n.lane);
    const tileW = w * NOTE_WIDTH_RATIO;
    const scale = 0.28 + 0.72 * Math.min(1.12, Math.max(0, p));
    const targetHitH = this.zoneH * NOTE_HEIGHT_TO_ZONE_RATIO;
    const tileH = Math.max(12, targetHitH * scale);
    const depth = Math.max(5, Math.round(14 * scale));
    const pressOffset = n.pressAnim * depth * 0.7;

    const sprite = n.state === 'missed' ? this.missedTileSprite : this.normalTileSprite;
    if (sprite) {
      // Exact pixel-identical blit matching baked geometry (padX=8, padTop=6, body=240x118 inside 256x148)
      const sx = tileW / 240;
      const sy = tileH / 118;
      const drawW = 256 * sx;
      const drawH = 148 * sy;
      const left = x - drawW * 0.5;
      const top = y - tileH * 0.5 - 6 * sy + pressOffset;
      ctx.drawImage(sprite, left, top, drawW, drawH);

      if (n.type === 'swipe' && n.swipeDir) {
        this.drawSwipeArrow(ctx, x, y + pressOffset, Math.min(tileW, tileH) * 0.34, n.swipeDir);
      }
      return;
    }

    const left = x - tileW * 0.5;
    const top = y - tileH * 0.5 + pressOffset;
    const r = Math.max(5, Math.min(20, 14 * scale));
    ctx.fillStyle = n.state === 'missed' ? '#DC2626' : '#0F172A';
    ctx.strokeStyle = n.state === 'missed' ? '#FECACA' : '#FACC15';
    ctx.lineWidth = Math.max(1.8, 2.8 * scale);
    ctx.beginPath();
    ctx.roundRect(left, top, tileW, tileH, r);
    ctx.fill();
    ctx.stroke();

    if (n.type === 'swipe' && n.swipeDir) {
      this.drawSwipeArrow(ctx, x, top + tileH * 0.5, Math.min(tileW, tileH) * 0.34, n.swipeDir);
    }
  }

  private drawSwipeArrow(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    size: number,
    dir: SwipeDir
  ): void {
    ctx.save();
    ctx.translate(cx, cy);
    const angle = dir === 'up' ? 0 : dir === 'right' ? Math.PI / 2 : dir === 'down' ? Math.PI : -Math.PI / 2;
    ctx.rotate(angle);
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = Math.max(2.5, size * 0.3);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, size * 0.72);
    ctx.lineTo(0, -size * 0.55);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-size * 0.62, -size * 0.05);
    ctx.lineTo(0, -size * 0.72);
    ctx.lineTo(size * 0.62, -size * 0.05);
    ctx.stroke();
    ctx.restore();
  }

  private drawTopHud(ctx: CanvasRenderingContext2D, glowColor: string, progress: number): void {
    const hudY = Math.max(46, this.topY * 0.48);
    const radius = Math.min(28, Math.max(20, this.height * 0.032));

    const barCount = 8;
    const barW = 4;
    const gap = 4;
    for (let i = 0; i < barCount; i++) {
      const val = this.eqBars[i] ?? 0;
      const h = 4 + val * 26;
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : glowColor;
      ctx.globalAlpha = 0.85;
      const lx = this.cx - radius - 14 - i * (barW + gap);
      ctx.fillRect(lx, hudY - h * 0.5, barW, h);
      const rx = this.cx + radius + 10 + i * (barW + gap);
      ctx.fillRect(rx, hudY - h * 0.5, barW, h);
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.beginPath();
    ctx.arc(this.cx, hudY, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#09183e';
    ctx.fill();

    if (this.showAlbumInGauge && this.albumImg && this.albumLoaded) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(this.cx, hudY, radius - 3, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(this.albumImg, this.cx - radius, hudY - radius, radius * 2, radius * 2);
      ctx.restore();
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 13px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${this.getMultiplier()}x`, this.cx, hudY);
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(this.cx, hudY, radius + 2, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#84FF38';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(this.cx, hudY, radius + 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.font = '900 19px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(Math.round(this.score).toLocaleString('pt-BR'), 18, hudY - 4);
    ctx.font = '700 10px "Outfit", sans-serif';
    ctx.fillStyle = glowColor;
    ctx.fillText(`MULT ${this.getMultiplier()}x`, 18, hudY + 13);
    ctx.restore();
  }
}
