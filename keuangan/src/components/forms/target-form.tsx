"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Save } from "lucide-react";
import { targetSchema, type TargetValues } from "@/lib/schemas";
import { saveTargets } from "@/app/actions/profile";
import type { Profile } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

/** Form target dana darurat (3–6× pemasukan bulanan) dan pengali tabungan */
export function TargetForm({ profile }: { profile: Profile | null }) {
  const router = useRouter();
  const [state, setState] = React.useState<{ error?: string; message?: string }>({});

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<TargetValues>({
    resolver: zodResolver(targetSchema),
    defaultValues: {
      emergency_target_months: profile?.emergency_target_months ?? 6,
      savings_target_multiplier: profile?.savings_target_multiplier ?? 24,
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setState({});
    const res = await saveTargets(values);
    if (!res.success) {
      setState({ error: res.error });
      return;
    }
    setState({ message: res.message });
    router.refresh();
  });

  const errList = Object.values(errors);

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {state.error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </div>
      )}
      {state.message && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {state.message}
        </div>
      )}
      {errList.length > 0 && !state.error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {errList[0]?.message?.toString()}
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="emergency_target_months">Target dana darurat</Label>
        <Controller
          control={control}
          name="emergency_target_months"
          render={({ field }) => (
            <Select
              id="emergency_target_months"
              value={String(field.value)}
              onChange={(e) => field.onChange(Number(e.target.value))}
              onBlur={field.onBlur}
            >
              {[3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n}× pemasukan bulanan
                </option>
              ))}
            </Select>
          )}
        />
        <p className="text-xs text-slate-500">
          Target dana darurat = pemasukan bulanan × jumlah bulan di atas (default 6×).
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="savings_target_multiplier">Target tabungan</Label>
        <Controller
          control={control}
          name="savings_target_multiplier"
          render={({ field }) => (
            <Input
              id="savings_target_multiplier"
              type="number"
              min={1}
              step={1}
              value={field.value}
              onChange={(e) => field.onChange(Number(e.target.value))}
              onBlur={field.onBlur}
            />
          )}
        />
        <p className="text-xs text-slate-500">
          Pengali terhadap pemasukan bulanan. Default 24× (setara 2 tahun pemasukan).
        </p>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="animate-spin" /> : <Save />}
          Simpan target
        </Button>
      </div>
    </form>
  );
}
