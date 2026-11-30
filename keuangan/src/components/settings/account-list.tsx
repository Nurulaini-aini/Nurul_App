"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Pencil, PlusCircle, Power, Trash2 } from "lucide-react";
import { deleteAccount, setAccountActive } from "@/app/actions/accounts";
import { ACCOUNT_PURPOSE_LABELS, ACCOUNT_TYPE_LABELS } from "@/lib/labels";
import { formatRupiah } from "@/lib/format";
import type { AccountBalance } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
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
import { ConfirmDialog } from "@/components/confirm-dialog";
import { AccountForm } from "@/components/forms/account-form";

const PURPOSE_VARIANT: Record<string, "info" | "success" | "warning" | "secondary"> = {
  emergency: "info",
  savings: "success",
  investment: "warning",
  general: "secondary",
};

/** Daftar sumber dana: saldo, tujuan, aksi edit/nonaktif/hapus */
export function AccountList({ rows }: { rows: AccountBalance[] }) {
  const router = useRouter();
  const [editing, setEditing] = React.useState<AccountBalance | null>(null);
  const [deleting, setDeleting] = React.useState<AccountBalance | null>(null);
  const [adding, setAdding] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const toggleActive = async (row: AccountBalance) => {
    setError(null);
    const res = await setAccountActive(row.id, !row.is_active);
    if (!res.success) setError(res.error ?? "Gagal mengubah status.");
    router.refresh();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setError(null);
    const res = await deleteAccount(deleting.id);
    if (!res.success) {
      // Galat FK (sudah dipakai transaksi) tampil ramah di sini
      setError(res.error ?? "Gagal menghapus sumber dana.");
      setDeleting(null);
      return;
    }
    setDeleting(null);
    router.refresh();
  };

  return (
    <div className="space-y-3">
      {error && (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {error}
        </div>
      )}

      <div className="flex justify-end">
        <Button onClick={() => setAdding(true)}>
          <PlusCircle className="size-4" /> Tambah sumber dana
        </Button>
      </div>

      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Tipe</TableHead>
              <TableHead>Tujuan</TableHead>
              <TableHead className="text-right">Saldo Awal</TableHead>
              <TableHead className="text-right">Saldo Saat Ini</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-32 text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-slate-500">
                  Belum ada sumber dana.
                </TableCell>
              </TableRow>
            )}
            {rows.map((row) => (
              <TableRow key={row.id} className={row.is_active ? "" : "opacity-60"}>
                <TableCell className="font-medium">{row.name}</TableCell>
                <TableCell>{ACCOUNT_TYPE_LABELS[row.type]}</TableCell>
                <TableCell>
                  <Badge variant={PURPOSE_VARIANT[row.purpose] ?? "secondary"}>
                    {ACCOUNT_PURPOSE_LABELS[row.purpose]}
                  </Badge>
                </TableCell>
                <TableCell className="text-right tabular-nums text-slate-600">
                  {formatRupiah(row.opening_balance)}
                </TableCell>
                <TableCell className="text-right font-semibold tabular-nums">
                  {formatRupiah(row.balance)}
                </TableCell>
                <TableCell>
                  {row.is_active ? (
                    <Badge variant="success">Aktif</Badge>
                  ) : (
                    <Badge variant="outline" className="text-slate-500">
                      Nonaktif
                    </Badge>
                  )}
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
                      aria-label={row.is_active ? "Nonaktifkan" : "Aktifkan"}
                      onClick={() => toggleActive(row)}
                      title={row.is_active ? "Nonaktifkan" : "Aktifkan"}
                    >
                      <Power className="size-4" />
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

      <p className="text-xs text-slate-500">
        Sumber dana yang sudah memiliki transaksi tidak bisa dihapus — gunakan Nonaktifkan.
        Saldo dihitung otomatis oleh view <code className="font-mono">v_account_balances</code>.
      </p>

      {/* Dialog tambah/edit */}
      <Dialog open={adding || !!editing} onOpenChange={(o) => !o && (setAdding(false), setEditing(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Sumber Dana" : "Tambah Sumber Dana"}</DialogTitle>
          </DialogHeader>
          <AccountForm
            key={editing?.id ?? "new"}
            editing={editing}
            onDone={() => {
              setAdding(false);
              setEditing(null);
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Konfirmasi hapus */}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Hapus sumber dana ini?"
        message={`"${deleting?.name}" akan dihapus permanen. Jika sumber dana masih memiliki transaksi, penghapusan ditolak dan Anda disarankan menonaktifkannya.`}
        onConfirm={handleDelete}
      />
    </div>
  );
}
