/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState } from 'react';
import { Upload, FileImage, AlertTriangle, Image as ImageIcon } from 'lucide-react';
import { ImageMetadata } from '../types';

interface ImageUploaderProps {
  onImageSelected: (file: File, metadata: ImageMetadata, dataUrl: string) => void;
  onClear: () => void;
}

export default function ImageUploader({ onImageSelected, onClear }: ImageUploaderProps) {
  const [isDragActive, setIsDragActive] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Formato inválido. Por favor, envie uma imagem válida (PNG, JPG, WEBP, etc.).');
      return;
    }

    setError(null);
    const reader = new FileReader();

    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      const img = new Image();

      img.onload = () => {
        const metadata: ImageMetadata = {
          name: file.name,
          width: img.naturalWidth,
          height: img.naturalHeight,
          aspectRatio: img.naturalWidth / img.naturalHeight,
          size: file.size,
          type: file.type
        };
        onImageSelected(file, metadata, dataUrl);
      };

      img.onerror = () => {
        setError('Ocorreu um erro ao carregar a imagem. O arquivo pode estar corrompido.');
      };

      img.src = dataUrl;
    };

    reader.readAsDataURL(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const onButtonClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="w-full">
      <div
        id="drop-zone"
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={onButtonClick}
        className={`relative flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-2xl cursor-pointer transition-all duration-200 group overflow-hidden ${
          isDragActive
            ? 'border-emerald-400 bg-emerald-950/10'
            : 'border-neutral-800 bg-neutral-900/40 hover:bg-neutral-900/70 hover:border-neutral-700'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept="image/*"
          onChange={handleChange}
        />

        {/* Outer ambient glow on hover */}
        <div className="absolute -inset-x-20 -inset-y-20 bg-emerald-500/5 blur-3xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

        <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4 relative z-10">
          <div className="p-4 bg-neutral-800/80 border border-neutral-700/50 rounded-2xl mb-4 text-emerald-400 group-hover:text-emerald-300 group-hover:scale-105 transition-all shadow-lg shadow-neutral-950/40">
            <Upload className="w-8 h-8" />
          </div>
          
          <h2 className="mb-2 font-sans font-medium text-lg text-neutral-100">
            Arraste e solte sua imagem aqui
          </h2>
          <p className="mb-4 font-sans text-xs text-neutral-400 max-w-sm">
            PNG, JPG, WEBP de qualquer proporção. Vamos preservar a qualidade máxima ao realizar o upscaling.
          </p>
          <span className="px-4 py-2 bg-neutral-800 text-neutral-200 rounded-xl font-sans text-xs font-semibold group-hover:bg-neutral-700 transition-colors shadow">
            Selecionar Arquivo
          </span>
        </div>
      </div>

      {error && (
        <div className="mt-4 p-3 bg-red-950/40 border border-red-900/40 rounded-xl text-red-200 text-xs font-sans flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
          <div>{error}</div>
        </div>
      )}
    </div>
  );
}
