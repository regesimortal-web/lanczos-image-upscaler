/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { LANDSCAPE_PRESETS, PORTRAIT_PRESETS, AMAZON_PRESET } from '../presets';
import { ImagePreset, ResolutionTier } from '../types';
import { Image as ImageIcon, Sparkles, Sliders, Scaling, ZoomIn, Check, BookOpen, Layers } from 'lucide-react';

interface PresetSelectorProps {
  originalWidth: number;
  originalHeight: number;
  originalRatio: number;
  selectedRatio: string;
  selectedTier: ResolutionTier;
  processingMode: 'preset' | 'multiplier' | 'custom';
  multiplier: number;
  customWidth: number;
  customHeight: number;
  onSelectPreset: (ratio: string) => void;
  onSelectTier: (tier: ResolutionTier) => void;
  onSelectMode: (mode: 'preset' | 'multiplier' | 'custom') => void;
  onSelectMultiplier: (mult: number) => void;
  onChangeCustomDimensions: (width: number, height: number) => void;
}

export default function PresetSelector({
  originalWidth,
  originalHeight,
  originalRatio,
  selectedRatio,
  selectedTier,
  processingMode,
  multiplier,
  customWidth,
  customHeight,
  onSelectPreset,
  onSelectTier,
  onSelectMode,
  onSelectMultiplier,
  onChangeCustomDimensions
}: PresetSelectorProps) {
  const [activeTab, setActiveTab] = useState<'landscape' | 'portrait'>('landscape');

  // Find currently selected preset details
  const currentPreset = [...LANDSCAPE_PRESETS, ...PORTRAIT_PRESETS].find(
    p => p.ratio === selectedRatio
  ) || AMAZON_PRESET;

  const isAmazonSelected = (
    (processingMode === 'preset' && selectedRatio === AMAZON_PRESET.ratio && selectedTier === 'recommended') ||
    (processingMode === 'custom' && customWidth === 2560 && customHeight === 1600)
  );

  const getTargetDimensions = () => {
    if (processingMode === 'multiplier') {
      return {
        w: Math.round(originalWidth * multiplier),
        h: Math.round(originalHeight * multiplier),
        mp: ((originalWidth * multiplier * originalHeight * multiplier) / 1000000).toFixed(1)
      };
    }
    if (processingMode === 'custom') {
      const w = Math.max(100, Math.min(20000, customWidth || 2560));
      const h = Math.max(100, Math.min(20000, customHeight || 1600));
      return {
        w,
        h,
        mp: ((w * h) / 1000000).toFixed(1)
      };
    }

    const dims = selectedTier === 'recommended' ? currentPreset.recommended : currentPreset.premium;
    return {
      w: dims.w,
      h: dims.h,
      mp: ((dims.w * dims.h) / 1000000).toFixed(1)
    };
  };

  const dims = getTargetDimensions();

  const handleSelectAmazon = () => {
    onSelectMode('preset');
    onSelectPreset(AMAZON_PRESET.ratio);
    onSelectTier('recommended');
  };

  return (
    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 shadow-xl flex flex-col gap-5">
      <div className="flex flex-col gap-1.5 pb-3 border-b border-neutral-800">
        <h3 className="font-sans font-medium text-neutral-100 flex items-center gap-2">
          <Scaling className="w-5 h-5 text-emerald-400" />
          1. Escolha a Resolução e Proporção Alvo
        </h3>
        <p className="font-sans text-xs text-neutral-400">
          Selecione o padrão da Amazon (2560×1600 / 1.6:1), presets da tabela do PDF ou digite pixels customizados.
        </p>
      </div>

      {/* Featured Card: Amazon 2560x1600 / 1.6:1 */}
      <div
        onClick={handleSelectAmazon}
        className={`p-3.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-2 relative overflow-hidden ${
          isAmazonSelected
            ? 'border-amber-500/80 bg-amber-950/20 shadow-[0_0_16px_rgba(245,158,11,0.15)] ring-1 ring-amber-500/40'
            : 'border-neutral-800 bg-neutral-950/80 hover:border-amber-500/40 hover:bg-neutral-950'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 text-[10px] font-bold rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1">
              <BookOpen className="w-3 h-3" />
              PADRÃO AMAZON
            </span>
            <span className="text-xs font-mono font-bold text-neutral-100">
              2560 × 1600 pixels
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-mono font-semibold text-amber-300/90 bg-neutral-900 px-1.5 py-0.5 rounded border border-neutral-800">
              1.6:1 (v=1.6000)
            </span>
            {isAmazonSelected && (
              <span className="w-5 h-5 rounded-full bg-amber-500 text-neutral-950 flex items-center justify-center font-bold text-xs">
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            )}
          </div>
        </div>

        <p className="text-[11px] text-neutral-300 font-sans leading-relaxed">
          Padrão oficial Amazon (Kindle Fire HDX, e-books e listagens). Resolução nativa de <strong>2560 × 1600 px</strong> na proporção <strong>1.6:1</strong> (16:10) com crop central sem distorção.
        </p>
      </div>

      {/* Modes Toggle Box */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-950 border border-neutral-800 rounded-xl">
        <button
          type="button"
          onClick={() => onSelectMode('preset')}
          className={`py-2 px-2 rounded-lg text-xs font-sans font-medium transition-colors flex items-center justify-center gap-1.5 ${
            processingMode === 'preset'
              ? 'bg-neutral-800 text-neutral-100 shadow-sm'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span className="truncate">Presets</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectMode('custom')}
          className={`py-2 px-2 rounded-lg text-xs font-sans font-medium transition-colors flex items-center justify-center gap-1.5 ${
            processingMode === 'custom'
              ? 'bg-neutral-800 text-neutral-100 shadow-sm'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span className="truncate">Pixels Livres</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectMode('multiplier')}
          className={`py-2 px-2 rounded-lg text-xs font-sans font-medium transition-colors flex items-center justify-center gap-1.5 ${
            processingMode === 'multiplier'
              ? 'bg-neutral-800 text-neutral-100 shadow-sm'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          <ZoomIn className="w-3.5 h-3.5" />
          <span className="truncate">Multiplicador</span>
        </button>
      </div>

      {/* Renders Preset Mode */}
      {processingMode === 'preset' && (
        <div className="flex flex-col gap-4">
          {/* Resolution Tier Toggle */}
          <div className="flex flex-col gap-2">
            <span className="font-sans text-xs text-neutral-400 font-medium">Qualidade de Resolução:</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onSelectTier('recommended')}
                className={`py-3 px-4 border rounded-xl flex flex-col gap-1 text-left transition-all ${
                  selectedTier === 'recommended'
                    ? 'border-emerald-500 bg-emerald-950/20 shadow-[0_0_12px_rgba(16,185,129,0.1)]'
                    : 'border-neutral-800 bg-neutral-900 hover:border-neutral-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-sans font-semibold ${selectedTier === 'recommended' ? 'text-emerald-400' : 'text-neutral-300'}`}>
                    Recomendada ✅
                  </span>
                  {selectedTier === 'recommended' && <div className="w-2 h-2 bg-emerald-400 rounded-full" />}
                </div>
                <span className="text-[10px] text-neutral-400 leading-tight">
                  2560×1600 para Amazon, ou tabela padrão recomendada do PDF.
                </span>
              </button>

              <button
                type="button"
                onClick={() => onSelectTier('premium')}
                className={`py-3 px-4 border rounded-xl flex flex-col gap-1 text-left transition-all ${
                  selectedTier === 'premium'
                    ? 'border-emerald-500 bg-emerald-950/20 shadow-[0_0_12px_rgba(16,185,129,0.1)]'
                    : 'border-neutral-800 bg-neutral-900 hover:border-neutral-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-sans font-semibold ${selectedTier === 'premium' ? 'text-emerald-400' : 'text-neutral-300'}`}>
                    Resolução Premium ✨
                  </span>
                  {selectedTier === 'premium' && <div className="w-2 h-2 bg-emerald-400 rounded-full" />}
                </div>
                <span className="text-[10px] text-neutral-400 leading-tight">
                  Tamanho ampliado com detalhamento extremo e alta densidade.
                </span>
              </button>
            </div>
          </div>

          {/* Sub-tabs for presets categories */}
          <div className="flex border-b border-neutral-800 gap-4 text-xs font-sans">
            <button
              type="button"
              onClick={() => setActiveTab('landscape')}
              className={`pb-2 font-medium border-b-2 transition-all ${
                activeTab === 'landscape' ? 'border-emerald-400 text-neutral-100' : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Horizontal, Amazon & Quadrado
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('portrait')}
              className={`pb-2 font-medium border-b-2 transition-all ${
                activeTab === 'portrait' ? 'border-emerald-400 text-neutral-100' : 'border-transparent text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Vertical / Retrato
            </button>
          </div>

          {/* Grid list of Presets */}
          <div className="grid grid-cols-2 xs:grid-cols-3 gap-2 max-h-[220px] overflow-y-auto pr-1">
            {(activeTab === 'landscape' ? LANDSCAPE_PRESETS : PORTRAIT_PRESETS).map((p) => {
              const currentRes = selectedTier === 'recommended' ? p.recommended : p.premium;
              const isSelected = selectedRatio === p.ratio;
              const isAmazon = p.ratio.includes('Amazon');

              return (
                <button
                  key={p.ratio}
                  type="button"
                  onClick={() => onSelectPreset(p.ratio)}
                  className={`p-2.5 rounded-xl border text-left flex flex-col gap-1 transition-all ${
                    isSelected
                      ? isAmazon
                        ? 'border-amber-500 bg-amber-950/20 ring-1 ring-amber-500/30'
                        : 'border-emerald-500 bg-emerald-950/10'
                      : isAmazon
                        ? 'border-amber-500/30 bg-neutral-950 hover:border-amber-500/60'
                        : 'border-neutral-800 bg-neutral-950 hover:border-neutral-800'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-mono font-semibold ${isAmazon ? 'text-amber-300' : 'text-neutral-200'}`}>
                      {p.ratio}
                    </span>
                    <span className="text-[9px] font-mono text-neutral-400 font-medium bg-neutral-900 px-1 rounded border border-neutral-800">
                      v={p.decimal.toFixed(4)}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono font-medium text-neutral-300">
                    {currentRes.w} × {currentRes.h}
                  </div>
                  <div className="text-[9px] text-neutral-400 font-sans flex items-center justify-between">
                    <span>~{((currentRes.w * currentRes.h) / 1000000).toFixed(1)} MP</span>
                    {isAmazon && <span className="text-[8px] font-bold text-amber-400 bg-amber-950/80 px-1 rounded">AMAZON</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Renders Custom Pixels Mode */}
      {processingMode === 'custom' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <span className="font-sans text-xs text-neutral-300 font-medium">
              Definir Largura e Altura em Pixels:
            </span>
            <span className="font-sans text-[10px] text-neutral-400">
              Digite os valores exatos de pixels desejados para a imagem final.
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1 bg-neutral-950 p-2.5 rounded-xl border border-neutral-800">
              <label className="text-[10px] uppercase font-bold text-neutral-400 font-sans">
                Largura (Pixels)
              </label>
              <input
                type="number"
                min="100"
                max="20000"
                step="10"
                value={customWidth}
                onChange={(e) => onChangeCustomDimensions(parseInt(e.target.value) || 2560, customHeight)}
                className="bg-transparent font-mono text-sm font-bold text-neutral-100 outline-none w-full"
                placeholder="2560"
              />
            </div>
            <div className="flex flex-col gap-1 bg-neutral-950 p-2.5 rounded-xl border border-neutral-800">
              <label className="text-[10px] uppercase font-bold text-neutral-400 font-sans">
                Altura (Pixels)
              </label>
              <input
                type="number"
                min="100"
                max="20000"
                step="10"
                value={customHeight}
                onChange={(e) => onChangeCustomDimensions(customWidth, parseInt(e.target.value) || 1600)}
                className="bg-transparent font-mono text-sm font-bold text-neutral-100 outline-none w-full"
                placeholder="1600"
              />
            </div>
          </div>

          {/* Quick resolution shortcuts */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[10px] font-sans font-semibold text-neutral-400">
              Atalhos Rápidos de Resolução:
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onChangeCustomDimensions(2560, 1600)}
                className={`px-2.5 py-1 text-[11px] rounded-lg border font-mono font-medium transition-all ${
                  customWidth === 2560 && customHeight === 1600
                    ? 'border-amber-500 bg-amber-950/40 text-amber-300 font-bold'
                    : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                }`}
              >
                2560 × 1600 (Amazon 1.6:1)
              </button>
              <button
                type="button"
                onClick={() => onChangeCustomDimensions(3840, 2160)}
                className={`px-2.5 py-1 text-[11px] rounded-lg border font-mono font-medium transition-all ${
                  customWidth === 3840 && customHeight === 2160
                    ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300 font-bold'
                    : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                }`}
              >
                3840 × 2160 (4K 16:9)
              </button>
              <button
                type="button"
                onClick={() => onChangeCustomDimensions(1920, 1080)}
                className={`px-2.5 py-1 text-[11px] rounded-lg border font-mono font-medium transition-all ${
                  customWidth === 1920 && customHeight === 1080
                    ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300 font-bold'
                    : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                }`}
              >
                1920 × 1080 (FHD 16:9)
              </button>
              <button
                type="button"
                onClick={() => onChangeCustomDimensions(4000, 4000)}
                className={`px-2.5 py-1 text-[11px] rounded-lg border font-mono font-medium transition-all ${
                  customWidth === 4000 && customHeight === 4000
                    ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300 font-bold'
                    : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-700'
                }`}
              >
                4000 × 4000 (1:1)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Multiplier Mode Options */}
      {processingMode === 'multiplier' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <span className="font-sans text-xs text-neutral-400 font-medium">Fator de Redimensionamento:</span>
            <div className="grid grid-cols-4 gap-2">
              {[2, 3, 4, 6].map((m) => {
                const isSelected = multiplier === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onSelectMultiplier(m)}
                    className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-950/10 text-emerald-400'
                        : 'border-neutral-800 bg-neutral-950 text-neutral-300 hover:border-neutral-800'
                    }`}
                  >
                    <span className="text-sm font-sans font-bold">{m}x</span>
                    <span className="text-[8px] text-neutral-400 tracking-tight">Original</span>
                  </button>
                );
              })}
            </div>
          </div>
          <p className="font-sans text-[10px] text-neutral-400 leading-tight">
            Mantém a proporção exata ({originalRatio.toFixed(3)}) do arquivo enviado originalmente sem nenhum corte visual lateral ou vertical.
          </p>
        </div>
      )}

      {/* Target Preview Box */}
      <div className="p-3 bg-neutral-950 rounded-xl border border-neutral-800/80 flex items-center justify-between font-mono">
        <div className="flex flex-col gap-1">
          <span className="text-[10px] text-neutral-400 uppercase tracking-wider font-semibold font-sans">
            Dimensão Resultante do Upscale:
          </span>
          <div className="text-sm text-neutral-200 font-bold flex items-center gap-1.5">
            <span className="text-emerald-400 font-extrabold">{dims.w}</span>
            <span className="text-neutral-500 text-xs">×</span>
            <span className="text-emerald-400 font-extrabold">{dims.h}</span>
            <span className="text-xs text-neutral-400 font-normal">pixels</span>
          </div>
          <div className="text-[10px] text-neutral-400 font-sans">
            Proporção: <span className="font-mono font-semibold text-neutral-200">{(dims.w / dims.h).toFixed(4)}</span>
            {Math.abs(dims.w / dims.h - 1.6) < 0.001 && (
              <span className="ml-1.5 text-amber-400 font-bold text-[9px] bg-amber-950/60 px-1 py-0.5 rounded border border-amber-900/50">
                Padrão Amazon 1.6:1
              </span>
            )}
          </div>
        </div>
        <div className="text-right">
          <div className="px-2 py-1 bg-emerald-950/40 border border-emerald-900/40 text-[10px] font-bold text-emerald-400 rounded-md inline-block">
            {dims.mp} megapixels
          </div>
        </div>
      </div>
    </div>
  );
}
