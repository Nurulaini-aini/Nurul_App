import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: string;
  sub?: ReactNode;
  /** 0–100; tampilkan progress bar bila diberikan */
  progress?: number;
  accent?: "default" | "income" | "expense" | "info" | "warning";
  className?: string;
}

const ACCENT_TEXT: Record<NonNullable<StatCardProps["accent"]>, string> = {
  default: "text-slate-900",
  income: "text-emerald-600",
  expense: "text-red-600",
  info: "text-sky-700",
  warning: "text-amber-700",
};

/** Kartu angka ringkasan (enam kartu di halaman /ringkasan) */
export function StatCard({ label, value, sub, progress, accent = "default", className }: StatCardProps) {
  return (
    <Card className={cn("p-4 sm:p-5", className)}>
      <CardContent className={cn("p-0", ACCENT_TEXT[accent])}>
        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
        <p className="mt-1.5 text-xl font-bold tabular-nums sm:text-2xl">{value}</p>
        {typeof progress === "number" && (
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        )}
        {sub && <div className="mt-1.5 text-xs text-slate-500">{sub}</div>}
      </CardContent>
    </Card>
  );
}
