"use client";

import type { ReactNode } from "react";

interface SectionCardProps {
  title: string;
  icon?: ReactNode;
  children: ReactNode;
}

export default function SectionCard({ title, icon, children }: SectionCardProps) {
  return (
    <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-zinc-100">
        <div className="flex items-center gap-2">
          {icon && <span className="text-zinc-500">{icon}</span>}
          <h3 className="font-semibold text-sm text-zinc-900 uppercase tracking-wider">
            {title}
          </h3>
        </div>
      </div>
      <div className="px-5 py-4">{children}</div>
    </div>
  );
}
