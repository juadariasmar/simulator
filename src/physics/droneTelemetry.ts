import { QuatLike } from './dronePhysics';

export interface DroneAttitude {
  pitchDeg: number;
  rollDeg: number;
  forwardX: number;
  forwardZ: number;
}

export interface AudioFlightInput {
  throttle: number;
  armed: boolean;
  angularSpeedRad: number;
  verticalSpeedMps: number;
  airspeedMps: number;
}

export interface AudioSynthParams {
  active: boolean;
  baseFreqHz: number;
  subFreqHz: number;
  filterCutoffHz: number;
  detuneCents: number;
  masterGain: number;
  propwashGain: number;
  propwashFilterHz: number;
  windGain: number;
  windFilterHz: number;
}

function rotateVecByQuat(
  vx: number,
  vy: number,
  vz: number,
  q: QuatLike
): [number, number, number] {
  const qx = q.x;
  const qy = q.y;
  const qz = q.z;
  const qw = q.w;

  const ix = qw * vx + qy * vz - qz * vy;
  const iy = qw * vy + qz * vx - qx * vz;
  const iz = qw * vz + qx * vy - qy * vx;
  const iw = -qx * vx - qy * vy - qz * vz;

  return [
    ix * qw + iw * -qx + iy * -qz - iz * -qy,
    iy * qw + iw * -qy + iz * -qx - ix * -qz,
    iz * qw + iw * -qz + ix * -qy - iy * -qx,
  ];
}

/**
 * Extracts gimbal-lock-free pitch, roll, and horizontal heading from a unit quaternion.
 * +pitchDeg = nose up, +rollDeg = right bank.
 */
export function computeDroneAttitude(q: QuatLike): DroneAttitude {
  const [fx, fy, fz] = rotateVecByQuat(0, 0, -1, q);
  const [, ry] = rotateVecByQuat(1, 0, 0, q);
  const [, uy] = rotateVecByQuat(0, 1, 0, q);

  const clampedFy = Math.max(-1, Math.min(1, fy));
  const pitchDeg = (Math.asin(clampedFy) * 180) / Math.PI;
  const rollDeg = (Math.atan2(-ry, uy) * 180) / Math.PI;

  return {
    pitchDeg: Number.isFinite(pitchDeg) ? pitchDeg : 0,
    rollDeg: Number.isFinite(rollDeg) ? rollDeg : 0,
    forwardX: Number.isFinite(fx) ? fx : 0,
    forwardZ: Number.isFinite(fz) ? fz : -1,
  };
}

/**
 * Maps real-time flight telemetry into procedural motor RPM, propwash, and wind noise parameters.
 */
export function computeAudioTelemetryParams(input: AudioFlightInput): AudioSynthParams {
  if (!input.armed) {
    return {
      active: false,
      baseFreqHz: 140,
      subFreqHz: 70,
      filterCutoffHz: 400,
      detuneCents: 0,
      masterGain: 0,
      propwashGain: 0,
      propwashFilterHz: 320,
      windGain: 0,
      windFilterHz: 1100,
    };
  }

  const thr = Math.max(0, Math.min(1, input.throttle));
  const angSpeed = Math.max(0, Math.min(16, input.angularSpeedRad));
  const airspeed = Math.max(0, Math.min(50, input.airspeedMps));

  // Differential motor surge during rolls, flips, and yaw snaps
  const maneuverLoad = Math.min(1, angSpeed / 9.0);
  // Propwash intensifies during fast descents into rotor wake + sharp angular maneuvers
  const descentWake =
    input.verticalSpeedMps < -1.5 && thr > 0.08
      ? Math.min(1, (-input.verticalSpeedMps - 1.5) / 8.5)
      : 0;
  const propwashIntensity = Math.min(1, descentWake * 0.7 + maneuverLoad * 0.55);

  const windIntensity = Math.min(1, Math.max(0, (airspeed - 3) / 28));

  const baseFreqHz = 145 + thr * 980 + maneuverLoad * 185;
  const subFreqHz = baseFreqHz * 0.5;
  const filterCutoffHz = 420 + thr * 3400 + maneuverLoad * 900;
  const detuneCents = 4 + maneuverLoad * 24;
  const masterGain = 0.045 + thr * 0.22 + maneuverLoad * 0.04;

  const propwashGain = propwashIntensity * (0.04 + thr * 0.09);
  const propwashFilterHz = 240 + propwashIntensity * 420;

  const windGain = windIntensity * windIntensity * 0.085;
  const windFilterHz = 900 + windIntensity * 1600;

  return {
    active: true,
    baseFreqHz,
    subFreqHz,
    filterCutoffHz,
    detuneCents,
    masterGain,
    propwashGain,
    propwashFilterHz,
    windGain,
    windFilterHz,
  };
}
