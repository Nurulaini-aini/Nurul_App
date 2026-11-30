"use server";

import { createClient } from "@/lib/supabase/server";
import { transactionSchema, transferSchema } from "@/lib/schemas";
import { fromWibInput } from "@/lib/format";
import { revalidateApp } from "./revalidate";
import type { ActionState } from "@/lib/types";

/** Terjemahkan galat PostgreSQL menjadi pesan ramah */
function pgError(error: { code?: string; message?: string }): string {
  const code = error.code;
  if (code === "23505") return "Nama tersebut sudah digunakan.";
  if (code === "23503") return "Data terkait tidak ditemukan. Periksa sumber dana dan kategori.";
  if (code === "23514") return error.message ?? "Data tidak memenuhi aturan yang berlaku.";
  if (code === "22001") return "Terlalu panjang. Periksa kembali isian Anda.";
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

/** Pastikan kategori milik pengguna dan jenisnya sesuai jenis transaksi */
async function assertCategory(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  categoryId: string,
  type: "income" | "expense"
): Promise<string | null> {
  const { data } = await supabase
    .from("categories")
    .select("id, type")
    .eq("id", categoryId)
    .maybeSingle();

  if (!data) return "Kategori tidak ditemukan.";
  if (data.type !== type) {
    return `Kategori harus bertipe ${type === "expense" ? "pengeluaran" : "pemasukan"}.`;
  }
  return null;
}

/** Pastikan sumber dana milik pengguna */
async function assertAccount(
  supabase: Awaited<ReturnType<typeof createClient>>,
  accountId: string
): Promise<string | null> {
  const { data } = await supabase.from("accounts").select("id").eq("id", accountId).maybeSingle();
  if (!data) return "Sumber dana tidak ditemukan.";
  return null;
}

type TxType = "income" | "expense" | "transfer";

/**
 * Simpan transaksi (buat baru bila id = null, perbarui bila id terisi).
 * Dipanggil dari client dengan objek hasil validasi form.
 */
export async function saveTransaction(
  type: TxType,
  id: string | null,
  values: unknown
): Promise<ActionState> {
  try {
    const { supabase, userId } = await requireUser();

    if (type === "transfer") {
      const parsed = transferSchema.safeParse(values);
      if (!parsed.success) {
        return { error: parsed.error.errors[0]?.message ?? "Input tidak valid." };
      }
      const { amount, account_id, to_account_id, occurred_at, note } = parsed.data;

      const accErr = await assertAccount(supabase, account_id);
      if (accErr) return { error: accErr };
      const toErr = await assertAccount(supabase, to_account_id);
      if (toErr) return { error: "Sumber dana tujuan tidak ditemukan." };

      const payload = {
        user_id: userId,
        type,
        amount,
        account_id,
        to_account_id,
        category_id: null,
        note: note?.trim() || null,
        occurred_at: fromWibInput(occurred_at),
      };

      const { error } = id
        ? await supabase.from("transactions").update(payload).eq("id", id)
        : await supabase.from("transactions").insert(payload);
      if (error) return { error: pgError(error) };

      revalidateApp();
      return { success: true, message: "Pindah dana berhasil disimpan." };
    }

    const parsed = transactionSchema.safeParse(values);
    if (!parsed.success) {
      return { error: parsed.error.errors[0]?.message ?? "Input tidak valid." };
    }
    const { amount, account_id, occurred_at, category_id, note } = parsed.data;

    const catErr = await assertCategory(supabase, userId, category_id, type);
    if (catErr) return { error: catErr };
    const accErr = await assertAccount(supabase, account_id);
    if (accErr) return { error: accErr };

    const payload = {
      user_id: userId,
      type,
      amount,
      account_id,
      to_account_id: null,
      category_id,
      note: note?.trim() || null,
      occurred_at: fromWibInput(occurred_at),
    };

    const { error } = id
      ? await supabase.from("transactions").update(payload).eq("id", id)
      : await supabase.from("transactions").insert(payload);
    if (error) return { error: pgError(error) };

    revalidateApp();
    return {
      success: true,
      message: type === "expense" ? "Pengeluaran berhasil disimpan." : "Pemasukan berhasil disimpan.",
    };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Terjadi kesalahan di server." };
  }
}

export async function deleteTransaction(id: string): Promise<ActionState> {
  try {
    const { supabase, userId } = await requireUser();
    const { error } = await supabase
      .from("transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);
    if (error) return { error: pgError(error) };

    revalidateApp();
    return { success: true, message: "Transaksi dihapus." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Terjadi kesalahan di server." };
  }
}
