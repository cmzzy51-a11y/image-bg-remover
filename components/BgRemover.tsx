"use client";

import { useState, useEffect } from "react";
import UploadZone from "./UploadZone";
import ResultViewer from "./ResultViewer";
import { fetchWithProgress } from "@/lib/composite-bg";
import { useAuth } from "@/context/AuthContext";

type Status = "idle" | "previewing" | "processing" | "done" | "error";

export default function BgRemover() {
  const { credits, refreshCredits } = useAuth();
  const [status, setStatus] = useState<Status>("idle");
  const [file, setFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [processingTime, setProcessingTime] = useState(0);

  useEffect(() => {
    if (file) {
      const url = URL.createObjectURL(file);
      setOriginalUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setOriginalUrl(null);
    }
  }, [file]);

  const handleFileSelected = (newFile: File) => {
    setFile(newFile);
    setStatus("previewing");
    setError(null);
  };

  const handleRemoveBackground = async () => {
    if (!file) return;
    if (credits < 1) return;

    setStatus("processing");
    setProgress(0);
    setError(null);
    const start = Date.now();

    try {
      const formData = new FormData();
      formData.append("image", file);

      const blob = await fetchWithProgress("/api/remove", formData, (p) => setProgress(p));
      setResultBlob(blob);
      setProcessingTime(Date.now() - start);
      setStatus("done");
      refreshCredits();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Processing failed.");
      setStatus("error");
    }
  };

  const handleReset = () => {
    setFile(null);
    setResultBlob(null);
    setProgress(0);
    setError(null);
    setStatus("idle");
  };

  if (status === "idle" || status === "previewing") {
    return <UploadZone file={file} originalUrl={originalUrl} onFileSelected={handleFileSelected}
      onRemoveBackground={handleRemoveBackground} onReset={handleReset} credits={credits} />;
  }

  if (status === "processing") {
    return (
      <div className="w-full py-16 flex flex-col items-center">
        <div className="relative w-20 h-20 mb-6">
          <div className="absolute inset-0 border-4 border-beige-200 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
        </div>
        <h3 className="text-xl font-semibold text-warm-800 mb-2">Processing...</h3>
        <p className="text-sm text-warm-500">Removing background, please wait.</p>
        <div className="w-full max-w-xs h-2 bg-beige-200 rounded-full overflow-hidden mt-4">
          <div className="h-full bg-primary transition-all duration-300" style={{ width: progress + "%" }} />
        </div>
      </div>
    );
  }

  if (status === "done" && resultBlob) {
    return <ResultViewer resultBlob={resultBlob} originalUrl={originalUrl} processingTime={processingTime} onReset={handleReset} />;
  }

  return (
    <div className="w-full text-center py-12 animate-fade-in">
      <div className="mb-6">
        <svg className="w-16 h-16 text-red-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
        <p className="text-red-600 mb-2 font-medium">{error}</p>
      </div>
      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        {file && <button onClick={handleRemoveBackground} className="h-12 px-6 rounded-xl bg-primary text-white font-medium shadow-md hover:bg-primary-dark transition-colors">Try Again</button>}
        <button onClick={handleReset} className="h-12 px-6 rounded-xl border border-beige-300 text-warm-700 font-medium hover:bg-beige-100 transition-colors">Choose New Image</button>
      </div>
    </div>
  );
}