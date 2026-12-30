class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public volume = 0.7;
  private lastPlayed = new Map<string, number>();

  setVolume(v: number) {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0.7));
    this.volume = clamped;
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('zindan_sfx_volume', String(clamped));
      }
    } catch {
      // Ignore storage errors
    }
  }

  loadSavedVolume() {
    try {
      if (typeof window === 'undefined') return;
      const raw = window.localStorage.getItem('zindan_sfx_volume');
      if (raw !== null) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed)) {
          this.volume = Math.max(0, Math.min(1, parsed));
        }
      }
    } catch {
      // Ignore storage errors
    }
  }

  private canPlay(key: string, cooldownMs: number): boolean {
    if (!this.enabled || this.volume <= 0.005) return false;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastPlayed.get(key) ?? 0;
    if (now - prev < cooldownMs) return false;
    this.lastPlayed.set(key, now);
    return true;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || this.volume <= 0.005 || typeof window === 'undefined') return null;
    if (!this.ctx) {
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

  private tone(freq: number, duration: number, type: OscillatorType, gainVal = 0.05, slideTo?: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const scaledGain = Math.max(0.001, gainVal * this.volume);
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + duration);
      }
      gain.gain.setValueAtTime(scaledGain, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {
      // Ignore audio errors when context isn't unlocked yet
    }
  }

  playHit(isCrit = false) {
    if (!this.canPlay(isCrit ? 'crit' : 'hit', isCrit ? 65 : 75)) return;
    if (isCrit) {
      this.tone(540, 0.11, 'triangle', 0.06, 220);
      this.tone(880, 0.09, 'sine', 0.04, 1200);
    } else {
      this.tone(240, 0.07, 'triangle', 0.035, 110);
    }
  }

  playSkill() {
    if (!this.canPlay('skill', 90)) return;
    this.tone(330, 0.16, 'sawtooth', 0.04, 660);
  }

  playLevelUp() {
    if (!this.canPlay('levelup', 220)) return;
    this.tone(440, 0.14, 'triangle', 0.06);
    setTimeout(() => this.tone(554, 0.14, 'triangle', 0.06), 90);
    setTimeout(() => this.tone(659, 0.25, 'triangle', 0.07), 180);
  }

  playLoot() {
    if (!this.canPlay('loot', 85)) return;
    this.tone(720, 0.09, 'sine', 0.04, 1080);
  }

  playFuse() {
    if (!this.canPlay('fuse', 120)) return;
    this.tone(380, 0.18, 'sine', 0.06, 760);
    setTimeout(() => this.tone(760, 0.22, 'triangle', 0.06, 1140), 120);
  }

  playBossHorn() {
    if (!this.canPlay('bosshorn', 500)) return;
    this.tone(110, 0.45, 'sawtooth', 0.06, 85);
  }

  playBossTelegraph() {
    if (!this.canPlay('telegraph', 1400)) return;
    this.tone(190, 0.16, 'sawtooth', 0.055, 290);
    setTimeout(() => this.tone(290, 0.22, 'triangle', 0.06, 440), 120);
  }

  playPhaseShift() {
    if (!this.canPlay('phaseshift', 600)) return;
    this.tone(95, 0.35, 'sawtooth', 0.075, 48);
    setTimeout(() => this.tone(260, 0.22, 'triangle', 0.065, 520), 90);
    setTimeout(() => this.tone(520, 0.34, 'sine', 0.07, 1040), 200);
  }

  playItemLock(locked: boolean) {
    if (!this.canPlay('lock', 60)) return;
    if (locked) {
      this.tone(520, 0.06, 'triangle', 0.045, 760);
      setTimeout(() => this.tone(760, 0.08, 'sine', 0.045), 55);
    } else {
      this.tone(680, 0.07, 'triangle', 0.04, 420);
    }
  }

  playSalvageCrisp() {
    if (!this.canPlay('salvage', 100)) return;
    this.tone(420, 0.06, 'square', 0.03, 210);
    setTimeout(() => this.tone(860, 0.11, 'triangle', 0.045, 1180), 45);
  }

  playLegendaryDrop() {
    if (!this.canPlay('legendary', 350)) return;
    this.tone(587, 0.16, 'triangle', 0.07);
    setTimeout(() => this.tone(784, 0.18, 'triangle', 0.07), 90);
    setTimeout(() => this.tone(1046, 0.24, 'sine', 0.08), 180);
    setTimeout(() => this.tone(1318, 0.35, 'sine', 0.06), 270);
  }

  playGoblin() {
    if (!this.canPlay('goblin', 300)) return;
    this.tone(680, 0.09, 'square', 0.04, 960);
    setTimeout(() => this.tone(920, 0.1, 'square', 0.04, 1280), 80);
  }

  playEnrage() {
    if (!this.canPlay('enrage', 500)) return;
    this.tone(150, 0.28, 'sawtooth', 0.07, 90);
    setTimeout(() => this.tone(210, 0.32, 'sawtooth', 0.06, 120), 130);
  }

  playStaggerBreak() {
    if (!this.canPlay('stagger', 400)) return;
    this.tone(180, 0.14, 'sawtooth', 0.08, 60);
    setTimeout(() => this.tone(520, 0.18, 'triangle', 0.07, 1040), 70);
    setTimeout(() => this.tone(880, 0.26, 'sine', 0.06, 1320), 140);
  }

  playUltimate() {
    if (!this.canPlay('ult', 300)) return;
    this.tone(220, 0.2, 'sawtooth', 0.08, 55);
    setTimeout(() => this.tone(330, 0.18, 'triangle', 0.07, 660), 90);
    setTimeout(() => this.tone(660, 0.28, 'sine', 0.08, 1320), 190);
    setTimeout(() => this.tone(990, 0.35, 'sine', 0.06, 1480), 310);
  }

  playReaction() {
    if (!this.canPlay('reaction', 90)) return;
    this.tone(620, 0.11, 'sine', 0.05, 1180);
    setTimeout(() => this.tone(930, 0.14, 'triangle', 0.05, 420), 60);
  }

  playUpgradeSuccess() {
    if (!this.canPlay('upgrade', 90)) return;
    this.tone(523, 0.12, 'triangle', 0.06);
    setTimeout(() => this.tone(659, 0.13, 'triangle', 0.06), 75);
    setTimeout(() => this.tone(784, 0.18, 'sine', 0.07), 150);
  }

  playStoneCrack() {
    if (!this.canPlay('crack', 90)) return;
    this.tone(980, 0.06, 'square', 0.035, 320);
    setTimeout(() => this.tone(540, 0.09, 'triangle', 0.04, 180), 40);
  }

  playChestOpen() {
    if (!this.canPlay('chest', 140)) return;
    this.tone(392, 0.12, 'triangle', 0.05, 523);
    setTimeout(() => this.tone(587, 0.16, 'triangle', 0.06, 784), 90);
    setTimeout(() => this.tone(1046, 0.28, 'sine', 0.06), 190);
  }

  playExtract() {
    if (!this.canPlay('extract', 140)) return;
    this.tone(440, 0.16, 'sine', 0.06, 880);
    setTimeout(() => this.tone(660, 0.2, 'triangle', 0.06, 1320), 120);
  }

  playMarketChime() {
    if (!this.canPlay('market', 120)) return;
    this.tone(740, 0.1, 'sine', 0.045);
    setTimeout(() => this.tone(1108, 0.18, 'sine', 0.05), 80);
  }
}

export const sound = new SoundEngine();
sound.loadSavedVolume();
