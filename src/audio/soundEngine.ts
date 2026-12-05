export type RainContext = 'outdoor_mist' | 'interior' | 'cave' | 'pelican';
export type StepSurface = 'mud' | 'stone' | 'wood';
export type MusicZone = 'mist' | 'pelican' | 'interior' | 'cave' | 'chase' | 'watcher';

interface ZoneConfig {
  filterHz: number;
  masterGain: number;
  padFreqA: number;
  padFreqB: number;
  padGain: number;
  intervalMs: number;
  motif: number[];
  wave: OscillatorType;
  noteDur: number;
  noteVol: number;
  driftChance: number;
}

const ZONE_CONFIGS: Record<MusicZone, ZoneConfig> = {
  mist: {
    filterHz: 1450,
    masterGain: 0.78,
    padFreqA: 110.0, // A2
    padFreqB: 164.81, // E3
    padGain: 0.016,
    intervalMs: 620,
    // Am9 -> Fmaj7 -> Dm9 -> E7sus4 nostalgic cozy-horror motif
    motif: [
      440.0, 523.25, 659.25, 493.88,
      349.23, 440.0, 523.25, 659.25,
      293.66, 349.23, 440.0, 659.25,
      329.63, 440.0, 493.88, 622.25,
    ],
    wave: 'sine',
    noteDur: 0.54,
    noteVol: 0.025,
    driftChance: 0.14,
  },
  pelican: {
    filterHz: 2600,
    masterGain: 0.84,
    padFreqA: 174.61, // F3
    padFreqB: 261.63, // C4
    padGain: 0.012,
    intervalMs: 560,
    // Fmaj7 -> Dm7 -> Bbmaj7 -> Csus4 warm village breeze
    motif: [
      349.23, 440.0, 523.25, 659.25,
      293.66, 349.23, 440.0, 523.25,
      233.08, 293.66, 349.23, 440.0,
      261.63, 349.23, 392.0, 523.25,
    ],
    wave: 'triangle',
    noteDur: 0.44,
    noteVol: 0.021,
    driftChance: 0.03,
  },
  interior: {
    filterHz: 780,
    masterGain: 0.65,
    padFreqA: 110.0,
    padFreqB: 146.83,
    padGain: 0.015,
    intervalMs: 700,
    motif: [
      329.63, 392.0, 493.88, 440.0,
      293.66, 349.23, 440.0, 392.0,
      261.63, 329.63, 392.0, 440.0,
      246.94, 329.63, 392.0, 493.88,
    ],
    wave: 'sine',
    noteDur: 0.58,
    noteVol: 0.022,
    driftChance: 0.12,
  },
  cave: {
    filterHz: 940,
    masterGain: 0.85,
    padFreqA: 73.42, // D2 deep stone resonance
    padFreqB: 103.83, // G#2 tritone tension
    padGain: 0.028,
    intervalMs: 680,
    // Hollow echoing intervals + eerie tritone shimmer
    motif: [
      146.83, 220.0, 207.65, 293.66,
      138.59, 207.65, 293.66, 277.18,
      146.83, 293.66, 440.0, 415.3,
      110.0, 164.81, 207.65, 220.0,
    ],
    wave: 'sine',
    noteDur: 0.78,
    noteVol: 0.024,
    driftChance: 0.35,
  },
  watcher: {
    filterHz: 1180,
    masterGain: 0.88,
    padFreqA: 82.41, // E2
    padFreqB: 116.54, // Bb2
    padGain: 0.026,
    intervalMs: 490,
    motif: [
      659.25, 622.25, 440.0, 415.3,
      587.33, 554.37, 440.0, 466.16,
      659.25, 493.88, 466.16, 440.0,
      311.13, 329.63, 466.16, 440.0,
    ],
    wave: 'sine',
    noteDur: 0.52,
    noteVol: 0.023,
    driftChance: 0.45,
  },
  chase: {
    filterHz: 1550,
    masterGain: 0.96,
    padFreqA: 65.41, // C2 sub pulse
    padFreqB: 92.5, // F#2 dread tritone
    padGain: 0.032,
    intervalMs: 290,
    motif: [
      130.81, 138.59, 196.0, 185.0,
      130.81, 155.56, 185.0, 138.59,
      116.54, 130.81, 185.0, 174.61,
      123.47, 130.81, 196.0, 261.63,
    ],
    wave: 'triangle',
    noteDur: 0.24,
    noteVol: 0.032,
    driftChance: 0.25,
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private rainNodes: {
    noise: AudioBufferSourceNode;
    bandFilter: BiquadFilterNode;
    lowFilter: BiquadFilterNode;
    gain: GainNode;
  } | null = null;
  private caveNodes: {
    noise: AudioBufferSourceNode;
    filter: BiquadFilterNode;
    gain: GainNode;
  } | null = null;
  private musicBus: {
    masterGain: GainNode;
    filter: BiquadFilterNode;
    padOscA: OscillatorNode;
    padOscB: OscillatorNode;
    padGain: GainNode;
  } | null = null;

  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicWanted = false;
  private musicZone: MusicZone = 'mist';
  private musicTension = 0.2;
  private musicMuffled = false;
  private currentIntervalMs = 620;
  private liveVoiceDucking = false;

  private currentRainContext: RainContext = 'outdoor_mist';
  private muted = false;
  private rainDesired = false;
  private muteListeners = new Set<(muted: boolean) => void>();

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public subscribeMute(listener: (muted: boolean) => void): () => void {
    this.muteListeners.add(listener);
    return () => {
      this.muteListeners.delete(listener);
    };
  }

  public setMuted(mute: boolean): void {
    this.muted = mute;
    this.muteListeners.forEach((cb) => cb(mute));
    if (mute) {
      this.stopRain(false);
      this.stopCaveDrone();
      this.teardownMusicBus();
    } else if (!this.liveVoiceDucking) {
      if (this.rainDesired) {
        this.startRain();
      }
      if (this.musicWanted) {
        this.startNostalgicMusic();
      }
    }
  }

  public setLiveVoicePaused(paused: boolean): void {
    this.liveVoiceDucking = paused;
    if (paused) {
      this.stopRain(false);
      this.stopCaveDrone();
      this.teardownMusicBus();
    } else if (!this.muted) {
      if (this.rainDesired) {
        this.startRain();
      }
      if (this.musicWanted) {
        this.startNostalgicMusic();
      }
    }
  }

  public playTone(
    freq: number,
    type: OscillatorType = 'sine',
    duration = 0.12,
    vol = 0.12,
    slideTo: number | null = null,
    targetNode?: AudioNode
  ): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(
          Math.max(20, slideTo),
          ctx.currentTime + duration
        );
      }
      gain.gain.setValueAtTime(vol, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(targetNode || ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore audio edge failures
    }
  }

  public playPop(): void {
    this.playTone(520, 'sine', 0.11, 0.13, 800);
  }

  public playError(): void {
    this.playTone(165, 'sawtooth', 0.24, 0.12, 90);
  }

  public playType(): void {
    this.playTone(580 + Math.random() * 140, 'triangle', 0.035, 0.042, 420);
  }

  public playStep(surface: StepSurface = 'mud'): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      if (surface === 'mud') {
        const dur = 0.075;
        const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < data.length; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.022));
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 390 + Math.random() * 120;
        filter.Q.value = 1.6;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.065, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(now);

        this.playTone(76 + Math.random() * 16, 'sine', 0.05, 0.04, 46);
      } else if (surface === 'wood') {
        this.playTone(132 + Math.random() * 20, 'triangle', 0.06, 0.048, 84);
        if (Math.random() < 0.18) {
          this.playTone(340 + Math.random() * 60, 'sine', 0.08, 0.015, 290);
        }
      } else {
        this.playTone(165 + Math.random() * 26, 'triangle', 0.04, 0.038, 105);
      }
    } catch {
      // Ignore
    }
  }

  public playCreak(): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(195 + Math.random() * 35, now);
      osc.frequency.linearRampToValueAtTime(265, now + 0.14);
      osc.frequency.linearRampToValueAtTime(155, now + 0.36);

      filter.type = 'bandpass';
      filter.frequency.value = 540;
      filter.Q.value = 3.2;

      gain.gain.setValueAtTime(0.004, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } catch {
      // Ignore
    }
  }

  public playUncannySting(): void {
    this.playTone(293.66, 'sine', 0.55, 0.055, 286);
    setTimeout(() => this.playTone(311.13, 'sine', 0.62, 0.042, 304), 60);
    setTimeout(() => this.playTone(146.83, 'triangle', 0.7, 0.048, 138), 110);
  }

  public playDistantDrip(): void {
    this.playTone(840 + Math.random() * 180, 'sine', 0.09, 0.028, 1180);
  }

  public playDoor(): void {
    this.playCreak();
    setTimeout(() => this.playTone(170, 'triangle', 0.14, 0.075, 115), 90);
  }

  public playChime(): void {
    this.playTone(523.25, 'sine', 0.22, 0.1);
    setTimeout(() => this.playTone(659.25, 'sine', 0.24, 0.1), 110);
    setTimeout(() => this.playTone(783.99, 'triangle', 0.38, 0.11), 220);
  }

  public playQuestComplete(): void {
    this.playTone(440, 'triangle', 0.12, 0.1);
    setTimeout(() => this.playTone(554.37, 'triangle', 0.12, 0.1), 95);
    setTimeout(() => this.playTone(659.25, 'triangle', 0.14, 0.11), 190);
    setTimeout(() => this.playTone(880, 'triangle', 0.28, 0.12), 290);
  }

  public playCast(): void {
    this.playTone(340, 'sine', 0.16, 0.1, 160);
  }

  public playSplash(): void {
    this.playTone(195, 'triangle', 0.14, 0.09, 82);
  }

  public playBite(): void {
    this.playTone(720, 'square', 0.07, 0.09, 980);
    setTimeout(() => this.playTone(940, 'square', 0.1, 0.09, 1180), 90);
  }

  public playCatchSuccess(): void {
    this.playTone(523, 'triangle', 0.12, 0.12);
    setTimeout(() => this.playTone(659, 'triangle', 0.12, 0.12), 110);
    setTimeout(() => this.playTone(784, 'triangle', 0.22, 0.14), 220);
  }

  public playEscape(): void {
    this.playTone(230, 'sawtooth', 0.25, 0.11, 105);
  }

  public playAlert(): void {
    this.playTone(210, 'sawtooth', 0.18, 0.13, 148);
    setTimeout(() => this.playTone(145, 'sawtooth', 0.28, 0.14, 92), 140);
  }

  public playThunder(muffled = false): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      const dur = muffled ? 1.8 : 1.5;
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * (muffled ? 0.65 : 0.45)));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = muffled ? 120 : 185;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(muffled ? 0.22 : 0.34, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + dur);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } catch {
      // Ignore audio edge failures
    }
  }

  public playHeartbeat(intensity = 1): void {
    const vol = Math.min(0.32, 0.22 * intensity);
    this.playTone(62, 'sine', 0.16, vol, 34);
    setTimeout(() => this.playTone(52, 'sine', 0.22, vol * 0.78, 29), 185);
  }

  public startRain(): void {
    this.rainDesired = true;
    if (this.liveVoiceDucking) return;
    const ctx = this.ensureCtx();
    if (!ctx || this.rainNodes) return;
    try {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.08 * white) / 1.08;
        data[i] = Math.max(-0.98, Math.min(0.98, lastOut * 2.4 + white * 0.28));
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const bandFilter = ctx.createBiquadFilter();
      bandFilter.type = 'bandpass';
      bandFilter.frequency.value = 920;
      bandFilter.Q.value = 0.55;

      const lowFilter = ctx.createBiquadFilter();
      lowFilter.type = 'lowpass';
      lowFilter.frequency.value = 1800;

      const gain = ctx.createGain();
      gain.gain.value = 0.036;

      noise.connect(bandFilter);
      bandFilter.connect(lowFilter);
      lowFilter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
      this.rainNodes = { noise, bandFilter, lowFilter, gain };
      this.setRainContext(this.currentRainContext);
    } catch {
      // Ignore audio edge failures
    }
  }

  public setRainContext(context: RainContext): void {
    this.currentRainContext = context;
    if (!this.rainNodes || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      if (context === 'interior') {
        this.rainNodes.bandFilter.frequency.setTargetAtTime(420, now, 0.25);
        this.rainNodes.lowFilter.frequency.setTargetAtTime(520, now, 0.25);
        this.rainNodes.gain.gain.setTargetAtTime(0.022, now, 0.25);
      } else if (context === 'cave') {
        this.rainNodes.bandFilter.frequency.setTargetAtTime(340, now, 0.35);
        this.rainNodes.lowFilter.frequency.setTargetAtTime(420, now, 0.35);
        this.rainNodes.gain.gain.setTargetAtTime(0.013, now, 0.35);
      } else if (context === 'pelican') {
        this.rainNodes.bandFilter.frequency.setTargetAtTime(740, now, 0.35);
        this.rainNodes.lowFilter.frequency.setTargetAtTime(1250, now, 0.35);
        this.rainNodes.gain.gain.setTargetAtTime(0.019, now, 0.35);
      } else {
        this.rainNodes.bandFilter.frequency.setTargetAtTime(920, now, 0.3);
        this.rainNodes.lowFilter.frequency.setTargetAtTime(1800, now, 0.3);
        this.rainNodes.gain.gain.setTargetAtTime(0.038, now, 0.3);
      }
    } catch {
      // Ignore
    }
  }

  public stopRain(clearDesired = true): void {
    if (clearDesired) this.rainDesired = false;
    if (this.rainNodes) {
      try {
        this.rainNodes.noise.stop();
        this.rainNodes.noise.disconnect();
        this.rainNodes.bandFilter.disconnect();
        this.rainNodes.lowFilter.disconnect();
        this.rainNodes.gain.disconnect();
      } catch {
        // Ignore
      }
      this.rainNodes = null;
    }
  }

  public setCaveDrone(level: number): void {
    const clamped = Math.max(0, Math.min(1, level));
    if (this.muted || this.liveVoiceDucking || clamped <= 0.02) {
      if (this.caveNodes && this.ctx) {
        try {
          this.caveNodes.gain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.3);
        } catch {
          // Ignore
        }
      }
      return;
    }
    const ctx = this.ensureCtx();
    if (!ctx) return;
    try {
      if (!this.caveNodes) {
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let acc = 0;
        for (let i = 0; i < bufferSize; i++) {
          acc = (acc + 0.04 * (Math.random() * 2 - 1)) / 1.04;
          data[i] = acc * 3.5;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 155;
        const gain = ctx.createGain();
        gain.gain.value = 0.001;
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start();
        this.caveNodes = { noise, filter, gain };
      }
      const now = ctx.currentTime;
      this.caveNodes.filter.frequency.setTargetAtTime(135 + clamped * 90, now, 0.3);
      this.caveNodes.gain.gain.setTargetAtTime(clamped * 0.055, now, 0.3);
    } catch {
      // Ignore
    }
  }

  public stopCaveDrone(): void {
    if (this.caveNodes) {
      try {
        this.caveNodes.noise.stop();
        this.caveNodes.noise.disconnect();
      } catch {
        // Ignore
      }
      this.caveNodes = null;
    }
  }

  private ensureMusicBus(): typeof this.musicBus {
    if (this.muted || this.liveVoiceDucking) return null;
    const ctx = this.ensureCtx();
    if (!ctx) return null;
    if (this.musicBus) return this.musicBus;

    try {
      const cfg = ZONE_CONFIGS[this.musicZone];
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = this.musicMuffled ? 380 : cfg.filterHz;
      filter.Q.value = 0.7;

      const masterGain = ctx.createGain();
      masterGain.gain.value = cfg.masterGain;

      const padOscA = ctx.createOscillator();
      padOscA.type = 'sine';
      padOscA.frequency.value = cfg.padFreqA;

      const padOscB = ctx.createOscillator();
      padOscB.type = 'triangle';
      padOscB.frequency.value = cfg.padFreqB;

      const padGain = ctx.createGain();
      padGain.gain.value = cfg.padGain;

      padOscA.connect(padGain);
      padOscB.connect(padGain);
      padGain.connect(filter);
      filter.connect(masterGain);
      masterGain.connect(ctx.destination);

      padOscA.start();
      padOscB.start();

      this.musicBus = { masterGain, filter, padOscA, padOscB, padGain };
      return this.musicBus;
    } catch {
      return null;
    }
  }

  private teardownMusicBus(): void {
    this.pauseMusicLoop();
    if (this.musicBus) {
      try {
        this.musicBus.padOscA.stop();
        this.musicBus.padOscB.stop();
        this.musicBus.padOscA.disconnect();
        this.musicBus.padOscB.disconnect();
        this.musicBus.padGain.disconnect();
        this.musicBus.filter.disconnect();
        this.musicBus.masterGain.disconnect();
      } catch {
        // Ignore
      }
      this.musicBus = null;
    }
  }

  private computeTargetIntervalMs(): number {
    const cfg = ZONE_CONFIGS[this.musicZone];
    if (this.musicZone === 'chase') {
      // Speeds up softly when stalked in the open, slows slightly when muffled in bush
      const base = 360 - this.musicTension * 130;
      return Math.max(210, Math.round(this.musicMuffled ? base + 85 : base));
    }
    if (this.musicZone === 'cave') {
      return Math.max(460, Math.round(cfg.intervalMs - this.musicTension * 140));
    }
    return cfg.intervalMs;
  }

  private scheduleMusicLoop(): void {
    this.pauseMusicLoop();
    if (this.muted || this.liveVoiceDucking || !this.musicWanted) return;

    this.currentIntervalMs = this.computeTargetIntervalMs();
    this.musicTimer = window.setInterval(() => {
      if (this.muted || this.liveVoiceDucking || !this.musicWanted) return;
      const bus = this.ensureMusicBus();
      if (!bus || !this.ctx) return;

      const cfg = ZONE_CONFIGS[this.musicZone];
      const idx = this.musicStep % cfg.motif.length;
      this.musicStep += 1;

      // Natural suspense breathing gaps
      if (this.musicZone !== 'chase' && idx % 4 === 3 && Math.random() < 0.34) {
        return;
      }

      const baseFreq = cfg.motif[idx];
      const tensionDrift =
        Math.random() < cfg.driftChance + this.musicTension * 0.16
          ? 0.985 - this.musicTension * 0.012
          : 1.0;

      const noteVol =
        cfg.noteVol * (this.musicMuffled ? 0.52 : 1.0) * (0.85 + this.musicTension * 0.35);

      this.playTone(
        baseFreq * tensionDrift,
        cfg.wave,
        cfg.noteDur,
        noteVol,
        baseFreq * tensionDrift * (this.musicZone === 'chase' ? 0.988 : 0.996),
        bus.filter
      );

      // Subtle octave harmonic shimmer on cave/watcher zones
      if ((this.musicZone === 'cave' || this.musicZone === 'watcher') && idx % 4 === 0) {
        this.playTone(
          baseFreq * 2 * tensionDrift,
          'sine',
          cfg.noteDur * 0.9,
          noteVol * 0.38,
          baseFreq * 1.98,
          bus.filter
        );
      }
    }, this.currentIntervalMs);
  }

  /**
   * Smoothly adapts the ambient drone, harmonic motif, tempo, and filter cutoff
   * to Beti's current surroundings and threat tension.
   */
  public setMusicEnvironment(zone: MusicZone, tension = 0.2, muffled = false): void {
    const clampedTension = Math.max(0, Math.min(1, tension));
    const zoneChanged = zone !== this.musicZone;
    const muffledChanged = muffled !== this.musicMuffled;
    const tensionDelta = Math.abs(clampedTension - this.musicTension);

    this.musicZone = zone;
    this.musicTension = clampedTension;
    this.musicMuffled = muffled;

    if (!this.musicWanted || this.muted || this.liveVoiceDucking) return;

    const bus = this.ensureMusicBus();
    if (bus && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        const cfg = ZONE_CONFIGS[zone];
        const targetFilter = muffled
          ? 380
          : Math.max(320, cfg.filterHz + (zone === 'chase' ? clampedTension * 750 : 0));
        const targetGain = muffled
          ? cfg.masterGain * 0.56
          : cfg.masterGain * (0.9 + clampedTension * 0.25);

        bus.filter.frequency.setTargetAtTime(targetFilter, now, 0.35);
        bus.masterGain.gain.setTargetAtTime(targetGain, now, 0.35);
        bus.padOscA.frequency.setTargetAtTime(cfg.padFreqA, now, 0.5);
        bus.padOscB.frequency.setTargetAtTime(cfg.padFreqB, now, 0.5);
        bus.padGain.gain.setTargetAtTime(
          cfg.padGain * (muffled ? 0.72 : 0.8 + clampedTension * 0.48),
          now,
          0.45
        );
      } catch {
        // Ignore audio edge failures
      }
    }

    const nextInterval = this.computeTargetIntervalMs();
    if (
      zoneChanged ||
      muffledChanged ||
      (tensionDelta > 0.14 && Math.abs(nextInterval - this.currentIntervalMs) >= 35)
    ) {
      this.scheduleMusicLoop();
    }
  }

  public startNostalgicMusic(): void {
    this.musicWanted = true;
    if (this.muted || this.liveVoiceDucking) return;
    this.ensureMusicBus();
    if (this.musicTimer === null) {
      this.scheduleMusicLoop();
    }
  }

  private pauseMusicLoop(): void {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  public setMusicTensionSilence(silent: boolean): void {
    // Smooth atmospheric ducking rather than abrupt dead cut
    this.setMusicEnvironment(silent ? 'watcher' : this.musicZone, silent ? 0.78 : 0.22, false);
  }

  public stopNostalgicMusic(): void {
    this.musicWanted = false;
    this.teardownMusicBus();
  }
}

export const soundEngine = new SoundEngine();
