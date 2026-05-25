"use client";

import { FileDown } from "lucide-react";

interface PDFButtonProps {
  onClick: () => void;
  loading?: boolean;
}

export default function PDFButton({ onClick, loading }: PDFButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className="sticky top-4 z-10 ml-auto flex items-center gap-2 px-5 py-2.5 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
    >
      <FileDown className="h-4 w-4" />
      {loading ? "Generating..." : "Download PDF"}
    </button>
  );
}
