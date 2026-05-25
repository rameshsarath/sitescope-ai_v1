"use client";

import { useState } from "react";
import { Globe, ArrowRight, Loader2 } from "lucide-react";
import type { LoadingStep } from "@/types/report";

interface URLInputProps {
  onAnalyze: (url: string) => void;
  loading: boolean;
  loadingStep: LoadingStep;
}

export default function URLInput({ onAnalyze, loading, loadingStep }: URLInputProps) {
  const [url, setUrl] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    onAnalyze(url.trim());
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-xl mx-auto">
      <div className="relative flex items-center gap-2">
        <div className="relative flex-1">
          <Globe className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-zinc-400" />
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Enter company website URL..."
            className="w-full pl-12 pr-4 py-3.5 rounded-xl border border-zinc-200 bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-transparent transition-all text-sm shadow-sm"
            disabled={loading}
          />
        </div>
        <button
          type="submit"
          disabled={loading || !url.trim()}
          className="flex items-center gap-2 px-6 py-3.5 rounded-xl bg-zinc-900 text-white font-medium text-sm hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm whitespace-nowrap"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              Analyze Company
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>

      {loading && loadingStep !== "idle" && loadingStep !== "complete" && (
        <div className="mt-4 flex items-center justify-center gap-2 text-sm text-zinc-500">
          <div className="flex gap-1">
            {["crawling", "analyzing", "generating"].map((step) => {
              const stepIndex = ["crawling", "analyzing", "generating"].indexOf(step);
              const currentIndex = ["crawling", "analyzing", "generating"].indexOf(loadingStep);
              const isActive = stepIndex <= currentIndex;
              const isCurrent = stepIndex === currentIndex;
              return (
                <div
                  key={step}
                  className={`h-1.5 w-12 rounded-full transition-all duration-500 ${
                    isCurrent
                      ? "bg-zinc-900 animate-pulse"
                      : isActive
                      ? "bg-zinc-400"
                      : "bg-zinc-200"
                  }`}
                />
              );
            })}
          </div>
        </div>
      )}
    </form>
  );
}
