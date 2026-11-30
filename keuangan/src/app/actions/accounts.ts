"use server";

import { createClient } from "@/lib/supabase/server";
import { accountSchema } from "@/lib/schemas";
import { revalidateApp } from "./revalidate";
import type { ActionState } from "@/lib/types";

function pgError(error: { code?: string; message?: string }): string {
  const code = error.code;
  if (code === "23505") return "Nama sumber dana tersebut sudah digunakan.";
  if (code === "23503")
    return "Sumber dana masih memiliki transaksi dan tidak bisa dihapus. Gunakan Nonaktifkan sebagai gantinya.";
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

/** Simpan sumber dana (buat bila id = null, perbarui bila id terisi) */
export async function saveAccount(id: string | null, values: unknown): Promise<ActionState> {
  try {
    const { supabase, userId } = await requireUser();
    const parsed = accountSchema.safeParse(values);
    if (!parsed.success) {
      return { error: parsed.error.errors[0]?.message ?? "Input tidak valid." };
    }

    const payload = { ...parsed.data, user_id: userId };

    const { error } = id
      ? await supabase.from("accounts").update(payload).eq("id", id)
      : await supabase.from("accounts").insert(payload);
    if (error) return { error: pgError(error) };

    revalidateApp();
    return { success: true, message: id ? "Sumber dana diperbarui." : "Sumber dana ditambahkan." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Terjadi kesalahan di server." };
  }
}

/** Nonaktifkan/aktifkan kembali sumber dana (tidak pernah dihapus dari sini) */
export async function setAccountActive(id: string, active: boolean): Promise<ActionState> {
  try {
    const { supabase, userId } = await requireUser();
    const { error } = await supabase
      .from("accounts")
      .update({ is_active: active })
      .eq("id", id)
      .eq("user_id", userId);
    if (error) return { error: pgError(error) };

    revalidateApp();
    return { success: true, message: active ? "Sumber dana diaktifkan." : "Sumber dana dinonaktifkan." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Terjadi kesalahan di server." };
  }
}

/** Hapus sumber dana (galat FK ditangkap menjadi pesan ramah) */
export async function deleteAccount(id: string): Promise<ActionState> {
  try {
    const { supabase, userId } = await requireUser();
    const { error } = await supabase.from("accounts").delete().eq("id", id).eq("user_id", userId);
    if (error) return { error: pgError(error) };

    revalidateApp();
    return { success: true, message: "Sumber dana dihapus." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Terjadi kesalahan di server." };
  }
}
