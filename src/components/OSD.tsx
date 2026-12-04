import React from 'react';
import { Gamepad2, Volume2, VolumeX, Settings, BookOpen, Compass, Shield } from 'lucide-react';
import { FlightInputs } from '../input/useFlightController';
import { RatesConfig } from '../physics/dronePhysics';

interface OSDProps {
  inputsRef: React.MutableRefObject<FlightInputs>;
  rates: RatesConfig;
  gamepadConnected: boolean;
  gamepadName: string;
  speed: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onToggleSettings: () => void;
  onTogglePortfolio: () => void;
  onToggleClassic: () => void;
  activeGateIndex: number;
  totalGates: number;
  lapTime: number;
}

export function OSD({
  inputsRef,
  rates,
  gamepadConnected,
  gamepadName,
  speed,
  isMuted,
  onToggleMute,
  onToggleSettings,
  onTogglePortfolio,
  onToggleClassic,
  activeGateIndex,
  totalGates,
  lapTime,
}: OSDProps) {
  const inputs = inputsRef.current;
  const throttlePercent = Math.round(inputs.throttle * 100);
  const minutes = Math.floor(lapTime / 60).toString().padStart(2, '0');
  const seconds = (lapTime % 60).toFixed(1).padStart(4, '0');

  return (
    <div className="absolute inset-0 pointer-events-none select-none font-mono text-cyan-400 text-sm p-4 md:p-6 flex flex-col justify-between z-20">
      {/* Top Bar: Betaflight OSD Info */}
      <div className="flex justify-between items-start">
        <div className="bg-black/60 backdrop-blur-md border border-cyan-500/30 p-3 rounded-xl shadow-lg flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Shield className={`w-5 h-5 ${inputs.armed ? 'text-red-500 animate-pulse' : 'text-yellow-500'}`} />
            <span className="font-bold tracking-wider">{inputs.armed ? 'ARMED' : 'DISARMED (SPACE)'}</span>
          </div>
          <div className="h-4 w-px bg-cyan-500/30" />
          <div className="flex items-center gap-2">
            <span className="text-xs text-cyan-300/70">MODO:</span>
            <span className="font-bold text-cyan-300">{rates.flightMode}</span>
          </div>
          <div className="h-4 w-px bg-cyan-500/30" />
          <div className="flex items-center gap-2">
            <span className="text-xs text-cyan-300/70">CÁMARA:</span>
            <span className="font-bold uppercase text-cyan-300">{inputs.cameraMode}</span>
          </div>
        </div>

        {/* Center: Lap Timer & Gates */}
        <div className="bg-black/60 backdrop-blur-md border border-cyan-500/30 px-6 py-2 rounded-xl shadow-lg text-center">
          <div className="text-xs text-cyan-300/70 uppercase tracking-widest">Circuito Portafolio</div>
          <div className="text-xl font-extrabold tracking-widest text-cyan-300">
            GATE {activeGateIndex + 1} / {totalGates}
          </div>
          <div className="text-xs text-green-400 font-mono">CRONÓMETRO: {minutes}:{seconds}</div>
        </div>

        {/* Top Right: Gamepad & Audio Status */}
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 px-3 py-2 rounded-xl bg-black/60 backdrop-blur-md border ${gamepadConnected ? 'border-green-500/50 text-green-400' : 'border-yellow-500/50 text-yellow-400'}`}>
            <Gamepad2 className="w-4 h-4" />
            <span className="text-xs font-sans">{gamepadConnected ? 'Mando OK' : 'Usando Teclado'}</span>
          </div>
        </div>
      </div>

      {/* Center Reticle / Crosshair in FPV Mode */}
      {inputs.cameraMode === 'fpv' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="relative w-16 h-16 flex items-center justify-center">
            <div className="absolute w-4 h-0.5 bg-cyan-400/80" />
            <div className="absolute w-0.5 h-4 bg-cyan-400/80" />
            <div className="w-12 h-12 rounded-full border border-cyan-400/40 animate-pulse" />
          </div>
        </div>
      )}

      {/* Bottom Bar: Throttle, Speed & Action Buttons */}
      <div className="flex justify-between items-end">
        {/* Throttle & Speed Bar */}
        <div className="bg-black/60 backdrop-blur-md border border-cyan-500/30 p-4 rounded-xl shadow-lg flex items-center gap-6">
          <div>
            <div className="text-xs text-cyan-300/70">THROTTLE</div>
            <div className="text-2xl font-black text-cyan-300">{throttlePercent}%</div>
            <div className="w-24 h-2 bg-gray-800 rounded-full overflow-hidden mt-1">
              <div className="h-full bg-cyan-400 transition-all duration-75" style={{ width: `${throttlePercent}%` }} />
            </div>
          </div>
          <div className="h-10 w-px bg-cyan-500/30" />
          <div>
            <div className="text-xs text-cyan-300/70">VELOCIDAD</div>
            <div className="text-2xl font-black text-green-400">{Math.round(speed)} <span className="text-xs font-normal">KM/H</span></div>
          </div>
        </div>

        {/* Action Controls & Quick Buttons */}
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            onClick={onToggleMute}
            className="p-3 bg-black/60 hover:bg-cyan-950/60 border border-cyan-500/30 rounded-xl text-cyan-400 transition shadow-lg flex items-center gap-2 cursor-pointer"
            title="Silenciar / Activar Audio"
          >
            {isMuted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            onClick={onToggleSettings}
            className="p-3 bg-black/60 hover:bg-cyan-950/60 border border-cyan-500/30 rounded-xl text-cyan-400 transition shadow-lg flex items-center gap-2 cursor-pointer"
            title="Ajustes de Rates y Cámara (P)"
          >
            <Settings className="w-5 h-5" />
            <span className="text-xs font-sans font-semibold hidden md:inline">Rates (P)</span>
          </button>
          <button
            onClick={onTogglePortfolio}
            className="p-3 bg-black/60 hover:bg-cyan-950/60 border border-cyan-500/30 rounded-xl text-cyan-400 transition shadow-lg flex items-center gap-2 cursor-pointer"
            title="Abrir Tarjeta de Portafolio (O)"
          >
            <Compass className="w-5 h-5" />
            <span className="text-xs font-sans font-semibold hidden md:inline">Portafolio (O)</span>
          </button>
          <button
            onClick={onToggleClassic}
            className="px-4 py-3 bg-cyan-600 hover:bg-cyan-500 border border-cyan-400/50 rounded-xl text-white font-sans font-bold transition shadow-lg flex items-center gap-2 cursor-pointer"
            title="Ver Portafolio Clásico"
          >
            <BookOpen className="w-5 h-5" />
            <span>Ver Portafolio Clásico</span>
          </button>
        </div>
      </div>

      {/* Keyboard Controls Reminder overlay */}
      <div className="absolute top-20 left-6 bg-black/50 backdrop-blur-sm border border-cyan-500/20 p-3 rounded-lg text-xs text-cyan-300/80 hidden lg:block">
        <div className="font-bold mb-1 text-cyan-200">CONTROLES DE VUELO:</div>
        <div>[SPACE]: Armar / Desarmar motor</div>
        <div>[W/S] o [↑/↓]: Throttle (Gas)</div>
        <div>[A/D] o [←/→]: Yaw / Roll</div>
        <div>[R]: Reiniciar posición</div>
        <div>[C]: Cambiar FPV / 3ra Persona</div>
        <div>[M]: Modo ACRO / ANGLE</div>
        <div>[P]: Ajustes de Rates</div>
        <div>[O]: Ver Portafolio del Gate</div>
      </div>
    </div>
  );
}
