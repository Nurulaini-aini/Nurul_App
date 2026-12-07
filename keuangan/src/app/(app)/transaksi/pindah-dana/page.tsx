import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getAccounts, getTransfers } from "@/lib/queries";
import { AddTransactionButton } from "@/components/transactions/add-transaction-button";
import { TransactionTable } from "@/components/transactions/transaction-table";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Pindah Dana" };

/**
 * Halaman pindah dana antar sumber. Tidak dihitung sebagai pemasukan
 * atau pengeluaran sehingga grafik arus kas tetap bersih.
 */
export default async function PindahDanaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const [accounts, transfers] = await Promise.all([
    getAccounts(supabase),
    getTransfers(supabase, 20),
  ]);
  const categories: Category[] = [];

  const tabBase = "flex-1 rounded-full px-3 py-2 text-center text-xs font-medium";

  return (
    <div className="space-y-4">
      <div className="flex gap-2 rounded-2xl bg-white p-1 shadow-sm">
        <Link href="/transaksi/pengeluaran" className={cn(tabBase, "text-slate-600 hover:bg-pink-50")}>
          Pengeluaran
        </Link>
        <Link href="/transaksi/pemasukan" className={cn(tabBase, "text-slate-600 hover:bg-pink-50")}>
          Pemasukan
        </Link>
        <Link href="/transaksi/pindah-dana" className={cn(tabBase, "bg-pink-500 text-white")}>
          Pindah Dana
        </Link>
      </div>

      <div className="-mx-4 md:-mx-6 lg:-mx-8">
        <div className="bg-gradient-to-b from-pink-300 to-pink-200 px-4 pb-8 pt-4 md:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="flex items-center gap-2 text-xl font-bold text-pink-text md:text-2xl">
                <ArrowLeftRight className="size-6" /> Pindah Dana
              </h1>
              <p className="mt-1 text-sm text-pink-text/80">
                Pindahkan uang antar sumber dana. Tidak tercatat sebagai pemasukan/pengeluaran.
              </p>
            </div>
            <AddTransactionButton
              type="transfer"
              accounts={accounts}
              categories={categories}
              defaultOpen={sp.new === "1"}
            />
          </div>
        </div>
      </div>

      <div className="-mt-4 rounded-2xl bg-white p-4 shadow-sm">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
          20 pindah dana terakhir
        </p>
        <div className="overflow-x-auto">
          <TransactionTable type="transfer" rows={transfers} accounts={accounts} categories={categories} />
        </div>
      </div>
    </div>
  );
}
