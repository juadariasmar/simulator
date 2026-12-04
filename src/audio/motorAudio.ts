import { computeAudioTelemetryParams } from '../physics/droneTelemetry';

export interface DynamicAudioTelemetry {
  angularSpeedRad?: number;
  verticalSpeedMps?: number;
  airspeedMps?: number;
}

class MotorAudioSynthesizer {
  private ctx: AudioContext | null = null;
  private osc1: OscillatorNode | null = null;
  private osc2: OscillatorNode | null = null;
  private osc3: OscillatorNode | null = null;
  private gainNode: GainNode | null = null;
  private filterNode: BiquadFilterNode | null = null;

  private noiseSource: AudioBufferSourceNode | null = null;
  private propwashFilter: BiquadFilterNode | null = null;
  private propwashGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;

  private isMuted: boolean = false;
  private isRunning: boolean = false;

  public init() {
    if (this.ctx) return;
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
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

      // Third detuned motor pair oscillator for multi-rotor beating during maneuvers
      this.osc3 = this.ctx.createOscillator();
      this.osc3.type = 'sawtooth';
      this.osc3.frequency.value = 80;
      this.osc3.detune.value = 6;
      const osc3Trim = this.ctx.createGain();
      osc3Trim.gain.value = 0.55;
      this.osc3.connect(osc3Trim);
      osc3Trim.connect(this.filterNode);

      this.filterNode.connect(this.gainNode);
      this.gainNode.connect(this.ctx.destination);

      // Pre-allocated 2-second white noise buffer for propwash and airspeed rush
      const bufferSize = this.ctx.sampleRate * 2;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      this.noiseSource = this.ctx.createBufferSource();
      this.noiseSource.buffer = noiseBuffer;
      this.noiseSource.loop = true;

      this.propwashFilter = this.ctx.createBiquadFilter();
      this.propwashFilter.type = 'bandpass';
      this.propwashFilter.frequency.value = 320;
      this.propwashFilter.Q.value = 2.4;

      this.propwashGain = this.ctx.createGain();
      this.propwashGain.gain.value = 0.0;

      this.noiseSource.connect(this.propwashFilter);
      this.propwashFilter.connect(this.propwashGain);
      this.propwashGain.connect(this.ctx.destination);

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 1100;
      this.windFilter.Q.value = 0.9;

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.0;

      this.noiseSource.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.ctx.destination);

      this.osc1.start();
      this.osc2.start();
      this.osc3.start();
      this.noiseSource.start();
      this.isRunning = true;
    } catch (e) {
      console.warn('Web Audio API not supported or blocked:', e);
    }
  }

  public update(throttle: number, armed: boolean, telemetry?: DynamicAudioTelemetry) {
    if (
      !this.ctx ||
      !this.gainNode ||
      !this.osc1 ||
      !this.osc2 ||
      !this.osc3 ||
      !this.filterNode ||
      !this.propwashFilter ||
      !this.propwashGain ||
      !this.windFilter ||
      !this.windGain
    ) {
      return;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;

    if (!armed || this.isMuted || throttle <= 0.02) {
      this.gainNode.gain.setTargetAtTime(0, now, 0.05);
      this.propwashGain.gain.setTargetAtTime(0, now, 0.05);
      this.windGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    const params = computeAudioTelemetryParams({
      throttle,
      armed,
      angularSpeedRad: telemetry?.angularSpeedRad ?? 0,
      verticalSpeedMps: telemetry?.verticalSpeedMps ?? 0,
      airspeedMps: telemetry?.airspeedMps ?? 0,
    });

    this.osc1.frequency.setTargetAtTime(params.baseFreqHz, now, 0.03);
    this.osc2.frequency.setTargetAtTime(params.subFreqHz, now, 0.03);
    this.osc3.frequency.setTargetAtTime(params.baseFreqHz, now, 0.03);
    this.osc3.detune.setTargetAtTime(params.detuneCents, now, 0.04);

    this.filterNode.frequency.setTargetAtTime(params.filterCutoffHz, now, 0.03);
    this.gainNode.gain.setTargetAtTime(params.masterGain, now, 0.05);

    this.propwashFilter.frequency.setTargetAtTime(params.propwashFilterHz, now, 0.04);
    this.propwashGain.gain.setTargetAtTime(params.propwashGain, now, 0.04);

    this.windFilter.frequency.setTargetAtTime(params.windFilterHz, now, 0.05);
    this.windGain.gain.setTargetAtTime(params.windGain, now, 0.05);
  }

  public playGateChime(lapCompleted: boolean = false) {
    if (this.isMuted) return;
    if (!this.ctx) {
      this.init();
    }
    if (!this.ctx) return;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const notes = lapCompleted ? [587.33, 783.99, 1046.5] : [523.25, 783.99];

    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const start = now + idx * 0.075;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.isMuted && this.ctx) {
      const now = this.ctx.currentTime;
      this.gainNode?.gain.setTargetAtTime(0, now, 0.02);
      this.propwashGain?.gain.setTargetAtTime(0, now, 0.02);
      this.windGain?.gain.setTargetAtTime(0, now, 0.02);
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
