import type { Metadata } from "next";
import { Target } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getFinancialHealth, getProfile } from "@/lib/queries";
import { formatRupiah } from "@/lib/format";
import { TargetForm } from "@/components/forms/target-form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Target Keuangan" };

/** Halaman pengaturan target dana darurat (3–6×) dan pengali tabungan */
export default async function TargetPage() {
  const supabase = await createClient();
  const [profile, health] = await Promise.all([getProfile(supabase), getFinancialHealth(supabase)]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <Target className="size-6 text-primary" /> Target Keuangan
        </h1>
        <p className="text-sm text-slate-500">
          Atur target dana darurat dan tabungan yang dipakai pada skor kesehatan keuangan.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Pengaturan Target</CardTitle>
            <CardDescription>
              Pemasukan bulanan dihitung sebagai rata-rata pemasukan 3 bulan penuh terakhir (bila
              kosong, memakai pemasukan bulan berjalan).
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TargetForm profile={profile} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Target Saat Ini</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <p className="text-slate-500">Dana darurat</p>
              <p className="text-lg font-bold tabular-nums">{formatRupiah(health.emergency.target)}</p>
              <p className="text-xs text-slate-500">
                {profile?.emergency_target_months ?? 6}× pemasukan bulanan · saldo{" "}
                {formatRupiah(health.emergency.balance)}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Tabungan</p>
              <p className="text-lg font-bold tabular-nums">{formatRupiah(health.savings.target)}</p>
              <p className="text-xs text-slate-500">
                {profile?.savings_target_multiplier ?? 24}× pemasukan bulanan · saldo{" "}
                {formatRupiah(health.savings.balance)}
              </p>
            </div>
            <div className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
              Skor kesehatan keuangan Anda saat ini:{" "}
              <span className="font-semibold">{health.score} — {health.level}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
