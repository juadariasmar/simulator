export interface GateDefinition {
  index: number;
  id: string;
  zoneName: string;
  accentColor: string;
  position: [number, number, number];
  rotationY: number;
}

export const ARENA_HALF_EXTENT = 120;
export const ARENA_CENTER_Z = -55;

export const CIRCUIT_GATES: GateDefinition[] = [
  {
    index: 0,
    id: 'about',
    zoneName: 'Zona 01 · Hangar de Inicio',
    accentColor: '#38bdf8',
    position: [0, 2.5, -18],
    rotationY: 0,
  },
  {
    index: 1,
    id: 'stack',
    zoneName: 'Zona 02 · Núcleo de Datos',
    accentColor: '#60a5fa',
    position: [28, 4.5, -52],
    rotationY: -0.69,
  },
  {
    index: 2,
    id: 'projects',
    zoneName: 'Zona 03 · Pórtico Industrial',
    accentColor: '#34d399',
    position: [18, 8.0, -98],
    rotationY: 0.21,
  },
  {
    index: 3,
    id: 'experience',
    zoneName: 'Zona 04 · Corredor de Turbinas',
    accentColor: '#fbbf24',
    position: [-26, 4.5, -108],
    rotationY: 1.35,
  },
  {
    index: 4,
    id: 'certifications',
    zoneName: 'Zona 05 · Mirador Geodésico',
    accentColor: '#a78bfa',
    position: [-40, 3.5, -54],
    rotationY: 2.89,
  },
  {
    index: 5,
    id: 'contact',
    zoneName: 'Zona 06 · Recta de Meta',
    accentColor: '#22d3ee',
    position: [-22, 3.0, -2],
    rotationY: -2.81,
  },
];

export interface GateProgressResult {
  shouldOpenPortfolio: boolean;
  openedGateIndex: number;
  nextActiveGateIndex: number;
  completedGates: number[];
  lapCompleted: boolean;
}

/**
 * Pure state transition when the drone intersects a gate sensor.
 * Only crossing the currently active gate advances circuit progress and triggers the portfolio card.
 */
export function advanceGateProgress(
  currentActiveGateIndex: number,
  crossedGateIndex: number,
  totalGates: number,
  completedGates: number[]
): GateProgressResult {
  if (totalGates <= 0 || crossedGateIndex !== currentActiveGateIndex) {
    return {
      shouldOpenPortfolio: false,
      openedGateIndex: currentActiveGateIndex,
      nextActiveGateIndex: currentActiveGateIndex,
      completedGates,
      lapCompleted: false,
    };
  }

  const updatedCompleted = completedGates.includes(crossedGateIndex)
    ? completedGates
    : [...completedGates, crossedGateIndex];

  const isFinalGate = crossedGateIndex === totalGates - 1;
  const nextActiveGateIndex = (crossedGateIndex + 1) % totalGates;

  return {
    shouldOpenPortfolio: true,
    openedGateIndex: crossedGateIndex,
    nextActiveGateIndex,
    completedGates: isFinalGate ? [] : updatedCompleted,
    lapCompleted: isFinalGate,
  };
}

/**
 * Computes horizontal distance and relative bearing (radians, 0 = straight ahead)
 * from the drone to the next active gate for HUD wayfinding.
 */
export function computeGateGuidance(
  droneX: number,
  droneY: number,
  droneZ: number,
  forwardX: number,
  forwardZ: number,
  targetGate: [number, number, number]
): { distanceMeters: number; altitudeDiff: number; relativeBearingRad: number } {
  const dx = targetGate[0] - droneX;
  const dy = targetGate[1] - droneY;
  const dz = targetGate[2] - droneZ;
  const distanceMeters = Math.hypot(dx, dy, dz);

  const fLen = Math.hypot(forwardX, forwardZ) || 1;
  const fx = forwardX / fLen;
  const fz = forwardZ / fLen;

  const hLen = Math.hypot(dx, dz) || 1;
  const tx = dx / hLen;
  const tz = dz / hLen;

  const dot = Math.max(-1, Math.min(1, fx * tx + fz * tz));
  const crossY = fz * tx - fx * tz;
  const relativeBearingRad = Math.atan2(crossY, dot);

  return {
    distanceMeters,
    altitudeDiff: dy,
    relativeBearingRad,
  };
}
