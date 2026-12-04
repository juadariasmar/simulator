import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAudioTelemetryParams,
  computeDroneAttitude,
} from './droneTelemetry';

test('computeDroneAttitude returns 0 pitch and 0 roll for identity quaternion', () => {
  const att = computeDroneAttitude({ x: 0, y: 0, z: 0, w: 1 });
  assert.ok(Math.abs(att.pitchDeg) < 1e-6);
  assert.ok(Math.abs(att.rollDeg) < 1e-6);
  assert.ok(Math.abs(att.forwardX) < 1e-6);
  assert.ok(Math.abs(att.forwardZ + 1) < 1e-6);
});

test('computeDroneAttitude detects nose-up pitch and right bank roll', () => {
  // +30 deg pitch around +X (nose up)
  const halfPitch = (15 * Math.PI) / 180;
  const pitched = computeDroneAttitude({
    x: Math.sin(halfPitch),
    y: 0,
    z: 0,
    w: Math.cos(halfPitch),
  });
  assert.ok(Math.abs(pitched.pitchDeg - 30) < 0.1);
  assert.ok(Math.abs(pitched.rollDeg) < 0.1);

  // -45 deg roll around Z (bank right)
  const halfRoll = (-22.5 * Math.PI) / 180;
  const bankedRight = computeDroneAttitude({
    x: 0,
    y: 0,
    z: Math.sin(halfRoll),
    w: Math.cos(halfRoll),
  });
  assert.ok(Math.abs(bankedRight.rollDeg - 45) < 0.1);
});

test('computeAudioTelemetryParams scales frequency, propwash, and wind cleanly', () => {
  const disarmed = computeAudioTelemetryParams({
    throttle: 0.8,
    armed: false,
    angularSpeedRad: 5,
    verticalSpeedMps: -6,
    airspeedMps: 25,
  });
  assert.equal(disarmed.active, false);
  assert.equal(disarmed.masterGain, 0);
  assert.equal(disarmed.propwashGain, 0);

  const hover = computeAudioTelemetryParams({
    throttle: 0.36,
    armed: true,
    angularSpeedRad: 0,
    verticalSpeedMps: 0,
    airspeedMps: 0,
  });
  const diveWithPropwash = computeAudioTelemetryParams({
    throttle: 0.65,
    armed: true,
    angularSpeedRad: 7.5,
    verticalSpeedMps: -8.0,
    airspeedMps: 28,
  });

  assert.ok(diveWithPropwash.baseFreqHz > hover.baseFreqHz);
  assert.ok(diveWithPropwash.propwashGain > hover.propwashGain);
  assert.ok(diveWithPropwash.windGain > hover.windGain);
  assert.ok(diveWithPropwash.detuneCents > hover.detuneCents);
});
