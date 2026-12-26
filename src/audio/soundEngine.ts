/**
 * Procedural Minecraft-inspired 8-bit / blocky SFX via Web Audio API.
 * Zero external audio files required; unlocks smoothly on first user gesture.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lastStepTime = 0;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
    this.ensureContext();
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'square',
    gainPeak = 0.12,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public click(): void {
    this.playTone(540, 420, 0.055, 'square', 0.08);
  }

  public kick(): void {
    this.playTone(170, 58, 0.11, 'triangle', 0.22);
    this.playTone(260, 110, 0.06, 'square', 0.07);
  }

  public hit(): void {
    this.playTone(220, 75, 0.12, 'sawtooth', 0.15);
  }

  public whistle(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.42;

    // Realistic Fox-40 / Acme Thunderer dual-chamber referee pea whistle
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, now);
    masterGain.gain.linearRampToValueAtTime(0.24, now + 0.018);
    masterGain.gain.setValueAtTime(0.21, now + 0.14);
    masterGain.gain.linearRampToValueAtTime(0.25, now + 0.2);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    // Slight stadium acoustic filter to round harsh digital edges
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(5200, now);
    masterGain.connect(lowpass);
    lowpass.connect(ctx.destination);

    // Dual resonating whistle chambers (2820 Hz & 3090 Hz)
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(2820, now);
    osc1.frequency.linearRampToValueAtTime(2910, now + 0.09);
    osc1.frequency.linearRampToValueAtTime(2780, now + dur);

    osc2.frequency.setValueAtTime(3090, now);
    osc2.frequency.linearRampToValueAtTime(3185, now + 0.09);
    osc2.frequency.linearRampToValueAtTime(3040, now + dur);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.32, now);

    // Cork pea ~39 Hz warble/trill FM + AM modulation
    const trillOsc = ctx.createOscillator();
    trillOsc.type = 'sine';
    trillOsc.frequency.setValueAtTime(39, now);

    const fmDepth = ctx.createGain();
    fmDepth.gain.setValueAtTime(115, now);
    trillOsc.connect(fmDepth);
    fmDepth.connect(osc1.frequency);
    fmDepth.connect(osc2.frequency);

    const amDepth = ctx.createGain();
    amDepth.gain.setValueAtTime(0.06, now);
    trillOsc.connect(amDepth);
    amDepth.connect(masterGain.gain);

    // Bandpass-filtered breath/turbulence air hiss inside the whistle chamber
    const noiseLen = Math.floor(ctx.sampleRate * dur);
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;

    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.setValueAtTime(2950, now);
    band.Q.setValueAtTime(2.6, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.08, now);

    osc1.connect(masterGain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(masterGain);
    noiseSrc.connect(band);
    band.connect(noiseGain);
    noiseGain.connect(masterGain);

    osc1.start(now);
    osc2.start(now);
    trillOsc.start(now);
    noiseSrc.start(now);

    const stopAt = now + dur + 0.03;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    trillOsc.stop(stopAt);
    noiseSrc.stop(stopAt);
  }

  public fireworkBurst(delaySec = 0, pitchMul = 1): void {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const t0 = ctx.currentTime + delaySec;

    // 1) Low mortar boom thump
    const boomOsc = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boomOsc.type = 'sine';
    boomOsc.frequency.setValueAtTime(140 * pitchMul, t0);
    boomOsc.frequency.exponentialRampToValueAtTime(42, t0 + 0.19);
    boomGain.gain.setValueAtTime(0.001, t0);
    boomGain.gain.linearRampToValueAtTime(0.16, t0 + 0.015);
    boomGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
    boomOsc.connect(boomGain);
    boomGain.connect(ctx.destination);
    boomOsc.start(t0);
    boomOsc.stop(t0 + 0.24);

    // 2) Crisp filtered starburst crackle
    const dur = 0.26;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 2.2);
      const sparkle = i % 19 < 3 ? 1.35 : 0.7;
      data[i] = (Math.random() * 2 - 1) * env * sparkle;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2400 * pitchMul, t0);
    hp.Q.setValueAtTime(1.2, t0);
    const cGain = ctx.createGain();
    cGain.gain.setValueAtTime(0.11, t0);
    cGain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(hp);
    hp.connect(cGain);
    cGain.connect(ctx.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  public goal(): void {
    this.playTone(392, 392, 0.12, 'square', 0.12, 0);
    this.playTone(523.25, 523.25, 0.12, 'square', 0.12, 0.12);
    this.playTone(659.25, 659.25, 0.14, 'square', 0.13, 0.24);
    this.playTone(783.99, 783.99, 0.34, 'square', 0.14, 0.38);
  }

  public goalHorn(): void {
    // Deep punchy Rocket League-style stadium foghorn + sub explosion rumble
    this.playTone(110, 108, 0.95, 'sawtooth', 0.18, 0);
    this.playTone(164.81, 162, 0.95, 'sawtooth', 0.14, 0);
    this.playTone(220, 216, 0.9, 'square', 0.1, 0.02);
    this.playTone(110, 106, 0.85, 'sawtooth', 0.16, 0.52);
    this.playTone(164.81, 160, 0.85, 'sawtooth', 0.12, 0.52);
    this.fireworkBurst(0.0, 0.65);
    this.fireworkBurst(0.16, 0.85);
  }

  public gunShot(): void {
    this.playTone(260, 68, 0.09, 'sawtooth', 0.13, 0);
    this.playTone(120, 48, 0.08, 'square', 0.08, 0);
  }

  public slap(): void {
    this.playTone(900, 180, 0.08, 'sawtooth', 0.15, 0);
    this.playTone(320, 120, 0.06, 'triangle', 0.14, 0.02);
  }

  public bonk(): void {
    this.playTone(540, 210, 0.16, 'triangle', 0.19, 0);
    this.playTone(1080, 480, 0.1, 'sine', 0.1, 0);
  }

  public splat(): void {
    this.playTone(290, 95, 0.14, 'sawtooth', 0.14, 0);
    this.playTone(180, 65, 0.16, 'triangle', 0.12, 0.03);
  }

  public squeak(): void {
    this.playTone(620, 1180, 0.09, 'sine', 0.13, 0);
    this.playTone(1140, 560, 0.11, 'sine', 0.12, 0.07);
  }

  public frost(): void {
    this.playTone(880, 1320, 0.09, 'sine', 0.09, 0);
    this.playTone(1180, 640, 0.12, 'triangle', 0.08, 0.04);
  }

  public boostPad(): void {
    this.playTone(330, 880, 0.16, 'triangle', 0.11, 0);
    this.playTone(440, 1100, 0.18, 'sine', 0.08, 0.04);
  }

  public footstep(surface: 'grass' | 'wood' | 'stone' = 'grass'): void {
    const now = performance.now();
    if (now - this.lastStepTime < 220) return;
    this.lastStepTime = now;
    if (surface === 'wood') {
      this.playTone(145, 95, 0.045, 'triangle', 0.045);
    } else if (surface === 'stone') {
      this.playTone(210, 130, 0.04, 'square', 0.03);
    } else {
      this.playTone(115, 75, 0.045, 'triangle', 0.038);
    }
  }

  public blockPlace(): void {
    this.playTone(190, 260, 0.07, 'square', 0.1);
  }

  public blockBreak(): void {
    this.playTone(160, 62, 0.11, 'sawtooth', 0.13);
  }

  public bedBreak(): void {
    this.playTone(130, 55, 0.35, 'sawtooth', 0.2, 0);
    this.playTone(95, 45, 0.45, 'square', 0.16, 0.12);
  }

  public pickup(): void {
    this.playTone(660, 990, 0.09, 'sine', 0.09);
  }

  public countdownTick(): void {
    this.playTone(440, 440, 0.07, 'square', 0.08);
  }

  public chestOpen(): void {
    this.playTone(220, 330, 0.09, 'triangle', 0.11, 0);
    this.playTone(330, 440, 0.11, 'triangle', 0.1, 0.08);
  }

  public horn(): void {
    this.playTone(220, 220, 0.25, 'sawtooth', 0.12, 0);
    this.playTone(330, 330, 0.25, 'sawtooth', 0.09, 0.02);
    this.playTone(220, 200, 0.45, 'sawtooth', 0.13, 0.28);
  }

  public cheer(): void {
    this.playTone(330, 520, 0.14, 'triangle', 0.1, 0);
    this.playTone(440, 660, 0.16, 'triangle', 0.1, 0.08);
    this.playTone(587, 880, 0.22, 'sine', 0.11, 0.16);
  }

  public flare(): void {
    this.playTone(150, 540, 0.28, 'sawtooth', 0.09, 0);
    this.playTone(540, 280, 0.22, 'triangle', 0.08, 0.26);
  }

  public trickKick(): void {
    this.playTone(210, 620, 0.14, 'sawtooth', 0.14, 0);
    this.playTone(140, 52, 0.13, 'triangle', 0.22, 0.03);
    this.playTone(520, 860, 0.11, 'sine', 0.1, 0.06);
  }

  public tagOut(): void {
    this.playTone(340, 140, 0.18, 'sawtooth', 0.16, 0);
    this.playTone(220, 95, 0.24, 'square', 0.13, 0.1);
  }

  public quizCorrect(): void {
    this.playTone(523.25, 523.25, 0.1, 'triangle', 0.12, 0);
    this.playTone(659.25, 659.25, 0.12, 'triangle', 0.13, 0.09);
    this.playTone(783.99, 783.99, 0.18, 'sine', 0.13, 0.18);
  }

  public quizWrong(): void {
    this.playTone(210, 175, 0.15, 'sawtooth', 0.11, 0);
    this.playTone(165, 115, 0.22, 'square', 0.1, 0.12);
  }

  public potatoBoom(): void {
    this.playTone(150, 34, 0.42, 'sawtooth', 0.28, 0);
    this.playTone(92, 26, 0.55, 'triangle', 0.26, 0.04);
    this.playTone(440, 88, 0.24, 'square', 0.14, 0.02);
  }
}

export const soundEngine = new SoundEngine();
