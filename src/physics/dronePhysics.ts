export interface RatesConfig {
  rcRate: number;         // 0.8 to 2.5
  superRate: number;      // 0.0 to 0.90
  expo: number;           // 0.0 to 0.60
  inputSmoothing: number; // 0.0 (direct) to 1.0 (heavy smoothing)
  cameraTilt: number;     // degrees e.g. 25
  flightMode: 'ACRO' | 'ANGLE';
  invertPitch: boolean;
  invertYaw: boolean;
  invertRoll: boolean;
  invertThrottle: boolean;
}

export const DEFAULT_RATES: RatesConfig = {
  rcRate: 1.2,
  superRate: 0.72,
  expo: 0.2,
  inputSmoothing: 0.35,
  cameraTilt: 25,
  flightMode: 'ACRO',
  invertPitch: false,
  invertYaw: false,
  invertRoll: false,
  invertThrottle: false,
};

export const MAX_RATE_DEG_PER_SEC = 850;
const BASE_RATE_DEG_PER_SEC = 200;

export const PHYSICS_CONSTANTS = {
  gravity: 9.81,
  maxThrustAccel: 27.5, // ~2.8:1 thrust-to-weight ratio (hover ~36% throttle)
  motorLagSec: 0.04,    // 40ms first-order brushless motor lag
  groundEffectMaxHeight: 0.8,
  groundEffectMaxBoost: 0.18,
  linearDragCoeff: 0.22,
  quadraticDragCoeff: 0.032,
  angleMaxTiltDeg: 35,
  angleLevelGain: 9.5,
  angleYawRateRad: 3.8,
} as const;

export function applyDeadzone(val: number, deadzone = 0.08): number {
  if (Math.abs(val) < deadzone) return 0;
  return (val - Math.sign(val) * deadzone) / (1 - deadzone);
}

/**
 * Calibrated Betaflight rate formula returning angular velocity in rad/s.
 * Clamped to MAX_RATE_DEG_PER_SEC so high rcRate + superRate combinations stay controllable.
 */
export function calculateBetaflightRate(
  input: number,
  rcRate: number,
  superRate: number,
  expo: number
): number {
  const clampedInput = Math.max(-1, Math.min(1, input));
  const absInput = Math.abs(clampedInput);
  if (absInput === 0) return 0;

  const sign = Math.sign(clampedInput);
  const clampedExpo = Math.max(0, Math.min(1, expo));
  const clampedSuper = Math.max(0, Math.min(0.95, superRate));

  const rcCommand = Math.pow(absInput, 3) * clampedExpo + absInput * (1 - clampedExpo);
  let degPerSec = BASE_RATE_DEG_PER_SEC * rcRate * rcCommand;

  if (clampedSuper > 0) {
    const rcFactor = Math.max(0.15, 1.0 - absInput * clampedSuper);
    degPerSec = degPerSec / rcFactor;
  }

  const cappedDegPerSec = Math.min(MAX_RATE_DEG_PER_SEC, degPerSec);
  return sign * cappedDegPerSec * (Math.PI / 180);
}

/**
 * Frame-rate independent exponential low-pass filter:
 * val <- val + (target - val) * (1 - exp(-k * dt))
 */
export function smoothAxis(
  current: number,
  target: number,
  inputSmoothing: number,
  dt: number,
  isGamepad: boolean
): number {
  const clampedDt = Math.max(0, Math.min(dt, 0.1));
  if (clampedDt === 0) return current;

  const s = Math.max(0, Math.min(1, inputSmoothing));
  const stiffness = isGamepad ? 55 - s * 35 : 26 - s * 18;
  const alpha = 1 - Math.exp(-stiffness * clampedDt);
  const next = current + (target - current) * alpha;
  return Math.abs(next - target) < 0.0005 ? target : next;
}

/**
 * Maps standard Gamepad vertical stick axis [-1 (top), +1 (bottom)] to full throttle range [0, 1].
 */
export function mapGamepadThrottle(axisLeftY: number, invert: boolean): number {
  const normalized = Math.max(0, Math.min(1, (1 - axisLeftY) * 0.5));
  return invert ? 1 - normalized : normalized;
}

/**
 * First-order motor RPM lag filter (~30-50ms time constant).
 */
export function stepMotorLag(
  currentEffective: number,
  targetThrottle: number,
  dt: number,
  motorLagSec: number = PHYSICS_CONSTANTS.motorLagSec
): number {
  const clampedDt = Math.max(0, Math.min(dt, 0.1));
  const clampedTarget = Math.max(0, Math.min(1, targetThrottle));
  if (clampedDt === 0) return currentEffective;
  const tau = Math.max(0.005, motorLagSec);
  const alpha = 1 - Math.exp(-clampedDt / tau);
  return currentEffective + (clampedTarget - currentEffective) * alpha;
}

