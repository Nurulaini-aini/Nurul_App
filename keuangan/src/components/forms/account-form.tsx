"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { accountSchema, type AccountValues } from "@/lib/schemas";
import { ACCOUNT_PURPOSE_LABELS, ACCOUNT_TYPE_LABELS } from "@/lib/labels";
import { saveAccount } from "@/app/actions/accounts";
import type { Account, AccountPurpose, AccountType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { MoneyInput } from "@/components/ui/money-input";

/** Subset data akun yang dipakai form (Account & AccountBalance sama-sama cocok) */
type AccountLike = Pick<
  Account,
  "id" | "name" | "type" | "purpose" | "opening_balance" | "is_active"
>;

interface AccountFormProps {
  editing?: AccountLike | null;
  onDone: () => void;
}

/** Form tambah/edit sumber dana (dompet, e-wallet, bank, lainnya) */
export function AccountForm({ editing = null, onDone }: AccountFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AccountValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: editing?.name ?? "",
      type: editing?.type ?? "bank",
      purpose: editing?.purpose ?? "general",
      opening_balance: editing?.opening_balance ?? 0,
      is_active: editing?.is_active ?? true,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const res = await saveAccount(editing?.id ?? null, values);
    if (!res.success) {
      setServerError(res.error ?? "Gagal menyimpan sumber dana.");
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
        <Label htmlFor="name">Nama</Label>
        <Controller
          control={control}
          name="name"
          render={({ field }) => (
            <Input id="name" placeholder="mis. BCA, GoPay, Dompet" {...field} />
          )}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="type">Tipe</Label>
          <Controller
            control={control}
            name="type"
            render={({ field }) => (
              <Select id="type" value={field.value} onChange={field.onChange} onBlur={field.onBlur}>
                {(Object.keys(ACCOUNT_TYPE_LABELS) as AccountType[]).map((t) => (
                  <option key={t} value={t}>
                    {ACCOUNT_TYPE_LABELS[t]}
                  </option>
                ))}
              </Select>
            )}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="purpose">Tujuan</Label>
          <Controller
            control={control}
            name="purpose"
            render={({ field }) => (
              <Select id="purpose" value={field.value} onChange={field.onChange} onBlur={field.onBlur}>
                {(Object.keys(ACCOUNT_PURPOSE_LABELS) as AccountPurpose[]).map((p) => (
                  <option key={p} value={p}>
                    {ACCOUNT_PURPOSE_LABELS[p]}
                  </option>
                ))}
              </Select>
            )}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="opening_balance">Saldo awal</Label>
        <Controller
          control={control}
          name="opening_balance"
          render={({ field }) => (
            <MoneyInput
              id="opening_balance"
              value={field.value ?? 0}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          )}
        />
        <p className="text-xs text-slate-500">
          Saldo saat ini dihitung otomatis: saldo awal + pemasukan − pengeluaran ± pindah dana.
        </p>
      </div>

      <Controller
        control={control}
        name="is_active"
        render={({ field }) => (
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={field.value}
              onChange={field.onChange}
              className="size-4 rounded border-slate-300 accent-[hsl(var(--primary))]"
            />
            Sumber dana aktif (tampil di form transaksi)
          </label>
        )}
      />

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" onClick={onDone} disabled={isSubmitting}>
          Batal
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" />}
          {editing ? "Simpan perubahan" : "Tambah"}
        </Button>
      </div>
    </form>
  );
}
