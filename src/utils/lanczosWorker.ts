/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export const LANCZOS_WORKER_CODE = `
self.onmessage = function (e) {
  const { imageData, srcW, srcH, dstW, dstH, settings } = e.data;
  const { noiseReduction, sharpenStrength, backgroundColor } = settings;

  try {
    // 1. Calculate Crop Bounds (Center Crop, Maintain Aspect Ratio of Target)
    const targetRatio = dstW / dstH;
    const srcRatio = srcW / srcH;
    
    let cropX = 0;
    let cropY = 0;
    let cropW = srcW;
    let cropH = srcH;
    
    if (srcRatio > targetRatio) {
      // Source is wider than target ratio: crop sides
      cropW = Math.round(srcH * targetRatio);
      cropX = Math.round((srcW - cropW) / 2);
    } else if (srcRatio < targetRatio) {
      // Source is taller than target ratio: crop top/bottom
      cropH = Math.round(srcW / targetRatio);
      cropY = Math.round((srcH - cropH) / 2);
    }

    sendProgress(10, "Preparando upscaling Lanczos...");

    // Lanczos Kernel function (a = 3)
    function lanczos3(x) {
      if (x === 0) return 1.0;
      if (x <= -3.0 || x >= 3.0) return 0.0;
      const piX = Math.PI * x;
      return (3.0 * Math.sin(piX) * Math.sin(piX / 3.0)) / (piX * piX);
    }

    // Helper to get source pixel safely with boundary clamp
    function getSourcePixel(x, y) {
      const px = Math.min(Math.max(x, 0), srcW - 1);
      const py = Math.min(Math.max(y, 0), srcH - 1);
      const idx = (py * srcW + px) * 4;
      return [
        imageData[idx],
        imageData[idx + 1],
        imageData[idx + 2],
        imageData[idx + 3]
      ];
    }

    // --- PASS 1: Horizontal scale (from cropW to dstW, maintaining cropH) ---
    // Intermediate buffer size: dstW * cropH
    const interData = new Uint8ClampedArray(dstW * cropH * 4);
    const xRatio = cropW / dstW;

    for (let y = 0; y < cropH; y++) {
      const srcY = cropY + y;
      
      // Update progress periodically
      if (y % 100 === 0) {
        const percent = 10 + Math.floor((y / cropH) * 35);
        sendProgress(percent, "Redimensionando horizontalmente (Passo 1/2)...");
      }

      for (let x = 0; x < dstW; x++) {
        // Source float X coordinate
        const srcXFloat = cropX + (x + 0.5) * xRatio - 0.5;
        const xFloor = Math.floor(srcXFloat);

        let rSum = 0, gSum = 0, bSum = 0, aSum = 0;
        let wSum = 0;

        // Lanczos-3 window
        for (let i = xFloor - 2; i <= xFloor + 3; i++) {
          const weight = lanczos3(i - srcXFloat);
          if (weight === 0) continue;

          const px = getSourcePixel(i, srcY);
          
          rSum += px[0] * weight;
          gSum += px[1] * weight;
          bSum += px[2] * weight;
          aSum += px[3] * weight;
          wSum += weight;
        }

        const outIdx = (y * dstW + x) * 4;
        if (wSum > 0) {
          interData[outIdx]     = Math.min(Math.max(rSum / wSum, 0), 255);
          interData[outIdx + 1] = Math.min(Math.max(gSum / wSum, 0), 255);
          interData[outIdx + 2] = Math.min(Math.max(bSum / wSum, 0), 255);
          interData[outIdx + 3] = Math.min(Math.max(aSum / wSum, 0), 255);
        } else {
          // Fallback to closest pixel if weight sum is null
          const px = getSourcePixel(Math.round(srcXFloat), srcY);
          interData[outIdx]     = px[0];
          interData[outIdx + 1] = px[1];
          interData[outIdx + 2] = px[2];
          interData[outIdx + 3] = px[3];
        }
      }
    }

    sendProgress(45, "Finalizando passo horizontal...");

    // Helper to get intermediate pixel safely
    function getInterPixel(x, y) {
      const px = Math.min(Math.max(x, 0), dstW - 1);
      const py = Math.min(Math.max(y, 0), cropH - 1);
      const idx = (py * dstW + px) * 4;
      return [
        interData[idx],
        interData[idx + 1],
        interData[idx + 2],
        interData[idx + 3]
      ];
    }

    // --- PASS 2: Vertical scale (from cropH to dstH, width is dstW) ---
    // Final output buffer: dstW * dstH
    const finalData = new Uint8ClampedArray(dstW * dstH * 4);
    const yRatio = cropH / dstH;

    for (let y = 0; y < dstH; y++) {
      // Update progress periodically
      if (y % 100 === 0) {
        const percent = 45 + Math.floor((y / dstH) * 35);
        sendProgress(percent, "Redimensionando verticalmente (Passo 2/2)...");
      }

      // Source float Y coordinate inside intermediate representation
      const srcYFloat = (y + 0.5) * yRatio - 0.5;
      const yFloor = Math.floor(srcYFloat);

      for (let x = 0; x < dstW; x++) {
        let rSum = 0, gSum = 0, bSum = 0, aSum = 0;
        let wSum = 0;

        // Lanczos-3 window
        for (let j = yFloor - 2; j <= yFloor + 3; j++) {
          const weight = lanczos3(j - srcYFloat);
          if (weight === 0) continue;

          const px = getInterPixel(x, j);
          
          rSum += px[0] * weight;
          gSum += px[1] * weight;
          bSum += px[2] * weight;
          aSum += px[3] * weight;
          wSum += weight;
        }

        const outIdx = (y * dstW + x) * 4;
        if (wSum > 0) {
          finalData[outIdx]     = Math.min(Math.max(rSum / wSum, 0), 255);
          finalData[outIdx + 1] = Math.min(Math.max(gSum / wSum, 0), 255);
          finalData[outIdx + 2] = Math.min(Math.max(bSum / wSum, 0), 255);
          finalData[outIdx + 3] = Math.min(Math.max(aSum / wSum, 0), 255);
        } else {
          const px = getInterPixel(x, Math.round(srcYFloat));
          finalData[outIdx]     = px[0];
          finalData[outIdx + 1] = px[1];
          finalData[outIdx + 2] = px[2];
          finalData[outIdx + 3] = px[4];
        }
      }
    }

    // --- STAGE 3: Noise Reduction (Slight Edge-Preserving Denoise) ---
    if (noiseReduction > 0) {
      sendProgress(80, "Aplicando redução leve de ruído...");
      
      // We will perform a fast 3x3 Edge-Preserving Selective Blur
      // Range threshold depends on strength slider: higher means more aggressive blurring
      const rangeThreshold = 8 + (noiseReduction / 100) * 24; // 8 to 32 RGB distance
      const weightFactor = noiseReduction / 100; // Blend with original

      const denoiseBuffer = new Uint8ClampedArray(dstW * dstH * 4);

      for (let y = 0; y < dstH; y++) {
        for (let x = 0; x < dstW; x++) {
          const idx = (y * dstW + x) * 4;
          const rC = finalData[idx];
          const gC = finalData[idx + 1];
          const bC = finalData[idx + 2];
          const aC = finalData[idx + 3];

          let rSum = 0, gSum = 0, bSum = 0;
          let count = 0;

          // Check neighbor pixels
          for (let dy = -1; dy <= 1; dy++) {
            const ny = Math.min(Math.max(y + dy, 0), dstH - 1);
            for (let dx = -1; dx <= 1; dx++) {
              const nx = Math.min(Math.max(x + dx, 0), dstW - 1);
              const nIdx = (ny * dstW + nx) * 4;

              const rN = finalData[nIdx];
              const gN = finalData[nIdx + 1];
              const bN = finalData[nIdx + 2];

              // Check if color difference is small enough (represents texture or noise, not edge)
              const diff = Math.sqrt((rN - rC) ** 2 + (gN - gC) ** 2 + (bN - bC) ** 2);
              if (diff < rangeThreshold) {
                // Closer style pixel: includes in smooth list
                rSum += rN;
                gSum += gN;
                bSum += bN;
                count++;
              }
            }
          }

          if (count > 0) {
            const rAvg = rSum / count;
            const gAvg = gSum / count;
            const bAvg = bSum / count;

            // Blend based on noiseReduction slider strength
            denoiseBuffer[idx]     = Math.round(rC * (1 - weightFactor) + rAvg * weightFactor);
            denoiseBuffer[idx + 1] = Math.round(gC * (1 - weightFactor) + gAvg * weightFactor);
            denoiseBuffer[idx + 2] = Math.round(bC * (1 - weightFactor) + bAvg * weightFactor);
            denoiseBuffer[idx + 3] = aC;
          } else {
            denoiseBuffer[idx]     = rC;
            denoiseBuffer[idx + 1] = gC;
            denoiseBuffer[idx + 2] = bC;
            denoiseBuffer[idx + 3] = aC;
          }
        }
      }

      // Copy back to finalData
      finalData.set(denoiseBuffer);
    }

    // --- STAGE 4: Sharpening (High-Pass Unsharp Convolution) ---
    if (sharpenStrength > 0) {
      sendProgress(90, "Refinando nitidez...");

      // Unsharp mask like blending: convolution kernel of central boost
      // k is calculated based on sharpenStrength
      const k = (sharpenStrength / 100) * 0.25; // max 0.25 strength for safety
      const sharpenBuffer = new Uint8ClampedArray(dstW * dstH * 4);

      for (let y = 0; y < dstH; y++) {
        for (let x = 0; x < dstW; x++) {
          const idx = (y * dstW + x) * 4;
          
          let rSum = 0, gSum = 0, bSum = 0;
          let weightCount = 0;

          // 3x3 kernel neighbors
          // Center: 1 + 4k, Cardinal neighbors: -k
          for (let dy = -1; dy <= 1; dy++) {
            const ny = Math.min(Math.max(y + dy, 0), dstH - 1);
            for (let dx = -1; dx <= 1; dx++) {
              const nx = Math.min(Math.max(x + dx, 0), dstW - 1);
              const nIdx = (ny * dstW + nx) * 4;

              const isCenter = (dy === 0 && dx === 0);
              const isDiagonal = (dy !== 0 && dx !== 0);

              let weight = 0;
              if (isCenter) {
                weight = 1 + 4 * k;
              } else if (!isDiagonal) {
                weight = -k;
              } // diagonals are 0 weights

              rSum += finalData[nIdx] * weight;
              gSum += finalData[nIdx + 1] * weight;
              bSum += finalData[nIdx + 2] * weight;
            }
          }

          sharpenBuffer[idx]     = Math.min(Math.max(rSum, 0), 255);
          sharpenBuffer[idx + 1] = Math.min(Math.max(gSum, 0), 255);
          sharpenBuffer[idx + 2] = Math.min(Math.max(bSum, 0), 255);
          sharpenBuffer[idx + 3] = finalData[idx + 3];
        }
      }

      finalData.set(sharpenBuffer);
    }

    // --- STAGE 5: Solid Opaque Background for JPG ---
    // Since original can contain alpha/transparency, and JPEG does NOT,
    // we must flatten transparent pixels over a solid background (defaults to white).
    sendProgress(96, "Aplicando fundo sólido (para JPG)...");
    
    // Parse backgroundColor hex
    function hexToRgb(hex) {
      const result = /^#?([a-f\\\\d]{2})([a-f\\\\d]{2})([a-f\\\\d]{2})$/i.exec(hex);
      return result ? [
        parseInt(result[1], 16),
        parseInt(result[2], 16),
        parseInt(result[3], 16)
      ] : [255, 255, 255];
    }
    const [bgR, bgG, bgB] = hexToRgb(backgroundColor || '#ffffff');

    for (let i = 0; i < finalData.length; i += 4) {
      const alpha = finalData[i + 3] / 255;
      if (alpha < 1.0) {
        // Flatten with solid background
        finalData[i]     = Math.round(finalData[i] * alpha + bgR * (1 - alpha));
        finalData[i + 1] = Math.round(finalData[i + 1] * alpha + bgG * (1 - alpha));
        finalData[i + 2] = Math.round(finalData[i + 2] * alpha + bgB * (1 - alpha));
        finalData[i + 3] = 255; // fully opaque JPG requirements
      }
    }

    sendProgress(100, "Concluído!");
    
    self.postMessage({
      type: 'done',
      finalData: finalData
    }, [finalData.buffer]);

  } catch (err) {
    self.postMessage({
      type: 'error',
      message: err.message || "Erro desconhecido durante o processamento."
    });
  }
};

function sendProgress(percent, stage) {
  self.postMessage({
    type: 'progress',
    percentage: percent,
    stage: stage
  });
}
`;
