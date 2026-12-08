import { Season } from './types';

// Web Audio API 8-bit/16-bit synthesizer with punchy weapon-matched SFX & 4 seasonal BGM themes

class SoundEngine {
  private ctx: AudioContext | null = null;
  public sfxMuted = false;
  public bgmMuted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private currentSeason: Season | null = null;
  private lastSfxTime: Record<string, number> = {};

  private ensureCtx(): AudioContext | null {
    if (!this.ctx && typeof window !== 'undefined') {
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

  private canPlaySfx(tag: string, minIntervalMs: number): boolean {
    if (this.sfxMuted) return false;
    const now = performance.now();
    const prev = this.lastSfxTime[tag] || 0;
    if (now - prev < minIntervalMs) return false;
    this.lastSfxTime[tag] = now;
    return true;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.08,
    slideTo?: number,
    delay = 0,
    isBgm = false
  ) {
    if (isBgm ? this.bgmMuted : this.sfxMuted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, freq), now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  private playNoise(duration: number, volume = 0.08, delay = 0) {
    if (this.sfxMuted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const gain = ctx.createGain();
    const now = ctx.currentTime + delay;
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    noise.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  // === Punchy Weapon-Matched SFX ===
  playShoot() {
    if (!this.canPlaySfx('shoot', 55)) return;
    this.playTone(620, 0.065, 'square', 0.045, 260);
  }

  playArrow() {
    if (!this.canPlaySfx('arrow', 50)) return;
    this.playTone(980, 0.055, 'triangle', 0.05, 420);
  }

  playSword() {
    if (!this.canPlaySfx('sword', 70)) return;
    // Whip/sword crack + whoosh
    this.playNoise(0.08, 0.065);
    this.playTone(340, 0.1, 'sawtooth', 0.06, 95);
  }

  playFireball() {
    if (!this.canPlaySfx('fire', 75)) return;
    this.playNoise(0.11, 0.055);
    this.playTone(240, 0.12, 'sawtooth', 0.055, 110);
  }

  playLightning() {
    if (!this.canPlaySfx('lightning', 80)) return;
    this.playNoise(0.09, 0.07);
    this.playTone(1350, 0.06, 'sawtooth', 0.06, 280);
    this.playTone(180, 0.14, 'triangle', 0.07, 55, 0.03);
  }

  playBounce() {
    if (!this.canPlaySfx('bounce', 65)) return;
    this.playTone(880, 0.06, 'sine', 0.05, 1280);
  }

  playExplosion() {
    if (!this.canPlaySfx('explosion', 75)) return;
    this.playNoise(0.22, 0.11);
    this.playTone(135, 0.24, 'sawtooth', 0.1, 32);
    this.playTone(85, 0.28, 'triangle', 0.09, 28, 0.02);
  }

  playHit(isCrit = false) {
    if (!this.canPlaySfx(isCrit ? 'crit' : 'hit', isCrit ? 45 : 35)) return;
    if (isCrit) {
      // Crisp weighty critical hit!
      this.playTone(260, 0.08, 'sawtooth', 0.08, 110);
      this.playTone(1180, 0.09, 'square', 0.065, 1560, 0.015);
    } else {
      // Tactile punchy impact thud
      this.playTone(210, 0.055, 'triangle', 0.065, 78);
      this.playNoise(0.035, 0.04);
    }
  }

  playHurt() {
    this.playNoise(0.12, 0.09);
    this.playTone(230, 0.15, 'sawtooth', 0.12, 70);
    this.playTone(145, 0.18, 'square', 0.1, 55, 0.07);
  }

  playPickup() {
    if (!this.canPlaySfx('pickup', 35)) return;
    this.playTone(720, 0.055, 'square', 0.045, 1020);
  }

  playCoin() {
    if (!this.canPlaySfx('coin', 40)) return;
    this.playTone(988, 0.055, 'square', 0.05);
    this.playTone(1318, 0.1, 'square', 0.05, undefined, 0.05);
  }

  playLevelUp() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => this.playTone(n, 0.11, 'square', 0.075, undefined, i * 0.065));
  }

  playFuse(isSuper: boolean) {
    const notes = isSuper ? [440, 554, 659, 880, 1108, 1318] : [440, 659, 880];
    notes.forEach((n, i) => this.playTone(n, 0.12, 'triangle', 0.095, undefined, i * 0.055));
  }

  playUltimate() {
    this.playNoise(0.3, 0.1);
    this.playTone(740, 0.2, 'sawtooth', 0.1, 320);
    this.playTone(620, 0.25, 'square', 0.09, 180, 0.12);
    this.playTone(440, 0.35, 'triangle', 0.1, 90, 0.24);
  }

  playFreeze() {
    [1200, 1500, 1800, 1000].forEach((n, i) =>
      this.playTone(n, 0.1, 'sine', 0.065, n * 0.85, i * 0.05)
    );
  }

  playInvincible() {
    [523, 659, 784, 1046, 784, 1046].forEach((n, i) =>
      this.playTone(n, 0.08, 'square', 0.065, undefined, i * 0.055)
    );
  }

  playRevive() {
    [392, 523, 659, 784, 1046].forEach((n, i) =>
      this.playTone(n, 0.16, 'triangle', 0.1, undefined, i * 0.08)
    );
  }

  playBossSpawn() {
    // Ominous dramatic mini-boss warning fanfare
    const notes = [196, 185, 174, 146];
    notes.forEach((n, i) => {
      this.playTone(n, 0.22, 'sawtooth', 0.1, n * 0.94, i * 0.18);
      this.playTone(n / 2, 0.24, 'square', 0.08, undefined, i * 0.18);
    });
  }

  playBossChest() {
    // Vampire Survivors-style celebratory treasure chest fanfare!
    const notes = [523, 659, 784, 1046, 880, 1046, 1318, 1568];
    notes.forEach((n, i) => this.playTone(n, 0.14, 'triangle', 0.09, undefined, i * 0.075));
  }

  playDinoRoar() {
    this.playNoise(0.45, 0.12);
    this.playTone(140, 0.55, 'sawtooth', 0.14, 42);
    this.playTone(105, 0.65, 'square', 0.12, 34, 0.1);
  }

  playVictory() {
    const notes = [523, 523, 659, 784, 659, 1046];
    notes.forEach((n, i) => this.playTone(n, 0.15, 'square', 0.085, undefined, i * 0.1));
  }

  playGameOver() {
    const notes = [392, 349, 311, 261];
    notes.forEach((n, i) => this.playTone(n, 0.22, 'sawtooth', 0.085, n * 0.9, i * 0.18));
  }

  // === 4 Distinct Seasonal BGM Themes (輕快 / 動感 / 柔和 / 晶瑩) ===
  setSeasonBgm(season: Season) {
    if (this.currentSeason === season && this.bgmTimer !== null) return;
    this.currentSeason = season;
    if (this.bgmMuted) {
      this.stopBgm(false);
      return;
    }
    this.startSeasonLoop(season);
  }

  private startSeasonLoop(season: Season) {
    this.stopBgm(false);
    if (this.bgmMuted) return;

    // Distinct tempo, waveform & mood per season!
    const configs: Record<
      Season,
      { tempoMs: number; lead: number[]; bass: number[]; leadWave: OscillatorType; vol: number }
    > = {
      // 🌸 Spring: 輕快活潑 (Upbeat bouncy C-major pentatonic)
      spring: {
        tempoMs: 210,
        lead: [523, 659, 784, 659, 880, 784, 659, 587, 523, 659, 784, 1046, 880, 784, 659, 587],
        bass: [262, 196, 220, 196],
        leadWave: 'triangle',
        vol: 0.03,
      },
      // ☀️ Summer: 動感熱血 (Energetic driving arcade rhythm)
      summer: {
        tempoMs: 175,
        lead: [330, 392, 440, 523, 440, 392, 494, 587, 523, 440, 392, 330, 392, 440, 523, 659],
        bass: [165, 165, 196, 220],
        leadWave: 'square',
        vol: 0.024,
      },
      // 🍁 Autumn: 柔和抒情 (Gentle mellow warm arpeggios)
      autumn: {
        tempoMs: 290,
        lead: [440, 523, 659, 587, 523, 440, 392, 440, 349, 440, 523, 494, 440, 392, 330, 392],
        bass: [220, 175, 196, 165],
        leadWave: 'sine',
        vol: 0.036,
      },
      // ❄️ Winter: 晶瑩柔和 (Crystalline music-box chimes)
      winter: {
        tempoMs: 265,
        lead: [784, 659, 587, 659, 880, 784, 659, 523, 698, 659, 587, 523, 587, 659, 784, 1046],
        bass: [262, 220, 175, 196],
        leadWave: 'sine',
        vol: 0.028,
      },
    };

    const cfg = configs[season];
    this.bgmStep = 0;
    this.bgmTimer = window.setInterval(() => {
      if (this.bgmMuted) return;
      const n = cfg.lead[this.bgmStep % cfg.lead.length];
      this.playTone(n, (cfg.tempoMs / 1000) * 0.82, cfg.leadWave, cfg.vol, undefined, 0, true);
      if (this.bgmStep % 4 === 0) {
        const b = cfg.bass[Math.floor(this.bgmStep / 4) % cfg.bass.length];
        this.playTone(b, (cfg.tempoMs / 1000) * 1.4, 'triangle', cfg.vol * 0.7, undefined, 0, true);
      }
      this.bgmStep++;
    }, cfg.tempoMs);
  }

  stopBgm(clearSeason = true) {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (clearSeason) {
      this.currentSeason = null;
    }
  }

  toggleBgm(): boolean {
    this.bgmMuted = !this.bgmMuted;
    if (this.bgmMuted) {
      this.stopBgm(false);
    } else if (this.currentSeason) {
      this.startSeasonLoop(this.currentSeason);
    }
    return this.bgmMuted;
  }

  toggleSfx(): boolean {
    this.sfxMuted = !this.sfxMuted;
    return this.sfxMuted;
  }
}

export const soundEngine = new SoundEngine();
