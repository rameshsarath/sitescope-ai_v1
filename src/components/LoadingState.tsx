"use client";

import { motion } from "framer-motion";
import { Loader2, Search, Brain, FileText } from "lucide-react";

const steps = [
  { key: "crawling", label: "Crawling website...", icon: Search },
  { key: "analyzing", label: "Analyzing business...", icon: Brain },
  { key: "generating", label: "Generating report...", icon: FileText },
];

interface LoadingStateProps {
  currentStep: string;
}

export default function LoadingState({ currentStep }: LoadingStateProps) {
  const currentIndex = steps.findIndex((s) => s.key === currentStep);

  return (
    <div className="w-full max-w-md mx-auto py-16">
      <div className="space-y-6">
        {steps.map((step, index) => {
          const Icon = step.icon;
          const isActive = index <= currentIndex;
          const isCurrent = index === currentIndex;

          return (
            <motion.div
              key={step.key}
              initial={{ opacity: 0, x: -20 }}
              animate={{
                opacity: isActive ? 1 : 0.3,
                x: 0,
              }}
              transition={{ delay: index * 0.15 }}
              className={`flex items-center gap-4 p-4 rounded-xl transition-all ${
                isCurrent
                  ? "bg-zinc-50 shadow-sm border border-zinc-200"
                  : ""
              }`}
            >
              <div
                className={`flex items-center justify-center w-10 h-10 rounded-lg transition-all ${
                  isCurrent
                    ? "bg-zinc-900 text-white"
                    : isActive
                    ? "bg-zinc-100 text-zinc-600"
                    : "bg-zinc-50 text-zinc-300"
                }`}
              >
                {isCurrent ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : isActive ? (
                  <Icon className="h-5 w-5" />
                ) : (
                  <Icon className="h-5 w-5" />
                )}
              </div>
              <div>
                <p
                  className={`font-medium text-sm ${
                    isCurrent
                      ? "text-zinc-900"
                      : isActive
                      ? "text-zinc-600"
                      : "text-zinc-300"
                  }`}
                >
                  {step.label}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
