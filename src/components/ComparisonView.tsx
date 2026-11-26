/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Eye, Image as ImageIcon, Sliders, RefreshCw } from 'lucide-react';

interface ComparisonViewProps {
  originalSrc: string;
  processedSrc: string;
  originalWidth: number;
  originalHeight: number;
  processedWidth: number;
  processedHeight: number;
}

export default function ComparisonView({
  originalSrc,
  processedSrc,
  originalWidth,
  originalHeight,
  processedWidth,
  processedHeight
}: ComparisonViewProps) {
  const [sliderPosition, setSliderPosition] = useState<number>(50); // percentage (0 - 100)
  const [isResizing, setIsResizing] = useState<boolean>(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMove = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const position = Math.max(0, Math.min(100, (x / rect.width) * 100));
    setSliderPosition(position);
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (!isResizing) return;
    if (e.touches.length > 0) {
      handleMove(e.touches[0].clientX);
    }
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isResizing) return;
    handleMove(e.clientX);
  };

  const handleMouseUp = () => {
    setIsResizing(false);
  };

  useEffect(() => {
    if (isResizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchmove', handleTouchMove);
      window.addEventListener('touchend', handleMouseUp);
    }

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleMouseUp);
    };
  }, [isResizing]);

  const handleMouseDown = () => {
    setIsResizing(true);
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="font-sans font-medium text-lg text-neutral-100 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-emerald-400" />
            Visualização de Comparação Estilo "Antes e Depois"
          </h3>
          <p className="font-sans text-xs text-neutral-400">
            Arraste a barra central para comparar o arquivo original com o resultado de altíssima qualidade Lanczos.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-neutral-900 border border-neutral-800 rounded-lg p-1.5 text-xs font-mono">
          <span className="px-2 py-1 bg-neutral-800 rounded text-neutral-300">Original: {originalWidth}×{originalHeight}</span>
          <span className="text-neutral-500">→</span>
          <span className="px-2 py-1 bg-emerald-950/40 border border-emerald-900/40 text-emerald-400 rounded">Upscaled: {processedWidth}×{processedHeight}</span>
        </div>
      </div>

      {/* Comparison Area */}
      <div 
        ref={containerRef}
        id="comparison-container"
        className="relative h-[480px] sm:h-[550px] w-full overflow-hidden rounded-2xl bg-neutral-950 border border-neutral-800 select-none cursor-ew-resize"
        onMouseDown={handleMouseDown}
        onTouchStart={handleMouseDown}
      >
        {/* Right side: Processed (after upscale) - standard full background */}
        <div className="absolute inset-0 w-full h-full">
          <img 
            src={processedSrc} 
            alt="Processado" 
            className="w-full h-full object-contain pointer-events-none"
            referrerPolicy="no-referrer"
          />
          <div className="absolute right-4 bottom-4 bg-neutral-950/80 backdrop-blur border border-neutral-800 px-3 py-1 rounded-md text-xs font-sans font-medium text-emerald-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Lanczos Upscaled
          </div>
        </div>

        {/* Left side: Original (before upscale) - width clipped */}
        <div 
          className="absolute inset-y-0 left-0 overflow-hidden border-r border-neutral-300/40 shadow-lg"
          style={{ width: `${sliderPosition}%` }}
        >
          <div className="absolute inset-0 w-full h-full" style={{ width: containerRef.current?.getBoundingClientRect().width }}>
            <img 
              src={originalSrc} 
              alt="Original" 
              className="w-full h-full object-contain pointer-events-none"
              style={{ width: containerRef.current?.getBoundingClientRect().width, height: '100%' }}
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="absolute left-4 bottom-4 bg-neutral-950/80 backdrop-blur border border-neutral-800 px-3 py-1 rounded-md text-xs font-sans font-medium text-neutral-300 flex items-center gap-1.5 whitespace-nowrap">
            <Eye className="w-3.5 h-3.5" />
            Original
          </div>
        </div>

        {/* Handle slider knob */}
        <div 
          className="absolute inset-y-0 w-1 bg-white cursor-ew-resize flex items-center justify-center pointer-events-none"
          style={{ left: `${sliderPosition}%` }}
        >
          <div className="w-8 h-8 bg-white text-neutral-900 rounded-full shadow-2xl border border-neutral-200 flex items-center justify-center">
            <Sliders className="w-4 h-4 rotate-90" />
          </div>
        </div>
      </div>
    </div>
  );
}
