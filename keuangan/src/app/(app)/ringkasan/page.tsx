import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getFinancialHealth, getProfile, getRecentTransactions, getSummary } from "@/lib/queries";
import { formatDate, formatDecimalId, formatRupiah, formatTime } from "@/lib/format";
import { ProgressDonut } from "@/components/summary/progress-donut";
import type { TransactionView } from "@/lib/types";

export const metadata: Metadata = { title: "Ringkasan" };

function RecentRow({ row, type }: { row: TransactionView; type: "income" | "expense" }) {
  const initials = (row.category_name ?? "T")[0]?.toUpperCase() ?? "T";
  return (
    <li className="flex items-center justify-between gap-3 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-pink-100 text-sm font-semibold text-pink-500">
          {initials}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-slate-800">{row.category_name ?? "Tanpa kategori"}</p>
          <p className="truncate text-xs text-slate-400">
            {formatDate(row.occurred_at)} {formatTime(row.occurred_at)}
          </p>
        </div>
      </div>
      <span
        className={`shrink-0 text-sm font-semibold tabular-nums ${
          type === "income" ? "text-income" : "text-expense"
        }`}
      >
        {type === "income" ? "+" : "-"} {formatRupiah(row.amount)}
      </span>
    </li>
  );
}

function RecentSection({
  title,
  rows,
  type,
  href,
}: {
  title: string;
  rows: TransactionView[];
  type: "income" | "expense";
  href: string;
}) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-800">{title}</h2>
        <Link href={href} className="flex items-center gap-1 text-xs font-medium text-pink-500 hover:underline">
          Lihat semua <ArrowRight className="size-3" />
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="py-4 text-sm text-slate-400">
          {type === "income" ? "Belum ada pemasukan tercatat." : "Belum ada pengeluaran tercatat."}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {rows.map((r) => (
            <RecentRow key={r.id} row={r} type={type} />
          ))}
        </ul>
      )}
    </div>
  );
}

export default async function RingkasanPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [profile, summary, health, lastExpenses, lastIncomes] = await Promise.all([
    getProfile(supabase),
    getSummary(supabase),
    getFinancialHealth(supabase),
    getRecentTransactions(supabase, "expense", 10),
    getRecentTransactions(supabase, "income", 10),
  ]);

  const fullName = profile?.full_name || user?.email?.split("@")[0] || "Pengguna";
  const avatarUrl = profile?.avatar_url ?? null;
  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("") || "U";

  const emergencyPercent =
    health.emergency.target > 0 ? (health.emergency.balance / health.emergency.target) * 100 : 0;
  const savingsPercent = health.savings.target > 0 ? (health.savings.balance / health.savings.target) * 100 : 0;

  return (
    <div className="-mx-4 md:-mx-6 lg:-mx-8">
      {/* Header gradasi pink */}
      <div className="bg-gradient-to-b from-pink-300 to-pink-200 px-4 pb-16 pt-4 md:px-6 md:pt-6 lg:px-8">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-pink-text/80 md:hidden">Hi,</p>
            <h1 className="truncate text-xl font-bold text-pink-text md:hidden">{fullName}</h1>
            <div className="mt-2 md:mt-0">
              <p className="text-xs font-medium text-pink-text/70">Total saldo</p>
              <p className="mt-0.5 text-2xl font-bold tracking-tight text-pink-text md:text-3xl">
                {formatRupiah(summary.total_balance)}
              </p>
            </div>
          </div>
          <div className="shrink-0 md:hidden">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt="Foto profil" className="size-14 rounded-full object-cover ring-2 ring-white/80" />
            ) : (
              <div className="flex size-14 items-center justify-center rounded-full bg-white/80 text-lg font-bold text-pink-500 ring-2 ring-white">
                {initials}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="-mt-10 space-y-4 px-4 md:-mt-8 md:px-6 lg:px-8">
        {/* Grid kartu: Total Saldo info sudah di header; 5 kartu: Pemasukan, Pengeluaran, Darurat, Tabungan, Investasi */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="mb-2 flex size-9 items-center justify-center rounded-xl bg-emerald-50">
              <TrendingUp className="size-4 text-income" />
            </div>
            <p className="text-[11px] font-medium text-slate-500">Pemasukan bulan ini</p>
            <p className="mt-1 text-sm font-bold text-income">{formatRupiah(summary.income_this_month)}</p>
          </div>
          <div className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="mb-2 flex size-9 items-center justify-center rounded-xl bg-red-50">
              <TrendingDown className="size-4 text-expense" />
            </div>
            <p className="text-[11px] font-medium text-slate-500">Pengeluaran bulan ini</p>
            <p className="mt-1 text-sm font-bold text-expense">{formatRupiah(summary.expense_this_month)}</p>
          </div>
          <ProgressDonut
            percent={emergencyPercent}
            label="Dana Darurat"
            valueText={formatRupiah(summary.emergency_balance)}
            subText={
              health.emergency.target > 0
                ? `${formatDecimalId(health.emergency.months_covered)}× dari ${health.emergency.target_months}×`
                : "Belum ada target"
            }
          />
          <ProgressDonut
            percent={savingsPercent}
            label="Dana Tabungan"
            valueText={formatRupiah(summary.savings_balance)}
            subText={
              health.savings.target > 0 ? `${Math.round(savingsPercent)}% dari target` : "Belum ada target"
            }
          />
        </div>
        <div className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm md:max-w-sm">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-amber-50">
              <Wallet className="size-4 text-amber-600" />
            </span>
            <div>
              <p className="text-xs text-slate-500">Investasi</p>
              <p className="text-sm font-semibold text-slate-800">{formatRupiah(summary.investment_balance)}</p>
            </div>
          </div>
          {!health.investment.unlocked && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">Terkunci</span>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <RecentSection
            title="Pengeluaran Terakhir"
            rows={lastExpenses}
            type="expense"
            href="/transaksi/pengeluaran"
          />
          <RecentSection title="Pemasukan Terakhir" rows={lastIncomes} type="income" href="/transaksi/pemasukan" />
        </div>
      </div>
    </div>
  );
}
