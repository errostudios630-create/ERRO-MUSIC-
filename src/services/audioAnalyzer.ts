import type { BeatmapNote, DifficultyLevel, SwipeDir } from '../types/music';

const DENSITY_CONFIG: Record<
  DifficultyLevel,
  { minGapSec: number; fluxFactor: number; holdChance: number; swipeChance: number; chordChance: number }
> = {
  Normal: { minGapSec: 0.44, fluxFactor: 1.48, holdChance: 0.2, swipeChance: 0.08, chordChance: 0.03 },
  Hard: { minGapSec: 0.30, fluxFactor: 1.24, holdChance: 0.18, swipeChance: 0.12, chordChance: 0.09 },
  Extreme: { minGapSec: 0.21, fluxFactor: 1.06, holdChance: 0.14, swipeChance: 0.16, chordChance: 0.16 },
};

const SWIPE_DIRS: SwipeDir[] = ['up', 'left', 'right', 'down'];

/**
 * Analisa o PCM real do arquivo MP3 decodificado via envelope RMS + fluxo de energia
 * para posicionar notas Tap, Hold e (opcionalmente) Swipe exatamente nas batidas reais.
 */
export function analyzeRealAudioToBeatmap(
  buffer: AudioBuffer,
  difficulty: DifficultyLevel,
  targetBpm: number,
  swipeEnabled: boolean
): BeatmapNote[] {
  const sr = buffer.sampleRate;
  const ch0 = buffer.getChannelData(0);
  const ch1 = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : null;
  const totalSamples = buffer.length;
  const durationSec = buffer.duration;

  // Hop size ~23 ms for snappy onset accuracy
  const hop = Math.max(256, Math.round(sr * 0.023));
  const frames = Math.floor(totalSamples / hop);
  if (frames < 16) return [];

  const rms = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    const start = f * hop;
    const end = Math.min(totalSamples, start + hop);
    let sum = 0;
    for (let i = start; i < end; i++) {
      const s = ch1 ? (ch0[i] + ch1[i]) * 0.5 : ch0[i];
      sum += s * s;
    }
    rms[f] = Math.sqrt(sum / Math.max(1, end - start));
  }

  // Positive energy flux (onset curve)
  const flux = new Float32Array(frames);
  for (let f = 1; f < frames; f++) {
    const diff = rms[f] - rms[f - 1];
    flux[f] = diff > 0 ? diff : 0;
  }

  const cfg = DENSITY_CONFIG[difficulty];
  const winRadius = 18;
  const rawOnsets: Array<{ time: number; energy: number }> = [];
  let lastOnsetSec = -10;

  for (let f = 3; f < frames - 3; f++) {
    const t = (f * hop) / sr;
    if (t < 1.2 || t > durationSec - 1.4) continue;

    // Local mean + adaptive threshold
    const wStart = Math.max(0, f - winRadius);
    const wEnd = Math.min(frames - 1, f + winRadius);
    let localSum = 0;
    for (let k = wStart; k <= wEnd; k++) localSum += flux[k];
    const localMean = localSum / (wEnd - wStart + 1);
    const threshold = Math.max(0.011, localMean * cfg.fluxFactor);

    const val = flux[f];
    if (
      val > threshold &&
      val >= flux[f - 1] &&
      val >= flux[f + 1] &&
      t - lastOnsetSec >= cfg.minGapSec
    ) {
      rawOnsets.push({ time: t, energy: Math.min(1, rms[f] * 3.2) });
      lastOnsetSec = t;
    }
  }

  // Fallback gentle beat-grid merge if song has very soft intro/outro (e.g. piano ballad)
  const beatPeriod = 60 / Math.max(68, Math.min(190, targetBpm));
  const stepPeriod =
    difficulty === 'Extreme' ? beatPeriod * 0.5 : difficulty === 'Hard' ? beatPeriod * 0.75 : beatPeriod;

  if (rawOnsets.length < Math.floor(durationSec / 2.2)) {
    for (let t = 1.6; t < durationSec - 1.6; t += stepPeriod) {
      const fIdx = Math.min(frames - 1, Math.round((t * sr) / hop));
      if (rms[fIdx] > 0.018 && rawOnsets.every((o) => Math.abs(o.time - t) > cfg.minGapSec * 0.85)) {
        rawOnsets.push({ time: t, energy: Math.min(1, rms[fIdx] * 3) });
      }
    }
    rawOnsets.sort((a, b) => a.time - b.time);
  }

  // Convert onsets into balanced 3-lane Tap / Hold / optional Swipe chart
  const notes: BeatmapNote[] = [];
  let nextId = 1;
  let prevLane = 1;
  let laneBusyUntil = [-1, -1, -1];

  // Deterministic pseudo-random based on time so replays have consistent charts
  const prng = (seed: number) => {
    const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  };

  for (let i = 0; i < rawOnsets.length; i++) {
    const cur = rawOnsets[i];
    const next = rawOnsets[i + 1];
    const gapNext = next ? next.time - cur.time : 1.0;
    const progress = cur.time / Math.max(1, durationSec);
    const stageIndex = progress < 0.25 ? 0 : progress < 0.52 ? 1 : progress < 0.78 ? 2 : 3;

    // Pick a free lane avoiding monotonous repeats
    const candidates: Array<0 | 1 | 2> = [0, 1, 2].filter(
      (l) => cur.time > laneBusyUntil[l] + 0.14
    ) as Array<0 | 1 | 2>;
    if (candidates.length === 0) continue;

    const r1 = prng(cur.time * 13.7 + i);
    const nonPrev = candidates.filter((l) => l !== prevLane);
    const pool = nonPrev.length > 0 && r1 > 0.16 ? nonPrev : candidates;
    const lane = pool[Math.floor(prng(cur.time * 29.1 + i * 3) * pool.length)];

    const rType = prng(cur.time * 7.3 + i * 5);
    const canHold = gapNext >= 0.72 && cur.energy > 0.22;
    const isHold = canHold && rType < cfg.holdChance;
    const isSwipe = swipeEnabled && !isHold && gapNext >= 0.36 && rType > 1 - cfg.swipeChance;

    if (isHold) {
      const holdDur = Math.max(0.36, Math.min(1.55, gapNext - 0.2));
      notes.push({
        id: nextId++,
        time: cur.time,
        lane,
        type: 'hold',
        duration: holdDur,
        stageIndex,
      });
      laneBusyUntil[lane] = cur.time + holdDur;
    } else if (isSwipe) {
      const dirIdx = Math.floor(prng(cur.time * 41.2 + i) * SWIPE_DIRS.length);
      notes.push({
        id: nextId++,
        time: cur.time,
        lane,
        type: 'swipe',
        swipeDir: SWIPE_DIRS[dirIdx],
        stageIndex,
      });
      laneBusyUntil[lane] = cur.time + 0.18;
    } else {
      notes.push({
        id: nextId++,
        time: cur.time,
        lane,
        type: 'tap',
        stageIndex,
      });
      laneBusyUntil[lane] = cur.time + 0.14;

      // Occasional 2-note chord on energetic beats in Hard/Extreme
      if (
        stageIndex >= 1 &&
        cur.energy > 0.56 &&
        gapNext >= 0.36 &&
        prng(cur.time * 53.7 + i) < cfg.chordChance
      ) {
        const chordCandidates = ([0, 1, 2] as const).filter(
          (l) => l !== lane && cur.time > laneBusyUntil[l] + 0.14
        );
        if (chordCandidates.length > 0) {
          const secondLane = chordCandidates[Math.floor(prng(i * 19.3) * chordCandidates.length)];
          notes.push({
            id: nextId++,
            time: cur.time,
            lane: secondLane,
            type: 'tap',
            stageIndex,
          });
          laneBusyUntil[secondLane] = cur.time + 0.14;
        }
      }
    }

    prevLane = lane;
  }

  return notes;
}
