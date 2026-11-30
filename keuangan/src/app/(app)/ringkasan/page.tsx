import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MinusCircle, PlusCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  getFinancialHealth,
  getRecentTransactions,
  getSummary,
} from "@/lib/queries";
import { formatDate, formatDecimalId, formatRupiah, formatTime } from "@/lib/format";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/summary/stat-card";
import { cn } from "@/lib/utils";
import type { TransactionView } from "@/lib/types";

export const metadata: Metadata = { title: "Ringkasan" };

function RecentList({
  title,
  rows,
  type,
  emptyText,
}: {
  title: string;
  rows: TransactionView[];
  type: "income" | "expense";
  emptyText: string;
}) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-sm font-semibold">{title}</CardTitle>
        <Link
          href={type === "income" ? "/transaksi/pemasukan" : "/transaksi/pengeluaran"}
          className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          Lihat semua <ArrowRight className="size-3" />
        </Link>
      </CardHeader>
      <CardContent className="p-0">
        {rows.length === 0 ? (
          <p className="px-6 pb-6 text-sm text-slate-500">{emptyText}</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-3 px-6 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">
                    {row.category_name ?? "Tanpa kategori"}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {formatDate(row.occurred_at)} {formatTime(row.occurred_at)} · {row.account_name}
                  </p>
                </div>
                <span
                  className={cn(
                    "shrink-0 text-sm font-semibold tabular-nums",
                    type === "income" ? "text-emerald-600" : "text-red-600"
                  )}
                >
                  {type === "income" ? "+" : "−"}
                  {formatRupiah(row.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

/** Halaman utama setelah login: enam kartu angka + dua daftar transaksi terakhir */
export default async function RingkasanPage() {
  const supabase = await createClient();

  const [summary, health, lastExpenses, lastIncomes] = await Promise.all([
    getSummary(supabase),
    getFinancialHealth(supabase),
    getRecentTransactions(supabase, "expense", 10),
    getRecentTransactions(supabase, "income", 10),
  ]);

  const emergencyPercent =
    health.emergency.target > 0
      ? (health.emergency.balance / health.emergency.target) * 100
      : 0;
  const savingsPercent =
    health.savings.target > 0 ? (health.savings.balance / health.savings.target) * 100 : 0;

  return (
    <div className="space-y-6">
      {/* Judul + pintasan tambah */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Ringkasan</h1>
          <p className="text-sm text-slate-500">Posisi keuangan Anda saat ini (WIB)</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/transaksi/pengeluaran?new=1"
            className={cn(buttonVariants({ variant: "destructive" }))}
          >
            <MinusCircle className="size-4" /> Tambah pengeluaran
          </Link>
          <Link href="/transaksi/pemasukan?new=1" className={cn(buttonVariants({ variant: "success" }))}>
            <PlusCircle className="size-4" /> Tambah pemasukan
          </Link>
        </div>
      </div>

      {/* Enam kartu angka */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Total Saldo"
          value={formatRupiah(summary.total_balance)}
          sub="Jumlah seluruh sumber dana"
        />
        <StatCard
          label="Pemasukan Bulan Ini"
          value={formatRupiah(summary.income_this_month)}
          accent="income"
          sub="Sejak tanggal 1 bulan berjalan"
        />
        <StatCard
          label="Pengeluaran Bulan Ini"
          value={formatRupiah(summary.expense_this_month)}
          accent="expense"
          sub="Bulan berjalan"
        />
        <StatCard
          label="Dana Darurat"
          value={formatRupiah(summary.emergency_balance)}
          accent="info"
          progress={emergencyPercent}
          sub={
            health.emergency.target > 0 ? (
              <>
                {formatDecimalId(health.emergency.months_covered)}× dari{" "}
                {health.emergency.target_months}× target ({formatRupiah(health.emergency.target)})
              </>
            ) : (
              "Belum ada target (belum ada pemasukan)"
            )
          }
        />
        <StatCard
          label="Dana Tabungan"
          value={formatRupiah(summary.savings_balance)}
          progress={savingsPercent}
          sub={
            health.savings.target > 0 ? (
              <>
                {Math.round(savingsPercent)}% dari target {formatRupiah(health.savings.target)}
              </>
            ) : (
              "Belum ada target (belum ada pemasukan)"
            )
          }
        />
        <StatCard
          label="Investasi"
          value={formatRupiah(summary.investment_balance)}
          accent="warning"
          sub={
            health.investment.unlocked ? (
              "Sumber dana ber tujuan investasi"
            ) : (
              <span className="flex items-center gap-1">
                <Badge variant="outline" className="text-[10px]">
                  Terkunci
                </Badge>
                Dana darurat &amp; tabungan harus terpenuhi
              </span>
            )
          }
        />
      </div>

      {/* Dua daftar 10 transaksi terakhir */}
      <div className="grid gap-4 lg:grid-cols-2">
        <RecentList
          title="10 Pengeluaran Terakhir"
          rows={lastExpenses}
          type="expense"
          emptyText="Belum ada pengeluaran tercatat."
        />
        <RecentList
          title="10 Pemasukan Terakhir"
          rows={lastIncomes}
          type="income"
          emptyText="Belum ada pemasukan tercatat."
        />
      </div>
    </div>
  );
}
