import { Check, Lock } from "lucide-react";
import { formatDecimalId, formatRupiah } from "@/lib/format";
import type { FinancialHealth } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const LEVEL_STYLE: Record<string, string> = {
  Sehat: "bg-emerald-100 text-emerald-800 border-emerald-200",
  "Cukup Sehat": "bg-amber-100 text-amber-800 border-amber-200",
  "Perlu Perhatian": "bg-red-100 text-red-800 border-red-200",
};

interface StageProps {
  title: string;
  maxPoints: number;
  points: number;
  balance: number;
  target: number | null;
  unlocked: boolean;
  lockReason?: string;
  extra?: string;
  advice: string;
}

function StageCard({ title, maxPoints, points, balance, target, unlocked, lockReason, extra, advice }: StageProps) {
  const percent = Math.round((points / maxPoints) * 100);
  const progress = target ? Math.min(100, Math.round((balance / Math.max(target, 1)) * 100)) : percent;

  if (!unlocked) {
    return (
      <Card className="border-slate-200 bg-slate-50 opacity-80">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center justify-between text-sm text-slate-500">
            <span className="flex items-center gap-1.5">
              <Lock className="size-4" /> {title}
            </span>
            <Badge variant="outline" className="text-slate-500">
              Terkunci
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-slate-500">
          <p>{lockReason}</p>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200" />
          <p className="text-xs">Poin tahap ini: 0 / {maxPoints}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5">
            <Check className="size-4 text-emerald-600" /> {title}
          </span>
          <Badge variant="success">
            {points} / {maxPoints} poin
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div>
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-slate-600">Saldo saat ini</span>
            <span className="font-semibold tabular-nums">{formatRupiah(balance)}</span>
          </div>
          {target !== null && (
            <>
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-slate-600">Target</span>
                <span className="font-medium tabular-nums text-slate-700">{formatRupiah(target)}</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={cn("h-full rounded-full", progress >= 100 ? "bg-emerald-500" : "bg-primary")}
                  style={{ width: `${Math.min(100, progress)}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-slate-500">{progress}% dari target</p>
            </>
          )}
          {extra && <p className="mt-1 text-xs font-medium text-slate-700">{extra}</p>}
        </div>
        <p className="rounded-md bg-sky-50 px-3 py-2 text-xs text-sky-800">{advice}</p>
      </CardContent>
    </Card>
  );
}

/**
 * Financial Health Score: skor 0–100 dari tiga tahap berurutan
 * (dana darurat 50 → tabungan 30 → investasi 20) sesuai fn_financial_health().
 */
export function HealthScore({ health }: { health: FinancialHealth }) {
  const e = health.emergency;
  const s = health.savings;
  const i = health.investment;

  const emergencyAdvice = e.fulfilled
    ? `Dana darurat terpenuhi (${formatDecimalId(e.months_covered)}× dari ${e.target_months}×). Lanjut ke tahap tabungan.`
    : `Kumpulkan dana darurat hingga ${formatRupiah(e.target)} (${e.target_months}× pemasukan bulanan).`;

  const savingsAdvice = !s.unlocked
    ? "Tahap ini terbuka setelah dana darurat terpenuhi."
    : s.fulfilled
      ? `Tabungan sudah mencapai target ${formatRupiah(s.target)}. Saatnya mulai investasi.`
      : `Mulai sisihkan tabungan menuju ${formatRupiah(s.target)} (${s.target_multiplier}× pemasukan bulanan).`;

  const investmentAdvice = !i.unlocked
    ? "Tahap ini terbuka setelah dana darurat terpenuhi dan saldo tabungan lebih dari 0."
    : i.balance > 0
      ? "Investasi sudah berjalan. Pertahankan dan evaluasi secara berkala."
      : "Dana darurat dan tabungan aman — mulai investasi sesuai profil risiko Anda.";

  return (
    <div className="space-y-4">
      {/* Skor utama */}
      <Card>
        <CardContent className="p-5">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div
              className={cn(
                "flex size-24 shrink-0 flex-col items-center justify-center rounded-full border-8",
                health.score >= 70
                  ? "border-emerald-500 text-emerald-700"
                  : health.score >= 40
                    ? "border-amber-500 text-amber-700"
                    : "border-red-500 text-red-700"
              )}
            >
              <span className="text-2xl font-bold tabular-nums">{health.score}</span>
              <span className="text-[10px] uppercase">/ 100</span>
            </div>
            <div className="text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h2 className="text-lg font-semibold">Skor Kesehatan Keuangan</h2>
                <span
                  className={cn(
                    "rounded-md border px-2 py-0.5 text-xs font-semibold",
                    LEVEL_STYLE[health.level] ?? LEVEL_STYLE["Perlu Perhatian"]
                  )}
                >
                  {health.level}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                Pemasukan bulanan (rata-rata 3 bulan penuh terakhir):{" "}
                <span className="font-semibold tabular-nums text-slate-900">
                  {formatRupiah(health.monthly_income)}
                </span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Bobot poin: dana darurat 50 · tabungan 30 · investasi 20 — tahap berikutnya terbuka
                setelah tahap sebelumnya terpenuhi.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tiga tahap */}
      <div className="grid gap-4 md:grid-cols-3">
        <StageCard
          title="1. Dana Darurat"
          maxPoints={50}
          points={e.points}
          balance={e.balance}
          target={e.target}
          unlocked
          extra={
            e.target > 0
              ? `${formatDecimalId(e.months_covered)}× dari ${e.target_months}× pemasukan bulanan`
              : undefined
          }
          advice={emergencyAdvice}
        />
        <StageCard
          title="2. Tabungan"
          maxPoints={30}
          points={s.points}
          balance={s.balance}
          target={s.unlocked ? s.target : null}
          unlocked={s.unlocked}
          lockReason="Syarat pembuka: dana darurat ≥ target."
          advice={savingsAdvice}
        />
        <StageCard
          title="3. Investasi"
          maxPoints={20}
          points={i.points}
          balance={i.balance}
          target={null}
          unlocked={i.unlocked}
          lockReason="Syarat pembuka: dana darurat terpenuhi dan saldo tabungan > 0."
          advice={investmentAdvice}
        />
      </div>
    </div>
  );
}
