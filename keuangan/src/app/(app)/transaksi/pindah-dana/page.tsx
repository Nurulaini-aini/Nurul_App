import type { Metadata } from "next";
import { ArrowLeftRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getAccounts, getTransfers } from "@/lib/queries";
import { AddTransactionButton } from "@/components/transactions/add-transaction-button";
import { TransactionTable } from "@/components/transactions/transaction-table";
import type { Category } from "@/lib/types";

export const metadata: Metadata = { title: "Pindah Dana" };

/**
 * Halaman pindah dana antar sumber. Tidak dihitung sebagai pemasukan
 * atau pengeluaran sehingga grafik arus kas tetap bersih.
 */
export default async function PindahDanaPage() {
  const supabase = await createClient();
  const [accounts, transfers] = await Promise.all([
    getAccounts(supabase),
    getTransfers(supabase, 20),
  ]);
  const categories: Category[] = [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
            <ArrowLeftRight className="size-6 text-primary" /> Pindah Dana
          </h1>
          <p className="text-sm text-slate-500">
            Pindahkan uang antar sumber dana (mis. ke rekening dana darurat). Transaksi ini tidak
            tercatat sebagai pemasukan maupun pengeluaran.
          </p>
        </div>
        <AddTransactionButton type="transfer" accounts={accounts} categories={categories} />
      </div>

      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        20 pindah dana terakhir
      </p>

      <TransactionTable type="transfer" rows={transfers} accounts={accounts} categories={categories} />
    </div>
  );
}
