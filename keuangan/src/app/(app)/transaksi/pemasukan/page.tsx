import type { Metadata } from "next";
import { TransactionList } from "@/components/transactions/transaction-list";

export const metadata: Metadata = { title: "Pemasukan" };

export default async function PemasukanPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pemasukan</h1>
        <p className="text-sm text-slate-500">
          Catat pemasukan yang menambah saldo sumber dana Anda.
        </p>
      </div>
      <TransactionList type="income" searchParams={sp} />
    </div>
  );
}
