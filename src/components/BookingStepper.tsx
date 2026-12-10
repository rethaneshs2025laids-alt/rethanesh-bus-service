"use client";

import { Check } from "lucide-react";

const STEPS = [
  { key: "search", label: "Search" },
  { key: "seats", label: "Seats" },
  { key: "details", label: "Details" },
  { key: "payment", label: "Payment" },
  { key: "confirmation", label: "Confirmation" },
] as const;

export function BookingStepper({
  current,
}: {
  current: "search" | "seats" | "details" | "payment" | "confirmation";
}) {
  const activeIdx = STEPS.findIndex((s) => s.key === current);

  return (
    <div className="bg-white border-b border-slate-200">
      <div className="max-w-5xl mx-auto px-4 py-3.5">
        <ol className="flex items-center justify-between gap-2 overflow-x-auto">
          {STEPS.map((step, idx) => {
            const isDone = idx < activeIdx;
            const isActive = idx === activeIdx;
            return (
              <li key={step.key} className="flex items-center gap-2 shrink-0">
                <span
                  className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                    isDone
                      ? "bg-emerald-500 text-white"
                      : isActive
                      ? "bg-redbrand text-white shadow-sm"
                      : "bg-slate-100 text-slate-400"
                  }`}
                >
                  {isDone ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                </span>
                <span
                  className={`text-xs sm:text-sm font-semibold ${
                    isActive ? "text-navy" : isDone ? "text-emerald-700" : "text-slate-400"
                  }`}
                >
                  {step.label}
                </span>
                {idx < STEPS.length - 1 && (
                  <div className="hidden sm:block w-8 md:w-16 h-[2px] bg-slate-200 mx-1" />
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
