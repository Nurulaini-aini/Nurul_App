import type { Metadata } from "next";
import { TransactionList } from "@/components/transactions/transaction-list";

export const metadata: Metadata = { title: "Pengeluaran" };

export default async function PengeluaranPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pengeluaran</h1>
        <p className="text-sm text-slate-500">
          Catat pengeluaran dalam Rupiah — nominal, sumber dana, tanggal &amp; jam, kategori, dan
          catatan.
        </p>
      </div>
      <TransactionList type="expense" searchParams={sp} />
    </div>
  );
}
