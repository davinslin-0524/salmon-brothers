import { Season } from './types';

// Web Audio API 8-bit/16-bit synthesizer with punchy weapon-matched SFX & 4 seasonal BGM themes

class SoundEngine {
  private ctx: AudioContext | null = null;
  public sfxMuted = false;
  public bgmMuted = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private nextBgmNoteTime = 0;
  private currentSeason: Season | null = null;
  private isBossBgm = false;
  private isLobbyBgm = false;
  private activeTrack: Season | 'boss' | 'lobby' | null = null;
  private pulse25: PeriodicWave | null = null;
  private pulse125: PeriodicWave | null = null;
  private bgmNoiseBuf: AudioBuffer | null = null;
  private lastSfxTime: Record<string, number> = {};

  constructor() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        this.bgmMuted = localStorage.getItem('salmon_bgm_muted') === '1';
        this.sfxMuted = localStorage.getItem('salmon_sfx_muted') === '1';
      }
    } catch {
      // ignore storage errors
    }
  }

  public unlockAudio() {
    const ctx = this.ensureCtx();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!this.bgmMuted && this.bgmTimer === null) {
      if (this.isBossBgm) this.startBgmTrack('boss');
      else if (this.currentSeason) this.startBgmTrack(this.currentSeason);
      else if (this.isLobbyBgm) this.startBgmTrack('lobby');
    }
  }

  private ensureChiptuneWaves(ctx: AudioContext) {
    if (!this.pulse25) {
      this.pulse25 = this.createPulseWave(ctx, 0.25);
    }
    if (!this.pulse125) {
      this.pulse125 = this.createPulseWave(ctx, 0.125);
    }
    if (!this.bgmNoiseBuf) {
      const len = Math.max(1, Math.floor(ctx.sampleRate * 0.2));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.bgmNoiseBuf = buf;
    }
  }

  private createPulseWave(ctx: AudioContext, duty: number): PeriodicWave {
    const harmonics = 32;
    const real = new Float32Array(harmonics);
    const imag = new Float32Array(harmonics);
    for (let n = 1; n < harmonics; n++) {
      real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty);
      imag[n] = 0;
    }
    return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
  }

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
    if (freq <= 0) return;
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
    if (isBgm) {
      // Gentle musical ADSR envelope so BGM sounds warm & smooth, never harsh!
      const atk = Math.min(0.025, duration * 0.2);
      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(volume, now + atk);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + duration);
    } else {
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    }
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playBgmPerc(kind: 'kick' | 'hat', volume = 0.022) {
    if (this.bgmMuted) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (kind === 'kick') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.13);
    } else {
      const dur = 0.035;
      const bufSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.value = 5500;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume * 0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
    }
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

  // === Punchy Weapon-Matched SFX (Distinct & Tactile Hit-Feel) ===
  playShoot() {
    if (!this.canPlaySfx('shoot', 55)) return;
    this.playTone(620, 0.065, 'square', 0.045, 260);
  }

  playWhip() {
    if (!this.canPlaySfx('whip', 55)) return;
    this.playNoise(0.065, 0.085);
    this.playTone(540, 0.085, 'sawtooth', 0.075, 115);
    this.playTone(1450, 0.045, 'triangle', 0.06, 420, 0.018);
  }

  playWand() {
    if (!this.canPlaySfx('wand', 45)) return;
    this.playTone(860, 0.065, 'triangle', 0.055, 1340);
    this.playTone(1240, 0.055, 'sine', 0.045, 680, 0.02);
  }

  playKnife() {
    if (!this.canPlaySfx('knife', 38)) return;
    this.playNoise(0.032, 0.045);
    this.playTone(1680, 0.045, 'triangle', 0.055, 580);
  }

  playAxeThrow() {
    if (!this.canPlaySfx('axe', 65)) return;
    this.playNoise(0.08, 0.055);
    this.playTone(250, 0.13, 'sawtooth', 0.07, 92);
    this.playTone(420, 0.09, 'triangle', 0.05, 175, 0.03);
  }

  playCross() {
    if (!this.canPlaySfx('cross', 65)) return;
    this.playTone(740, 0.08, 'sine', 0.055, 1180);
    this.playTone(1180, 0.1, 'triangle', 0.05, 590, 0.04);
  }

  playOrbitalHit() {
    if (!this.canPlaySfx('orbital_hit', 48)) return;
    this.playTone(320, 0.055, 'triangle', 0.065, 140);
    this.playTone(960, 0.05, 'sine', 0.045, 1320, 0.01);
  }

  playKillPop() {
    if (!this.canPlaySfx('kill_pop', 42)) return;
    this.playTone(185, 0.05, 'sine', 0.06, 62);
    this.playTone(680, 0.045, 'triangle', 0.04, 1080, 0.012);
  }

  playArrow() {
    if (!this.canPlaySfx('arrow', 50)) return;
    this.playTone(980, 0.055, 'triangle', 0.05, 420);
  }

  playSword() {
    if (!this.canPlaySfx('sword', 70)) return;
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

  playHit(isCrit = false, heavy = false) {
    if (!this.canPlaySfx(isCrit ? 'crit' : heavy ? 'heavy_hit' : 'hit', isCrit ? 42 : heavy ? 40 : 32)) return;
    if (isCrit) {
      this.playTone(170, 0.09, 'sine', 0.095, 52);
      this.playTone(310, 0.08, 'sawtooth', 0.08, 120);
      this.playTone(1240, 0.095, 'square', 0.065, 1720, 0.015);
    } else if (heavy) {
      this.playTone(165, 0.085, 'triangle', 0.09, 55);
      this.playNoise(0.05, 0.06);
      this.playTone(460, 0.05, 'sawtooth', 0.05, 180, 0.01);
    } else {
      this.playTone(215, 0.055, 'triangle', 0.072, 74);
      this.playNoise(0.036, 0.045);
    }
  }

  playHurt() {
    this.playNoise(0.12, 0.09);
    this.playTone(230, 0.15, 'sawtooth', 0.12, 70);
    this.playTone(145, 0.18, 'square', 0.1, 55, 0.07);
  }

  playManaWave(isSuper = false) {
    if (!this.canPlaySfx('manawave', 110)) return;
    this.playTone(isSuper ? 330 : 392, 0.14, 'triangle', 0.085, isSuper ? 660 : 587);
    this.playTone(isSuper ? 494 : 523, 0.18, 'sine', 0.07, isSuper ? 880 : 784, 0.04);
    this.playNoise(0.08, 0.04);
  }

  playPistolShot(high = false) {
    if (!this.canPlaySfx('pistol', 45)) return;
    this.playNoise(0.04, 0.075);
    this.playTone(high ? 640 : 480, 0.065, 'square', 0.07, high ? 190 : 140);
  }

  playPhieraggiBeam() {
    if (!this.canPlaySfx('phieraggi', 110)) return;
    this.playTone(220, 0.2, 'sawtooth', 0.085, 720);
    this.playTone(440, 0.18, 'triangle', 0.075, 1180, 0.03);
    this.playNoise(0.1, 0.05);
  }

  playDoveWing() {
    if (!this.canPlaySfx('dove', 70)) return;
    this.playTone(680, 0.07, 'sine', 0.055, 1020);
    this.playTone(540, 0.08, 'triangle', 0.05, 860, 0.03);
  }

  playHolySplash() {
    if (!this.canPlaySfx('holywater', 85)) return;
    this.playNoise(0.07, 0.055);
    this.playTone(880, 0.08, 'sine', 0.06, 460);
    this.playTone(1180, 0.1, 'triangle', 0.055, 1480, 0.035);
  }

  playRunetracer() {
    if (!this.canPlaySfx('runetracer', 65)) return;
    this.playTone(520, 0.08, 'sawtooth', 0.065, 1180);
    this.playTone(980, 0.09, 'triangle', 0.055, 1520, 0.025);
  }

  playSpringJump() {
    if (!this.canPlaySfx('spring', 120)) return;
    this.playTone(260, 0.14, 'sine', 0.09, 780);
    this.playTone(520, 0.12, 'triangle', 0.075, 1240, 0.04);
  }

  playCrateBreak() {
    if (!this.canPlaySfx('crate', 60)) return;
    this.playNoise(0.06, 0.075);
    this.playTone(210, 0.07, 'square', 0.06, 95);
    this.playTone(760, 0.07, 'triangle', 0.055, 1080, 0.03);
  }

  playPrismSplit() {
    if (!this.canPlaySfx('prism', 65)) return;
    this.playTone(1180, 0.08, 'sine', 0.065, 1760);
    this.playTone(1560, 0.1, 'triangle', 0.055, 2090, 0.03);
  }

  playArenaSummon() {
    this.playNoise(0.18, 0.08);
    this.playTone(130, 0.35, 'sawtooth', 0.09, 85);
    this.playTone(260, 0.25, 'triangle', 0.075, 390, 0.08);
  }

  playArenaShatter() {
    this.playNoise(0.14, 0.07);
    [523, 659, 784, 1046, 1318].forEach((n, i) =>
      this.playTone(n, 0.12, 'triangle', 0.075, n * 1.05, i * 0.045)
    );
  }

  playEventComplete() {
    [587, 740, 880, 1175].forEach((n, i) =>
      this.playTone(n, 0.14, 'triangle', 0.085, undefined, i * 0.06)
    );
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
    const notes = [196, 185, 174, 146];
    notes.forEach((n, i) => {
      this.playTone(n, 0.22, 'sawtooth', 0.1, n * 0.94, i * 0.18);
      this.playTone(n / 2, 0.24, 'square', 0.08, undefined, i * 0.18);
    });
  }

  playBossChest() {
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

  // === Rich 32-Bar Classic Pixel Town BGM (Lobby + Spring) + Seasonal & Boss Themes ===
  setLobbyBgm(active: boolean) {
    this.isLobbyBgm = active;
    if (!active) {
      if (this.activeTrack === 'lobby') {
        this.stopBgm(false);
      }
      return;
    }
    this.currentSeason = null;
    this.isBossBgm = false;
    if (this.bgmMuted) {
      this.stopBgm(false);
      return;
    }
    if (this.activeTrack === 'lobby' && this.bgmTimer !== null) return;
    this.startBgmTrack('lobby');
  }

  setSeasonBgm(season: Season) {
    this.isLobbyBgm = false;
    this.currentSeason = season;
    if (this.isBossBgm) return; // Boss theme takes priority while a Boss is alive!
    if (this.bgmMuted) {
      this.stopBgm(false);
      return;
    }
    this.startBgmTrack(season);
  }

  setBossBgm(active: boolean) {
    if (this.isBossBgm === active) return;
    this.isBossBgm = active;
    if (this.bgmMuted) {
      this.stopBgm(false);
      return;
    }
    if (active) {
      this.startBgmTrack('boss');
    } else if (this.currentSeason) {
      this.startBgmTrack(this.currentSeason);
    } else if (this.isLobbyBgm) {
      this.startBgmTrack('lobby');
    } else {
      this.stopBgm(false);
    }
  }

  private startSunnyVillageBgm(track: 'lobby' | 'spring') {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    this.ensureChiptuneWaves(ctx);
    const pulse25 = this.pulse25!;
    const pulse125 = this.pulse125!;
    const noiseBuf = this.bgmNoiseBuf!;

    // 《陽光新手村 · Sunny Starter Village》 C Major, 126 BPM, 32 bars (512 16th-note steps)
    const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
    const leadPhrases: [number, number][] = [
      // Section A (Bars 1-8): 晨曦村口
      [72, 3], [74, 1], [76, 2], [79, 2], [84, 4], [83, 2], [79, 2],
      [81, 3], [79, 1], [76, 2], [74, 2], [79, 6], [0, 2],
      [76, 3], [74, 1], [72, 2], [76, 2], [81, 4], [79, 2], [76, 2],
      [74, 4], [76, 2], [79, 2], [76, 6], [0, 2],
      [77, 3], [79, 1], [81, 2], [84, 2], [81, 4], [79, 2], [77, 2],
      [76, 3], [74, 1], [72, 2], [76, 2], [79, 6], [0, 2],
      [74, 2], [76, 2], [77, 2], [79, 2], [81, 4], [77, 2], [74, 2],
      [79, 6], [76, 2], [74, 4], [0, 2], [71, 1], [74, 1],
      // Section A' (Bars 9-16): 熱鬧市集
      [72, 3], [74, 1], [76, 2], [79, 2], [84, 4], [83, 2], [79, 2],
      [81, 3], [79, 1], [76, 2], [74, 2], [79, 4], [83, 2], [79, 2],
      [81, 3], [79, 1], [76, 2], [72, 2], [81, 4], [79, 2], [76, 2],
      [79, 4], [76, 2], [74, 2], [71, 4], [74, 2], [76, 2],
      [77, 3], [79, 1], [81, 2], [84, 2], [86, 4], [84, 2], [81, 2],
      [79, 2], [83, 2], [86, 2], [83, 2], [81, 4], [79, 2], [74, 2],
      [72, 6], [76, 2], [79, 4], [84, 4],
      [84, 6], [0, 2], [79, 2], [81, 2], [83, 2], [84, 2],
      // Section B (Bars 17-24): 冒險啟程
      [81, 6], [84, 2], [81, 4], [77, 4],
      [79, 6], [83, 2], [86, 4], [83, 4],
      [79, 3], [76, 1], [79, 2], [83, 2], [84, 4], [83, 2], [79, 2],
      [81, 6], [76, 2], [72, 4], [76, 4],
      [77, 3], [79, 1], [81, 2], [77, 2], [74, 4], [77, 2], [81, 2],
      [79, 3], [81, 1], [83, 2], [79, 2], [74, 4], [79, 4],
      [84, 6], [83, 2], [79, 4], [76, 4],
      [82, 4], [81, 2], [79, 2], [76, 4], [79, 2], [84, 2],
      // Section C (Bars 25-32): 旅店暖燈與重逢
      [81, 6], [84, 2], [86, 4], [84, 4],
      [80, 6], [84, 2], [82, 4], [80, 4],
      [79, 6], [76, 2], [72, 4], [76, 4],
      [79, 4], [77, 2], [76, 2], [73, 4], [76, 4],
      [74, 3], [76, 1], [77, 2], [81, 2], [79, 4], [77, 2], [74, 2],
      [79, 3], [77, 1], [74, 2], [71, 2], [74, 4], [79, 4],
      [72, 8], [76, 4], [79, 4],
      [74, 4], [79, 4], [83, 4], [0, 2], [71, 1], [74, 1],
    ];

    const bars: { bass: [number, number, number, number]; chord: [number, number, number, number] }[] = [
      // Section A
      { bass: [48, 55, 60, 55], chord: [60, 64, 67, 72] },
      { bass: [47, 55, 59, 55], chord: [59, 62, 67, 71] },
      { bass: [45, 52, 57, 52], chord: [57, 60, 64, 67] },
      { bass: [43, 52, 55, 50], chord: [55, 59, 64, 67] },
      { bass: [41, 48, 53, 48], chord: [57, 60, 65, 69] },
      { bass: [40, 48, 52, 48], chord: [55, 60, 64, 67] },
      { bass: [50, 57, 62, 53], chord: [57, 60, 62, 65] },
      { bass: [43, 50, 55, 47], chord: [55, 59, 62, 65] },
      // Section A'
      { bass: [48, 55, 60, 55], chord: [60, 64, 67, 72] },
      { bass: [47, 55, 59, 55], chord: [59, 62, 67, 71] },
      { bass: [45, 52, 57, 52], chord: [57, 60, 64, 67] },
      { bass: [43, 52, 55, 50], chord: [55, 59, 64, 67] },
      { bass: [41, 48, 53, 50], chord: [57, 60, 65, 69] },
      { bass: [43, 50, 55, 47], chord: [55, 59, 62, 65] },
      { bass: [48, 55, 52, 55], chord: [60, 64, 67, 72] },
      { bass: [48, 52, 55, 43], chord: [60, 64, 67, 72] },
      // Section B
      { bass: [41, 48, 53, 48], chord: [57, 60, 65, 69] },
      { bass: [43, 50, 55, 50], chord: [59, 62, 67, 71] },
      { bass: [40, 47, 52, 47], chord: [55, 59, 64, 67] },
      { bass: [45, 52, 57, 52], chord: [57, 60, 64, 69] },
      { bass: [50, 57, 53, 57], chord: [57, 60, 62, 65] },
      { bass: [43, 50, 55, 47], chord: [55, 59, 62, 65] },
      { bass: [48, 55, 60, 55], chord: [60, 64, 67, 72] },
      { bass: [48, 55, 58, 52], chord: [58, 60, 64, 67] },
      // Section C
      { bass: [41, 48, 53, 48], chord: [57, 60, 65, 69] },
      { bass: [41, 48, 53, 44], chord: [56, 60, 65, 68] },
      { bass: [40, 48, 55, 52], chord: [55, 60, 64, 67] },
      { bass: [45, 52, 55, 49], chord: [55, 57, 61, 64] },
      { bass: [50, 57, 53, 57], chord: [57, 60, 62, 65] },
      { bass: [43, 50, 55, 47], chord: [55, 59, 62, 65] },
      { bass: [48, 55, 60, 55], chord: [60, 64, 67, 72] },
      { bass: [43, 50, 55, 47], chord: [55, 59, 62, 65] },
    ];

    const leadMap = new Map<number, { note: number; dur: number }>();
    let cur = 0;
    for (const [note, dur] of leadPhrases) {
      if (note > 0) leadMap.set(cur, { note, dur });
      cur += dur;
    }
    const totalSteps = cur; // 512
    const stepDur = 60 / 126 / 4; // 126 BPM, 16th-note resolution
    // Balanced BGM volume so weapon SFX remain crisp during combat & cozy in lobby
    const masterScale = track === 'lobby' ? 0.34 : 0.28;
    const arpPat = [0, 1, 2, 3, 2, 1, 3, 2];
    const stabMap: Record<number, number> = { 2: 1, 6: 2, 10: 3, 14: 2 };

    this.activeTrack = track;
    this.bgmStep = 0;
    this.nextBgmNoteTime = ctx.currentTime + 0.06;

    this.bgmTimer = window.setInterval(() => {
      if (this.bgmMuted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      if (this.nextBgmNoteTime < now - 0.15) {
        this.nextBgmNoteTime = now + 0.04;
      }

      while (this.nextBgmNoteTime < now + 0.14) {
        const s = this.bgmStep % totalSteps;
        const t = this.nextBgmNoteTime;
        const bar = Math.floor(s / 16) % 32;
        const sub = s % 16;
        const info = bars[bar];

        // 1. Bright 25% Duty Square Wave Lead
        const leadEv = leadMap.get(s);
        if (leadEv) {
          const freq = midiToFreq(leadEv.note);
          const dur = leadEv.dur * stepDur * 0.9;
          const osc = this.ctx.createOscillator();
          osc.setPeriodicWave(pulse25);
          osc.frequency.setValueAtTime(freq, t);
          const g = this.ctx.createGain();
          const peak = 0.16 * masterScale;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(peak, t + 0.007);
          g.gain.exponentialRampToValueAtTime(peak * 0.65, t + Math.min(dur * 0.55, 0.16));
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.015);
          osc.connect(g);
          g.connect(this.ctx.destination);
          osc.start(t);
          osc.stop(t + dur + 0.025);
        }

        // 2. Interweaving 12.5% Duty Square Wave Counter-Harmony / Arpeggio
        const isChorus = bar >= 16;
        let cMidi = 0;
        let cDurSteps = 1.6;
        let cVol = 0.072;
        if (!isChorus) {
          if (sub in stabMap) {
            cMidi = info.chord[stabMap[sub]];
            cDurSteps = 1.4;
            cVol = 0.07;
          } else if (sub === 0 || sub === 8) {
            cMidi = info.chord[0];
            cDurSteps = 1.2;
            cVol = 0.052;
          }
        } else if (sub % 2 === 0) {
          cMidi = info.chord[arpPat[sub / 2]];
          cDurSteps = 1.8;
          cVol = 0.075;
        }
        if (cMidi > 0) {
          const dur = cDurSteps * stepDur;
          const osc = this.ctx.createOscillator();
          osc.setPeriodicWave(pulse125);
          osc.frequency.setValueAtTime(midiToFreq(cMidi), t);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(cVol * masterScale, t + 0.005);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(g);
          g.connect(this.ctx.destination);
          osc.start(t);
          osc.stop(t + dur + 0.02);
        }

        // 3. Bouncy Walking Triangle Wave Bass
        let bMidi = 0;
        let bDurSteps = 2.0;
        if (sub === 0) { bMidi = info.bass[0]; bDurSteps = 4.5; }
        else if (sub === 6) { bMidi = info.bass[1]; bDurSteps = 1.9; }
        else if (sub === 8) { bMidi = info.bass[2]; bDurSteps = 3.5; }
        else if (sub === 12) { bMidi = info.bass[1]; bDurSteps = 1.8; }
        else if (sub === 14) { bMidi = info.bass[3]; bDurSteps = 1.9; }
        if (bMidi > 0) {
          const dur = bDurSteps * stepDur;
          const osc = this.ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(midiToFreq(bMidi), t);
          const g = this.ctx.createGain();
          const peak = 0.26 * masterScale;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(peak, t + 0.008);
          g.gain.setValueAtTime(peak * 0.88, t + dur * 0.72);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(g);
          g.connect(this.ctx.destination);
          osc.start(t);
          osc.stop(t + dur + 0.02);
        }

        // 4. Crisp Chiptune Percussion
        if (sub === 0 || sub === 8 || (bar >= 8 && sub === 10)) {
          const osc = this.ctx.createOscillator();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(sub === 0 ? 155 : 130, t);
          osc.frequency.exponentialRampToValueAtTime(42, t + 0.075);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime((sub === 10 ? 0.11 : 0.18) * masterScale, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.085);
          osc.connect(g);
          g.connect(this.ctx.destination);
          osc.start(t);
          osc.stop(t + 0.09);
        }
        if (sub === 4 || sub === 12) {
          const src = this.ctx.createBufferSource();
          src.buffer = noiseBuf;
          const bp = this.ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(2400, t);
          bp.Q.setValueAtTime(0.9, t);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.07 * masterScale, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
          src.connect(bp);
          bp.connect(g);
          g.connect(this.ctx.destination);
          src.start(t);
          src.stop(t + 0.075);
        } else if (sub === 2 || sub === 6 || sub === 14) {
          const src = this.ctx.createBufferSource();
          src.buffer = noiseBuf;
          const hp = this.ctx.createBiquadFilter();
          hp.type = 'highpass';
          hp.frequency.setValueAtTime(6000, t);
          const g = this.ctx.createGain();
          g.gain.setValueAtTime(0.03 * masterScale, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
          src.connect(hp);
          hp.connect(g);
          g.connect(this.ctx.destination);
          src.start(t);
          src.stop(t + 0.035);
        }

        this.nextBgmNoteTime += stepDur;
        this.bgmStep = (this.bgmStep + 1) % totalSteps;
      }
    }, 25);
  }

  private startBgmTrack(track: Season | 'boss' | 'lobby') {
    this.stopBgm(false);
    if (this.bgmMuted) return;

    // Use our newly composed 《陽光新手村 · Sunny Starter Village》 for Lobby & Spring Town!
    if (track === 'lobby' || track === 'spring') {
      this.startSunnyVillageBgm(track);
      return;
    }

    this.activeTrack = track;

    type BgmSong = {
      tempoMs: number;
      lead: number[]; // 64 steps (0 = breath/rest)
      chords: [number, number, number][]; // 8 chords, 1 per 8 steps
      bass: number[]; // 8 bass roots, 1 per 8 steps
      leadWave: OscillatorType;
      shimmerOctave?: boolean;
      percMode: 'light' | 'energetic' | 'boss' | 'none';
      vol: number;
    };

    const songs: Record<Season | 'boss', BgmSong> = {
      // 🔥 BOSS BATTLE: 史詩熱血 Boss 戰專屬配樂 (D Minor: Dm - Bb - C - A7 - Dm - Gm - A7 - Dm)
      boss: {
        tempoMs: 132,
        leadWave: 'sawtooth',
        shimmerOctave: true,
        percMode: 'boss',
        vol: 0.026,
        chords: [
          [293.7, 349.2, 440.0], // Dm
          [233.1, 293.7, 349.2], // Bb
          [261.6, 329.6, 392.0], // C
          [220.0, 277.2, 329.6], // A
          [293.7, 349.2, 440.0], // Dm
          [196.0, 233.1, 293.7], // Gm
          [220.0, 277.2, 329.6], // A
          [293.7, 349.2, 440.0], // Dm
        ],
        bass: [146.8, 116.5, 130.8, 110.0, 146.8, 98.0, 110.0, 146.8],
        lead: [
          // Section A: urgent dramatic theme
          587, 0, 587, 659, 698, 659, 587, 440,
          466, 0, 587, 698, 659, 587, 523, 0,
          523, 0, 659, 784, 698, 659, 587, 523,
          554, 0, 440, 554, 659, 0, 440, 0,
          // Section B: intense heroic climax
          880, 0, 880, 932, 880, 784, 698, 659,
          784, 0, 698, 587, 698, 784, 880, 0,
          880, 784, 698, 659, 554, 659, 784, 880,
          587, 0, 698, 880, 1175, 0, 880, 0,
        ],
      },
      // 🌸 Spring: 輕快田園冒險 (C Major: C - G - Am - Em - F - C - Dm - G)
      spring: {
        tempoMs: 185,
        leadWave: 'triangle',
        percMode: 'light',
        vol: 0.036,
        chords: [
          [261.6, 329.6, 392.0], // C
          [246.9, 293.7, 392.0], // G
          [220.0, 261.6, 329.6], // Am
          [246.9, 329.6, 392.0], // Em
          [261.6, 349.2, 440.0], // F
          [261.6, 329.6, 392.0], // C
          [293.7, 349.2, 440.0], // Dm
          [246.9, 293.7, 392.0], // G
        ],
        bass: [130.8, 196.0, 220.0, 164.8, 174.6, 130.8, 146.8, 196.0],
        lead: [
          523, 659, 784, 0, 880, 784, 659, 523,
          587, 784, 659, 0, 587, 494, 392, 0,
          440, 523, 659, 0, 784, 659, 523, 440,
          494, 659, 784, 0, 659, 0, 587, 0,
          698, 880, 1046, 0, 880, 784, 698, 659,
          523, 659, 784, 1046, 880, 0, 784, 0,
          587, 698, 880, 0, 784, 698, 659, 587,
          784, 659, 587, 494, 587, 0, 523, 0,
        ],
      },
      // ☀️ Summer: 動感陽光冒險 (E Minor / G Major upbeat RPG groove)
      summer: {
        tempoMs: 155,
        leadWave: 'triangle',
        shimmerOctave: true,
        percMode: 'energetic',
        vol: 0.032,
        chords: [
          [246.9, 329.6, 392.0], // Em
          [261.6, 329.6, 392.0], // C
          [246.9, 293.7, 392.0], // G
          [293.7, 370.0, 440.0], // D
          [246.9, 329.6, 392.0], // Em
          [261.6, 329.6, 392.0], // C
          [220.0, 261.6, 329.6], // Am
          [246.9, 311.1, 370.0], // B7
        ],
        bass: [164.8, 130.8, 196.0, 146.8, 164.8, 130.8, 220.0, 123.5],
        lead: [
          659, 0, 784, 659, 587, 659, 784, 988,
          784, 0, 659, 523, 587, 659, 784, 0,
          784, 880, 988, 0, 880, 784, 659, 587,
          587, 740, 880, 0, 740, 0, 659, 0,
          988, 0, 880, 784, 659, 784, 988, 1175,
          1046, 0, 988, 784, 659, 0, 784, 0,
          880, 784, 659, 523, 659, 784, 880, 0,
          988, 880, 740, 659, 740, 0, 659, 0,
        ],
      },
      // 🍁 Autumn: 柔和抒情金秋 (A Minor warm acoustic ballad, no harsh drums)
      autumn: {
        tempoMs: 240,
        leadWave: 'sine',
        percMode: 'none',
        vol: 0.04,
        chords: [
          [220.0, 261.6, 329.6], // Am
          [174.6, 220.0, 261.6], // F
          [261.6, 329.6, 392.0], // C
          [196.0, 246.9, 293.7], // G
          [293.7, 349.2, 440.0], // Dm
          [220.0, 261.6, 329.6], // Am
          [164.8, 207.7, 246.9], // E
          [220.0, 261.6, 329.6], // Am
        ],
        bass: [110.0, 174.6, 130.8, 196.0, 146.8, 110.0, 164.8, 110.0],
        lead: [
          659, 0, 587, 523, 440, 0, 523, 0,
          523, 659, 698, 0, 659, 587, 523, 0,
          523, 0, 659, 784, 659, 0, 523, 0,
          587, 0, 494, 440, 392, 0, 0, 0,
          698, 0, 880, 784, 698, 659, 587, 0,
          659, 0, 523, 440, 523, 0, 659, 0,
          587, 659, 587, 494, 415, 0, 494, 587,
          523, 0, 440, 0, 440, 0, 0, 0,
        ],
      },
      // ❄️ Winter: 晶瑩八音盒雪夜 (C Major / A Minor music-box chimes)
      winter: {
        tempoMs: 220,
        leadWave: 'sine',
        shimmerOctave: true,
        percMode: 'none',
        vol: 0.032,
        chords: [
          [261.6, 329.6, 392.0], // C
          [246.9, 329.6, 392.0], // Em
          [261.6, 349.2, 440.0], // F
          [246.9, 293.7, 392.0], // G
          [220.0, 261.6, 329.6], // Am
          [261.6, 349.2, 440.0], // F
          [293.7, 349.2, 440.0], // Dm
          [246.9, 293.7, 392.0], // G
        ],
        bass: [130.8, 164.8, 174.6, 196.0, 220.0, 174.6, 146.8, 196.0],
        lead: [
          784, 0, 659, 784, 1046, 0, 784, 0,
          988, 0, 784, 659, 784, 0, 0, 0,
          880, 0, 784, 698, 659, 0, 523, 0,
          587, 659, 784, 0, 587, 0, 0, 0,
          1046, 0, 988, 880, 784, 0, 659, 0,
          698, 880, 1046, 0, 880, 0, 698, 0,
          587, 698, 880, 988, 1046, 0, 880, 0,
          784, 0, 659, 587, 523, 0, 0, 0,
        ],
      },
    };

    const song = songs[track];
    this.bgmStep = 0;
    const stepSec = song.tempoMs / 1000;

    this.bgmTimer = window.setInterval(() => {
      if (this.bgmMuted) return;
      const step = this.bgmStep % 64;
      const bar = Math.floor(step / 8); // 0..7
      const beatInBar = step % 8; // 0..7
      const chord = song.chords[bar];
      const bassRoot = song.bass[bar];

      // 1. Lead melody with natural breathing rests
      const leadNote = song.lead[step];
      if (leadNote > 0) {
        this.playTone(leadNote, stepSec * 1.35, song.leadWave, song.vol, undefined, 0, true);
        if (song.shimmerOctave && step % 2 === 0) {
          this.playTone(leadNote * 2, stepSec * 0.9, 'sine', song.vol * 0.22, undefined, 0, true);
        }
      }

      // 2. Flowing chord arpeggio accompaniment
      const arpNote = chord[beatInBar % 3];
      if (beatInBar % 2 === 0 || song.percMode === 'boss') {
        this.playTone(arpNote, stepSec * 1.4, 'sine', song.vol * 0.34, undefined, 0, true);
      }

      // 3. Bass groove (driving double-time in Boss mode!)
      if (song.percMode === 'boss') {
        if (beatInBar % 2 === 0) {
          this.playTone(
            beatInBar === 6 ? bassRoot * 1.5 : bassRoot,
            stepSec * 1.6,
            'triangle',
            song.vol * 0.95,
            undefined,
            0,
            true
          );
        }
      } else if (beatInBar === 0) {
        this.playTone(bassRoot, stepSec * 3.2, 'triangle', song.vol * 0.72, undefined, 0, true);
      } else if (beatInBar === 4) {
        this.playTone(bassRoot * 1.5, stepSec * 2.0, 'triangle', song.vol * 0.45, undefined, 0, true);
      }

      // 4. Rhythm
      if (song.percMode === 'boss') {
        if (beatInBar === 0 || beatInBar === 3 || beatInBar === 4) this.playBgmPerc('kick', 0.036);
        if (beatInBar % 2 === 1) this.playBgmPerc('hat', 0.022);
      } else if (song.percMode === 'energetic') {
        if (beatInBar === 0 || beatInBar === 4) this.playBgmPerc('kick', 0.028);
        if (beatInBar % 2 === 1) this.playBgmPerc('hat', 0.018);
      } else if (song.percMode === 'light') {
        if (beatInBar === 0) this.playBgmPerc('kick', 0.018);
        if (beatInBar === 2 || beatInBar === 6) this.playBgmPerc('hat', 0.012);
      }

      this.bgmStep++;
    }, song.tempoMs);
  }

  stopBgm(clearSeason = true) {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.activeTrack = null;
    this.nextBgmNoteTime = 0;
    if (clearSeason) {
      this.currentSeason = null;
      this.isBossBgm = false;
      this.isLobbyBgm = false;
    }
  }

  toggleBgm(): boolean {
    this.bgmMuted = !this.bgmMuted;
    try {
      localStorage.setItem('salmon_bgm_muted', this.bgmMuted ? '1' : '0');
    } catch {
      // ignore
    }
    if (this.bgmMuted) {
      this.stopBgm(false);
    } else if (this.isBossBgm) {
      this.startBgmTrack('boss');
    } else if (this.currentSeason) {
      this.startBgmTrack(this.currentSeason);
    } else if (this.isLobbyBgm) {
      this.startBgmTrack('lobby');
    }
    return this.bgmMuted;
  }

  toggleSfx(): boolean {
    this.sfxMuted = !this.sfxMuted;
    try {
      localStorage.setItem('salmon_sfx_muted', this.sfxMuted ? '1' : '0');
    } catch {
      // ignore
    }
    return this.sfxMuted;
  }
}

export const soundEngine = new SoundEngine();
