import { useEffect, useRef, useState } from 'react';
import { RatesConfig } from '../physics/dronePhysics';

export interface FlightInputs {
  throttle: number;
  yaw: number;
  pitch: number;
  roll: number;
  armed: boolean;
  cameraMode: 'fpv' | 'chase';
  flightMode: 'ACRO' | 'ANGLE';
  resetRequested: boolean;
  settingsOpen: boolean;
  portfolioOpen: boolean;
  classicOpen: boolean;
}

export function useFlightController(
  onToggleSettings: () => void,
  onTogglePortfolio: () => void,
  onToggleClassic: () => void,
  ratesRef: React.MutableRefObject<RatesConfig>
) {
  const [gamepadConnected, setGamepadConnected] = useState(false);
  const [gamepadName, setGamepadName] = useState<string>('');
  
  const inputsRef = useRef<FlightInputs>({
    throttle: 0.05,
    yaw: 0,
    pitch: 0,
    roll: 0,
    armed: false,
    cameraMode: 'fpv',
    flightMode: 'ACRO',
    resetRequested: false,
    settingsOpen: false,
    portfolioOpen: false,
    classicOpen: false,
  });

  const keysPressed = useRef<{ [key: string]: boolean }>({});
  const prevButtonStates = useRef<boolean[]>([]);
  
  const callbacksRef = useRef({ onToggleSettings, onTogglePortfolio, onToggleClassic });
  callbacksRef.current = { onToggleSettings, onTogglePortfolio, onToggleClassic };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current[e.code] = true;

      if (e.code === 'KeyC') {
        inputsRef.current.cameraMode = inputsRef.current.cameraMode === 'fpv' ? 'chase' : 'fpv';
      }
      if (e.code === 'KeyM') {
        inputsRef.current.flightMode = inputsRef.current.flightMode === 'ACRO' ? 'ANGLE' : 'ACRO';
      }
      if (e.code === 'KeyP') {
        callbacksRef.current.onToggleSettings();
      }
      if (e.code === 'KeyO') {
        callbacksRef.current.onTogglePortfolio();
      }
      if (e.code === 'Space') {
        inputsRef.current.armed = !inputsRef.current.armed;
        if (inputsRef.current.armed && inputsRef.current.throttle < 0.05) {
          inputsRef.current.throttle = 0.1;
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.code] = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const handleGamepadConnected = (e: GamepadEvent) => {
      setGamepadConnected(true);
      setGamepadName(e.gamepad.id);
    };

    const handleGamepadDisconnected = () => {
      setGamepadConnected(false);
      setGamepadName('');
    };

    window.addEventListener('gamepadconnected', handleGamepadConnected);
    window.addEventListener('gamepaddisconnected', handleGamepadDisconnected);

    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of gamepads) {
      if (gp) {
        setGamepadConnected(true);
        setGamepadName(gp.id);
        break;
      }
    }

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('gamepadconnected', handleGamepadConnected);
      window.removeEventListener('gamepaddisconnected', handleGamepadDisconnected);
    };
  }, []);

  const updateInputs = () => {
    const keys = keysPressed.current;
    let throttle = inputsRef.current.throttle;
    let yaw = 0;
    let pitch = 0;
    let roll = 0;

    const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
    let activeGp: Gamepad | null = null;
    for (const gp of gamepads) {
      if (gp && gp.connected) {
        activeGp = gp;
        break;
      }
    }

    if (activeGp) {
      const deadzone = 0.08;
      const applyDeadzone = (val: number) => Math.abs(val) < deadzone ? 0 : (val - Math.sign(val) * deadzone) / (1 - deadzone);

      const axisLeftX = applyDeadzone(activeGp.axes[0] ?? 0);
      const axisLeftY = applyDeadzone(activeGp.axes[1] ?? 0);
      const axisRightX = applyDeadzone(activeGp.axes[2] ?? 0);
      const axisRightY = applyDeadzone(activeGp.axes[3] ?? 0);

      const rates = ratesRef.current;

      const rawThrottle = 0.5 - (axisLeftY * 0.5);
      const mappedThrottle = Math.max(0, Math.min(1, rawThrottle * 2));
      throttle = rates.invertThrottle ? 1 - mappedThrottle : mappedThrottle;

      // Yaw and Roll correctly oriented by default when invert is false
      yaw = axisLeftX * (rates.invertYaw ? 1 : -1);
      const pitchInput = -axisRightY;
      pitch = pitchInput * (rates.invertPitch ? -1 : 1);
      roll = axisRightX * (rates.invertRoll ? 1 : -1);

      // Gamepad Buttons:
      // A (0): Reset position
      // B (1): Open settings
      // X (2): Arm / Disarm
      // Y (3): Acro / Angle toggle
      const buttons = activeGp.buttons;
      if (prevButtonStates.current.length === 0) {
        prevButtonStates.current = new Array(buttons.length).fill(false);
      }

      buttons.forEach((btn, idx) => {
        const isPressed = btn.pressed || btn.value > 0.5;
        const wasPressed = prevButtonStates.current[idx] || false;

        if (isPressed && !wasPressed) {
          if (idx === 2) {
            // X (2): Arm / Disarm
            inputsRef.current.armed = !inputsRef.current.armed;
            if (inputsRef.current.armed && inputsRef.current.throttle < 0.05) {
              inputsRef.current.throttle = 0.1;
            }
          } else if (idx === 3) {
            // Y (3): Acro / Angle toggle
            inputsRef.current.flightMode = inputsRef.current.flightMode === 'ACRO' ? 'ANGLE' : 'ACRO';
          } else if (idx === 1) {
            // B (1): Open settings
            callbacksRef.current.onToggleSettings();
          } else if (idx === 0) {
            // A (0): Reset position
            inputsRef.current.resetRequested = true;
          }
        } else if (!isPressed && wasPressed && idx === 0) {
          inputsRef.current.resetRequested = false;
        }

        prevButtonStates.current[idx] = isPressed;
      });

    } else {
      const throttleSpeed = 0.015;
      if (keys['KeyW']) {
        throttle = Math.min(1, throttle + throttleSpeed);
      } else if (keys['KeyS']) {
        throttle = Math.max(0, throttle - throttleSpeed);
      }

      if (keys['KeyA']) yaw = -1;
      else if (keys['KeyD']) yaw = 1;
      else yaw = 0;

      if (keys['ArrowUp']) pitch = -1;
      else if (keys['ArrowDown']) pitch = 1;
      else pitch = 0;

      if (keys['ArrowLeft']) roll = -1;
      else if (keys['ArrowRight']) roll = 1;
      else roll = 0;

      if (keys['KeyR']) {
        inputsRef.current.resetRequested = true;
      } else {
        inputsRef.current.resetRequested = false;
      }
    }

    if (!inputsRef.current.armed) {
      throttle = 0;
    }

    inputsRef.current.throttle = throttle;
    inputsRef.current.yaw = yaw;
    inputsRef.current.pitch = pitch;
    inputsRef.current.roll = roll;

    return inputsRef.current;
  };

  return {
    inputsRef,
    updateInputs,
    gamepadConnected,
    gamepadName,
  };
}
