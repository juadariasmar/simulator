import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CIRCUIT_GATES,
  advanceGateProgress,
  computeGateGuidance,
} from './trackCircuit';

test('CIRCUIT_GATES defines 6 distinct well-spaced gates', () => {
  assert.equal(CIRCUIT_GATES.length, 6);
  for (let i = 0; i < CIRCUIT_GATES.length; i++) {
    assert.equal(CIRCUIT_GATES[i].index, i);
    const next = CIRCUIT_GATES[(i + 1) % CIRCUIT_GATES.length];
    const dist = Math.hypot(
      next.position[0] - CIRCUIT_GATES[i].position[0],
      next.position[1] - CIRCUIT_GATES[i].position[1],
      next.position[2] - CIRCUIT_GATES[i].position[2]
    );
    assert.ok(dist > 25, `Gates ${i} and ${(i + 1) % 6} should be well spaced`);
  }
});

test('advanceGateProgress advances sequentially and ignores out-of-order gates', () => {
  // Out-of-order gate does not advance
  const ignored = advanceGateProgress(0, 2, 6, []);
  assert.equal(ignored.shouldOpenPortfolio, false);
  assert.equal(ignored.nextActiveGateIndex, 0);
  assert.equal(ignored.lapCompleted, false);

  // Active gate advances to next
  const step1 = advanceGateProgress(0, 0, 6, []);
  assert.equal(step1.shouldOpenPortfolio, true);
  assert.equal(step1.openedGateIndex, 0);
  assert.equal(step1.nextActiveGateIndex, 1);
  assert.deepEqual(step1.completedGates, [0]);
  assert.equal(step1.lapCompleted, false);

  // Final gate wraps around and marks lap completed
  const finalStep = advanceGateProgress(5, 5, 6, [0, 1, 2, 3, 4]);
  assert.equal(finalStep.shouldOpenPortfolio, true);
  assert.equal(finalStep.openedGateIndex, 5);
  assert.equal(finalStep.nextActiveGateIndex, 0);
  assert.deepEqual(finalStep.completedGates, []);
  assert.equal(finalStep.lapCompleted, true);
});

test('computeGateGuidance computes accurate distance, altitude diff, and bearing', () => {
  // Drone at [0, 1.5, 5] facing -Z (0, -1), gate at [0, 2.5, -18]
  const ahead = computeGateGuidance(0, 1.5, 5, 0, -1, [0, 2.5, -18]);
  assert.ok(Math.abs(ahead.distanceMeters - Math.hypot(1, 23)) < 0.01);
  assert.ok(Math.abs(ahead.altitudeDiff - 1.0) < 0.001);
  assert.ok(Math.abs(ahead.relativeBearingRad) < 0.001);

  // Target directly to the right (+X) while facing -Z
  const right = computeGateGuidance(0, 2.5, 0, 0, -1, [20, 2.5, 0]);
  assert.ok(right.relativeBearingRad < 0, 'Target to right should have negative bearing');
});
