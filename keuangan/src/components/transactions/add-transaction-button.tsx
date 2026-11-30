"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import type { Account, Category } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TransactionForm } from "@/components/forms/transaction-form";
import { TransferForm } from "@/components/forms/transfer-form";

interface AddTransactionButtonProps {
  type: "expense" | "income" | "transfer";
  accounts: Account[];
  categories: Category[];
  /** Buka dialog otomatis (tombol pintasan dari Ringkasan dengan ?new=1) */
  defaultOpen?: boolean;
}

/**
 * Tombol "Tambah ..." yang membuka form dalam dialog.
 * Query ?new=1 membuka dialog secara otomatis saat halaman dimuat.
 */
export function AddTransactionButton({
  type,
  accounts,
  categories,
  defaultOpen = false,
}: AddTransactionButtonProps) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const openedOnce = React.useRef(false);

  React.useEffect(() => {
    if (defaultOpen && !openedOnce.current) {
      openedOnce.current = true;
      setOpen(true);
    }
  }, [defaultOpen]);

  const close = () => {
    setOpen(false);
    // Buang ?new=1 dari URL agar dialog tak terbuka lagi saat kembali
    if (typeof window !== "undefined" && window.location.search.includes("new=1")) {
      const url = new URL(window.location.href);
      url.searchParams.delete("new");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
    }
  };

  const label =
    type === "transfer" ? "Pindah Dana" : type === "income" ? "Pemasukan" : "Pengeluaran";

  return (
    <>
      <Button
        onClick={() => {
          setOpen(true);
          router.prefetch?.(`/transaksi/${type === "expense" ? "pengeluaran" : type === "income" ? "pemasukan" : "pindah-dana"}`);
        }}
      >
        <Plus className="size-4" /> Tambah {label.toLowerCase()}
      </Button>

      <Dialog open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah {label}</DialogTitle>
          </DialogHeader>
          {type === "transfer" ? (
            <TransferForm accounts={accounts} onDone={close} />
          ) : (
            <TransactionForm type={type} accounts={accounts} categories={categories} onDone={close} />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
