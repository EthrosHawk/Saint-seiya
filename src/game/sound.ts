import { StageBackgroundId } from './types';

export type BgmThemeId =
  | 'menu'
  | 'sanctuary'
  | 'asgard'
  | 'poseidon'
  | 'hades'
  | 'olympus';

export function getBgmThemeForStage(stage: StageBackgroundId): BgmThemeId {
  switch (stage) {
    case 'asgard_frozen_plains':
    case 'yggdrasil_asgard':
      return 'asgard';
    case 'poseidon_underwater_pillar':
      return 'poseidon';
    case 'hades_elysium':
      return 'hades';
    case 'olympus_zeus_throne':
    case 'omega_babel_tower':
      return 'olympus';
    case 'sanctuary_gold_temple':
    case 'sanctuary_cliffside':
    case 'galaxian_coliseum':
    default:
      return 'sanctuary';
  }
}

interface BgmPattern {
  bpm: number;
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  arpWave: OscillatorType;
  /** 16-step MIDI note numbers (0 = rest) */
  lead: number[];
  bass: number[];
  arp: number[];
}

const BGM_PATTERNS: Record<BgmThemeId, BgmPattern> = {
  // Heroic 80s anime Pegasus anthem (D minor / F major)
  menu: {
    bpm: 124,
    leadWave: 'triangle',
    bassWave: 'sawtooth',
    arpWave: 'sine',
    lead: [62, 0, 65, 69, 74, 0, 72, 69, 70, 0, 69, 65, 67, 69, 64, 0],
    bass: [38, 38, 50, 38, 41, 41, 53, 41, 46, 46, 58, 46, 45, 45, 57, 45],
    arp: [57, 62, 65, 69, 60, 65, 69, 72, 58, 62, 65, 70, 57, 61, 64, 69],
  },
  // Twelve Houses driving sanctuary clash (E minor)
  sanctuary: {
    bpm: 138,
    leadWave: 'sawtooth',
    bassWave: 'square',
    arpWave: 'triangle',
    lead: [64, 0, 67, 71, 76, 74, 71, 0, 72, 71, 69, 67, 66, 67, 71, 0],
    bass: [40, 40, 52, 40, 43, 43, 55, 43, 48, 48, 60, 48, 47, 47, 59, 47],
    arp: [59, 64, 67, 71, 62, 67, 71, 74, 60, 64, 67, 72, 59, 63, 66, 71],
  },
  // Asgard crystalline Nordic aurora (A minor)
  asgard: {
    bpm: 130,
    leadWave: 'triangle',
    bassWave: 'triangle',
    arpWave: 'sine',
    lead: [69, 0, 72, 76, 74, 72, 71, 0, 69, 67, 64, 67, 69, 0, 76, 0],
    bass: [45, 45, 57, 45, 41, 41, 53, 41, 43, 43, 55, 43, 40, 40, 52, 40],
    arp: [64, 69, 72, 76, 60, 65, 69, 72, 62, 67, 71, 74, 59, 64, 68, 71],
  },
  // Poseidon underwater temple surge (C minor)
  poseidon: {
    bpm: 136,
    leadWave: 'square',
    bassWave: 'sawtooth',
    arpWave: 'sine',
    lead: [60, 0, 63, 67, 72, 70, 68, 67, 65, 0, 68, 70, 67, 63, 62, 0],
    bass: [36, 36, 48, 36, 44, 44, 56, 44, 41, 41, 53, 41, 43, 43, 55, 43],
    arp: [55, 60, 63, 67, 56, 60, 63, 68, 53, 56, 60, 65, 55, 59, 62, 67],
  },
  // Hades gothic harpsichord (F# minor)
  hades: {
    bpm: 142,
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    arpWave: 'triangle',
    lead: [66, 69, 73, 0, 74, 73, 71, 69, 68, 71, 73, 0, 71, 69, 68, 66],
    bass: [42, 42, 54, 42, 38, 38, 50, 38, 40, 40, 52, 40, 37, 37, 49, 37],
    arp: [61, 66, 69, 73, 62, 66, 69, 74, 59, 64, 68, 71, 61, 65, 68, 73],
  },
  // Olympus / Omega divine climax (G minor -> Bb heroic)
  olympus: {
    bpm: 146,
    leadWave: 'sawtooth',
    bassWave: 'square',
    arpWave: 'triangle',
    lead: [67, 0, 70, 74, 79, 77, 75, 74, 72, 74, 75, 77, 74, 0, 79, 0],
    bass: [43, 43, 55, 43, 46, 46, 58, 46, 48, 48, 60, 48, 50, 50, 62, 50],
    arp: [62, 67, 70, 74, 65, 70, 74, 77, 63, 67, 72, 75, 62, 66, 69, 74],
  },
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private _muted = false;
  private _bgmEnabled = true;
  private _bgmDucked = false;
  private _unlocked = false;
  private bgmTheme: BgmThemeId | null = null;
  private bgmGain: GainNode | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  get muted(): boolean {
    return this._muted;
  }

  set muted(value: boolean) {
    this._muted = value;
    this.syncBgmPlayback();
  }

  get bgmEnabled(): boolean {
    return this._bgmEnabled;
  }

  setBgmEnabled(enabled: boolean): void {
    this._bgmEnabled = enabled;
    this.syncBgmPlayback();
  }

  setBgmDucked(ducked: boolean): void {
    this._bgmDucked = ducked;
    this.updateBgmVolume();
  }

  setBgmTheme(theme: BgmThemeId | null): void {
    if (this.bgmTheme === theme) {
      this.syncBgmPlayback();
      return;
    }
    this.bgmTheme = theme;
    this.bgmStep = 0;
    this.stopBgmTimer();
    this.syncBgmPlayback();
  }

  stopBgm(): void {
    this.bgmTheme = null;
    this.stopBgmTimer();
    this.updateBgmVolume();
  }

  private getOrCreateContext(): AudioContext | null {
    if (typeof window === 'undefined' || !this._unlocked) return null;
    if (!this.ctx) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      } catch {
        return null;
      }
    }
    if (this.ctx && !this.bgmGain) {
      try {
        const gain = this.ctx.createGain();
        gain.gain.value = 0;
        gain.connect(this.ctx.destination);
        this.bgmGain = gain;
      } catch {
        return null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureContext(): AudioContext | null {
    if (this._muted || !this._unlocked) return null;
    return this.getOrCreateContext();
  }

  private updateBgmVolume(): void {
    if (!this.ctx || !this.bgmGain) return;
    const now = this.ctx.currentTime;
    const active = !this._muted && this._bgmEnabled && this.bgmTheme !== null;
    const target = active ? (this._bgmDucked ? 0.08 : 0.2) : 0;
    try {
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setTargetAtTime(target, now, 0.08);
    } catch {
      this.bgmGain.gain.value = target;
    }
  }

  private stopBgmTimer(): void {
    if (this.bgmTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private syncBgmPlayback(): void {
    const shouldPlay =
      !this._muted && this._bgmEnabled && this.bgmTheme !== null;
    if (!shouldPlay) {
      this.stopBgmTimer();
      this.updateBgmVolume();
      return;
    }
    if (!this.ctx || this.ctx.state === 'suspended') {
      // Wait for user gesture unlock() to avoid browser autoplay warnings
      return;
    }
    this.updateBgmVolume();
    if (this.bgmTimer !== null || !this.bgmTheme) return;

    const pattern = BGM_PATTERNS[this.bgmTheme];
    const stepMs = Math.round((60 / pattern.bpm / 4) * 1000);
    this.scheduleBgmStep();
    this.bgmTimer = window.setInterval(() => {
      this.scheduleBgmStep();
    }, stepMs);
  }

  private scheduleBgmStep(): void {
    if (
      !this.ctx ||
      !this.bgmGain ||
      !this.bgmTheme ||
      this._muted ||
      !this._bgmEnabled ||
      this.ctx.state !== 'running'
    ) {
      return;
    }

    const pattern = BGM_PATTERNS[this.bgmTheme];
    const step = this.bgmStep % 16;
    const bar = Math.floor(this.bgmStep / 16) % 4;
    this.bgmStep += 1;

    // Gentle 4-bar harmonic lift on bar 2/3 for anime tension
    const transpose = bar === 2 ? 2 : bar === 3 ? -2 : 0;
    const now = this.ctx.currentTime + 0.01;
    const stepSec = 60 / pattern.bpm / 4;

    // 1. Driving bassline
    const bassMidi = pattern.bass[step];
    if (bassMidi > 0) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = pattern.bassWave;
      osc.frequency.setValueAtTime(midiToFreq(bassMidi + transpose), now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(480, now);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 0.92);
      osc.connect(filter).connect(gain).connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + stepSec * 0.95);
    }

    // 2. Shimmering arpeggio pulse
    const arpMidi = pattern.arp[step];
    if (arpMidi > 0) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = pattern.arpWave;
      osc.frequency.setValueAtTime(midiToFreq(arpMidi + transpose), now);
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 0.85);
      osc.connect(gain).connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + stepSec * 0.88);
    }

    // 3. Heroic synth melody lead
    const leadMidi = pattern.lead[step];
    if (leadMidi > 0) {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = pattern.leadWave;
      osc.frequency.setValueAtTime(midiToFreq(leadMidi + transpose), now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2100, now);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + stepSec * 1.65);
      osc.connect(filter).connect(gain).connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + stepSec * 1.7);
    }

    // 4. Crisp synth kick on beats 0, 4, 8, 12
    if (step % 4 === 0) {
      const kick = this.ctx.createOscillator();
      const kGain = this.ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(115, now);
      kick.frequency.exponentialRampToValueAtTime(36, now + 0.085);
      kGain.gain.setValueAtTime(0.24, now);
      kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      kick.connect(kGain).connect(this.bgmGain);
      kick.start(now);
      kick.stop(now + 0.095);
    }
  }

  unlock(): void {
    this._unlocked = true;
    const ctx = this.getOrCreateContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          this.syncBgmPlayback();
        })
        .catch(() => {});
    } else {
      this.syncBgmPlayback();
    }
  }

  playSwing(heavy = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(heavy ? 240 : 380, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 70 : 120, now + (heavy ? 0.14 : 0.08));
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.14 : 0.08));
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (heavy ? 0.15 : 0.09));
  }

  playHit(heavy = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Punchy low thud
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'square';
    osc.frequency.setValueAtTime(heavy ? 185 : 240, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + (heavy ? 0.19 : 0.1));
    gain.gain.setValueAtTime(heavy ? 0.22 : 0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.19 : 0.1));
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (heavy ? 0.2 : 0.11));

    // Extra sub-bass body punch on heavy/super impacts
    if (heavy) {
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(112, now);
      sub.frequency.exponentialRampToValueAtTime(32, now + 0.22);
      subGain.gain.setValueAtTime(0.24, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
      sub.connect(subGain).connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 0.24);
    }

    // Noise burst snap
    const bufSize = Math.floor(ctx.sampleRate * (heavy ? 0.12 : 0.06));
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(heavy ? 0.19 : 0.1, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.12 : 0.06));
    noise.connect(nGain).connect(ctx.destination);
    noise.start(now);
  }

  playCounterHit(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.playHit(true);
    // Crisp high-energy Sanctuary counter chime
    [1174.66, 1760, 2349.32].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.015);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, now + 0.22);
      gain.gain.setValueAtTime(0.11, now + idx * 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.015);
      osc.stop(now + 0.25);
    });
  }

  playBlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(720, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.08);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playParry(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [980, 1480, 2210].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.02);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.15, now + 0.28);
      gain.gain.setValueAtTime(0.12, now + idx * 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.02);
      osc.stop(now + 0.31);
    });
  }

  playSpecial(style: string): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const isCryo =
      style.includes('diamond') ||
      style.includes('aurora') ||
      style.includes('kalitso');
    const isChain =
      style.includes('nebula') ||
      style.includes('rolling') ||
      style.includes('thunder_wave') ||
      style.includes('chain');

    if (isCryo) {
      [880, 1320].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.03);
        osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + 0.25);
        gain.gain.setValueAtTime(0.11, now + idx * 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + idx * 0.03);
        osc.stop(now + 0.28);
      });
      return;
    }

    if (isChain) {
      [620, 1080, 1560].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.025);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.22);
        gain.gain.setValueAtTime(0.09, now + idx * 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + idx * 0.025);
        osc.stop(now + 0.25);
      });
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const isDragon = style.includes('dragon') || style.includes('sho_ryu');
    osc.type = isDragon ? 'sawtooth' : 'sine';
    osc.frequency.setValueAtTime(isDragon ? 150 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(isDragon ? 540 : 960, now + 0.22);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  playSuperActivate(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Cinematic sub-bass ignition drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.42);
    subGain.gain.setValueAtTime(0.28, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    sub.connect(subGain).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.46);

    // 2. Crisp anime flash whoosh noise sweep
    const bufSize = Math.floor(ctx.sampleRate * 0.22);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.sin((i / bufSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(2800, now + 0.2);
    filter.Q.value = 1.6;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.15, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    noise.connect(filter).connect(nGain).connect(ctx.destination);
    noise.start(now);

    // 3. Ascending Seventh Sense celestial fanfare chord
    const notes = [261.63, 392.0, 523.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.036);
      osc.frequency.exponentialRampToValueAtTime(f * 1.32, now + 0.54);
      gain.gain.setValueAtTime(0.12, now + idx * 0.036);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.036);
      osc.stop(now + 0.6);
    });
  }

  playVersusImpact(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Deep cinematic clash hit
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(150, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.5);
    subGain.gain.setValueAtTime(0.32, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    sub.connect(subGain).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.54);

    // 2. Heroic bronze-brass clash chord
    const freqs = [196.0, 293.66, 392.0, 587.33];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? 'sawtooth' : 'triangle';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.frequency.exponentialRampToValueAtTime(480, now + 0.65);

      osc.frequency.setValueAtTime(f, now);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.75);
    });
  }

  playAwakeningActivate(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Deep Sanctuary golden resonance impact
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(165, now);
    sub.frequency.exponentialRampToValueAtTime(38, now + 0.44);
    subGain.gain.setValueAtTime(0.3, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    sub.connect(subGain).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 0.48);

    // 2. Cosmic flare noise burst
    const bufSize = Math.floor(ctx.sampleRate * 0.26);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.sin((i / bufSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(680, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + 0.24);
    filter.Q.value = 1.8;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.16, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    noise.connect(filter).connect(nGain).connect(ctx.destination);
    noise.start(now);

    // 3. Shimmering golden 7th Sense celestial chime arpeggio
    const chimes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
    chimes.forEach((freq, idx) => {
      const start = now + idx * 0.032;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.06, start + 0.48);
      gain.gain.setValueAtTime(0.115, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.52);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.54);
    });
  }

  playKOImpact(isSuperFinish = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Massive shockwave bass boom
    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(isSuperFinish ? 165 : 135, now);
    boom.frequency.exponentialRampToValueAtTime(28, now + (isSuperFinish ? 0.72 : 0.52));
    boomGain.gain.setValueAtTime(isSuperFinish ? 0.34 : 0.28, now);
    boomGain.gain.exponentialRampToValueAtTime(0.001, now + (isSuperFinish ? 0.76 : 0.56));
    boom.connect(boomGain).connect(ctx.destination);
    boom.start(now);
    boom.stop(now + (isSuperFinish ? 0.78 : 0.58));

    // 2. Filtered detonation air roar
    const dur = isSuperFinish ? 0.45 : 0.3;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 1.35);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(isSuperFinish ? 2400 : 1600, now);
    lp.frequency.exponentialRampToValueAtTime(160, now + dur);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(isSuperFinish ? 0.24 : 0.18, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    noise.connect(lp).connect(nGain).connect(ctx.destination);
    noise.start(now);

    // 3. Resonant Sanctuary bronze gong / dramatic finish chord
    const partials = isSuperFinish
      ? [196, 293.66, 392, 587.33, 987.77]
      : [220, 329.63, 440, 659.25];
    partials.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx < 2 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + 0.02 + idx * 0.018);
      osc.frequency.exponentialRampToValueAtTime(
        freq * (isSuperFinish ? 1.04 : 0.94),
        now + (isSuperFinish ? 0.95 : 0.65)
      );
      gain.gain.setValueAtTime(0.11 / (1 + idx * 0.22), now + 0.02 + idx * 0.018);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + (isSuperFinish ? 0.98 : 0.68)
      );
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + 0.02 + idx * 0.018);
      osc.stop(now + (isSuperFinish ? 1.0 : 0.7));
    });
  }

  playRoundBell(isKO = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = isKO ? [220, 165, 110] : [523.25, 659.25];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isKO ? 'sawtooth' : 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.08);
      gain.gain.setValueAtTime(0.14, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.36);
    });
  }

  playMenuMove(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.045);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playMenuConfirm(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.04);
      gain.gain.setValueAtTime(0.09, now + idx * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.04 + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + idx * 0.04);
      osc.stop(now + idx * 0.04 + 0.15);
    });
  }
}

export const soundEngine = new SoundEngine();
