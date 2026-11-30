import type { Metadata } from "next";
import { formatInTimeZone } from "date-fns-tz";
import { createClient } from "@/lib/supabase/server";
import {
  getAccounts,
  getCashflow,
  getCategories,
  getExpenseDistribution,
  getExpenseDistributionFiltered,
  getFinancialHealth,
} from "@/lib/queries";
import { formatDecimalId, formatRupiah } from "@/lib/format";
import { parseFilters, thisMonthRange, type TransactionFilters } from "@/lib/filters";
import type { Option } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HealthScore } from "@/components/analysis/health-score";
import { AnalisisControls } from "@/components/analysis/analisis-controls";
import { AnalisisFilterSelects } from "@/components/analysis/analisis-filter-selects";
import { CashflowChart } from "@/components/charts/cashflow-chart";
import { ExpensePieChart } from "@/components/charts/expense-pie-chart";

export const metadata: Metadata = { title: "Analisis" };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

/**
 * Halaman /analisis: skor kesehatan keuangan (tiga tahap), bar chart arus kas
 * satu tahun, dan pie chart distribusi pengeluaran. Angka dihitung di database
 * lewat fn_financial_health(), fn_monthly_cashflow(), dan fn_expense_distribution().
 */
export default async function AnalisisPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();

  const nowYear = Number(formatInTimeZone(new Date(), "Asia/Jakarta", "yyyy"));
  const yearParam = Number(first(sp.year));
  const year =
    Number.isFinite(yearParam) && yearParam >= 2000 && yearParam <= 2100 ? yearParam : nowYear;

  const monthRange = thisMonthRange();
  const periodParam = first(sp.period) ?? "bulan-ini";
  const period =
    periodParam === "bulan-lalu" || periodParam === "tahun-ini" || periodParam === "kustom"
      ? periodParam
      : "bulan-ini";

  // Filter untuk pie chart: rentang dari URL bila valid, selain itu bulan berjalan
  const fromParam = first(sp.from);
  const toParam = first(sp.to);
  const extra = parseFilters(sp);
  const filters: TransactionFilters = {
    from: fromParam && DATE_RE.test(fromParam) ? fromParam : monthRange.from,
    to: toParam && DATE_RE.test(toParam) ? toParam : monthRange.to,
    cats: extra.cats,
    accts: extra.accts,
    page: 1,
  };

  const [health, cashflow, categories, accounts] = await Promise.all([
    getFinancialHealth(supabase),
    getCashflow(supabase, year),
    getCategories(supabase, "expense"),
    getAccounts(supabase),
  ]);

  // Tanpa filter tambahan -> pakai RPC database; dengan filter -> agregasi di server
  const distribution =
    filters.cats.length > 0 || filters.accts.length > 0
      ? await getExpenseDistributionFiltered(supabase, filters)
      : await getExpenseDistribution(supabase, filters.from!, filters.to!);

  const top = distribution[0];
  const categoryOptions: Option[] = categories.map((c) => ({ value: c.id, label: c.name }));
  const accountOptions: Option[] = accounts.map((a) => ({ value: a.id, label: a.name }));

  // Preset aktif mengikuti param period di URL
  const activePeriod = period;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Analisis Keuangan</h1>
        <p className="text-sm text-slate-500">
          Skor kesehatan keuangan, arus kas tahunan, dan distribusi pengeluaran per kategori.
        </p>
      </div>

      {/* 5.1 Financial Health Score */}
      <HealthScore health={health} />

      {/* Kontrol tahun bar chart + periode pie chart */}
      <AnalisisControls
        year={year}
        period={activePeriod as "bulan-ini" | "bulan-lalu" | "tahun-ini" | "kustom"}
        from={filters.from ?? monthRange.from}
        to={filters.to ?? monthRange.to}
      />

      {/* Filter kategori & sumber dana untuk pie chart */}
      <AnalisisFilterSelects
        year={year}
        period={period}
        from={filters.from ?? ""}
        to={filters.to ?? ""}
        cats={filters.cats}
        accts={filters.accts}
        categoryOptions={categoryOptions}
        accountOptions={accountOptions}
      />

      {/* 5.2 Bar chart arus kas satu tahun */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Arus Kas {year}</CardTitle>
          <span className="text-xs text-slate-500">
            Pindah dana tidak masuk grafik ini · bulan kosong tetap tampil 0
          </span>
        </CardHeader>
        <CardContent>
          <CashflowChart data={cashflow} year={year} />
        </CardContent>
      </Card>

      {/* 5.3 Pie chart distribusi pengeluaran */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Distribusi Pengeluaran</CardTitle>
          <span className="text-xs text-slate-500">
            {filters.from} s/d {filters.to}
          </span>
        </CardHeader>
        <CardContent className="space-y-3">
          <ExpensePieChart data={distribution} />
          {top && top.percentage > 0 && (
            <p className="rounded-md bg-sky-50 px-3 py-2 text-sm text-sky-900">
              Pengeluaran terbesar:{" "}
              <span className="font-semibold">{top.category_name}</span> (
              {formatDecimalId(top.percentage)}% dari {formatRupiah(top.total)})
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
