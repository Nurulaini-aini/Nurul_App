import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getCategories } from "@/lib/queries";
import { CategoryList } from "@/components/settings/category-list";

export const metadata: Metadata = { title: "Kategori" };

/** Halaman kelola kategori pengeluaran dan pemasukan */
export default async function KategoriPage() {
  const supabase = await createClient();
  const categories = await getCategories(supabase);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Kategori</h1>
        <p className="text-sm text-slate-500">
          Tambah, ganti nama, atau hapus kategori pengeluaran dan pemasukan Anda.
        </p>
      </div>
      <CategoryList categories={categories} />
    </div>
  );
}
