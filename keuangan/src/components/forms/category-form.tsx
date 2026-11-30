"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { categorySchema, type CategoryValues } from "@/lib/schemas";
import { CATEGORY_TYPE_LABELS } from "@/lib/labels";
import { saveCategory } from "@/app/actions/categories";
import type { Category, CategoryType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

interface CategoryFormProps {
  defaultType?: CategoryType;
  editing?: Category | null;
  onDone: () => void;
}

/** Form tambah/edit kategori pengeluaran atau pemasukan */
export function CategoryForm({ defaultType = "expense", editing = null, onDone }: CategoryFormProps) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      type: editing?.type ?? defaultType,
      name: editing?.name ?? "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const res = await saveCategory(editing?.id ?? null, values);
    if (!res.success) {
      setServerError(res.error ?? "Gagal menyimpan kategori.");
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
        <Label htmlFor="cat_type">Jenis</Label>
        <Controller
          control={control}
          name="type"
          render={({ field }) => (
            <Select
              id="cat_type"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              disabled={!!editing}
            >
              {(Object.keys(CATEGORY_TYPE_LABELS) as CategoryType[]).map((t) => (
                <option key={t} value={t}>
                  {CATEGORY_TYPE_LABELS[t]}
                </option>
              ))}
            </Select>
          )}
        />
        {editing && <p className="text-xs text-slate-500">Jenis kategori tidak dapat diubah.</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="cat_name">Nama kategori</Label>
        <Controller
          control={control}
          name="name"
          render={({ field }) => <Input id="cat_name" placeholder="mis. Kebutuhan Pribadi" {...field} />}
        />
      </div>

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