/**
 * Ground effect thrust boost when hovering close to the floor (y < 0.8m).
 */
export function computeGroundEffectMultiplier(altitudeY: number): number {
  if (altitudeY >= PHYSICS_CONSTANTS.groundEffectMaxHeight) return 1.0;
  const height = Math.max(0.05, altitudeY);
  const proximity = 1 - height / PHYSICS_CONSTANTS.groundEffectMaxHeight;
  return 1 + PHYSICS_CONSTANTS.groundEffectMaxBoost * proximity * proximity;
}

/**
 * Computes aerodynamic drag force opposing current velocity (linear + quadratic v^2).
 */
export function computeAerodynamicDragForce(
  vx: number,
  vy: number,
  vz: number,
  mass: number
): { x: number; y: number; z: number } {
  const speed = Math.hypot(vx, vy, vz);
  if (speed < 1e-6) return { x: 0, y: 0, z: 0 };
  const dragFactor =
    -mass * (PHYSICS_CONSTANTS.linearDragCoeff + PHYSICS_CONSTANTS.quadraticDragCoeff * speed);
  return {
    x: vx * dragFactor,
    y: vy * dragFactor,
    z: vz * dragFactor,
  };
}

export interface QuatLike {
  x: number;
  y: number;
  z: number;
  w: number;
}

function rotateVecByQuat(vx: number, vy: number, vz: number, q: QuatLike): [number, number, number] {
  const qx = q.x, qy = q.y, qz = q.z, qw = q.w;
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
 * Gimbal-lock-free ANGLE mode target world angular velocity computed by comparing
 * current drone +Y up vector against heading-aligned tilted target normal.
 */
export function computeAngleModeWorldRates(
  quat: QuatLike,
  rollInput: number,
  pitchInput: number,
  yawInput: number,
  maxTiltDeg: number = PHYSICS_CONSTANTS.angleMaxTiltDeg
): { x: number; y: number; z: number } {
  const [upX, upY, upZ] = rotateVecByQuat(0, 1, 0, quat);
  const [fwdX, , fwdZ] = rotateVecByQuat(0, 0, -1, quat);

  // Heading-aligned horizontal forward and right basis vectors
  let hFwdX = fwdX;
  let hFwdZ = fwdZ;
  const hLen = Math.hypot(hFwdX, hFwdZ);
  if (hLen > 1e-4) {
    hFwdX /= hLen;
    hFwdZ /= hLen;
  } else {
    hFwdX = 0;
    hFwdZ = -1;
  }

  // headingRight = headingFwd x (0, 1, 0) = (-hFwdZ, 0, hFwdX)
  const hRightX = -hFwdZ;
  const hRightZ = hFwdX;

  const maxTiltRad = (maxTiltDeg * Math.PI) / 180;
  // rollInput: -1 = roll right (+headingRight), +1 = roll left (-headingRight)
  const rollAngle = -Math.max(-1, Math.min(1, rollInput)) * maxTiltRad;
  // pitchInput: +1 = pitch forward/nose down (+headingFwd), -1 = pitch back (-headingFwd)
  const pitchAngle = Math.max(-1, Math.min(1, pitchInput)) * maxTiltRad;

  // Build desired target up normal without Euler Gimbal Lock
  let tX = hFwdX * Math.sin(pitchAngle) + hRightX * Math.sin(rollAngle);
  let tY = Math.cos(pitchAngle) * Math.cos(rollAngle);
  let tZ = hFwdZ * Math.sin(pitchAngle) + hRightZ * Math.sin(rollAngle);
  const tLen = Math.hypot(tX, tY, tZ) || 1;
  tX /= tLen;
  tY /= tLen;
  tZ /= tLen;

  // Shortest-arc rotation axis: droneUp x targetUp
  let errX = upY * tZ - upZ * tY;
  let errY = upZ * tX - upX * tZ;
  let errZ = upX * tY - upY * tX;

  const dot = Math.max(-1, Math.min(1, upX * tX + upY * tY + upZ * tZ));
  const errLen = Math.hypot(errX, errY, errZ);

  if (errLen > 1e-5) {
    const angle = Math.acos(dot);
    const scale = angle / errLen;
    errX *= scale;
    errY *= scale;
    errZ *= scale;
  } else if (dot < 0) {
    // Inverted 180 deg fallback: roll upright around heading forward axis
    errX = hFwdX * Math.PI;
    errY = 0;
    errZ = hFwdZ * Math.PI;
  }

  return {
    x: errX * PHYSICS_CONSTANTS.angleLevelGain,
    y: errY * PHYSICS_CONSTANTS.angleLevelGain + yawInput * PHYSICS_CONSTANTS.angleYawRateRad,
    z: errZ * PHYSICS_CONSTANTS.angleLevelGain,
  };
}
