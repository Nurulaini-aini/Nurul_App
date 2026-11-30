"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ArrowLeftRight } from "lucide-react";
import { transferSchema, type TransferValues } from "@/lib/schemas";
import { saveTransaction } from "@/app/actions/transactions";
import { nowWibInput, toWibInput } from "@/lib/format";
import type { Account, TransactionView } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { MoneyInput } from "@/components/ui/money-input";
import { DateTimeInput } from "@/components/ui/datetime-input";

interface TransferFormProps {
  accounts: Account[];
  editing?: TransactionView | null;
  onDone: () => void;
}

/** Form pindah dana antar sumber (bukan pemasukan/pengeluaran) */
export function TransferForm({ accounts, editing = null, onDone }: TransferFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const visibleAccounts = React.useMemo(
    () =>
      accounts.filter(
        (a) => a.is_active || a.id === editing?.account_id || a.id === editing?.to_account_id
      ),
    [accounts, editing?.account_id, editing?.to_account_id]
  );

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<TransferValues>({
    resolver: zodResolver(transferSchema),
    defaultValues: {
      amount: editing?.amount ?? 0,
      account_id: editing?.account_id ?? visibleAccounts[0]?.id ?? "",
      to_account_id: editing?.to_account_id ?? "",
      occurred_at: editing ? toWibInput(editing.occurred_at) : nowWibInput(),
      note: editing?.note ?? "",
    },
  });

  const fromId = watch("account_id");

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const res = await saveTransaction("transfer", editing?.id ?? null, values);
    if (!res.success) {
      setServerError(res.error ?? "Gagal menyimpan pindah dana.");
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
            />
          )}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="account_id">Dari sumber dana</Label>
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
                  </option>
                ))}
              </Select>
            )}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="to_account_id">Ke sumber dana</Label>
          <Controller
            control={control}
            name="to_account_id"
            render={({ field }) => (
              <Select
                id="to_account_id"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
              >
                <option value="" disabled>
                  Pilih tujuan
                </option>
                {visibleAccounts
                  .filter((a) => a.id !== fromId)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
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
              placeholder="Contoh: Setor dana darurat"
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
          {isSubmitting ? <Loader2 className="animate-spin" /> : <ArrowLeftRight />}
          {editing ? "Simpan perubahan" : "Pindahkan dana"}
        </Button>
      </div>
    </form>
  );
}
