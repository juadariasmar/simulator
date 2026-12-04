import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { Environment } from '@react-three/drei';
import * as THREE from 'three';

import { Track } from './components/Track';
import { Drone } from './components/Drone';
import { OSD, HudTelemetryState } from './components/OSD';
import { PortfolioModal } from './components/PortfolioModal';
import { SettingsModal } from './components/SettingsModal';
import { ClassicPortfolio } from './components/ClassicPortfolio';

import { useFlightController } from './input/useFlightController';
import { DEFAULT_RATES, RatesConfig } from './physics/dronePhysics';
import { CIRCUIT_GATES, advanceGateProgress, computeGateGuidance } from './physics/trackCircuit';
import { DroneAttitude } from './physics/droneTelemetry';
import { motorAudio, DynamicAudioTelemetry } from './audio/motorAudio';

const isSoftwareGl = (() => {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
})();

export default function App() {
  const [rates, setRates] = useState<RatesConfig>(DEFAULT_RATES);
  const [activeGateIndex, setActiveGateIndex] = useState<number>(0);
  const [modalGateIndex, setModalGateIndex] = useState<number>(0);
  const [completedGates, setCompletedGates] = useState<number[]>([]);
  const [lapsCompleted, setLapsCompleted] = useState<number>(0);
  const [lastLapTime, setLastLapTime] = useState<number | null>(null);

  const [portfolioOpen, setPortfolioOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [classicOpen, setClassicOpen] = useState<boolean>(false);

  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(0);
  const [altitude, setAltitude] = useState<number>(1.5);
  const [pitchDeg, setPitchDeg] = useState<number>(0);
  const [rollDeg, setRollDeg] = useState<number>(0);
  const [gateDistanceMeters, setGateDistanceMeters] = useState<number>(23);
  const [gateBearingRad, setGateBearingRad] = useState<number>(0);
  const [lapTime, setLapTime] = useState<number>(0);
  const [resetCount, setResetCount] = useState<number>(0);
  const [hudState, setHudState] = useState<HudTelemetryState>({
    armed: false,
    throttle: 0,
    cameraMode: 'fpv',
  });

  const isPaused = portfolioOpen || settingsOpen || classicOpen;

  const timerIntervalRef = useRef<number | null>(null);
  const lastSpeedUpdate = useRef<number>(0);
  const lastHudThrottleUpdate = useRef<number>(0);
  const audioTelemetryRef = useRef<DynamicAudioTelemetry>({
    angularSpeedRad: 0,
    verticalSpeedMps: 0,
    airspeedMps: 0,
  });
  const lastHudRef = useRef<{ armed: boolean; throttlePct: number; cameraMode: 'fpv' | 'chase' }>({
    armed: false,
    throttlePct: 0,
    cameraMode: 'fpv',
  });

  const ratesRef = useRef(rates);
  ratesRef.current = rates;

  const isPausedRef = useRef(isPaused);
  isPausedRef.current = isPaused;

  const activeGateIndexRef = useRef(activeGateIndex);
  activeGateIndexRef.current = activeGateIndex;

  const completedGatesRef = useRef(completedGates);
  completedGatesRef.current = completedGates;

  const lapTimeRef = useRef(lapTime);
  lapTimeRef.current = lapTime;

  const handleToggleSettings = useCallback(() => setSettingsOpen(prev => !prev), []);
  const handleTogglePortfolio = useCallback(() => {
    setPortfolioOpen(prev => {
      if (!prev) {
        setModalGateIndex(activeGateIndexRef.current);
      }
      return !prev;
    });
  }, []);
  const handleToggleClassic = useCallback(() => setClassicOpen(prev => !prev), []);
  const handleToggleFlightMode = useCallback(() => {
    setRates(prev => ({
      ...prev,
      flightMode: prev.flightMode === 'ACRO' ? 'ANGLE' : 'ACRO',
    }));
  }, []);
  const handleCloseModals = useCallback(() => {
    setPortfolioOpen(false);
    setSettingsOpen(false);
    setClassicOpen(false);
  }, []);

  const inputsRefHolder = useRef<{ current: { armed: boolean; throttle: number; yaw: number; pitch: number; roll: number } } | null>(null);

  const handleRequestReset = useCallback(() => {
    setResetCount(c => c + 1);
    setLapTime(0);
    setSpeed(0);
    if (inputsRefHolder.current) {
      const inp = inputsRefHolder.current.current;
      inp.yaw = 0;
      inp.pitch = 0;
      inp.roll = 0;
      inp.throttle = inp.armed ? 0.1 : 0;
    }
  }, []);

  const { inputsRef, updateInputs, gamepadConnected, gamepadName } = useFlightController({
    isPaused,
    ratesRef,
    onToggleSettings: handleToggleSettings,
    onTogglePortfolio: handleTogglePortfolio,
    onToggleClassic: handleToggleClassic,
    onToggleFlightMode: handleToggleFlightMode,
    onRequestReset: handleRequestReset,
    onCloseModals: handleCloseModals,
  });

  inputsRefHolder.current = inputsRef;

  // Sync key simulator states onto body dataset for deterministic state inspection
  useEffect(() => {
    document.body.dataset.paused = String(isPaused);
    document.body.dataset.flightMode = rates.flightMode;
    document.body.dataset.armed = String(hudState.armed);
    document.body.dataset.resetCount = String(resetCount);
    document.body.dataset.activeGate = String(activeGateIndex);
    document.body.dataset.laps = String(lapsCompleted);
  }, [isPaused, rates.flightMode, hudState.armed, resetCount, activeGateIndex, lapsCompleted]);

  // Lap timer loop (freezes while paused)
  useEffect(() => {
    timerIntervalRef.current = window.setInterval(() => {
      if (inputsRef.current.armed && !isPausedRef.current) {
        setLapTime(t => +(t + 0.1).toFixed(1));
      }
    }, 100);

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [inputsRef]);

  // Audio, Input & HUD sync loop with real clamped dt
  useEffect(() => {
    let animationFrameId = 0;
    let lastTime = performance.now();

    const mainLoop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const inputs = updateInputs(dt);

      const throttlePct = Math.round(inputs.throttle * 100);
      const discreteChanged =
        inputs.armed !== lastHudRef.current.armed ||
        inputs.cameraMode !== lastHudRef.current.cameraMode;
      const throttleChanged =
        throttlePct !== lastHudRef.current.throttlePct &&
        now - lastHudThrottleUpdate.current >= 80;

      if (discreteChanged || throttleChanged) {
        lastHudRef.current = {
          armed: inputs.armed,
          throttlePct,
          cameraMode: inputs.cameraMode,
        };
        lastHudThrottleUpdate.current = now;
        setHudState({
          armed: inputs.armed,
          throttle: inputs.throttle,
          cameraMode: inputs.cameraMode,
        });
      }

      if (inputs.armed && !isPausedRef.current) {
        motorAudio.init();
      }
      motorAudio.update(
        isPausedRef.current ? 0 : inputs.throttle,
        inputs.armed && !isPausedRef.current,
        audioTelemetryRef.current
      );

      animationFrameId = requestAnimationFrame(mainLoop);
    };

    animationFrameId = requestAnimationFrame(mainLoop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [updateInputs]);

  const handleGatePassed = useCallback((gateIndex: number) => {
    if (isPausedRef.current) return;
    const progress = advanceGateProgress(
      activeGateIndexRef.current,
      gateIndex,
      CIRCUIT_GATES.length,
      completedGatesRef.current
    );
    if (!progress.shouldOpenPortfolio) return;

    activeGateIndexRef.current = progress.nextActiveGateIndex;
    completedGatesRef.current = progress.completedGates;
    motorAudio.playGateChime(progress.lapCompleted);

    queueMicrotask(() => {
      setModalGateIndex(progress.openedGateIndex);
      setActiveGateIndex(progress.nextActiveGateIndex);
      setCompletedGates(progress.completedGates);
      if (progress.lapCompleted) {
        setLastLapTime(lapTimeRef.current);
        setLapsCompleted(l => l + 1);
        setLapTime(0);
      }
      setPortfolioOpen(true);
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    const muted = motorAudio.toggleMute();
    setIsMuted(muted);
  }, []);

  const handlePositionUpdate = useCallback(
    (
      pos: THREE.Vector3,
      vel: THREE.Vector3,
      speedVal: number,
      attitude: DroneAttitude,
      angularSpeedRad: number
    ) => {
      audioTelemetryRef.current.angularSpeedRad = angularSpeedRad;
      audioTelemetryRef.current.verticalSpeedMps = vel.y;
      audioTelemetryRef.current.airspeedMps = speedVal / 3.6;

      const now = performance.now();
      if (now - lastSpeedUpdate.current > 100) {
        const targetGate = CIRCUIT_GATES[activeGateIndexRef.current] ?? CIRCUIT_GATES[0];
        const guidance = computeGateGuidance(
          pos.x,
          pos.y,
          pos.z,
          attitude.forwardX,
          attitude.forwardZ,
          targetGate.position
        );
        setSpeed(speedVal);
        setAltitude(pos.y);
        setPitchDeg(attitude.pitchDeg);
        setRollDeg(attitude.rollDeg);
        setGateDistanceMeters(guidance.distanceMeters);
        setGateBearingRad(guidance.relativeBearingRad);
        lastSpeedUpdate.current = now;
      }
    },
    []
  );

  const currentGateDef = CIRCUIT_GATES[activeGateIndex] ?? CIRCUIT_GATES[0];

  return (
    <div className="w-screen h-screen relative bg-slate-950 overflow-hidden font-sans">
      <div className="w-full h-full" data-testid="fpv-canvas-container">
        <Canvas
          shadows={!isSoftwareGl}
          dpr={isSoftwareGl ? 1 : [1, 2]}
          camera={{ position: [0, 2, 5], fov: 78, near: 0.1, far: 320 }}
          gl={{ antialias: !isSoftwareGl, powerPreference: 'high-performance' }}
        >
          <color attach="background" args={['#0b1120']} />
          <fog attach="fog" args={['#0b1120', 52, 185]} />

          <hemisphereLight args={['#38bdf8', '#0f172a', 0.8]} />
          <directionalLight
            color="#fef3c7"
            position={[55, 85, 45]}
            intensity={1.65}
            castShadow={!isSoftwareGl}
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-left={-75}
            shadow-camera-right={75}
            shadow-camera-top={75}
            shadow-camera-bottom={-75}
            shadow-camera-near={5}
            shadow-camera-far={220}
            shadow-bias={-0.0005}
            shadow-normalBias={0.02}
          />
          <Environment preset="night" />

          <Physics paused={isPaused} gravity={[0, -9.81, 0]} timeStep={1 / 120}>
            <Track
              onGatePassed={handleGatePassed}
              activeGateIndex={activeGateIndex}
              completedGates={completedGates}
            />
            <Drone
              inputsRef={inputsRef}
              ratesRef={ratesRef}
              onPositionUpdate={handlePositionUpdate}
              resetCount={resetCount}
              isPaused={isPaused}
            />
          </Physics>
        </Canvas>
      </div>

      <OSD
        hudState={hudState}
        rates={rates}
        isPaused={isPaused}
        gamepadConnected={gamepadConnected}
        speed={speed}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onToggleSettings={handleToggleSettings}
        onTogglePortfolio={handleTogglePortfolio}
        onToggleClassic={handleToggleClassic}
        activeGateIndex={activeGateIndex}
        activeGateName={currentGateDef.zoneName}
        gateDistanceMeters={gateDistanceMeters}
        gateBearingRad={gateBearingRad}
        altitude={altitude}
        pitchDeg={pitchDeg}
        rollDeg={rollDeg}
        lapsCompleted={lapsCompleted}
        totalGates={CIRCUIT_GATES.length}
        lapTime={lapTime}
      />

      <PortfolioModal
        isOpen={portfolioOpen}
        onClose={() => setPortfolioOpen(false)}
        activeGateIndex={modalGateIndex}
        onSelectSection={(idx) => {
          setModalGateIndex(idx);
          setActiveGateIndex(idx);
        }}
        lapsCompleted={lapsCompleted}
        lastLapTime={lastLapTime}
      />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        rates={rates}
        onUpdateRates={(newRates) => setRates(newRates)}
        gamepadConnected={gamepadConnected}
        gamepadName={gamepadName}
      />

      <ClassicPortfolio
        isOpen={classicOpen}
        onClose={() => setClassicOpen(false)}
      />
    </div>
  );
}
