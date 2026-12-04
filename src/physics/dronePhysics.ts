export interface RatesConfig {
  rcRate: number;      // e.g. 1.0 to 2.5
  superRate: number;   // e.g. 0.70 to 0.90
  expo: number;        // e.g. 0.0 to 0.5
  cameraTilt: number;  // degrees e.g. 25
  flightMode: 'ACRO' | 'ANGLE';
  invertPitch: boolean;
  invertYaw: boolean;
  invertRoll: boolean;
  invertThrottle: boolean;
}

export const DEFAULT_RATES: RatesConfig = {
  rcRate: 1.2,
  superRate: 0.75,
  expo: 0.15,
  cameraTilt: 25,
  flightMode: 'ACRO',
  invertPitch: false,
  invertYaw: false,
  invertRoll: false,
  invertThrottle: false,
};

// Betaflight rate formula calculation for angular velocity (rad/s)
export function calculateBetaflightRate(input: number, rcRate: number, superRate: number, expo: number): number {
  const absInput = Math.abs(input);
  const sign = Math.sign(input);

  let rcCommand = absInput * (Math.pow(absInput, 3) * expo + absInput * (1 - expo));
  let angularRate = rcRate * rcCommand;

  if (superRate > 0) {
    const rcFactor = 1.0 - (absInput * superRate);
    if (rcFactor > 0.01) {
      angularRate = angularRate / rcFactor;
    } else {
      angularRate = angularRate / 0.01;
    }
  }

  const maxDegPerSec = 650; 
  return sign * angularRate * (maxDegPerSec * Math.PI / 180);
}
