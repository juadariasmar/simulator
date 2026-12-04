import React from 'react';
import { X, Sliders, Camera, Zap, Gamepad2 } from 'lucide-react';
import { RatesConfig } from '../physics/dronePhysics';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  rates: RatesConfig;
  onUpdateRates: (newRates: RatesConfig) => void;
  gamepadConnected: boolean;
  gamepadName: string;
}

export function SettingsModal({ isOpen, onClose, rates, onUpdateRates, gamepadConnected, gamepadName }: SettingsModalProps) {
  if (!isOpen) return null;

  const handleChange = (key: keyof RatesConfig, value: number | string | boolean) => {
    onUpdateRates({
      ...rates,
      [key]: value
    });
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-50 p-4 animate-fadeIn">
      <div className="bg-gray-900 border border-cyan-500/40 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-gray-800 flex justify-between items-center bg-gray-950/60 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="p-3 bg-cyan-950/60 border border-cyan-500/30 rounded-xl">
              <Sliders className="w-6 h-6 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Ajustes de Vuelo & Controles</h2>
              <p className="text-xs text-cyan-300/70">Simulador estilo FPV SkyDive / Liftoff</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-800 rounded-xl text-gray-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Flight Mode */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-cyan-300 flex items-center gap-2">
              <Zap className="w-4 h-4" /> Modo de Vuelo (Tecla M / Botón Y)
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => handleChange('flightMode', 'ACRO')}
                className={`py-3 px-4 rounded-xl font-bold font-mono transition border ${rates.flightMode === 'ACRO' ? 'bg-cyan-600 border-cyan-400 text-white shadow-lg' : 'bg-gray-950 border-gray-800 text-gray-400 hover:border-gray-700'}`}
              >
                ACRO (Rate)
              </button>
              <button
                onClick={() => handleChange('flightMode', 'ANGLE')}
                className={`py-3 px-4 rounded-xl font-bold font-mono transition border ${rates.flightMode === 'ANGLE' ? 'bg-cyan-600 border-cyan-400 text-white shadow-lg' : 'bg-gray-950 border-gray-800 text-gray-400 hover:border-gray-700'}`}
              >
                ANGLE (Auto-nivel)
              </button>
            </div>
          </div>

          {/* Camera Tilt */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-sm font-semibold text-cyan-300 flex items-center gap-2">
                <Camera className="w-4 h-4" /> Inclinación de Cámara FPV
              </label>
              <span className="font-mono text-cyan-400 text-sm font-bold">{rates.cameraTilt}°</span>
            </div>
            <input
              type="range"
              min="10"
              max="45"
              step="1"
              value={rates.cameraTilt}
              onChange={(e) => handleChange('cameraTilt', parseFloat(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* RC Rate */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-sm font-semibold text-cyan-300">RC Rate</label>
              <span className="font-mono text-cyan-400 text-sm font-bold">{rates.rcRate}</span>
            </div>
            <input
              type="range"
              min="0.8"
              max="2.5"
              step="0.05"
              value={rates.rcRate}
              onChange={(e) => handleChange('rcRate', parseFloat(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Super Rate */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-sm font-semibold text-cyan-300">Super Rate (Expo de giros)</label>
              <span className="font-mono text-cyan-400 text-sm font-bold">{rates.superRate}</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="0.95"
              step="0.01"
              value={rates.superRate}
              onChange={(e) => handleChange('superRate', parseFloat(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Gamepad Axis Inversion settings */}
          <div className="space-y-3 pt-2 border-t border-gray-800">
            <label className="text-sm font-semibold text-cyan-300 flex items-center gap-2">
              <Gamepad2 className="w-4 h-4" /> Inversión de Ejes del Mando
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex items-center gap-2 bg-gray-950 p-3 rounded-xl border border-gray-800 cursor-pointer text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={rates.invertPitch}
                  onChange={(e) => handleChange('invertPitch', e.target.checked)}
                  className="accent-cyan-400 w-4 h-4"
                />
                Invertir Pitch (Eje Y Der)
              </label>
              <label className="flex items-center gap-2 bg-gray-950 p-3 rounded-xl border border-gray-800 cursor-pointer text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={rates.invertYaw}
                  onChange={(e) => handleChange('invertYaw', e.target.checked)}
                  className="accent-cyan-400 w-4 h-4"
                />
                Invertir Yaw (Eje X Izq)
              </label>
              <label className="flex items-center gap-2 bg-gray-950 p-3 rounded-xl border border-gray-800 cursor-pointer text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={rates.invertRoll}
                  onChange={(e) => handleChange('invertRoll', e.target.checked)}
                  className="accent-cyan-400 w-4 h-4"
                />
                Invertir Roll (Eje X Der)
              </label>
              <label className="flex items-center gap-2 bg-gray-950 p-3 rounded-xl border border-gray-800 cursor-pointer text-sm text-gray-300">
                <input
                  type="checkbox"
                  checked={rates.invertThrottle}
                  onChange={(e) => handleChange('invertThrottle', e.target.checked)}
                  className="accent-cyan-400 w-4 h-4"
                />
                Invertir Throttle (Eje Y Izq)
              </label>
            </div>
          </div>

          {/* Gamepad Status & Button mapping info */}
          <div className="bg-gray-950/60 border border-gray-800 p-4 rounded-xl text-xs space-y-2">
            <div className="text-gray-400 font-semibold">MAPEO DE MANDO (MODE 2):</div>
            <div className="text-cyan-300 font-mono">
              {gamepadConnected ? `Conectado: ${gamepadName || 'Control USB'}` : 'Sin mando detectado. Usando teclado.'}
            </div>
            <div className="text-gray-400 space-y-1">
              <div>• Botón X: Armar / Desarmar motor</div>
              <div>• Botón Y: Cambiar modo ACRO / ANGLE</div>
              <div>• Botón B: Abrir Configuración</div>
              <div>• Botón A: Reiniciar posición</div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-800 bg-gray-950/60 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl transition shadow-lg cursor-pointer"
          >
            Aplicar y Volver
          </button>
        </div>
      </div>
    </div>
  );
}
