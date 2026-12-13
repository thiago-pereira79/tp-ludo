/**
 * Pure Web Audio API tactical sound synthesizer for TP LUDO.
 * Zero external MP3 dependencies; works reliably offline and respects user mute preferences.
 */
class TacticalSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') {
      return null;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'sine',
    gainPeak = 0.08,
    delaySec = 0,
    endFreq?: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  playDiceRoll(): void {
    this.playTone(220, 0.06, 'triangle', 0.05, 0, 140);
    this.playTone(310, 0.05, 'triangle', 0.045, 0.06, 190);
    this.playTone(260, 0.07, 'triangle', 0.05, 0.13, 160);
  }

  playDiceSettle(isSix: boolean): void {
    if (isSix) {
      this.playTone(523.25, 0.14, 'triangle', 0.07, 0);
      this.playTone(659.25, 0.16, 'triangle', 0.07, 0.07);
      this.playTone(783.99, 0.22, 'sine', 0.08, 0.14);
    } else {
      this.playTone(340, 0.08, 'sine', 0.05, 0, 290);
    }
  }

  playStepHop(stepIdx = 0): void {
    const base = 360 + (stepIdx % 6) * 28;
    this.playTone(base, 0.055, 'sine', 0.045, 0, base * 1.12);
  }

  playCapture(): void {
    this.playTone(180, 0.16, 'sawtooth', 0.07, 0, 75);
    this.playTone(440, 0.12, 'triangle', 0.06, 0.04, 220);
  }

  playSafeSquare(): void {
    this.playTone(587.33, 0.14, 'sine', 0.05, 0);
    this.playTone(880, 0.18, 'sine', 0.045, 0.06);
  }

  playPieceFinished(): void {
    this.playTone(523.25, 0.14, 'sine', 0.07, 0);
    this.playTone(659.25, 0.14, 'sine', 0.07, 0.08);
    this.playTone(1046.5, 0.28, 'triangle', 0.08, 0.16);
  }

  playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.26, 'triangle', 0.08, i * 0.11);
    });
  }

  playDefeat(): void {
    this.playTone(392, 0.2, 'sine', 0.06, 0, 349.23);
    this.playTone(329.63, 0.32, 'sine', 0.06, 0.16, 261.63);
  }

  playTurnStart(): void {
    this.playTone(440, 0.07, 'sine', 0.035, 0, 493.88);
  }
}

export const soundEngine = new TacticalSoundEngine();
