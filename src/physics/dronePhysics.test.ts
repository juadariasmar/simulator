import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_RATE_DEG_PER_SEC,
  applyDeadzone,
  calculateBetaflightRate,
  computeAerodynamicDragForce,
  computeAngleModeWorldRates,
  computeGroundEffectMultiplier,
  mapGamepadThrottle,
  smoothAxis,
  stepMotorLag,
} from './dronePhysics';

const RAD_TO_DEG = 180 / Math.PI;

test('calculateBetaflightRate returns 0 at center and is symmetric', () => {
  assert.equal(calculateBetaflightRate(0, 1.2, 0.72, 0.2), 0);
  const pos = calculateBetaflightRate(0.6, 1.2, 0.72, 0.2);
  const neg = calculateBetaflightRate(-0.6, 1.2, 0.72, 0.2);
  assert.ok(Math.abs(pos + neg) < 1e-12);
});

test('calculateBetaflightRate is linear when expo and superRate are 0', () => {
  const half = calculateBetaflightRate(0.5, 1.0, 0, 0) * RAD_TO_DEG;
  const full = calculateBetaflightRate(1.0, 1.0, 0, 0) * RAD_TO_DEG;
  assert.ok(Math.abs(half - 100) < 1e-6);
  assert.ok(Math.abs(full - 200) < 1e-6);
});

test('calculateBetaflightRate softens center sensitivity with expo and caps extreme combinations', () => {
  const linearCenter = calculateBetaflightRate(0.25, 1.2, 0.72, 0);
  const expoCenter = calculateBetaflightRate(0.25, 1.2, 0.72, 0.5);
  assert.ok(expoCenter < linearCenter);

  const extremeDeg = Math.abs(calculateBetaflightRate(1.0, 2.5, 0.95, 0) * RAD_TO_DEG);
  assert.ok(extremeDeg <= MAX_RATE_DEG_PER_SEC + 1e-6);
});

test('smoothAxis is frame-rate independent across 60Hz vs 120Hz steps', () => {
  const singleStep = smoothAxis(0, 1, 0.35, 1 / 60, false);
  const step1 = smoothAxis(0, 1, 0.35, 1 / 120, false);
  const twoSteps = smoothAxis(step1, 1, 0.35, 1 / 120, false);
  assert.ok(Math.abs(singleStep - twoSteps) < 1e-5);
});

test('mapGamepadThrottle maps full physical stick range [-1..+1] to [0..1]', () => {
  assert.equal(mapGamepadThrottle(1, false), 0);
  assert.equal(mapGamepadThrottle(0, false), 0.5);
  assert.equal(mapGamepadThrottle(-1, false), 1);

  assert.equal(mapGamepadThrottle(1, true), 1);
  assert.equal(mapGamepadThrottle(-1, true), 0);
});

test('applyDeadzone zeroes small values and rescales active range', () => {
  assert.equal(applyDeadzone(0.05, 0.08), 0);
  assert.equal(applyDeadzone(-0.07, 0.08), 0);
  assert.ok(Math.abs(applyDeadzone(1.0, 0.08) - 1.0) < 1e-9);
});

test('stepMotorLag smoothly approaches target throttle with 40ms lag', () => {
  const after20ms = stepMotorLag(0, 1, 0.02, 0.04);
  assert.ok(after20ms > 0.3 && after20ms < 0.5);
  const after200ms = stepMotorLag(0, 1, 0.1, 0.04);
  assert.ok(after200ms > 0.9);
});

test('computeGroundEffectMultiplier boosts thrust below 0.8m and equals 1 above', () => {
  assert.equal(computeGroundEffectMultiplier(1.0), 1.0);
  assert.equal(computeGroundEffectMultiplier(0.8), 1.0);
  const low = computeGroundEffectMultiplier(0.15);
  assert.ok(low > 1.05 && low <= 1.18);
});

test('computeAerodynamicDragForce opposes velocity with quadratic scaling', () => {
  const d1 = computeAerodynamicDragForce(10, 0, 0, 0.65);
  const d2 = computeAerodynamicDragForce(20, 0, 0, 0.65);
  assert.ok(d1.x < 0);
  assert.ok(Math.abs(d2.x) > Math.abs(d1.x) * 2.5);
});

test('computeAngleModeWorldRates levels tilted drone without gimbal lock across yaw headings', () => {
  // Drone rotated 90 deg around Y (facing -X) and tilted 20 deg nose down around local X
  const yaw90 = Math.PI / 2;
  const qYaw = { x: 0, y: Math.sin(yaw90 / 2), z: 0, w: Math.cos(yaw90 / 2) };
  const neutralAtYaw90 = computeAngleModeWorldRates(qYaw, 0, 0, 0);
  assert.ok(Math.abs(neutralAtYaw90.x) < 1e-5);
  assert.ok(Math.abs(neutralAtYaw90.z) < 1e-5);

  // Pitching forward (+1) while facing -X should ask for rotation tilting nose down toward -X (positive Z rate)
  const pitchAtYaw90 = computeAngleModeWorldRates(qYaw, 0, 1, 0);
  assert.ok(pitchAtYaw90.z > 1.0);
});
