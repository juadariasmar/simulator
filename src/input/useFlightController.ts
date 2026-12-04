import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  RatesConfig,
  applyDeadzone,
  mapGamepadThrottle,
  smoothAxis,
} from '../physics/dronePhysics';

export interface FlightInputs {
  throttle: number;
  yaw: number;
  pitch: number;
  roll: number;
  armed: boolean;
  cameraMode: 'fpv' | 'chase';
}

export interface FlightControllerOptions {
  isPaused: boolean;
  ratesRef: React.MutableRefObject<RatesConfig>;
  onToggleSettings: () => void;
  onTogglePortfolio: () => void;
  onToggleClassic: () => void;
  onToggleFlightMode: () => void;
  onRequestReset: () => void;
  onCloseModals: () => void;
}

export function useFlightController({
  isPaused,
  ratesRef,
  onToggleSettings,
  onTogglePortfolio,
  onToggleClassic,
  onToggleFlightMode,
  onRequestReset,
  onCloseModals,
}: FlightControllerOptions) {
  const [gamepadConnected, setGamepadConnected] = useState(false);
  const [gamepadName, setGamepadName] = useState<string>('');

  const inputsRef = useRef<FlightInputs>({
    throttle: 0,
    yaw: 0,
    pitch: 0,
    roll: 0,
    armed: false,
    cameraMode: 'fpv',
  });

  const keysPressed = useRef<{ [key: string]: boolean }>({});
  const prevButtonStates = useRef<boolean[]>([]);
  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;

  const callbacksRef = useRef({
    onToggleSettings,
    onTogglePortfolio,
    onToggleClassic,
    onToggleFlightMode,
    onRequestReset,
    onCloseModals,
  });
  callbacksRef.current = {
    onToggleSettings,
    onTogglePortfolio,
    onToggleClassic,
    onToggleFlightMode,
    onRequestReset,
    onCloseModals,
  };

  // Clear held keys & angular stick targets whenever paused or window loses focus
  useEffect(() => {
    if (isPaused) {
      keysPressed.current = {};
      inputsRef.current.yaw = 0;
      inputsRef.current.pitch = 0;
      inputsRef.current.roll = 0;
    }
  }, [isPaused]);

  useEffect(() => {
    const clearKeys = () => {
      keysPressed.current = {};
      inputsRef.current.yaw = 0;
      inputsRef.current.pitch = 0;
      inputsRef.current.roll = 0;
    };

    const handleVisibilityChange = () => {
      if (document.hidden) clearKeys();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (!e.repeat && isPausedRef.current) {
          callbacksRef.current.onCloseModals();
        }
        return;
      }

      if (e.code === 'KeyP') {
        if (!e.repeat) callbacksRef.current.onToggleSettings();
        return;
      }

      if (e.code === 'KeyO') {
        if (!e.repeat) callbacksRef.current.onTogglePortfolio();
        return;
      }

      // Block all flight controls while modals are open
      if (isPausedRef.current) {
        return;
      }

      if (e.code === 'Space' || e.code.startsWith('Arrow')) {
        e.preventDefault();
      }

      keysPressed.current[e.code] = true;

      if (e.repeat) return;

      if (e.code === 'KeyR') {
        callbacksRef.current.onRequestReset();
      } else if (e.code === 'KeyC') {
        inputsRef.current.cameraMode =
          inputsRef.current.cameraMode === 'fpv' ? 'chase' : 'fpv';
      } else if (e.code === 'KeyM') {
        callbacksRef.current.onToggleFlightMode();
      } else if (e.code === 'Space') {
        inputsRef.current.armed = !inputsRef.current.armed;
        if (inputsRef.current.armed && inputsRef.current.throttle < 0.05) {
          inputsRef.current.throttle = 0.1;
        } else if (!inputsRef.current.armed) {
          inputsRef.current.throttle = 0;
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.code] = false;
    };

    const handleGamepadConnected = (e: GamepadEvent) => {
      setGamepadConnected(true);
      setGamepadName(e.gamepad.id);
    };

    const handleGamepadDisconnected = () => {
      setGamepadConnected(false);
      setGamepadName('');
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearKeys);
    document.addEventListener('visibilitychange', handleVisibilityChange);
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
      window.removeEventListener('blur', clearKeys);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('gamepadconnected', handleGamepadConnected);
      window.removeEventListener('gamepaddisconnected', handleGamepadDisconnected);
    };
  }, []);

  const updateInputs = useCallback(
    (dt: number): FlightInputs => {
      const clampedDt = Math.max(0, Math.min(dt, 0.05));
      const rates = ratesRef.current;

      const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
      let activeGp: Gamepad | null = null;
      for (const gp of gamepads) {
        if (gp && gp.connected) {
          activeGp = gp;
          break;
        }
      }

      if (activeGp) {
        const buttons = activeGp.buttons;
        if (prevButtonStates.current.length !== buttons.length) {
          prevButtonStates.current = new Array(buttons.length).fill(false);
        }

        buttons.forEach((btn, idx) => {
          const isPressed = btn.pressed || btn.value > 0.5;
          const wasPressed = prevButtonStates.current[idx] || false;

          if (isPressed && !wasPressed) {
            if (idx === 1) {
              // B (1): Open / Close Settings
              callbacksRef.current.onToggleSettings();
            } else if (!isPausedRef.current) {
              if (idx === 2) {
                // X (2): Arm / Disarm
                inputsRef.current.armed = !inputsRef.current.armed;
                if (inputsRef.current.armed && inputsRef.current.throttle < 0.05) {
                  inputsRef.current.throttle = 0.1;
                } else if (!inputsRef.current.armed) {
                  inputsRef.current.throttle = 0;
                }
              } else if (idx === 3) {
                // Y (3): Toggle ACRO / ANGLE
                callbacksRef.current.onToggleFlightMode();
              } else if (idx === 0) {
                // A (0): Deterministic Reset
                callbacksRef.current.onRequestReset();
              }
            }
          }

          prevButtonStates.current[idx] = isPressed;
        });
      }

      if (isPausedRef.current) {
        inputsRef.current.yaw = 0;
        inputsRef.current.pitch = 0;
        inputsRef.current.roll = 0;
        return inputsRef.current;
      }

      let targetThrottle = inputsRef.current.throttle;
      let targetYaw = 0;
      let targetPitch = 0;
      let targetRoll = 0;
      const isGamepad = Boolean(activeGp);

      if (activeGp) {
        const axisLeftX = applyDeadzone(activeGp.axes[0] ?? 0, 0.08);
        const axisLeftY = applyDeadzone(activeGp.axes[1] ?? 0, 0.08);
        const axisRightX = applyDeadzone(activeGp.axes[2] ?? 0, 0.08);
        const axisRightY = applyDeadzone(activeGp.axes[3] ?? 0, 0.08);

        targetThrottle = mapGamepadThrottle(axisLeftY, rates.invertThrottle);
        targetYaw = axisLeftX * (rates.invertYaw ? 1 : -1);
        targetPitch = -axisRightY * (rates.invertPitch ? -1 : 1);
        targetRoll = axisRightX * (rates.invertRoll ? 1 : -1);

        inputsRef.current.throttle = inputsRef.current.armed
          ? smoothAxis(inputsRef.current.throttle, targetThrottle, rates.inputSmoothing, clampedDt, true)
          : 0;
      } else {
        const keys = keysPressed.current;
        const throttleRatePerSec = 0.85;

        if (inputsRef.current.armed) {
          if (keys['KeyW']) {
            targetThrottle = Math.min(1, inputsRef.current.throttle + throttleRatePerSec * clampedDt);
          } else if (keys['KeyS']) {
            targetThrottle = Math.max(0, inputsRef.current.throttle - throttleRatePerSec * clampedDt);
          }
          inputsRef.current.throttle = targetThrottle;
        } else {
          inputsRef.current.throttle = 0;
        }

        if (keys['KeyA']) targetYaw = 1;
        else if (keys['KeyD']) targetYaw = -1;

        if (keys['ArrowUp']) targetPitch = 1;
        else if (keys['ArrowDown']) targetPitch = -1;

        if (keys['ArrowLeft']) targetRoll = 1;
        else if (keys['ArrowRight']) targetRoll = -1;
      }

      inputsRef.current.yaw = smoothAxis(
        inputsRef.current.yaw,
        targetYaw,
        rates.inputSmoothing,
        clampedDt,
        isGamepad
      );
      inputsRef.current.pitch = smoothAxis(
        inputsRef.current.pitch,
        targetPitch,
        rates.inputSmoothing,
        clampedDt,
        isGamepad
      );
      inputsRef.current.roll = smoothAxis(
        inputsRef.current.roll,
        targetRoll,
        rates.inputSmoothing,
        clampedDt,
        isGamepad
      );

      return inputsRef.current;
    },
    [ratesRef]
  );

  return {
    inputsRef,
    updateInputs,
    gamepadConnected,
    gamepadName,
  };
}
