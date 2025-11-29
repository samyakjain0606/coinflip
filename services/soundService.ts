export class SoundService {
  private audioContext: AudioContext | null = null;
  private isMuted: boolean = false;

  private getContext(): AudioContext | null {
    if (this.isMuted) return null;
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    // Resume context if it was suspended (browser policy)
    if (this.audioContext.state === 'suspended') {
      this.audioContext.resume().catch(e => console.error(e));
    }
    return this.audioContext;
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.isMuted && this.audioContext) {
      this.audioContext.suspend();
    } else if (!this.isMuted && this.audioContext) {
      this.audioContext.resume();
    }
    return this.isMuted;
  }

  public getMuteStatus(): boolean {
    return this.isMuted;
  }

  public playClick() {
    const ctx = this.getContext();
    if (!ctx) return;

    // Short, crisp "tick" / mechanical switch sound
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(600, t);
    osc.frequency.exponentialRampToValueAtTime(100, t + 0.05);

    gain.gain.setValueAtTime(0.05, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(t + 0.05);
  }

  public playFlip() {
    const ctx = this.getContext();
    if (!ctx) return;

    const t = ctx.currentTime;
    const duration = 1.5;

    // 1. The "Ping" - High pitched metallic impact
    const createPing = (freq: number, decay: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      
      gain.gain.setValueAtTime(0.05, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + decay);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + decay);
    };

    // Metallic overtones
    createPing(1200, 1.0); // Fundamental
    createPing(3200, 0.8); // High overtone
    createPing(4600, 0.6); // Higher overtone to cut through

    // 2. The "Flutter" - Simulating air resistance/spinning
    const noiseBufferSize = ctx.sampleRate * duration;
    const buffer = ctx.createBuffer(1, noiseBufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < noiseBufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    // Filter the noise to be "whooshy"
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1000, t);
    filter.Q.value = 1;
    // Sweep the filter up
    filter.frequency.linearRampToValueAtTime(3000, t + duration);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.05, t);
    noiseGain.gain.linearRampToValueAtTime(0, t + duration);

    // Add Tremolo (AM) to the noise to simulate rotation
    const tremolo = ctx.createOscillator();
    tremolo.frequency.setValueAtTime(10, t); // Start spinning slow
    tremolo.frequency.linearRampToValueAtTime(25, t + duration); // Spin faster
    const tremoloGain = ctx.createGain();
    tremoloGain.gain.value = 500; // Depth

    tremolo.connect(tremoloGain);
    // We can't easily AM noise gain directly without a complex node graph, 
    // so we'll just let the noise itself be the texture.
    // Simpler approach for "spinning" sound: Modulate a sine wave volume.
    
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(t);
    noise.stop(t + duration);
  }

  public playLand() {
    const ctx = this.getContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // 1. The "Clack" - Hard surface impact
    const impactOsc = ctx.createOscillator();
    const impactGain = ctx.createGain();
    
    impactOsc.frequency.setValueAtTime(200, t);
    impactOsc.frequency.exponentialRampToValueAtTime(50, t + 0.1);
    
    impactGain.gain.setValueAtTime(0.2, t);
    impactGain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

    impactOsc.connect(impactGain);
    impactGain.connect(ctx.destination);
    impactOsc.start(t);
    impactOsc.stop(t + 0.1);

    // 2. The "Jingle" - Coin settling
    const rattleCount = 3;
    for(let i=0; i<rattleCount; i++) {
        const time = t + 0.05 + (i * 0.06);
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.value = 2000 + (Math.random() * 500);
        g.gain.setValueAtTime(0.03 / (i+1), time);
        g.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + 0.05);
    }
  }

  public playWin() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    // Bright Major Arpeggio (Fanfare)
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C Major
    
    notes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.value = freq;

      const startTime = now + index * 0.1;
      const stopTime = startTime + 0.4;

      gain.gain.setValueAtTime(0.05, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, stopTime);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(startTime);
      osc.stop(stopTime);
    });
  }

  public playLoss() {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    
    // Sad "Womp Womp" descending slide
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.linearRampToValueAtTime(40, now + 0.6);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.linearRampToValueAtTime(0.001, now + 0.6);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.6);
  }
}

export const soundService = new SoundService();