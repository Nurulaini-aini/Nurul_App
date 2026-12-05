import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import {
  getAccounts,
  getCategories,
  getTransactionsPage,
  PAGE_SIZE,
} from "@/lib/queries";
import { buildFilterQuery, parseFilters, type TransactionFilters } from "@/lib/filters";
import type { Option } from "@/lib/types";
import { AddTransactionButton } from "@/components/transactions/add-transaction-button";
import { TransactionFiltersBar } from "@/components/transactions/transaction-filters";
import { TransactionTable } from "@/components/transactions/transaction-table";
import { Pagination } from "@/components/transactions/pagination";
import { ExportButtons } from "@/components/export/export-buttons";
import { cn } from "@/lib/utils";

interface TransactionListProps {
  type: "expense" | "income";
  searchParams: Record<string, string | string[] | undefined>;
}

/**
 * Isi halaman /transaksi/pengeluaran dan /transaksi/pemasukan:
 * filter aktif di query string, daftar berpaginasi 20 baris, aksi edit/hapus,
 * tombol tambah (pintasan ?new=1), dan ekspor CSV/PDF mengikuti filter.
 */
export async function TransactionList({ type, searchParams }: TransactionListProps) {
  const supabase = await createClient();
  const filters = parseFilters(searchParams);

  const [page, categories, accounts] = await Promise.all([
    getTransactionsPage(supabase, type, filters),
    getCategories(supabase, type),
    getAccounts(supabase),
  ]);

  // Nomor halaman efektif (bisa diturunkan bila URL meminta halaman kosong)
  const activeFilters: TransactionFilters = { ...filters, page: page.page };

  const categoryOptions: Option[] = categories.map((c) => ({ value: c.id, label: c.name }));
  const accountOptions: Option[] = accounts.map((a) => ({ value: a.id, label: a.name }));

  // Query string filter aktif untuk tautan ekspor
  const activeQuery = buildFilterQuery(activeFilters);

  const tabBase = "flex-1 rounded-full px-3 py-2 text-center text-xs font-medium";
  return (
    <div className="space-y-4">
      {/* Tabs: visible on mobile primarily, also fine on desktop */}
      <div className="flex gap-2 rounded-2xl bg-white p-1 shadow-sm">
        <Link
          href="/transaksi/pengeluaran"
          className={cn(tabBase, type === "expense" ? "bg-pink-500 text-white" : "text-slate-600 hover:bg-pink-50")}
        >
          Pengeluaran
        </Link>
        <Link
          href="/transaksi/pemasukan"
          className={cn(tabBase, type === "income" ? "bg-pink-500 text-white" : "text-slate-600 hover:bg-pink-50")}
        >
          Pemasukan
        </Link>
        <Link
          href="/transaksi/pindah-dana"
          className={cn(tabBase, "text-slate-600 hover:bg-pink-50")}
        >
          Pindah Dana
        </Link>
      </div>

      <TransactionFiltersBar
        basePath={type === "expense" ? "/transaksi/pengeluaran" : "/transaksi/pemasukan"}
        filters={filters}
        categoryOptions={categoryOptions}
        accountOptions={accountOptions}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-600">
          Menampilkan{" "}
          <span className="font-semibold">
            {page.rows.length > 0 ? (page.page - 1) * PAGE_SIZE + 1 : 0}–
            {(page.page - 1) * PAGE_SIZE + page.rows.length}
          </span>{" "}
          dari <span className="font-semibold">{page.count.toLocaleString("id-ID")}</span> transaksi
          {type === "expense" ? " pengeluaran" : " pemasukan"}.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <ExportButtons query={activeQuery} />
          <div className="md:hidden">
            <AddTransactionButton
              type={type}
              accounts={accounts}
              categories={categories}
              defaultOpen={searchParams.new === "1"}
            />
          </div>
        </div>
      </div>

      <TransactionTable
        type={type}
        rows={page.rows}
        accounts={accounts}
        categories={categories}
      />

      <Pagination
        basePath={type === "expense" ? "/transaksi/pengeluaran" : "/transaksi/pemasukan"}
        filters={activeFilters}
        count={page.count}
      />
    </div>
  );
}
