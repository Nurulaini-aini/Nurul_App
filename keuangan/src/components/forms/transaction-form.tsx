"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { transactionSchema, type TransactionValues } from "@/lib/schemas";
import { saveTransaction } from "@/app/actions/transactions";
import { nowWibInput, toWibInput } from "@/lib/format";
import type { Account, Category, TransactionView } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { MoneyInput } from "@/components/ui/money-input";
import { DateTimeInput } from "@/components/ui/datetime-input";

interface TransactionFormProps {
  type: "expense" | "income";
  accounts: Account[];
  categories: Category[];
  /** Isi saat mode edit, kosong saat tambah baru */
  editing?: TransactionView | null;
  onDone: () => void;
}

/**
 * Form tambah/edit pengeluaran atau pemasukan.
 * Validasi Zod berjalan di client dan diulang di Server Action.
 */
export function TransactionForm({
  type,
  accounts,
  categories,
  editing = null,
  onDone,
}: TransactionFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const visibleAccounts = React.useMemo(
    () => accounts.filter((a) => a.is_active || a.id === editing?.account_id),
    [accounts, editing?.account_id]
  );
  const visibleCategories = React.useMemo(
    () => categories.filter((c) => c.type === type),
    [categories, type]
  );

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TransactionValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      amount: editing?.amount ?? 0,
      account_id: editing?.account_id ?? visibleAccounts[0]?.id ?? "",
      occurred_at: editing ? toWibInput(editing.occurred_at) : nowWibInput(),
      category_id: editing?.category_id ?? visibleCategories[0]?.id ?? "",
      note: editing?.note ?? "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const res = await saveTransaction(type, editing?.id ?? null, values);
    if (!res.success) {
      setServerError(res.error ?? "Gagal menyimpan transaksi.");
      return;
    }
    router.refresh();
    onDone();
  });

  const errList = Object.values(errors);

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {(serverError || errList.length > 0) && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {serverError ?? errList[0]?.message?.toString()}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="amount">Nominal</Label>
        <Controller
          control={control}
          name="amount"
          render={({ field }) => (
            <MoneyInput
              id="amount"
              value={field.value ?? 0}
              onChange={field.onChange}
              onBlur={field.onBlur}
              placeholder="0"
            />
          )}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="account_id">{type === "income" ? "Masuk ke" : "Sumber dana"}</Label>
          <Controller
            control={control}
            name="account_id"
            render={({ field }) => (
              <Select id="account_id" value={field.value} onChange={field.onChange} onBlur={field.onBlur}>
                <option value="" disabled>
                  Pilih sumber dana
                </option>
                {visibleAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                    {a.is_active ? "" : " (nonaktif)"}
                  </option>
                ))}
              </Select>
            )}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="category_id">Kategori</Label>
          <Controller
            control={control}
            name="category_id"
            render={({ field }) => (
              <Select id="category_id" value={field.value} onChange={field.onChange} onBlur={field.onBlur}>
                <option value="" disabled>
                  Pilih kategori
                </option>
                {visibleCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            )}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="occurred_at">Tanggal dan jam</Label>
        <Controller
          control={control}
          name="occurred_at"
          render={({ field }) => (
            <DateTimeInput
              id="occurred_at"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
        <p className="text-xs text-slate-500">Format tampilan: dd-MM-yyyy HH:mm (WIB)</p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="note">Catatan (opsional)</Label>
        <Controller
          control={control}
          name="note"
          render={({ field }) => (
            <Textarea
              id="note"
              rows={2}
              maxLength={255}
              placeholder="Maksimal 255 karakter"
              value={field.value ?? ""}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onDone} disabled={isSubmitting}>
          Batal
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          {editing ? "Simpan perubahan" : "Simpan"}
        </Button>
      </div>
    </form>
  );
}
