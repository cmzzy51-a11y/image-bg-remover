"use client";

import { useState, useCallback } from "react";
import { compositeBackground, PRESET_COLORS } from "@/lib/composite-bg";

interface ResultViewerProps {
  resultBlob: Blob;
  originalUrl: string | null;
  processingTime: number;
  onReset: () => void;
}

export default function ResultViewer({ resultBlob, originalUrl, processingTime, onReset }: ResultViewerProps) {
  const [bgColor, setBgColor] = useState<string | null>(null);
  const [customColor, setCustomColor] = useState("#FFFFFF");
  const [isDownloading, setIsDownloading] = useState(false);
  const resultUrl = URL.createObjectURL(resultBlob);

  const handleDownload = useCallback(async () => {
    setIsDownloading(true);
    try {
      const blob = await compositeBackground(resultBlob, bgColor);

      // Try File System Access API first (always shows native Save As dialog)
      const showPicker = (window as any).showSaveFilePicker;
      if (typeof showPicker === "function") {
        try {
          const handle = await showPicker({
            suggestedName: "removed-bg-" + Date.now() + ".png",
            types: [{
              description: "PNG Image",
              accept: { "image/png": [".png"] },
            }],
          });
          const writable = await (handle as any).createWritable();
          await writable.write(blob);
          await writable.close();
          return;
        } catch (err: any) {
          if (err?.name === "AbortError") return;
        }
      }

      // Fallback: open in new tab (triggers browser native download behavior)
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank");
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } finally {
      setIsDownloading(false);
    }
  }, [resultBlob, bgColor]);

  return (
    <div className="w-full animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {originalUrl && (
          <div>
            <p className="text-sm font-medium text-warm-500 mb-2">Before</p>
            <div className="rounded-xl overflow-hidden border border-beige-200 bg-beige-100">
              <img src={originalUrl} alt="Original" className="w-full max-h-[300px] object-contain" />
            </div>
          </div>
        )}
        <div>
          <p className="text-sm font-medium text-warm-500 mb-2">After</p>
          <div
            className={"rounded-xl overflow-hidden border border-beige-200 " + (bgColor ? "" : "checkerboard")}
            style={bgColor ? { backgroundColor: bgColor } : undefined}>
            <img src={resultUrl} alt="Background removed" className="w-full max-h-[300px] object-contain" />
          </div>
        </div>
      </div>

      <div className="mb-6">
        <p className="text-sm font-medium text-warm-500 mb-3">Background</p>
        <div className="flex flex-wrap gap-2 mb-3">
          {PRESET_COLORS.map(({ name, value }) => (
            <button key={name} onClick={() => { setBgColor(value); if (value) setCustomColor(value); }}
              className={"w-9 h-9 rounded-xl border-2 transition-all " + (bgColor === value ? "border-primary ring-2 ring-primary/30 scale-110" : "border-beige-200 hover:border-beige-400")}
              title={name}
              style={value ? { backgroundColor: value } : {
                backgroundImage: "linear-gradient(45deg, #d5c9b5 25%, transparent 25%), linear-gradient(-45deg, #d5c9b5 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #d5c9b5 75%), linear-gradient(-45deg, transparent 75%, #d5c9b5 75%)",
                backgroundSize: "8px 8px", backgroundPosition: "0 0, 0 4px, 4px -4px, 4px 0px", backgroundColor: "#f5f0eb"
              }} />
          ))}
        </div>
        <div className="flex items-center gap-3">
          <input type="color" value={customColor} onChange={(e) => { setCustomColor(e.target.value); setBgColor(e.target.value); }}
            className="w-9 h-9 rounded-xl border border-beige-200 cursor-pointer p-0.5" title="Custom color" />
          <span className="text-sm text-warm-500 font-mono">{bgColor ?? "Transparent"}</span>
        </div>
      </div>

      <div className="mb-4"><p className="text-sm text-warm-500">Processed in {(processingTime / 1000).toFixed(1)}s</p></div>

      <div className="flex flex-col sm:flex-row gap-3">
        <button onClick={handleDownload} disabled={isDownloading}
          className="flex-1 h-12 px-6 rounded-xl bg-primary text-white font-medium shadow-md hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2">
          {isDownloading ? (
            <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : (
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
          )}
          {bgColor ? "Download (" + bgColor + " bg)" : "Download Transparent PNG"}
        </button>
        <button onClick={onReset} className="h-12 px-6 rounded-xl border border-beige-300 text-warm-700 font-medium hover:bg-beige-100 transition-colors">
          Process Another Image
        </button>
      </div>
    </div>
  );
}