/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Sliders, Check, Wand2, Eye, ShieldAlert, Palette } from 'lucide-react';
import { ProcessingSettings } from '../types';

interface AdjustmentPanelProps {
  settings: ProcessingSettings;
  onChangeSettings: (settings: ProcessingSettings) => void;
}

export default function AdjustmentPanel({ settings, onChangeSettings }: AdjustmentPanelProps) {
  const updateSetting = <K extends keyof ProcessingSettings>(key: K, value: ProcessingSettings[K]) => {
    onChangeSettings({
      ...settings,
      [key]: value
    });
  };

  const presetColors = [
    { label: 'Branco', value: '#FFFFFF' },
    { label: 'Preto', value: '#000000' },
    { label: 'Cinza', value: '#808080' },
    { label: 'Azul Estúdio', value: '#0F172A' }
  ];

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 shadow-xl flex flex-col gap-5">
      <div className="flex flex-col gap-1.5 pb-3 border-b border-neutral-800">
        <h3 className="font-sans font-medium text-neutral-100 flex items-center gap-2">
          <Wand2 className="w-5 h-5 text-emerald-400" />
          2. Parâmetros de Redução de Ruído e Nitidez
        </h3>
        <p className="font-sans text-xs text-neutral-400">
          Ajustes analógicos refinados com foco na fidelidade artística.
        </p>
      </div>

      {/* Method & Quality (Read Only or Informational details) */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between p-3 bg-neutral-950 rounded-xl border border-neutral-850">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-semibold text-neutral-400 tracking-wider">Algoritmo de Escalonamento:</span>
            <span className="text-xs font-sans font-bold text-neutral-200">Lanczos-3 (Sinc de Duplo Passo)</span>
          </div>
          <span className="px-2 py-0.5 bg-emerald-950 text-[10px] text-emerald-400 font-semibold border border-emerald-900 rounded font-mono">
            ALTA QUALIDADE
          </span>
        </div>

        <div className="flex items-center justify-between p-3 bg-neutral-950 rounded-xl border border-neutral-850">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-semibold text-neutral-400 tracking-wider">Qualidade e Formato de Saída:</span>
            <span className="text-xs font-sans font-bold text-neutral-200">JPG Premium (Sem Subamostragem 4:4:4)</span>
          </div>
          <span className="px-2 py-0.5 bg-neutral-800 text-[10px] text-neutral-300 font-semibold border border-neutral-705 rounded font-mono">
            Q=100% (MÁXIMA)
          </span>
        </div>
      </div>

      {/* Noise Reduction Slider */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center text-xs">
          <label className="font-sans font-medium text-neutral-300 flex items-center gap-1.5">
            Redução Leve de Ruído
          </label>
          <span className="font-mono text-emerald-400 font-bold bg-neutral-950/80 px-2 py-0.5 border border-neutral-800 rounded">
            {settings.noiseReduction === 0 ? 'Desativado' : `${settings.noiseReduction}%`}
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          value={settings.noiseReduction}
          onChange={(e) => updateSetting('noiseReduction', parseInt(e.target.value))}
          className="w-full accent-emerald-400 bg-neutral-950 h-2 rounded-lg cursor-pointer"
        />
        <div className="flex justify-between text-[9px] font-mono text-neutral-500">
          <span>Preservar Ruído Original</span>
          <span>Suave (Recomendado)</span>
          <span>Filtro Pesado</span>
        </div>
      </div>

      {/* Sharpen Strength Slider */}
      <div className="flex flex-col gap-2">
        <div className="flex justify-between items-center text-xs">
          <label className="font-sans font-medium text-neutral-300 flex items-center gap-1.5">
            Aumento de Nitidez (Sharpen)
          </label>
          <span className="font-mono text-emerald-400 font-bold bg-neutral-950/80 px-2 py-0.5 border border-neutral-800 rounded">
            {settings.sharpenStrength === 0 ? 'Desativado' : `${settings.sharpenStrength}%`}
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          value={settings.sharpenStrength}
          onChange={(e) => updateSetting('sharpenStrength', parseInt(e.target.value))}
          className="w-full accent-emerald-400 bg-neutral-950 h-2 rounded-lg cursor-pointer"
        />
        <div className="flex justify-between text-[9px] font-mono text-neutral-500">
          <span>Sem Nitidez Extra</span>
          <span>Sutil Artística (Recomendado)</span>
          <span>Nitidez Extrema</span>
        </div>
      </div>

      {/* Transparency Fill (Opaque Ground) */}
      <div className="flex flex-col gap-3.5 pt-3 border-t border-neutral-800/80">
        <div className="flex flex-col gap-1">
          <label className="font-sans text-xs font-medium text-neutral-300 flex items-center gap-1.5">
            <Palette className="w-3.5 h-3.5 text-emerald-400" />
            Cor do Fundo (Para Imagens Transparentes PNG)
          </label>
          <p className="font-sans text-[10px] text-neutral-450 leading-tight text-neutral-400">
            JPEGs não suportam transparência. Escolha a cor para preencher áreas opacas.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Main Color Input */}
          <div className="relative flex items-center gap-2 bg-neutral-950 py-1.5 px-3 rounded-xl border border-neutral-800/80 w-32">
            <input
              type="color"
              value={settings.backgroundColor}
              onChange={(e) => updateSetting('backgroundColor', e.target.value)}
              className="w-6 h-6 border-0 p-0 rounded cursor-pointer bg-transparent"
            />
            <span className="font-mono text-xs font-semibold text-neutral-300 uppercase">
              {settings.backgroundColor}
            </span>
          </div>

          {/* Quick selections */}
          <div className="flex flex-wrap items-center gap-1.5">
            {presetColors.map((color) => {
              const isSelected = settings.backgroundColor.toLowerCase() === color.value.toLowerCase();
              return (
                <button
                  key={color.value}
                  type="button"
                  onClick={() => updateSetting('backgroundColor', color.value)}
                  title={color.label}
                  className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-all ${
                    isSelected
                      ? 'border-emerald-400 scale-110 shadow-md shadow-emerald-900/10'
                      : 'border-neutral-800 hover:border-neutral-700'
                  }`}
                  style={{ backgroundColor: color.value }}
                >
                  {isSelected && (
                    <Check className={`w-3.5 h-3.5 ${color.value === '#FFFFFF' ? 'text-black' : 'text-white'}`} />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
