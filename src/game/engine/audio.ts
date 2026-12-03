export type MusicIntensity = 'ambient' | 'explore' | 'combat' | 'elite' | 'boss';

export class ProceduralAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;

  // 6-Layer Adaptive Music System (GDD v1.3 §6.1)
  private l0DroneOsc: OscillatorNode | null = null;
  private l0Gain: GainNode | null = null;
  private l1PadOsc: OscillatorNode | null = null;
  private l1Gain: GainNode | null = null;
  private l2BassOsc: OscillatorNode | null = null;
  private l2Gain: GainNode | null = null;
  private l3ChoirOsc: OscillatorNode | null = null;
  private l3Gain: GainNode | null = null;
  private l4BossOsc: OscillatorNode | null = null;
  private l4Gain: GainNode | null = null;
  private l5EchoOsc: OscillatorNode | null = null;
  private l5Gain: GainNode | null = null;

  private muted = false;
  private volume = 0.7;
  private currentLayer: 1 | 2 | 3 = 1;
  private currentIntensity: MusicIntensity = 'ambient';
  private hasEchoes = false;
  private paused = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setVolume(vol0to100: number): void {
    this.volume = Math.max(0, Math.min(1, vol0to100 / 100));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  private ensureMusicRig(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.l0DroneOsc) return;

    const makeVoice = (
      type: OscillatorType,
      freq: number,
      filterType: BiquadFilterType,
      cutoff: number,
      initialGain: number,
    ) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      filter.type = filterType;
      filter.frequency.value = cutoff;
      gain.gain.value = initialGain;
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain!);
      osc.start();
      return { osc, gain };
    };

    // L0: Low environmental drone
    const v0 = makeVoice('sawtooth', 58, 'lowpass', 150, 0.055);
    this.l0DroneOsc = v0.osc;
    this.l0Gain = v0.gain;

    // L1: Exploration string/piano long harmonic
    const v1 = makeVoice('triangle', 174.6, 'lowpass', 420, 0.028);
    this.l1PadOsc = v1.osc;
    this.l1Gain = v1.gain;

    // L2: Combat low bass pulse
    const v2 = makeVoice('sawtooth', 87.3, 'lowpass', 240, 0.0001);
    this.l2BassOsc = v2.osc;
    this.l2Gain = v2.gain;

    // L3: Elite brass / dark choir fifth
    const v3 = makeVoice('triangle', 261.6, 'bandpass', 520, 0.0001);
    this.l3ChoirOsc = v3.osc;
    this.l3Gain = v3.gain;

    // L4: Boss full-ensemble tension harmonic
    const v4 = makeVoice('sawtooth', 116.5, 'lowpass', 380, 0.0001);
    this.l4BossOsc = v4.osc;
    this.l4Gain = v4.gain;

    // L5: Echo ethereal shimmer overtone (fades in whenever Echoes exist)
    const v5 = makeVoice('sine', 523.25, 'highpass', 320, 0.0001);
    this.l5EchoOsc = v5.osc;
    this.l5Gain = v5.gain;
  }

  private applyLayerMix(): void {
    if (!this.ctx || !this.l0Gain) return;
    const now = this.ctx.currentTime;
    const root = this.currentLayer === 1 ? 58 : this.currentLayer === 2 ? 73.4 : 49;

    this.l0DroneOsc?.frequency.setTargetAtTime(root, now, 0.8);
    this.l1PadOsc?.frequency.setTargetAtTime(root * 3, now, 0.8);
    this.l2BassOsc?.frequency.setTargetAtTime(root * 1.5, now, 0.5);
    this.l3ChoirOsc?.frequency.setTargetAtTime(root * 4.5, now, 0.6);
    this.l4BossOsc?.frequency.setTargetAtTime(root * 2, now, 0.5);
    this.l5EchoOsc?.frequency.setTargetAtTime(root * 8.98, now, 0.5);

    const scale = this.paused ? 0 : 1;
    const i = this.currentIntensity;
    this.l0Gain.gain.setTargetAtTime(0.055 * scale, now, 0.35);
    this.l1Gain?.gain.setTargetAtTime((i === 'ambient' || i === 'explore' ? 0.03 : 0.012) * scale, now, 0.6);
    this.l2Gain?.gain.setTargetAtTime((i === 'combat' || i === 'elite' || i === 'boss' ? 0.045 : 0.0001) * scale, now, 0.5);
    this.l3Gain?.gain.setTargetAtTime((i === 'elite' || i === 'boss' ? 0.036 : 0.0001) * scale, now, 0.6);
    this.l4Gain?.gain.setTargetAtTime((i === 'boss' ? 0.05 : 0.0001) * scale, now, 0.6);
    this.l5Gain?.gain.setTargetAtTime((this.hasEchoes ? 0.026 : 0.0001) * scale, now, 0.45);
  }

  public startAmbientDrone(layer: 1 | 2 | 3): void {
    this.currentLayer = layer;
    this.ensureMusicRig();
    this.applyLayerMix();
  }

  public setMusicState(layer: 1 | 2 | 3, intensity: MusicIntensity, hasEchoes: boolean): void {
    if (
      this.currentLayer === layer &&
      this.currentIntensity === intensity &&
      this.hasEchoes === hasEchoes
    ) {
      return;
    }
    this.currentLayer = layer;
    this.currentIntensity = intensity;
    this.hasEchoes = hasEchoes;
    if (this.l0DroneOsc) {
      this.applyLayerMix();
    }
  }

  public setAmbientPaused(paused: boolean): void {
    this.paused = paused;
    this.applyLayerMix();
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    detuneJitter = true,
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const jitter = detuneJitter ? 1 + (Math.random() - 0.5) * 0.16 : 1;

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd * jitter), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playSwing(heavy = false): void {
    this.playTone(heavy ? 180 : 340, heavy ? 62 : 120, heavy ? 0.24 : 0.13, 'triangle', heavy ? 0.22 : 0.13);
  }

  public playHit(heavy = false, crit = false): void {
    this.playTone(heavy ? 115 : 190, 42, heavy ? 0.22 : 0.12, 'sawtooth', heavy ? 0.28 : 0.18);
    if (crit) {
      this.playTone(880, 1320, 0.18, 'sine', 0.16);
    }
  }

  public playElementHit(element: 'ember' | 'frost' | 'void'): void {
    if (element === 'ember') {
      this.playTone(260, 95, 0.18, 'sawtooth', 0.11);
    } else if (element === 'frost') {
      this.playTone(1380, 740, 0.16, 'sine', 0.1);
    } else {
      this.playTone(170, 52, 0.22, 'triangle', 0.12);
    }
  }

  public playBlockClang(): void {
    this.playTone(940, 420, 0.22, 'triangle', 0.22, false);
    this.playTone(1420, 680, 0.18, 'sine', 0.12, false);
  }

  public playPerfectDodge(): void {
    this.playTone(620, 1180, 0.22, 'sine', 0.15, false);
  }

  public playPlayerHurt(): void {
    this.playTone(130, 45, 0.28, 'sawtooth', 0.28, false);
    this.playTone(92, 36, 0.34, 'square', 0.16, false);
  }

  public playDodge(): void {
    this.playTone(520, 210, 0.16, 'sine', 0.12);
  }

  public playSkill(isUlt = false): void {
    if (isUlt) {
      this.playBellToll(0.95);
      this.playTone(220, 440, 0.5, 'triangle', 0.22, false);
    } else {
      this.playTone(310, 620, 0.24, 'triangle', 0.18);
    }
  }

  public playEchoSpawn(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    for (const ratio of [1, 1.498, 2.0]) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220 * ratio, now);
      osc.frequency.exponentialRampToValueAtTime(340 * ratio, now + 0.42);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(0.11 / ratio, now + 0.36);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
      osc.connect(g);
      g.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.5);
    }
  }

  public playEchoDetonate(): void {
    this.playBellToll(0.75);
    this.playTone(150, 38, 0.42, 'sawtooth', 0.28, false);
    this.playTone(1240, 520, 0.28, 'triangle', 0.14);
  }

  public playBellToll(intensity = 1.0): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const partials = [146.8, 293.7, 351.2, 587.3];
    partials.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      const amp = (0.16 * intensity) / (idx + 1);
      gain.gain.setValueAtTime(amp, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4 - idx * 0.2);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 1.45);
    });
  }

  public playUiClick(): void {
    this.playTone(620, 480, 0.08, 'sine', 0.09);
  }

  public playRelicPickup(): void {
    this.playTone(440, 660, 0.22, 'triangle', 0.14, false);
    setTimeout(() => this.playTone(660, 880, 0.28, 'sine', 0.14, false), 90);
  }

  public dispose(): void {
    try {
      this.l0DroneOsc?.stop();
      this.l1PadOsc?.stop();
      this.l2BassOsc?.stop();
      this.l3ChoirOsc?.stop();
      this.l4BossOsc?.stop();
      this.l5EchoOsc?.stop();
      this.ctx?.close();
    } catch {
      // ignore
    }
    this.l0DroneOsc = null;
    this.ctx = null;
  }
}
