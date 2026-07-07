"use client";

import React, { useEffect, useRef, useState } from "react";
import * as pdfjs from "pdfjs-dist";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { Loader2, X, Search } from "lucide-react";

pdfjs.GlobalWorkerOptions.workerSrc = pdfjsWorker;

interface PdfViewerProps {
  file: File | null;
  pageNumber: number;
  searchText?: string;
  onClose: () => void;
  isDarkMode: boolean;
}

export default function PdfViewer({ file, pageNumber, searchText, onClose, isDarkMode }: PdfViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  
  const [url, setUrl] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [useFallback, setUseFallback] = useState(false);
  const [scale, setScale] = useState(1);

  // Create a URL for the local file
  useEffect(() => {
    if (file) {
      const objectUrl = URL.createObjectURL(file);
      setUrl(objectUrl);
      return () => {
        setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      };
    }
  }, [file]);

  // Render the PDF onto the canvas
  useEffect(() => {
    if (!url || useFallback) return;

    let cancelled = false;

    async function render() {
      setLoading(true);
      setError(null);
      try {
        const pdf = await pdfjs.getDocument({ url, withCredentials: false }).promise;
        const pageNumToRender = Math.min(Math.max(pageNumber, 1), pdf.numPages);
        const page = await pdf.getPage(pageNumToRender);

        const containerWidth = wrapRef.current?.clientWidth || 640;
        const baseViewport = page.getViewport({ scale: 1 });
        const fitScale = (containerWidth - 32) / baseViewport.width;
        const effectiveFitScale = Math.min(fitScale, 1.5);
        const viewport = page.getViewport({ scale: effectiveFitScale * scale });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      } catch (err) {
        if (!cancelled) {
          console.warn("PDF.js render failed, using iframe fallback:", err);
          setUseFallback(true);
          setError(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    render();
    return () => { cancelled = true; };
  }, [url, pageNumber, scale, useFallback]);

  if (!file) {
    return (
      <div className={`w-full h-full flex flex-col items-center justify-center ${isDarkMode ? 'bg-gray-900 text-white' : 'bg-white text-gray-900'}`}>
        <p>PDF file not found in local memory.</p>
        <button onClick={onClose} className="mt-4 px-4 py-2 bg-orange-500 text-white rounded-lg">Close</button>
      </div>
    );
  }

  const searchParam = searchText ? `&search=${encodeURIComponent('"' + searchText + '"')}` : '';
  const iframeSrc = `${url}#page=${pageNumber}${searchParam}&view=FitH`;

  if (useFallback) {
    return (
      <div className={`flex flex-col h-full w-full border-l ${isDarkMode ? 'bg-gray-900 border-white/10' : 'bg-white border-gray-200'}`}>
        <div className={`p-4 border-b flex justify-between items-center ${isDarkMode ? 'border-white/10 bg-gray-900/80' : 'border-gray-200 bg-white/80'}`}>
          <div>
            <h2 className={`font-bold text-lg truncate pr-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{file.name}</h2>
            <p className="text-xs text-orange-500 font-medium">Page {pageNumber} · Iframe Fallback</p>
          </div>
          <div className="flex gap-2 items-center">
            <button onClick={() => setUseFallback(false)} className="text-xs font-semibold px-3 py-1.5 bg-sky-500/10 text-sky-500 hover:bg-sky-500/20 rounded-lg transition-colors">
              Canvas Viewer
            </button>
            <button onClick={onClose} className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors">
              <X size={20} className={isDarkMode ? 'text-white' : 'text-gray-600'} />
            </button>
          </div>
        </div>
        <iframe src={iframeSrc} className="flex-1 w-full border-none bg-gray-100 dark:bg-black" title="PDF viewer" />
      </div>
    );
  }

  return (
    <div className={`flex flex-col h-full w-full border-l ${isDarkMode ? 'bg-gray-900 border-white/10' : 'bg-white border-gray-200'}`}>
      <div className={`p-4 border-b flex justify-between items-center ${isDarkMode ? 'border-white/10 bg-gray-900/80' : 'border-gray-200 bg-white/80'}`}>
        <div className="min-w-0 flex-1">
          <h2 className={`font-bold text-lg truncate pr-4 ${isDarkMode ? 'text-white' : 'text-gray-900'}`}>{file.name}</h2>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-xs text-orange-500 font-medium">Page {pageNumber}</p>
            {searchText && (
              <p className="text-[10px] text-slate-500 truncate" title={searchText}>
                Found: "{searchText}"
              </p>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-3 flex-shrink-0">
          <div className="flex items-center gap-1 bg-black/5 dark:bg-white/5 rounded-lg p-1">
            <button
              onClick={() => setScale((s) => Math.max(0.5, s - 0.15))}
              className={`w-7 h-7 flex items-center justify-center text-sm font-bold rounded-md hover:bg-white dark:hover:bg-gray-700 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}
            >
              −
            </button>
            <span className={`text-[10px] font-mono w-10 text-center ${isDarkMode ? 'text-gray-400' : 'text-gray-500'}`}>
              {Math.round(scale * 100)}%
            </span>
            <button
              onClick={() => setScale((s) => Math.min(2.5, s + 0.15))}
              className={`w-7 h-7 flex items-center justify-center text-sm font-bold rounded-md hover:bg-white dark:hover:bg-gray-700 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}
            >
              +
            </button>
          </div>

          <button 
            onClick={() => setUseFallback(true)} 
            className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 rounded-lg transition-colors"
            title="Open native browser viewer to see text highlights"
          >
            <Search className="w-3.5 h-3.5" /> Highlight Text
          </button>
          <button onClick={onClose} className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors">
            <X size={20} className={isDarkMode ? 'text-white' : 'text-gray-600'} />
          </button>
        </div>
      </div>

      <div ref={wrapRef} className={`flex-1 overflow-auto p-4 flex flex-col items-center relative ${isDarkMode ? 'bg-[#0B0F14]' : 'bg-slate-100'}`}>
        {loading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 gap-3">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span className="text-sm font-medium">Rendering PDF page...</span>
          </div>
        )}

        {error && (
          <div className="text-sm text-red-500 py-8 font-medium">{error}</div>
        )}

        <canvas
          ref={canvasRef}
          className={`shadow-2xl rounded border border-black/5 dark:border-white/5 max-w-full transition-opacity duration-300 ${loading ? "opacity-0" : "opacity-100"}`}
        />
      </div>
    </div>
  );
}
