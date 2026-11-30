"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Trash2 } from "lucide-react";
import { deleteTransaction } from "@/app/actions/transactions";
import { formatDate, formatDateTime, formatRupiah, formatTime } from "@/lib/format";
import type { Account, Category, TransactionView } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { TransactionForm } from "@/components/forms/transaction-form";
import { TransferForm } from "@/components/forms/transfer-form";

interface TransactionTableProps {
  type: "expense" | "income" | "transfer";
  rows: TransactionView[];
  accounts: Account[];
  categories: Category[];
}

/**
 * Tabel daftar transaksi: baris memuat tanggal (dd-MM-yyyy HH:mm), kategori,
 * sumber dana, catatan, nominal, serta aksi edit dan hapus (dengan konfirmasi).
 * Kolom "Dicatat" menampilkan created_at yang tidak bisa diedit.
 */
export function TransactionTable({ type, rows, accounts, categories }: TransactionTableProps) {
  const router = useRouter();
  const [editing, setEditing] = React.useState<TransactionView | null>(null);
  const [deleting, setDeleting] = React.useState<TransactionView | null>(null);
  const [busy, setBusy] = React.useState(false);

  const handleDelete = async () => {
    if (!deleting) return;
    setBusy(true);
    await deleteTransaction(deleting.id);
    setBusy(false);
    setDeleting(null);
    router.refresh();
  };

  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
        Belum ada transaksi pada filter ini.
      </div>
    );
  }

  return (
    <>
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tanggal &amp; Jam</TableHead>
              {type !== "transfer" && <TableHead>Kategori</TableHead>}
              <TableHead>{type === "income" ? "Masuk ke" : "Sumber Dana"}</TableHead>
              {type === "transfer" && <TableHead>Tujuan</TableHead>}
              <TableHead>Catatan</TableHead>
              <TableHead className="text-right">Nominal</TableHead>
              <TableHead className="w-24 text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="whitespace-nowrap tabular-nums">
                  <span>{formatDate(row.occurred_at)}</span>{" "}
                  <span className="text-slate-500">{formatTime(row.occurred_at)}</span>
                </TableCell>
                {type !== "transfer" && (
                  <TableCell>
                    {row.category_name ? (
                      <Badge variant="secondary">{row.category_name}</Badge>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </TableCell>
                )}
                <TableCell className="whitespace-nowrap">{row.account_name}</TableCell>
                {type === "transfer" && (
                  <TableCell className="whitespace-nowrap">{row.to_account_name ?? "—"}</TableCell>
                )}
                <TableCell className="max-w-[220px] truncate text-slate-600">
                  {row.note || "—"}
                </TableCell>
                <TableCell
                  className={`whitespace-nowrap text-right font-semibold tabular-nums ${
                    type === "income" ? "text-emerald-600" : "text-slate-900"
                  }`}
                >
                  {type === "income" ? "+" : ""}
                  {formatRupiah(row.amount)}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Edit"
                      onClick={() => setEditing(row)}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Hapus"
                      className="text-red-500 hover:text-red-700"
                      onClick={() => setDeleting(row)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Dialog edit */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Edit {type === "transfer" ? "Pindah Dana" : type === "income" ? "Pemasukan" : "Pengeluaran"}
            </DialogTitle>
          </DialogHeader>
          {editing &&
            (type === "transfer" ? (
              <TransferForm accounts={accounts} editing={editing} onDone={() => setEditing(null)} />
            ) : (
              <TransactionForm
                type={type}
                accounts={accounts}
                categories={categories}
                editing={editing}
                onDone={() => setEditing(null)}
              />
            ))}
        </DialogContent>
      </Dialog>

      {/* Dialog hapus */}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Hapus transaksi ini?"
        message={`${formatDateTime(deleting?.occurred_at ?? new Date())} — ${formatRupiah(
          deleting?.amount ?? 0
        )}. Tindakan ini tidak bisa dibatalkan.`}
        onConfirm={handleDelete}
      />
      {busy && (
        <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-md bg-slate-900 px-3 py-2 text-xs text-white shadow-lg">
          <Loader2 className="size-3 animate-spin" /> Menghapus...
        </div>
      )}
    </>
  );
}
