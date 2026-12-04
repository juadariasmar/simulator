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

export function SettingsModal({
  isOpen,
  onClose,
  rates,
  onUpdateRates,
  gamepadConnected,
  gamepadName,
}: SettingsModalProps) {
  if (!isOpen) return null;

  const handleChange = (key: keyof RatesConfig, value: number | string | boolean) => {
    onUpdateRates({
      ...rates,
      [key]: value,
    });
  };

  return (
    <div
      className="fixed inset-0 bg-slate-950/85 flex items-center justify-center z-50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="bg-gray-900 border border-cyan-500/40 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-800 flex justify-between items-center bg-gray-950/95 sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-cyan-950/70 border border-cyan-500/30 rounded-xl">
              <Sliders className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h2 id="settings-modal-title" className="text-lg font-bold text-white">
                Ajustes de Vuelo y Controles
              </h2>
              <p className="text-xs text-cyan-300/80">
                Curvas Betaflight, suavizado y calibración de mando
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ajustes"
            className="p-2 hover:bg-gray-800 rounded-xl text-gray-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-4 space-y-4">
          {/* Flight Mode */}
          <div className="space-y-2">
            <span className="text-sm font-semibold text-cyan-300 flex items-center gap-2">
              <Zap className="w-4 h-4" /> Modo de Vuelo (Tecla M / Botón Y)
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleChange('flightMode', 'ACRO')}
                className={`py-3 px-4 rounded-xl font-bold font-mono transition border cursor-pointer ${
                  rates.flightMode === 'ACRO'
                    ? 'bg-cyan-600 border-cyan-400 text-white shadow-lg'
                    : 'bg-gray-950 border-gray-800 text-gray-400 hover:border-gray-700'
                }`}
              >
                ACRO (Rate)
              </button>
              <button
                type="button"
                onClick={() => handleChange('flightMode', 'ANGLE')}
                className={`py-3 px-4 rounded-xl font-bold font-mono transition border cursor-pointer ${
                  rates.flightMode === 'ANGLE'
                    ? 'bg-cyan-600 border-cyan-400 text-white shadow-lg'
                    : 'bg-gray-950 border-gray-800 text-gray-400 hover:border-gray-700'
                }`}
              >
                ANGLE (Auto-nivel)
              </button>
            </div>
          </div>

          {/* Camera Tilt */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label htmlFor="slider-camera-tilt" className="text-sm font-semibold text-cyan-300 flex items-center gap-2">
                <Camera className="w-4 h-4" /> Inclinación de Cámara FPV
              </label>
              <span className="font-mono tabular-nums text-cyan-400 text-sm font-bold">
                {rates.cameraTilt}°
              </span>
            </div>
            <input
              id="slider-camera-tilt"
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
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label htmlFor="slider-rc-rate" className="text-sm font-semibold text-cyan-300">
                RC Rate
              </label>
              <span className="font-mono tabular-nums text-cyan-400 text-sm font-bold">
                {rates.rcRate.toFixed(2)}
              </span>
            </div>
            <input
              id="slider-rc-rate"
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
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label htmlFor="slider-super-rate" className="text-sm font-semibold text-cyan-300">
                Super Rate
              </label>
              <span className="font-mono tabular-nums text-cyan-400 text-sm font-bold">
                {rates.superRate.toFixed(2)}
              </span>
            </div>
            <input
              id="slider-super-rate"
              type="range"
              min="0.0"
              max="0.90"
              step="0.02"
              value={rates.superRate}
              onChange={(e) => handleChange('superRate', parseFloat(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Expo */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label htmlFor="slider-expo" className="text-sm font-semibold text-cyan-300">
                Expo (Suavidad en centro)
              </label>
              <span className="font-mono tabular-nums text-cyan-400 text-sm font-bold">
                {rates.expo.toFixed(2)}
              </span>
            </div>
            <input
              id="slider-expo"
              type="range"
              min="0.0"
              max="0.60"
              step="0.05"
              value={rates.expo}
              onChange={(e) => handleChange('expo', parseFloat(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Input Smoothing */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label htmlFor="slider-smoothing" className="text-sm font-semibold text-cyan-300">
                Suavizado de Control (Input Smoothing)
              </label>
              <span className="font-mono tabular-nums text-cyan-400 text-sm font-bold">
                {Math.round(rates.inputSmoothing * 100)}%
              </span>
            </div>
            <input
              id="slider-smoothing"
              type="range"
              min="0.0"
              max="1.0"
              step="0.05"
              value={rates.inputSmoothing}
              onChange={(e) => handleChange('inputSmoothing', parseFloat(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Gamepad Axis Inversion settings */}
          <div className="space-y-3 pt-2 border-t border-gray-800">
            <span className="text-sm font-semibold text-cyan-300 flex items-center gap-2">
              <Gamepad2 className="w-4 h-4" /> Inversión de Ejes del Mando
            </span>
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
          <div className="bg-gray-950/90 border border-gray-800 p-4 rounded-xl text-xs space-y-2">
            <div className="text-gray-400 font-semibold">Mapeo de Mando (Mode 2):</div>
            <div className="text-cyan-300 font-mono">
              {gamepadConnected
                ? `Conectado: ${gamepadName || 'Control USB'}`
                : 'Sin mando detectado. Usando teclado.'}
            </div>
            <div className="text-gray-400 space-y-1">
              <div>Botón X: Armar / Desarmar motor · Botón Y: Modo ACRO / ANGLE</div>
              <div>Botón B: Abrir / Cerrar ajustes · Botón A: Reiniciar posición</div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-800 bg-gray-950/95 sticky bottom-0 z-10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl transition shadow-lg cursor-pointer"
          >
            Aplicar y Volver
          </button>
        </div>
      </div>
    </div>
  );
}
