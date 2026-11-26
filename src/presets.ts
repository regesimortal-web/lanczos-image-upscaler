/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { ImagePreset } from './types';

export const AMAZON_PRESET: ImagePreset = {
  ratio: '1.6:1 (Amazon)',
  name: 'Padrão Amazon (Kindle / E-book / Web)',
  tag: 'Amazon 2560×1600',
  decimal: 1.6000,
  recommended: { w: 2560, h: 1600 },
  premium: { w: 5120, h: 3200 }
};

export const LANDSCAPE_PRESETS: ImagePreset[] = [
  AMAZON_PRESET,
  {
    ratio: '1:1',
    decimal: 1.0000,
    recommended: { w: 4000, h: 4000 },
    premium: { w: 6000, h: 6000 }
  },
  {
    ratio: '5:4',
    decimal: 1.2500,
    recommended: { w: 5000, h: 4000 },
    premium: { w: 7500, h: 6000 }
  },
  {
    ratio: '4:3',
    decimal: 1.3333,
    recommended: { w: 6000, h: 4500 },
    premium: { w: 8000, h: 6000 }
  },
  {
    ratio: '3:2',
    decimal: 1.5000,
    recommended: { w: 6000, h: 4000 },
    premium: { w: 9000, h: 6000 }
  },
  {
    ratio: '16:10',
    decimal: 1.6000,
    recommended: { w: 6400, h: 4000 },
    premium: { w: 9600, h: 6000 }
  },
  {
    ratio: '5:3',
    decimal: 1.6667,
    recommended: { w: 6000, h: 3600 },
    premium: { w: 10000, h: 6000 }
  },
  {
    ratio: '16:9',
    decimal: 1.7778,
    recommended: { w: 7680, h: 4320 },
    premium: { w: 11520, h: 6480 }
  },
  {
    ratio: '21:9',
    decimal: 2.3333,
    recommended: { w: 8400, h: 3600 },
    premium: { w: 12600, h: 5400 }
  },
  {
    ratio: '32:9',
    decimal: 3.5556,
    recommended: { w: 12000, h: 3375 },
    premium: { w: 16000, h: 4500 }
  }
];

export const PORTRAIT_PRESETS: ImagePreset[] = [
  {
    ratio: '2:3',
    decimal: 0.6667,
    recommended: { w: 4000, h: 6000 },
    premium: { w: 6000, h: 9000 }
  },
  {
    ratio: '3:4',
    decimal: 0.7500,
    recommended: { w: 4500, h: 6000 },
    premium: { w: 6000, h: 8000 }
  },
  {
    ratio: '4:5',
    decimal: 0.8000,
    recommended: { w: 4000, h: 5000 },
    premium: { w: 6400, h: 8000 }
  },
  {
    ratio: '9:16',
    decimal: 0.5625,
    recommended: { w: 4320, h: 7680 },
    premium: { w: 6480, h: 11520 }
  },
  {
    ratio: '9:21',
    decimal: 0.4286,
    recommended: { w: 3600, h: 8400 },
    premium: { w: 5400, h: 12600 }
  }
];

export const ALL_PRESETS = [...LANDSCAPE_PRESETS, ...PORTRAIT_PRESETS];
