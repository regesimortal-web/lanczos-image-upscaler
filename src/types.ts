/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ImageMetadata {
  name: string;
  width: number;
  height: number;
  aspectRatio: number;
  size: number; // in bytes
  type: string;
}

export type ResolutionTier = 'recommended' | 'premium';

export interface ImagePreset {
  ratio: string;         // e.g., "1.6:1 (Amazon)", "16:9"
  name?: string;         // e.g., "Padrão Amazon (Kindle / E-book / Web)"
  tag?: string;          // e.g., "Amazon"
  decimal: number;       // e.g., 1.6000
  recommended: {
    w: number;
    h: number;
  };
  premium: {
    w: number;
    h: number;
  };
}

export interface ProcessingSettings {
  mode: 'preset' | 'multiplier' | 'custom';
  selectedPresetRatio: string; // "1.6:1 (Amazon)", "16:9", etc.
  tier: ResolutionTier;
  multiplier: number;          // e.g., 2, 3, 4
  customWidth: number;         // e.g., 2560
  customHeight: number;        // e.g., 1600
  noiseReduction: number;      // 0 to 100 (0 is off)
  sharpenStrength: number;     // 0 to 100 (0 is off)
  backgroundColor: string;     // Hex color to fill transparency
  quality: number;             // JPG quality, 1 to 100, default 100
}

export interface ProcessProgress {
  status: 'idle' | 'loading' | 'processing' | 'completed' | 'failed';
  percentage: number;
  stage: string; // 'Lanczos Resampling', 'Denoising', 'Sharpening', 'Encoding JPG', etc.
  error?: string;
}
