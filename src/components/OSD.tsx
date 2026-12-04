import React from 'react';
import { Gamepad2, Volume2, VolumeX, Settings, BookOpen, Compass, Shield, Pause } from 'lucide-react';
import { RatesConfig } from '../physics/dronePhysics';

export interface HudTelemetryState {
  armed: boolean;
  throttle: number;
  cameraMode: 'fpv' | 'chase';
}

interface OSDProps {
  hudState: HudTelemetryState;
  rates: RatesConfig;
  isPaused: boolean;
  gamepadConnected: boolean;
  speed: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onToggleSettings: () => void;
  onTogglePortfolio: () => void;
  onToggleClassic: () => void;
  activeGateIndex: number;
  activeGateName: string;
  gateDistanceMeters: number;
  gateBearingRad: number;
  altitude: number;
  pitchDeg: number;
  rollDeg: number;
  lapsCompleted: number;
  totalGates: number;
  lapTime: number;
}

export function OSD({
  hudState,
  rates,
  isPaused,
  gamepadConnected,
  speed,
  isMuted,
  onToggleMute,
  onToggleSettings,
  onTogglePortfolio,
  onToggleClassic,
  activeGateIndex,
  activeGateName,
  gateDistanceMeters,
  gateBearingRad,
  altitude,
  pitchDeg,
  rollDeg,
  lapsCompleted,
  totalGates,
  lapTime,
}: OSDProps) {
  const throttlePercent = Math.round(hudState.throttle * 100);
  const minutes = Math.floor(lapTime / 60).toString().padStart(2, '0');
  const seconds = (lapTime % 60).toFixed(1).padStart(4, '0');
  const bearingDeg = Math.round((gateBearingRad * 180) / Math.PI);
  const clampedPitchPx = Math.max(-42, Math.min(42, pitchDeg * 1.4));

  return (
    <div
      data-testid="osd-hud"
      className="absolute inset-0 pointer-events-none select-none font-mono text-cyan-400 text-sm p-4 md:p-6 flex flex-col justify-between z-20"
    >
      {/* Top Bar: Betaflight OSD Info */}
      <div className="flex justify-between items-start gap-4">
        <div className="bg-slate-950/85 border border-cyan-500/30 p-3 rounded-xl shadow-lg flex items-center gap-4">
          <div className="flex items-center gap-2 whitespace-nowrap">
            <Shield className={`w-5 h-5 ${hudState.armed ? 'text-red-400' : 'text-amber-400'}`} />
            <span className="font-bold tracking-wider">
              {hudState.armed ? 'ARMED' : 'DISARMED (SPACE)'}
            </span>
          </div>
          <div className="h-4 w-px bg-cyan-500/30" />
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="text-xs text-cyan-300/70">MODO:</span>
            <span data-testid="osd-flight-mode" className="font-bold text-cyan-300">
              {rates.flightMode}
            </span>
          </div>
          <div className="h-4 w-px bg-cyan-500/30" />
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="text-xs text-cyan-300/70">CÁMARA:</span>
            <span className="font-bold uppercase text-cyan-300">{hudState.cameraMode}</span>
          </div>
          {isPaused && (
            <>
              <div className="h-4 w-px bg-cyan-500/30" />
              <div className="flex items-center gap-1.5 text-amber-300 font-bold whitespace-nowrap">
                <Pause className="w-4 h-4" />
                <span>PAUSA</span>
              </div>
            </>
          )}
        </div>

        {/* Center: Lap Timer & Gates */}
        <div className="bg-slate-950/85 border border-cyan-500/30 px-6 py-2 rounded-xl shadow-lg text-center">
          <div className="text-[11px] text-cyan-300/80 tracking-wider uppercase">
            {activeGateName}
          </div>
          <div className="text-xl font-extrabold tracking-widest text-cyan-300 tabular-nums">
            GATE {activeGateIndex + 1} / {totalGates}
          </div>
          <div className="text-xs text-emerald-400 font-mono tabular-nums flex items-center justify-center gap-3">
            <span>{minutes}:{seconds}</span>
            <span className="text-cyan-300/50">|</span>
            <span className="text-cyan-300 flex items-center gap-1.5">
              <svg
                viewBox="0 0 16 16"
                className="w-3.5 h-3.5 text-cyan-300 transition-transform duration-75"
                style={{ transform: `rotate(${-bearingDeg}deg)` }}
                aria-hidden="true"
              >
                <path d="M8 1.5L13.5 13.5L8 10.8L2.5 13.5Z" fill="currentColor" />
              </svg>
              DIST: {Math.round(gateDistanceMeters)}m
            </span>
            {lapsCompleted > 0 && (
              <>
                <span className="text-cyan-300/50">|</span>
                <span className="text-amber-300">VUELTAS: {lapsCompleted}</span>
              </>
            )}
          </div>
        </div>

        {/* Top Right: Gamepad Status */}
        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950/85 border whitespace-nowrap ${
              gamepadConnected
                ? 'border-emerald-500/50 text-emerald-400'
                : 'border-amber-500/50 text-amber-300'
            }`}
          >
            <Gamepad2 className="w-4 h-4" />
            <span className="text-xs font-sans">
              {gamepadConnected ? 'Mando Conectado' : 'Modo Teclado'}
            </span>
          </div>
        </div>
      </div>

      {/* Center Artificial Horizon & FPV Crosshair */}
      {hudState.cameraMode === 'fpv' && !isPaused && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div
            data-testid="osd-artificial-horizon"
            className="relative w-44 h-44 rounded-full overflow-hidden flex items-center justify-center"
          >
            {/* Rotating & pitching horizon ladder */}
            <div
              className="absolute inset-0 flex items-center justify-center"
              style={{
                transform: `rotate(${-rollDeg.toFixed(1)}deg) translateY(${clampedPitchPx.toFixed(1)}px)`,
              }}
            >
              {/* +15 deg pitch tick */}
              <div className="absolute -translate-y-5 flex items-center gap-10">
                <div className="w-4 h-px bg-cyan-400/50" />
                <div className="w-4 h-px bg-cyan-400/50" />
              </div>
              {/* 0 deg artificial horizon wings */}
              <div className="flex items-center gap-10">
                <div className="w-10 h-0.5 bg-cyan-300/65" />
                <div className="w-10 h-0.5 bg-cyan-300/65" />
              </div>
              {/* -15 deg pitch tick */}
              <div className="absolute translate-y-5 flex items-center gap-10">
                <div className="w-4 h-px bg-amber-300/50" />
                <div className="w-4 h-px bg-amber-300/50" />
              </div>
            </div>

            {/* Static center aircraft reticle */}
            <div className="relative w-12 h-12 flex items-center justify-center">
              <div className="absolute w-3.5 h-0.5 bg-cyan-300" />
              <div className="absolute w-0.5 h-3.5 bg-cyan-300" />
              <div className="w-9 h-9 rounded-full border border-cyan-400/35" />
            </div>
          </div>
        </div>
      )}

      {/* Bottom Bar: Throttle, Speed, Altitude & Action Buttons */}
      <div className="flex justify-between items-end gap-4">
        <div className="bg-slate-950/85 border border-cyan-500/30 p-4 rounded-xl shadow-lg flex items-center gap-5">
          <div>
            <div className="text-xs text-cyan-300/70">THROTTLE</div>
            <div data-testid="osd-throttle" className="text-2xl font-black text-cyan-300 tabular-nums">
              {throttlePercent}%
            </div>
            <div className="w-24 h-2 bg-gray-800 rounded-full overflow-hidden mt-1">
              <div
                className="h-full bg-cyan-400 transition-all duration-75"
                style={{ width: `${throttlePercent}%` }}
              />
            </div>
          </div>
          <div className="h-10 w-px bg-cyan-500/30" />
          <div>
            <div className="text-xs text-cyan-300/70">VELOCIDAD</div>
            <div className="text-2xl font-black text-emerald-400 tabular-nums">
              {Math.round(speed)} <span className="text-xs font-normal">KM/H</span>
            </div>
          </div>
          <div className="h-10 w-px bg-cyan-500/30" />
          <div>
            <div className="text-xs text-cyan-300/70">ALTITUD</div>
            <div data-testid="osd-altitude" className="text-2xl font-black text-sky-300 tabular-nums">
              {Math.max(0, altitude).toFixed(1)} <span className="text-xs font-normal">M</span>
            </div>
          </div>
        </div>

        {/* Action Controls & Quick Buttons */}
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={isMuted ? 'Activar audio' : 'Silenciar audio'}
            className="p-3 bg-slate-950/85 hover:bg-cyan-950/80 border border-cyan-500/30 rounded-xl text-cyan-400 transition shadow-lg flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            title="Silenciar / Activar Audio"
          >
            {isMuted ? <VolumeX className="w-5 h-5 text-red-400" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleSettings();
            }}
            className="p-3 bg-slate-950/85 hover:bg-cyan-950/80 border border-cyan-500/30 rounded-xl text-cyan-400 transition shadow-lg flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            title="Ajustes de Rates y Cámara (P)"
          >
            <Settings className="w-5 h-5" />
            <span className="text-xs font-sans font-semibold hidden md:inline">Rates (P)</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onTogglePortfolio();
            }}
            className="p-3 bg-slate-950/85 hover:bg-cyan-950/80 border border-cyan-500/30 rounded-xl text-cyan-400 transition shadow-lg flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            title="Abrir Tarjeta de Portafolio (O)"
          >
            <Compass className="w-5 h-5" />
            <span className="text-xs font-sans font-semibold hidden md:inline">Portafolio (O)</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleClassic();
            }}
            className="px-4 py-3 bg-cyan-600 hover:bg-cyan-500 border border-cyan-400/50 rounded-xl text-white font-sans font-bold transition shadow-lg flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            title="Ver Portafolio Clásico"
          >
            <BookOpen className="w-5 h-5" />
            <span>Ver Portafolio Clásico</span>
          </button>
        </div>
      </div>

      {/* Keyboard Controls Reminder overlay */}
      <div className="absolute top-20 left-6 bg-slate-950/75 border border-cyan-500/20 p-3 rounded-lg text-xs text-cyan-300/85 hidden lg:block">
        <div className="font-bold mb-1 text-cyan-200">CONTROLES DE VUELO</div>
        <div>[SPACE] / [X]: Armar / Desarmar</div>
        <div>[W / S]: Throttle (Gas)</div>
        <div>[A / D]: Yaw (Girar)</div>
        <div>[↑ / ↓]: Pitch (Cabeceo)</div>
        <div>[← / →]: Roll (Alabeo)</div>
        <div>[R] / [A]: Reiniciar posición</div>
        <div>[C]: Cámara FPV / 3ra</div>
        <div>[M] / [Y]: Modo ACRO / ANGLE</div>
        <div>[P] / [B]: Ajustes de Vuelo</div>
        <div>[O]: Ver Portafolio del Gate</div>
      </div>
    </div>
  );
}
