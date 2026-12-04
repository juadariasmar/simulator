class MotorAudioSynthesizer {
  private ctx: AudioContext | null = null;
  private osc1: OscillatorNode | null = null;
  private osc2: OscillatorNode | null = null;
  private gainNode: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private isMuted: boolean = false;
  private isRunning: boolean = false;

  public init() {
    if (this.ctx) return;
    try {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioContextClass();

      this.gainNode = this.ctx.createGain();
      this.gainNode.gain.value = 0.0;

      this.filterNode = this.ctx.createBiquadFilter();
      this.filterNode.type = 'lowpass';
      this.filterNode.frequency.value = 1200;

      // Primary motor whine (sawtooth for rich harmonics)
      this.osc1 = this.ctx.createOscillator();
      this.osc1.type = 'sawtooth';
      this.osc1.frequency.value = 80;
      this.osc1.connect(this.filterNode);

      // Secondary sub-oscillator for body resonance
      this.osc2 = this.ctx.createOscillator();
      this.osc2.type = 'triangle';
      this.osc2.frequency.value = 40;
      this.osc2.connect(this.filterNode);

      this.filterNode.connect(this.gainNode);
      this.gainNode.connect(this.ctx.destination);

      this.osc1.start();
      this.osc2.start();
      this.isRunning = true;
    } catch (e) {
      console.warn('Web Audio API not supported or blocked:', e);
    }
  }

  public update(throttle: number, armed: boolean) {
    if (!this.ctx || !this.gainNode || !this.osc1 || !this.osc2 || !this.filterNode) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    if (!armed || this.isMuted || throttle <= 0.02) {
      this.gainNode.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
      return;
    }

    // Target frequency mapping (from 150 Hz idle to 1200 Hz max RPM)
    const targetFreq = 150 + throttle * 1050;
    this.osc1.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.03);
    this.osc2.frequency.setTargetAtTime(targetFreq * 0.5, this.ctx.currentTime, 0.03);

    // Filter cutoff opens up with throttle
    const targetFilter = 400 + throttle * 3500;
    this.filterNode.frequency.setTargetAtTime(targetFilter, this.ctx.currentTime, 0.03);

    // Volume scales with throttle
    const targetGain = 0.05 + throttle * 0.25;
    this.gainNode.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.05);
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.isMuted && this.gainNode && this.ctx) {
      this.gainNode.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
    }
    return this.isMuted;
  }

  public stop() {
    if (this.ctx && this.isRunning) {
      this.ctx.close();
      this.isRunning = false;
    }
  }
}

export const motorAudio = new MotorAudioSynthesizer();
