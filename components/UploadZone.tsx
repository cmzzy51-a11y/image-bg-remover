"use client";

import { useState, useRef, useCallback, type DragEvent, type ChangeEvent } from "react";

interface UploadZoneProps {
  file: File | null;
  originalUrl: string | null;
  onFileSelected: (file: File) => void;
  onRemoveBackground: () => void;
  onReset: () => void;
  credits: number;
}

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 50 * 1024 * 1024;

export default function UploadZone({ file, originalUrl, onFileSelected, onRemoveBackground, onReset, credits }: UploadZoneProps) {
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateFile = (f: File): string | null => {
    if (!ACCEPTED_TYPES.includes(f.type)) return "Unsupported format. Please use JPG, PNG, or WebP.";
    if (f.size > MAX_FILE_SIZE) return "File too large. Maximum size is 50MB.";
    return null;
  };

  const handleFile = useCallback((f: File) => {
    const err = validateFile(f);
    if (err) { setError(err); return; }
    setError(null);
    onFileSelected(f);
  }, [onFileSelected]);

  const handleDrop = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault(); e.stopPropagation(); setDragActive(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) handleFile(droppedFile);
  }, [handleFile]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) handleFile(selectedFile);
    e.target.value = "";
  };

  if (file && originalUrl) {
    return (
      <div className="w-full animate-fade-in">
        <div className="relative rounded-xl overflow-hidden border border-beige-200 bg-beige-100">
          <img src={originalUrl} alt="Preview" className="w-full max-h-[400px] object-contain" />
        </div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        <div className="mt-4 flex flex-col sm:flex-row gap-3">
          <button onClick={onRemoveBackground} disabled={credits < 1}
            className="flex-1 h-12 px-6 rounded-xl bg-primary text-white font-medium shadow-md hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
            Remove Background {credits < 1 ? "(No credits)" : ""}
          </button>
          <button onClick={onReset} className="h-12 px-6 rounded-xl border border-beige-300 text-warm-700 font-medium hover:bg-beige-100 transition-colors">
            Choose Another
          </button>
        </div>
        {credits < 1 && (
          <p className="mt-3 text-sm text-center text-amber-600">You have no credits left. <a href="/pricing" className="underline font-medium">Buy more credits</a></p>
        )}
      </div>
    );
  }

  return (
    <div className="w-full">
      <div onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={(e) => { e.preventDefault(); setDragActive(false); }}
        onClick={() => inputRef.current?.click()}
        className={"relative w-full min-h-[280px] flex flex-col items-center justify-center rounded-xl border-2 border-dashed cursor-pointer transition-colors p-8 " + (dragActive ? "border-primary bg-beige-150" : "border-beige-300 bg-beige-100 hover:border-primary hover:bg-beige-150")}>
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleInputChange} className="hidden" />
        <svg className="w-12 h-12 text-warm-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
        <p className="text-lg font-medium text-warm-700 text-center">Drop an image here, or click to browse</p>
        <p className="mt-1 text-sm text-warm-500 text-center">Supports JPG, PNG, WebP &middot; Max 50MB</p>
      </div>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}