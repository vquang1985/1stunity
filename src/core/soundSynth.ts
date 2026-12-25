class SoundSynth {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.08, delay = 0) {
    const ctx = this.getCtx();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
      gain.gain.setValueAtTime(gainVal, ctx.currentTime + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + delay);
      osc.stop(ctx.currentTime + delay + duration);
    } catch {
      // Ignore audio errors in headless browsers
    }
  }

  playSwap() {
    this.tone(360, 0.07, 'triangle', 0.06);
  }

  playMatch(comboStep: number) {
    const base = 440 + Math.min(comboStep, 6) * 85;
    this.tone(base, 0.14, 'sine', 0.09);
    this.tone(base * 1.25, 0.16, 'triangle', 0.07, 0.05);
  }

  playSkill() {
    this.tone(523.25, 0.15, 'sawtooth', 0.07, 0);
    this.tone(659.25, 0.18, 'sawtooth', 0.07, 0.07);
    this.tone(783.99, 0.25, 'triangle', 0.09, 0.14);
  }

  playHit() {
    this.tone(150, 0.14, 'square', 0.08);
  }

  playVictory() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => this.tone(f, 0.22, 'triangle', 0.08, idx * 0.09));
  }

  playClick() {
    this.tone(620, 0.04, 'sine', 0.04);
  }
}

export const soundSynth = new SoundSynth();
