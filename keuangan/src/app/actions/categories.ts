"use server";

import { createClient } from "@/lib/supabase/server";
import { categorySchema } from "@/lib/schemas";
import { revalidateApp } from "./revalidate";
import type { ActionState } from "@/lib/types";

function pgError(error: { code?: string; message?: string }): string {
  const code = error.code;
  if (code === "23505") return "Kategori dengan nama tersebut sudah ada.";
  if (code === "23503")
    return "Kategori masih dipakai transaksi dan tidak bisa dihapus. Ganti nama atau buat kategori baru.";
  if (code === "23514") return error.message ?? "Data tidak memenuhi aturan yang berlaku.";
  return error.message ?? "Terjadi kesalahan di server. Silakan coba lagi.";
}

async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Sesi Anda telah berakhir. Silakan masuk kembali.");
  return { supabase, userId: user.id };
}

/** Simpan kategori (buat bila id = null, perbarui bila id terisi) */
export async function saveCategory(id: string | null, values: unknown): Promise<ActionState> {
  try {
    const { supabase, userId } = await requireUser();
    const parsed = categorySchema.safeParse(values);
    if (!parsed.success) {
      return { error: parsed.error.errors[0]?.message ?? "Input tidak valid." };
    }

    const payload = { ...parsed.data, user_id: userId };

    const { error } = id
      ? await supabase.from("categories").update(payload).eq("id", id)
      : await supabase.from("categories").insert(payload);
    if (error) return { error: pgError(error) };

    revalidateApp();
    return { success: true, message: id ? "Kategori diperbarui." : "Kategori ditambahkan." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Terjadi kesalahan di server." };
  }
}

/** Hapus kategori (galat FK ditangkap menjadi pesan ramah) */
export async function deleteCategory(id: string): Promise<ActionState> {
  try {
    const { supabase, userId } = await requireUser();
    const { error } = await supabase
      .from("categories")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) return { error: pgError(error) };

    revalidateApp();
    return { success: true, message: "Kategori dihapus." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Terjadi kesalahan di server." };
  }
}
