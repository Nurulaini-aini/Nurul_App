"use client";

import { cn } from "@/lib/utils";

type Props = {
  percent: number; // 0-100
  label: string;
  valueText: string;
  subText?: string;
  className?: string;
};

export function ProgressDonut({ percent, label, valueText, subText, className }: Props) {
  const p = Math.min(100, Math.max(0, percent));
  const r = 42;
  const c = 2 * Math.PI * r;
  const offset = c - (p / 100) * c;

  return (
    <div className={cn("flex flex-col items-center rounded-2xl bg-white p-4 shadow-sm", className)}>
      <div className="relative size-28">
        <svg viewBox="0 0 100 100" className="-rotate-90 size-28">
          <circle cx="50" cy="50" r={r} fill="none" stroke="#fde8ef" strokeWidth="10" />
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="#e26a92"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-lg font-bold text-pink-text">{Math.round(p)}%</span>
        </div>
      </div>
      <p className="mt-2 text-xs font-medium text-slate-500">{label}</p>
      <p className="text-sm font-bold text-slate-800">{valueText}</p>
      {subText && <p className="mt-1 text-center text-[11px] text-slate-400">{subText}</p>}
    </div>
  );
}
