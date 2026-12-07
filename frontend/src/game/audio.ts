// Web Audio API 8-bit chiptune synthesizer for SFX & procedural BGM

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    slideTo?: number,
    delay = 0
  ) {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  playShoot() {
    this.playTone(520, 0.07, 'square', 0.04, 240);
  }

  playSword() {
    this.playTone(280, 0.1, 'sawtooth', 0.05, 110);
  }

  playExplosion() {
    this.playTone(130, 0.22, 'sawtooth', 0.09, 35);
    this.playTone(90, 0.25, 'triangle', 0.08, 28, 0.03);
  }

  playHit() {
    this.playTone(190, 0.05, 'triangle', 0.04, 90);
  }

  playHurt() {
    this.playTone(220, 0.14, 'sawtooth', 0.11, 75);
    this.playTone(150, 0.16, 'square', 0.09, 60, 0.08);
  }

  playPickup() {
    this.playTone(660, 0.06, 'square', 0.045, 880);
  }

  playCoin() {
    this.playTone(988, 0.06, 'square', 0.05);
    this.playTone(1318, 0.12, 'square', 0.05, undefined, 0.06);
  }

  playLevelUp() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => this.playTone(n, 0.11, 'square', 0.07, undefined, i * 0.07));
  }

  playFuse(isSuper: boolean) {
    const notes = isSuper ? [440, 554, 659, 880, 1108, 1318] : [440, 659, 880];
    notes.forEach((n, i) => this.playTone(n, 0.12, 'triangle', 0.09, undefined, i * 0.055));
  }

  playUltimate() {
    // Lin Enyu crying wave!
    this.playTone(740, 0.2, 'sawtooth', 0.1, 320);
    this.playTone(620, 0.25, 'square', 0.09, 180, 0.12);
    this.playTone(440, 0.35, 'triangle', 0.1, 90, 0.24);
  }

  playFreeze() {
    [1200, 1500, 1800, 1000].forEach((n, i) =>
      this.playTone(n, 0.1, 'sine', 0.06, n * 0.85, i * 0.05)
    );
  }

  playInvincible() {
    [523, 659, 784, 1046, 784, 1046].forEach((n, i) =>
      this.playTone(n, 0.08, 'square', 0.06, undefined, i * 0.055)
    );
  }

  playRevive() {
    [392, 523, 659, 784, 1046].forEach((n, i) =>
      this.playTone(n, 0.16, 'triangle', 0.1, undefined, i * 0.08)
    );
  }

  playDinoRoar() {
    this.playTone(140, 0.55, 'sawtooth', 0.14, 42);
    this.playTone(105, 0.65, 'square', 0.12, 34, 0.1);
    this.playTone(190, 0.4, 'sawtooth', 0.1, 55, 0.25);
  }

  playVictory() {
    const notes = [523, 523, 659, 784, 659, 1046];
    notes.forEach((n, i) => this.playTone(n, 0.15, 'square', 0.08, undefined, i * 0.1));
  }

  playGameOver() {
    const notes = [392, 349, 311, 261];
    notes.forEach((n, i) => this.playTone(n, 0.22, 'sawtooth', 0.08, n * 0.9, i * 0.18));
  }

  startBgm(stageId: number) {
    this.stopBgm();
    if (this.muted) return;
    // Simple playful 8-bit chiptune loop per stage
    const melodies: Record<number, number[]> = {
      1: [262, 330, 392, 330, 294, 349, 440, 349, 262, 330, 392, 523, 440, 392, 330, 294],
      2: [220, 262, 311, 262, 233, 277, 349, 277, 220, 311, 349, 330, 262, 247, 220, 196],
      3: [294, 349, 440, 523, 466, 392, 349, 330, 294, 440, 587, 523, 440, 392, 349, 330],
    };
    const notes = melodies[stageId] || melodies[1];
    this.bgmStep = 0;
    this.bgmTimer = window.setInterval(() => {
      if (this.muted) return;
      const n = notes[this.bgmStep % notes.length];
      this.playTone(n, 0.16, 'triangle', 0.025);
      if (this.bgmStep % 4 === 0) {
        this.playTone(n / 2, 0.18, 'square', 0.015);
      }
      this.bgmStep++;
    }, 240);
  }

  stopBgm() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopBgm();
    }
    return this.muted;
  }
}

export const soundEngine = new SoundEngine();
