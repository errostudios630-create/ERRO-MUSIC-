/**
 * Motor de áudio real baseado em Web Audio API (AudioContext + AudioBufferSourceNode).
 * Zero músicas sintetizadas ou bipes 8-bit fingindo ser música:
 * reproduz exclusivamente os arquivos MP3 reais enviados para o jogo.
 */
class RealAudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(64));

  private bufferCache = new Map<string, AudioBuffer>();
  private activeSource: AudioBufferSourceNode | null = null;
  private activeBuffer: AudioBuffer | null = null;

  // Pre-rendered SFX AudioBuffers kept in RAM for zero-latency playback via AudioBufferSourceNode
  private missSfxBuffer: AudioBuffer | null = null;
  private clickSfxBuffer: AudioBuffer | null = null;
  private clickAccentSfxBuffer: AudioBuffer | null = null;
  private clearSfxBuffer: AudioBuffer | null = null;
  private unlocked = false;

  private playbackRate = 1.0;
  private startedAtCtxTime = 0;
  private startOffsetSec = 0;
  private pausedOffsetSec = 0;
  private isPlaying = false;
  private musicVol = 0.9;
  private sfxVol = 0.55;

  public ensureContext(): AudioContext {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      try {
        this.ctx = new AC({ latencyHint: 'interactive' });
      } catch {
        this.ctx = new AC();
      }

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVol;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.72;
      this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVol;

      this.musicGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);

      this.bakeSfxBuffers(this.ctx);
    }
    const state = this.ctx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Unlocks the hardware audio thread on iOS Safari / WKWebView and Android Chrome/WebView
   * (Motorola, Samsung, Xiaomi) on the first pointerdown/touchstart gesture.
   */
  public unlockAudio(): void {
    const ctx = this.ensureContext();
    const state = ctx.state as string;
    if (state === 'suspended' || state === 'interrupted') {
      void ctx.resume().catch(() => {});
    }
    if (!this.unlocked) {
      try {
        const silent = ctx.createBuffer(1, 1, ctx.sampleRate);
        const src = ctx.createBufferSource();
        src.buffer = silent;
        src.connect(ctx.destination);
        src.start(0);
        this.unlocked = true;
      } catch {
        // Retry on next gesture
      }
    }
  }

  /** Pre-renders all SFX into RAM AudioBuffers so triggers never allocate oscillators on tap. */
  private bakeSfxBuffers(ctx: AudioContext): void {
    const sr = ctx.sampleRate;

    // Miss SFX (0.19s descending sawtooth sweep)
    {
      const len = Math.ceil(sr * 0.19);
      const buf = ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      let phase = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const freq = t < 0.16 ? 165 * Math.pow(68 / 165, t / 0.16) : 68;
        phase += freq / sr;
        const saw = (phase - Math.floor(phase)) * 2 - 1;
        const env = t < 0.18 ? 0.28 * Math.pow(0.001 / 0.28, t / 0.18) : 0;
        data[i] = saw * env;
      }
      this.missSfxBuffer = buf;
    }

    // Metronome clicks (0.06s triangle)
    const bakeClick = (freq: number, amp: number): AudioBuffer => {
      const len = Math.ceil(sr * 0.06);
      const buf = ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const cyc = (t * freq) % 1;
        const tri = cyc < 0.5 ? cyc * 4 - 1 : 3 - cyc * 4;
        const env = t < 0.05 ? amp * Math.pow(0.001 / amp, t / 0.05) : 0;
        data[i] = tri * env;
      }
      return buf;
    };
    this.clickSfxBuffer = bakeClick(880, 0.22);
    this.clickAccentSfxBuffer = bakeClick(1320, 0.35);

    // Clear / victory arpeggio (0.48s sine chime)
    {
      const len = Math.ceil(sr * 0.48);
      const buf = ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      const freqs = [523.25, 659.25, 783.99, 1046.5];
      for (let n = 0; n < freqs.length; n++) {
        const startSec = n * 0.06;
        const f = freqs[n];
        const iStart = Math.floor(startSec * sr);
        const iEnd = Math.min(len, Math.floor((startSec + 0.26) * sr));
        for (let i = iStart; i < iEnd; i++) {
          const dt = (i - iStart) / sr;
          const env = 0.18 * Math.pow(0.001 / 0.18, dt / 0.26);
          data[i] += Math.sin(2 * Math.PI * f * dt) * env;
        }
      }
      this.clearSfxBuffer = buf;
    }
  }

  private playBufferSfx(buffer: AudioBuffer | null): void {
    if (!buffer || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!this.sfxGain) return;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.sfxGain);
    src.start(ctx.currentTime);
  }

  /** Hardware audio clock in seconds for 60Hz/90Hz/120Hz drift-free animation sync. */
  public getHardwareTimeSec(): number {
    if (this.ctx) return this.ctx.currentTime;
    return performance.now() * 0.001;
  }

  public setVolumes(musicVolume: number, sfxVolume: number): void {
    this.musicVol = Math.max(0, Math.min(1, musicVolume));
    this.sfxVol = Math.max(0, Math.min(1, sfxVolume));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVol, this.ctx.currentTime, 0.015);
    }
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVol, this.ctx.currentTime, 0.015);
    }
  }

  private decodeSafe(ctx: AudioContext, arrayBuffer: ArrayBuffer): Promise<AudioBuffer> {
    return new Promise((resolve, reject) => {
      // Clone-free callback signature works across legacy iOS Safari WebKit and modern Android Chromium
      const maybePromise = ctx.decodeAudioData(
        arrayBuffer,
        (decoded) => resolve(decoded),
        (err) => reject(err ?? new Error('Falha ao decodificar áudio.'))
      );
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(reject);
      }
    });
  }

  public async loadAudioUrl(songId: string, url: string): Promise<AudioBuffer> {
    const cached = this.bufferCache.get(songId);
    if (cached) return cached;

    const ctx = this.ensureContext();
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Falha ao carregar áudio (${res.status}).`);
    }
    const arrayBuffer = await res.arrayBuffer();
    const decoded = await this.decodeSafe(ctx, arrayBuffer);

    // Keep memory light on Android WebView (max 3 decoded tracks cached)
    if (this.bufferCache.size >= 3) {
      const oldestKey = this.bufferCache.keys().next().value;
      if (oldestKey && oldestKey !== songId) {
        this.bufferCache.delete(oldestKey);
      }
    }
    this.bufferCache.set(songId, decoded);
    return decoded;
  }

  /**
   * Inicia o áudio com atraso opcional (realDelaySec > 0 em segundos reais),
   * permitindo que o relógio lógico comece negativo e a música toque em sincronia
   * exata com a primeira nota cruzando a barra PERFECT.
   */
  public startBuffer(
    buffer: AudioBuffer,
    offsetSec = 0,
    rate = 1.0,
    realDelaySec = 0
  ): void {
    const ctx = this.ensureContext();
    this.stopMusic();

    this.activeBuffer = buffer;
    this.playbackRate = Math.max(0.5, Math.min(4.0, rate));

    const delay = Math.max(0.008, realDelaySec);
    if (offsetSec < 0) {
      // Starting inside pre-audio countdown: audio begins at offset 0 after (-offsetSec / rate)
      const waitRealSec = Math.max(0.008, (-offsetSec) / this.playbackRate);
      this.startOffsetSec = 0;
      this.pausedOffsetSec = offsetSec;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = this.playbackRate;
      source.connect(this.musicGain!);
      this.startedAtCtxTime = ctx.currentTime + waitRealSec;
      source.start(this.startedAtCtxTime, 0);
      this.activeSource = source;
      this.isPlaying = true;
      return;
    }

    this.startOffsetSec = Math.max(0, Math.min(buffer.duration - 0.05, offsetSec));
    this.pausedOffsetSec = this.startOffsetSec;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = this.playbackRate;
    source.connect(this.musicGain!);

    this.startedAtCtxTime = ctx.currentTime + delay;
    source.start(this.startedAtCtxTime, this.startOffsetSec);

    this.activeSource = source;
    this.isPlaying = true;
  }

  public pauseHard(): number {
    if (!this.isPlaying) return this.pausedOffsetSec;
    const pos = this.getSongTimeSec();
    this.pausedOffsetSec = pos;
    this.stopSourceOnly();
    this.isPlaying = false;
    return this.pausedOffsetSec;
  }

  public resumeFrom(offsetSec?: number): void {
    if (!this.activeBuffer) return;
    const target = typeof offsetSec === 'number' ? offsetSec : this.pausedOffsetSec;
    this.startBuffer(this.activeBuffer, target, this.playbackRate, 0.008);
  }

  public stopMusic(): void {
    this.stopSourceOnly();
    this.isPlaying = false;
    this.pausedOffsetSec = 0;
  }

  private stopSourceOnly(): void {
    if (this.activeSource) {
      try {
        this.activeSource.stop();
      } catch {
        // Already stopped
      }
      try {
        this.activeSource.disconnect();
      } catch {
        // Ignore
      }
      this.activeSource = null;
    }
  }

  public getSongTimeSec(): number {
    if (!this.isPlaying || !this.ctx) {
      return this.pausedOffsetSec;
    }
    const rawLatency =
      (this.ctx as AudioContext & { outputLatency?: number }).outputLatency ??
      this.ctx.baseLatency ??
      0;
    // Clamp hardware latency report so buggy OEM Android drivers never jump notes backwards
    const outputLatency = Number.isFinite(rawLatency) ? Math.max(0, Math.min(0.12, rawLatency)) : 0;
    const elapsed = (this.ctx.currentTime - outputLatency - this.startedAtCtxTime) * this.playbackRate;
    return this.startOffsetSec + elapsed;
  }

  public getDurationSec(): number {
    return this.activeBuffer?.duration ?? 0;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public sampleEqualizer(outBars: number[]): void {
    const count = outBars.length;
    if (!this.analyser || !this.isPlaying) {
      for (let i = 0; i < count; i++) outBars[i] *= 0.84;
      return;
    }
    this.analyser.getByteFrequencyData(this.freqData);
    const len = this.freqData.length;
    for (let i = 0; i < count; i++) {
      const bin = Math.min(len - 1, Math.floor((i / count) * (len * 0.78)));
      const next = this.freqData[bin] / 255;
      outBars[i] = outBars[i] * 0.45 + next * 0.55;
    }
  }

  /** Curto SFX de erro imediato pré-carregado na RAM (AudioBufferSourceNode) */
  public playMissSfx(): void {
    this.playBufferSfx(this.missSfxBuffer);
  }

  /** Clique de metrônomo curto pré-carregado na RAM para calibração de latência */
  public playMetronomeClick(accent = false): void {
    this.playBufferSfx(accent ? this.clickAccentSfxBuffer : this.clickSfxBuffer);
  }

  /** Curto som de recompensa ao concluir música pré-carregado na RAM */
  public playClearSfx(): void {
    this.playBufferSfx(this.clearSfxBuffer);
  }
}

export const realAudioEngine = new RealAudioEngine();
