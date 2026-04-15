"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { num: 1, label: "O tebi" },
  { num: 2, label: "Muzika" },
  { num: 3, label: "Saradnja" },
  { num: 4, label: "Mediji" },
] as const;

interface ProgressHeaderProps {
  currentStep: number;
}

export function ProgressHeader({ currentStep }: ProgressHeaderProps) {
  const percent = Math.round((currentStep / STEPS.length) * 100);

  return (
    <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b">
      <div className="mx-auto max-w-3xl px-4 py-4">
        <ol className="flex items-center justify-between gap-2">
          {STEPS.map((s) => {
            const isDone = s.num < currentStep;
            const isActive = s.num === currentStep;
            return (
              <li key={s.num} className="flex flex-1 items-center gap-2">
                <div
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold",
                    isActive && "border-primary bg-primary text-primary-foreground",
                    isDone && "border-primary bg-primary text-primary-foreground",
                    !isActive && !isDone && "border-muted-foreground/30 text-muted-foreground",
                  )}
                >
                  {isDone ? <Check className="h-4 w-4" /> : s.num}
                </div>
                <span
                  className={cn(
                    "text-sm hidden sm:inline",
                    isActive ? "font-semibold text-foreground" : "text-muted-foreground",
                  )}
                >
                  {s.label}
                </span>
              </li>
            );
          })}
        </ol>
        <div className="mt-3 h-1 w-full rounded-full bg-muted">
          <div
            className="h-1 rounded-full bg-primary transition-all"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
    </div>
  );
}
