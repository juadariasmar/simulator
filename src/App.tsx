import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { Sky, Environment } from '@react-three/drei';
import * as THREE from 'three';

import { Track, GATE_POSITIONS } from './components/Track';
import { Drone } from './components/Drone';
import { OSD } from './components/OSD';
import { PortfolioModal } from './components/PortfolioModal';
import { SettingsModal } from './components/SettingsModal';
import { ClassicPortfolio } from './components/ClassicPortfolio';

import { useFlightController } from './input/useFlightController';
import { DEFAULT_RATES, RatesConfig } from './physics/dronePhysics';
import { motorAudio } from './audio/motorAudio';

export default function App() {
  const [rates, setRates] = useState<RatesConfig>(DEFAULT_RATES);
  const [activeGateIndex, setActiveGateIndex] = useState<number>(0);
  const [portfolioOpen, setPortfolioOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [classicOpen, setClassicOpen] = useState<boolean>(false);

  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [speed, setSpeed] = useState<number>(0);
  const [lapTime, setLapTime] = useState<number>(0);
  const [resetTrigger, setResetTrigger] = useState<boolean>(false);

  const timerIntervalRef = useRef<number | null>(null);
  const lastSpeedUpdate = useRef<number>(0);

  const ratesRef = useRef(rates);
  ratesRef.current = rates;

  const handleToggleSettings = useCallback(() => setSettingsOpen(prev => !prev), []);
  const handleTogglePortfolio = useCallback(() => setPortfolioOpen(prev => !prev), []);
  const handleToggleClassic = useCallback(() => setClassicOpen(prev => !prev), []);

  const { inputsRef, updateInputs, gamepadConnected, gamepadName } = useFlightController(
    handleToggleSettings,
    handleTogglePortfolio,
    handleToggleClassic,
    ratesRef
  );

  // Timer loop
  useEffect(() => {
    timerIntervalRef.current = window.setInterval(() => {
      if (inputsRef.current.armed) {
        setLapTime(t => +(t + 0.1).toFixed(1));
      }
    }, 100);

    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    };
  }, [inputsRef]);

  // Audio & Input update loop
  useEffect(() => {
    let animationFrameId: number;

    const mainLoop = () => {
      const inputs = updateInputs();

      if (inputs.resetRequested) {
        setResetTrigger(true);
        setTimeout(() => setResetTrigger(false), 100);
      }

      motorAudio.init();
      motorAudio.update(inputs.throttle, inputs.armed);

      animationFrameId = requestAnimationFrame(mainLoop);
    };

    animationFrameId = requestAnimationFrame(mainLoop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [updateInputs]);

  const handleGatePassed = (gateIndex: number) => {
    if (gateIndex === activeGateIndex && !portfolioOpen) {
      setPortfolioOpen(true);
    }
  };

  const handleToggleMute = () => {
    const muted = motorAudio.toggleMute();
    setIsMuted(muted);
  };

  const handlePositionUpdate = (_pos: THREE.Vector3, _vel: THREE.Vector3, speedVal: number) => {
    const now = Date.now();
    if (now - lastSpeedUpdate.current > 150) {
      setSpeed(speedVal);
      lastSpeedUpdate.current = now;
    }
  };

  return (
    <div className="w-screen h-screen relative bg-gray-950 overflow-hidden font-sans">
      <Canvas
        shadows
        camera={{ position: [0, 2, 5], fov: 75 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <Sky sunPosition={[100, 20, 100]} inclination={0.5} azimuth={0.25} />
        <ambientLight intensity={0.6} />
        <directionalLight
          position={[50, 80, 40]}
          intensity={1.5}
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
        />
        <Environment preset="night" />

        <Physics gravity={[0, 0, 0]} timeStep={1 / 120}>
          <Track onGatePassed={handleGatePassed} activeGateIndex={activeGateIndex} />
          <Drone
            inputsRef={inputsRef}
            rates={rates}
            onPositionUpdate={handlePositionUpdate}
            resetTrigger={resetTrigger}
          />
        </Physics>
      </Canvas>

      <OSD
        inputsRef={inputsRef}
        rates={rates}
        gamepadConnected={gamepadConnected}
        gamepadName={gamepadName}
        speed={speed}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onToggleSettings={handleToggleSettings}
        onTogglePortfolio={handleTogglePortfolio}
        onToggleClassic={handleToggleClassic}
        activeGateIndex={activeGateIndex}
        totalGates={GATE_POSITIONS.length}
        lapTime={lapTime}
      />

      <PortfolioModal
        isOpen={portfolioOpen}
        onClose={() => setPortfolioOpen(false)}
        activeGateIndex={activeGateIndex}
        onSelectSection={(idx) => setActiveGateIndex(idx)}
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
