/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Scaling,
  Sliders,
  ZoomIn,
  Wand2,
  Sparkles,
  Download,
  Trash2,
  History,
  Image as ImageIcon,
  RefreshCw,
  AlertCircle,
  X,
  CheckCircle,
  Maximize2,
  Minimize2,
  Settings
} from 'lucide-react';

import { ImageMetadata, ProcessingSettings, ProcessProgress, ResolutionTier } from './types';
import { ALL_PRESETS } from './presets';
import { LANCZOS_WORKER_CODE } from './utils/lanczosWorker';

import ImageUploader from './components/ImageUploader';
import PresetSelector from './components/PresetSelector';
import AdjustmentPanel from './components/AdjustmentPanel';
import ComparisonView from './components/ComparisonView';

interface HistoryItem {
  id: string;
  timestamp: string;
  originalName: string;
  originalWidth: number;
  originalHeight: number;
  processedWidth: number;
  processedHeight: number;
  processedDataUrl: string;
  settings: ProcessingSettings;
}

export default function App() {
  // Input Image States
  const [originalFile, setOriginalFile] = useState<File | null>(null);
  const [originalMetadata, setOriginalMetadata] = useState<ImageMetadata | null>(null);
  const [originalDataUrl, setOriginalDataUrl] = useState<string | null>(null);

  // Settings State
  const [settings, setSettings] = useState<ProcessingSettings>({
    mode: 'preset',
    selectedPresetRatio: '1.6:1 (Amazon)',
    tier: 'recommended',
    multiplier: 2,
    customWidth: 2560,
    customHeight: 1600,
    noiseReduction: 30, // Default recommended slight noise reduction
    sharpenStrength: 40, // Default recommended slight sharpening
    backgroundColor: '#FFFFFF', // Default white opaque background to prevent JPG black artifacts
    quality: 100 // Maximum visual quality
  });

  // Processing Progress States
  const [progress, setProgress] = useState<ProcessProgress>({
    status: 'idle',
    percentage: 0,
    stage: ''
  });

  // Output Result States
  const [processedDataUrl, setProcessedDataUrl] = useState<string | null>(null);
  const [processedDimensions, setProcessedDimensions] = useState<{ w: number; h: number } | null>(null);

  // History Log States
  const [history, setHistory] = useState<HistoryItem[]>([]);

  // Web Worker Ref
  const workerRef = useRef<Worker | null>(null);

  // Clean worker reference on unmount
  useEffect(() => {
    return () => {
      if (workerRef.current) {
        workerRef.current.terminate();
      }
    };
  }, []);

  // Set default settings value upon first file load based on proportions
  const handleImageSelected = (file: File, metadata: ImageMetadata, dataUrl: string) => {
    setOriginalFile(file);
    setOriginalMetadata(metadata);
    setOriginalDataUrl(dataUrl);
    setProcessedDataUrl(null);
    setProcessedDimensions(null);

    // Auto select nearest preset matching original aspect ratio
    const currentRatio = metadata.aspectRatio;
    let closestPreset = ALL_PRESETS[0];
    let minDiff = Math.abs(currentRatio - closestPreset.decimal);

    ALL_PRESETS.forEach(p => {
      const diff = Math.abs(currentRatio - p.decimal);
      if (diff < minDiff) {
        minDiff = diff;
        closestPreset = p;
      }
    });

    setSettings(prev => ({
      ...prev,
      selectedPresetRatio: closestPreset.ratio
    }));
  };

  const handleClear = () => {
    setOriginalFile(null);
    setOriginalMetadata(null);
    setOriginalDataUrl(null);
    setProcessedDataUrl(null);
    setProcessedDimensions(null);
    setProgress({ status: 'idle', percentage: 0, stage: '' });
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  };

  const cancelProcessing = () => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
    setProgress({
      status: 'idle',
      percentage: 0,
      stage: ''
    });
  };

  const executeUpscale = () => {
    if (!originalDataUrl || !originalMetadata) return;

    setProgress({
      status: 'processing',
      percentage: 0,
      stage: 'Carregando pixels de origem...'
    });

    const img = new Image();
    img.crossOrigin = "anonymous";
    
    img.onload = () => {
      try {
        // Create an offscreen canvas to extract raw ImageData
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error("Não foi possível inicializar o contexto 2D do Canvas.");
        }

        canvas.width = originalMetadata.width;
        canvas.height = originalMetadata.height;
        ctx.drawImage(img, 0, 0);

        // Extract pixel array
        const rawImgData = ctx.getImageData(0, 0, originalMetadata.width, originalMetadata.height);
        
        // Define Target Dimensions
        let dstW = 0;
        let dstH = 0;

        if (settings.mode === 'multiplier') {
          dstW = Math.round(originalMetadata.width * settings.multiplier);
          dstH = Math.round(originalMetadata.height * settings.multiplier);
        } else if (settings.mode === 'custom') {
          dstW = Math.max(100, Math.min(20000, settings.customWidth || 2560));
          dstH = Math.max(100, Math.min(20000, settings.customHeight || 1600));
        } else {
          const currentPreset = ALL_PRESETS.find(p => p.ratio === settings.selectedPresetRatio) || ALL_PRESETS[0];
          const dims = settings.tier === 'recommended' ? currentPreset.recommended : currentPreset.premium;
          dstW = dims.w;
          dstH = dims.h;
        }

        // Standard verification to prevent memory crashes with canvas size restrictions
        const totalPixels = dstW * dstH;
        if (totalPixels > 268435456) { // 268M pixels limit for Chrome/Firefox
          throw new Error(`A resolução desejada (${dstW}×${dstH}) excede as capacidades de alocação de memória do navegador. Escolha uma proporção menor.`);
        }

        // Initialize Web Worker using the inlined Blob code
        if (workerRef.current) {
          workerRef.current.terminate();
        }

        const blob = new Blob([LANCZOS_WORKER_CODE], { type: 'application/javascript' });
        const workerUrl = URL.createObjectURL(blob);
        const worker = new Worker(workerUrl);
        workerRef.current = worker;

        // Message handler
        worker.onmessage = (e) => {
          const res = e.data;
          
          if (res.type === 'progress') {
            setProgress(prev => ({
              ...prev,
              percentage: res.percentage,
              stage: res.stage
            }));
          } else if (res.type === 'error') {
            setProgress({
              status: 'failed',
              percentage: 0,
              stage: '',
              error: res.message
            });
            worker.terminate();
            workerRef.current = null;
          } else if (res.type === 'done') {
            const finalPixels = res.finalData;
            
            // Render result directly inside an offscreen target canvas
            const outCanvas = document.createElement('canvas');
            const outCtx = outCanvas.getContext('2d');
            if (!outCtx) {
              throw new Error("Não foi possível inicializar o canvas de saída.");
            }

            outCanvas.width = dstW;
            outCanvas.height = dstH;

            const finalImgData = new ImageData(new Uint8ClampedArray(finalPixels), dstW, dstH);
            outCtx.putImageData(finalImgData, 0, 0);

            // Compress to standard JPEG 100% Quality
            setProgress(prev => ({ ...prev, percentage: 98, stage: 'Codificando em JPG 100%...' }));
            
            setTimeout(() => {
              try {
                const jpegUrl = outCanvas.toDataURL('image/jpeg', settings.quality / 100);
                
                setProcessedDataUrl(jpegUrl);
                setProcessedDimensions({ w: dstW, h: dstH });
                setProgress({
                  status: 'completed',
                  percentage: 100,
                  stage: 'Upscaling finalizado com sucesso!'
                });

                // Add to Session History
                const historyItem: HistoryItem = {
                  id: Math.random().toString(36).substring(2, 9),
                  timestamp: new Date().toLocaleTimeString('pt-BR'),
                  originalName: originalMetadata.name,
                  originalWidth: originalMetadata.width,
                  originalHeight: originalMetadata.height,
                  processedWidth: dstW,
                  processedHeight: dstH,
                  processedDataUrl: jpegUrl,
                  settings: { ...settings }
                };
                setHistory(prev => [historyItem, ...prev]);

              } catch (err: any) {
                setProgress({
                  status: 'failed',
                  percentage: 0,
                  stage: '',
                  error: err.message || "Erro de codificação JPG."
                });
              } finally {
                worker.terminate();
                workerRef.current = null;
              }
            }, 60);
          }
        };

        // Trigger worker processing
        worker.postMessage({
          imageData: rawImgData.data,
          srcW: originalMetadata.width,
          srcH: originalMetadata.height,
          dstW: dstW,
          dstH: dstH,
          settings: {
            noiseReduction: settings.noiseReduction,
            sharpenStrength: settings.sharpenStrength,
            backgroundColor: settings.backgroundColor
          }
        }, [rawImgData.data.buffer]);

      } catch (err: any) {
        setProgress({
          status: 'failed',
          percentage: 0,
          stage: '',
          error: err.message || "Falha ao alocar recursos para o processamento."
        });
      }
    };

    img.onerror = () => {
      setProgress({
        status: 'failed',
        percentage: 0,
        stage: '',
        error: "Não foi possível processar os dados binários da imagem."
      });
    };

    img.src = originalDataUrl;
  };

  const handleDownload = (datUrl: string, name: string, suffix: string) => {
    // Generate appropriate cleaner filename
    const parts = name.split('.');
    const ext = parts.pop();
    const baseName = parts.join('.');
    const cleanFilename = `${baseName}_upscaled_${suffix}.jpg`;

    const link = document.createElement('a');
    link.href = datUrl;
    link.download = cleanFilename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const loadHistoryItem = (item: HistoryItem) => {
    setProcessedDataUrl(item.processedDataUrl);
    setProcessedDimensions({ w: item.processedWidth, h: item.processedHeight });
    setSettings(item.settings);
    setProgress({ status: 'completed', percentage: 100, stage: 'Item do histórico restaurado.' });
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 selection:bg-emerald-500 selection:text-neutral-950 font-sans p-4 sm:p-6 md:p-8 flex flex-col items-center justify-start gap-8 leading-normal relative overflow-x-hidden">
      
      {/* Background radial ambient lights */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-emerald-500/5 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-emerald-600/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Main App Header */}
      <header className="w-full max-w-7xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-neutral-900 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 to-emerald-400 flex items-center justify-center text-neutral-950 shadow-lg shadow-emerald-500/20 font-sans font-extrabold text-xl">
            L
          </div>
          <div>
            <h1 className="font-sans font-bold text-xl sm:text-2xl tracking-tight text-neutral-50">
              Upscaler de Imagens Lanczos
            </h1>
            <p className="font-sans text-xs text-neutral-400">
              Preservação extrema de detalhes, redução inteligente de ruído e nitidez artística.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono bg-neutral-900 border border-neutral-800 rounded-xl px-3 py-1.5 text-neutral-300">
          <Settings className="w-3.5 h-3.5 text-neutral-400 animate-spin-slow" />
          <span>Formato: JPG Premium Q=100%</span>
        </div>
      </header>

      {/* Primary Dashboard Container */}
      <main className="w-full max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-start relative z-10 flex-grow">
        
        {/* Left Hand: Controls Panel */}
        <section className="lg:col-span-5 flex flex-col gap-6">
          
          <PresetSelector
            originalWidth={originalMetadata?.width || 1200}
            originalHeight={originalMetadata?.height || 900}
            originalRatio={originalMetadata?.aspectRatio || 1.3333}
            selectedRatio={settings.selectedPresetRatio}
            selectedTier={settings.tier}
            processingMode={settings.mode}
            multiplier={settings.multiplier}
            customWidth={settings.customWidth}
            customHeight={settings.customHeight}
            onSelectPreset={(ratio) => setSettings(p => ({ ...p, selectedPresetRatio: ratio }))}
            onSelectTier={(tier) => setSettings(p => ({ ...p, tier }))}
            onSelectMode={(mode) => setSettings(p => ({ ...p, mode }))}
            onSelectMultiplier={(multiplier) => setSettings(p => ({ ...p, multiplier }))}
            onChangeCustomDimensions={(w, h) => setSettings(p => ({ ...p, customWidth: w, customHeight: h }))}
          />

          <AdjustmentPanel
            settings={settings}
            onChangeSettings={(newS) => setSettings(newS)}
          />

        </section>

        {/* Right Hand: Workspace & Visualizations */}
        <section className="lg:col-span-7 flex flex-col gap-6">
          
          {!originalDataUrl ? (
            /* Upload State */
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl flex flex-col gap-6">
              <div className="flex items-center gap-2 pb-3 border-b border-neutral-800">
                <Upload className="w-5 h-5 text-emerald-400" />
                <h3 className="font-sans font-medium text-neutral-100">Workspace de Processamento</h3>
              </div>
              <ImageUploader
                onImageSelected={handleImageSelected}
                onClear={handleClear}
              />
            </div>
          ) : (
            /* active workspace stage loaded */
            <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 shadow-xl flex flex-col gap-6">
              
              <div className="flex items-center justify-between gap-4 pb-3 border-b border-neutral-800">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-sans font-medium text-neutral-100 break-all max-w-[200px] xs:max-w-[300px] sm:max-w-md">
                    {originalMetadata?.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={handleClear}
                  className="p-1.5 hover:bg-neutral-800 border border-neutral-800 hover:border-neutral-700 text-neutral-400 hover:text-neutral-200 rounded-lg transition-all text-xs flex items-center gap-1.5 font-sans"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  Subir Outra
                </button>
              </div>

              {/* Specs & Configuration overview */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-neutral-950 p-2.5 rounded-xl border border-neutral-850 flex flex-col">
                  <span className="text-[9px] uppercase font-bold text-neutral-500 font-sans">Largura Original</span>
                  <span className="font-mono text-sm font-bold text-neutral-200">{originalMetadata?.width} px</span>
                </div>
                <div className="bg-neutral-950 p-2.5 rounded-xl border border-neutral-850 flex flex-col">
                  <span className="text-[9px] uppercase font-bold text-neutral-500 font-sans">Altura Original</span>
                  <span className="font-mono text-sm font-bold text-neutral-200">{originalMetadata?.height} px</span>
                </div>
                <div className="bg-neutral-950 p-2.5 rounded-xl border border-neutral-850 flex flex-col">
                  <span className="text-[9px] uppercase font-bold text-neutral-500 font-sans">Proporção Local</span>
                  <span className="font-mono text-sm font-bold text-neutral-200">{originalMetadata?.aspectRatio.toFixed(3)}</span>
                </div>
                <div className="bg-neutral-950 p-2.5 rounded-xl border border-neutral-850 flex flex-col">
                  <span className="text-[9px] uppercase font-bold text-neutral-500 font-sans">Tamanho</span>
                  <span className="font-mono text-sm font-bold text-neutral-200">
                    {originalMetadata ? (originalMetadata.size / 1024 / 1024).toFixed(2) : 0} MB
                  </span>
                </div>
              </div>

              {/* Renders Result of Upscaling if Completed */}
              {processedDataUrl && processedDimensions ? (
                <div className="flex flex-col gap-6">
                  
                  <ComparisonView
                    originalSrc={originalDataUrl}
                    processedSrc={processedDataUrl}
                    originalWidth={originalMetadata?.width || 0}
                    originalHeight={originalMetadata?.height || 0}
                    processedWidth={processedDimensions.w}
                    processedHeight={processedDimensions.h}
                  />

                  {/* Actions Grid */}
                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={() => handleDownload(
                        processedDataUrl,
                        originalMetadata?.name || 'imagem',
                        settings.mode === 'multiplier' 
                          ? `${settings.multiplier}x` 
                          : settings.mode === 'custom'
                            ? `${settings.customWidth}x${settings.customHeight}`
                            : settings.selectedPresetRatio.replace(/[^a-zA-Z0-9]/g, '_')
                      )}
                      className="flex-1 py-4.5 px-6 bg-gradient-to-r from-emerald-600 to-emerald-400 text-neutral-950 font-sans font-bold rounded-2xl hover:brightness-110 active:scale-[0.99] transition-all shadow-lg shadow-emerald-500/20 text-center flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Download className="w-5 h-5 text-neutral-950 stroke-[2.5]" />
                      Baixar JPG Premium (100% Qualidade)
                    </button>
                  </div>

                </div>
              ) : (
                /* Non-processed view: displaying big single preview and a call-to-action upscaling trigger button */
                <div className="flex flex-col gap-6">
                  
                  <div className="relative h-[320px] rounded-2xl bg-neutral-950 border border-neutral-800 overflow-hidden flex items-center justify-center">
                    <img
                      src={originalDataUrl}
                      alt="Pronto para processamento"
                      className="w-full h-full object-contain filter brightness-90"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-neutral-950/85 to-transparent p-4 text-center">
                      <span className="text-xs text-neutral-300 font-sans">
                        Clique no botão abaixo para aplicar o algoritmo de interpolação Lanczos Lanczos-3.
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={executeUpscale}
                    disabled={progress.status === 'processing'}
                    className="w-full py-4 px-6 bg-emerald-500 hover:bg-emerald-400 disabled:bg-neutral-800 text-neutral-950 font-sans font-bold text-md rounded-2xl tracking-normal flex items-center justify-center gap-2 active:scale-[0.99] transition-all cursor-pointer shadow-lg shadow-emerald-500/10"
                  >
                    <Sparkles className="w-5 h-5" />
                    Iniciar Upscaling Lanczos-3
                  </button>

                </div>
              )}

            </div>
          )}

        </section>

      </main>

      {/* Interactive processing dialog box / overlay */}
      {progress.status === 'processing' && (
        <div className="fixed inset-0 z-50 bg-neutral-950/95 backdrop-blur-sm flex flex-col items-center justify-center p-6 select-none animate-fade-in">
          
          <div className="max-w-md w-full bg-neutral-900 border border-neutral-800 rounded-3xl p-6 flex flex-col items-center text-center gap-6 shadow-2xl relative">
            <div className="relative w-20 h-20 flex items-center justify-center">
              {/* Spinning loading indicator */}
              <div className="absolute inset-0 border-4 border-emerald-500/10 rounded-full" />
              <div 
                className="absolute inset-0 border-4 border-t-emerald-400 rounded-full animate-spin"
                style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)' }}
              />
              <span className="font-mono text-sm font-black text-emerald-400">
                {progress.percentage}%
              </span>
            </div>

            <div className="flex flex-col gap-2 w-full">
              <h3 className="font-sans font-bold text-lg text-neutral-100">
                Processando Imagem com Lanczos-3
              </h3>
              <p className="font-sans text-xs text-emerald-400 font-medium px-4 py-1.5 bg-emerald-950/40 border border-emerald-900/30 rounded-xl inline-block self-center max-w-full truncate">
                {progress.stage}
              </p>
              <p className="font-sans text-[10px] text-neutral-500 leading-tight">
                Evite fechar o navegador. O processamento de altíssima escala ocorre localmente na GPU/CPU secundária usando Web Workers dedicados.
              </p>
            </div>

            {/* Custom line progress container */}
            <div className="w-full bg-neutral-950 rounded-full h-2 overflow-hidden border border-neutral-850">
              <div 
                className="bg-emerald-400 h-full rounded-full transition-all duration-300 shadow-[0_0_8px_rgba(52,211,153,0.5)]"
                style={{ width: `${progress.percentage}%` }}
              />
            </div>

            {/* Cancel Action */}
            <button
              type="button"
              onClick={cancelProcessing}
              className="px-4 py-2 border border-neutral-800 hover:border-neutral-700 font-sans text-xs font-semibold text-rose-400 hover:bg-neutral-850 rounded-xl transition-all cursor-pointer"
            >
              Cancelar Processamento
            </button>
          </div>

        </div>
      )}

      {/* Processing failures details */}
      {progress.status === 'failed' && (
        <div className="w-full max-w-7xl bg-rose-950/30 border border-rose-900/40 rounded-2xl p-4 flex items-start gap-4 text-rose-200 text-xs font-sans">
          <AlertCircle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
          <div className="flex-grow flex flex-col gap-1">
            <h4 className="font-bold">Ocorreu um erro ao realizar o upscaling</h4>
            <p className="opacity-90">{progress.error}</p>
            <button
              type="button"
              onClick={() => setProgress({ status: 'idle', percentage: 0, stage: '' })}
              className="mt-2 text-neutral-200 hover:text-white font-semibold underline text-left"
            >
              Tentar novamente com outras definições
            </button>
          </div>
        </div>
      )}

      {/* Session History Log */}
      {history.length > 0 && (
        <section className="w-full max-w-7xl pt-6 border-t border-neutral-900 relative z-10">
          <div className="flex items-center gap-2 mb-4">
            <History className="w-5 h-5 text-neutral-400" />
            <h3 className="font-sans font-medium text-neutral-200">Histórico de Upscales nesta Sessão</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {history.map((item) => (
              <div 
                key={item.id}
                className="bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-2xl p-3 flex flex-col gap-3 transition-all relative group"
              >
                {/* Micro Thumbnail */}
                <div className="relative h-32 rounded-xl overflow-hidden bg-neutral-950 border border-neutral-850">
                  <img
                    src={item.processedDataUrl}
                    alt={item.originalName}
                    className="w-full h-full object-contain filter group-hover:scale-105 transition-transform duration-300"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-neutral-950/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => loadHistoryItem(item)}
                      title="Visualizar Comparação"
                      className="p-1.5 bg-neutral-900 hover:bg-neutral-850 border border-neutral-700 text-emerald-400 rounded-lg shadow transition-all cursor-pointer"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(
                        item.processedDataUrl,
                        item.originalName,
                        item.settings.mode === 'multiplier' 
                          ? `${item.settings.multiplier}x` 
                          : item.settings.mode === 'custom'
                            ? `${item.settings.customWidth}x${item.settings.customHeight}`
                            : item.settings.selectedPresetRatio.replace(/[^a-zA-Z0-9]/g, '_')
                      )}
                      title="Salvar Novamente"
                      className="p-1.5 bg-neutral-900 hover:bg-neutral-850 border border-neutral-700 text-neutral-300 rounded-lg shadow transition-all cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1 font-sans">
                  <div className="font-bold text-xs truncate text-neutral-200" title={item.originalName}>
                    {item.originalName}
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono text-neutral-450 text-neutral-400">
                    <span>{item.timestamp}</span>
                    <span className="text-emerald-400 font-semibold">{item.processedWidth}×{item.processedHeight}</span>
                  </div>
                  <div className="text-[9px] text-neutral-500 font-mono">
                    {item.settings.mode === 'multiplier' 
                      ? `Fator: ${item.settings.multiplier}x` 
                      : item.settings.mode === 'custom'
                        ? `Pixels: ${item.settings.customWidth}×${item.settings.customHeight}`
                        : `Preset: ${item.settings.selectedPresetRatio}`}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
