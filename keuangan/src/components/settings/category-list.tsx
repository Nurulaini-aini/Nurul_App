"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Pencil, PlusCircle, Trash2 } from "lucide-react";
import { deleteCategory } from "@/app/actions/categories";
import { CATEGORY_TYPE_LABELS } from "@/lib/labels";
import type { Category, CategoryType } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { CategoryForm } from "@/components/forms/category-form";
import { cn } from "@/lib/utils";

interface CategoryListProps {
  categories: Category[];
  defaultType?: CategoryType;
}

/** Daftar kategori dengan penggantian nama, tambah, dan hapus (galat FK ramah) */
export function CategoryList({ categories, defaultType = "expense" }: CategoryListProps) {
  const router = useRouter();
  const [tab, setTab] = React.useState<CategoryType>(defaultType);
  const [adding, setAdding] = React.useState(false);
  const [editing, setEditing] = React.useState<Category | null>(null);
  const [deleting, setDeleting] = React.useState<Category | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const visible = categories.filter((c) => c.type === tab);

  const handleDelete = async () => {
    if (!deleting) return;
    setError(null);
    const res = await deleteCategory(deleting.id);
    if (!res.success) {
      setError(res.error ?? "Gagal menghapus kategori.");
      setDeleting(null);
      return;
    }
    setDeleting(null);
    router.refresh();
  };

  return (
    <div className="space-y-4">
      {/* Tab jenis kategori */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-md border border-slate-200 bg-white p-1 shadow-sm">
          {(["expense", "income"] as CategoryType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                "rounded px-4 py-1.5 text-sm font-medium transition-colors",
                tab === t ? "bg-primary text-primary-foreground" : "text-slate-600 hover:bg-slate-50"
              )}
            >
              {CATEGORY_TYPE_LABELS[t]}
            </button>
          ))}
        </div>
        <Button className="ml-auto" onClick={() => setAdding(true)}>
          <PlusCircle className="size-4" /> Tambah kategori
        </Button>
      </div>

      {error && (
        <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {error}
        </div>
      )}

      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        {visible.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">Belum ada kategori.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {visible.map((c) => (
              <li
                key={c.id}
                className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 py-1 pl-3 pr-1"
              >
                <span className="text-sm font-medium text-slate-800">{c.name}</span>
                {c.is_default && (
                  <Badge variant="outline" className="text-[10px] text-slate-400">
                    bawaan
                  </Badge>
                )}
                <button
                  type="button"
                  aria-label={`Edit ${c.name}`}
                  onClick={() => setEditing(c)}
                  className="rounded p-1 text-slate-400 hover:bg-white hover:text-primary"
                >
                  <Pencil className="size-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Hapus ${c.name}`}
                  onClick={() => setDeleting(c)}
                  className="rounded p-1 text-slate-400 hover:bg-white hover:text-red-600"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <p className="text-xs text-slate-500">
        Kategori bawaan tercipta otomatis saat pendaftaran. Kategori yang masih dipakai transaksi
        tidak bisa dihapus.
      </p>

      <Dialog open={adding || !!editing} onOpenChange={(o) => !o && (setAdding(false), setEditing(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Kategori" : "Tambah Kategori"}</DialogTitle>
          </DialogHeader>
          <CategoryForm
            key={editing?.id ?? `new-${tab}`}
            defaultType={tab}
            editing={editing}
            onDone={() => {
              setAdding(false);
              setEditing(null);
            }}
          />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title="Hapus kategori ini?"
        message={`Kategori "${deleting?.name}" akan dihapus. Jika masih dipakai transaksi, penghapusan akan ditolak.`}
        onConfirm={handleDelete}
      />
    </div>
  );
}
