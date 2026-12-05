"use server";

import { createClient } from "@/lib/supabase/server";
import { targetSchema } from "@/lib/schemas";
import { revalidateApp } from "./revalidate";
import type { ActionState } from "@/lib/types";

/** Simpan target dana darurat (3–6× pemasukan) dan pengali tabungan */
export async function saveTargets(values: unknown): Promise<ActionState> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Sesi Anda telah berakhir. Silakan masuk kembali." };

    const parsed = targetSchema.safeParse(values);
    if (!parsed.success) {
      return { error: parsed.error.errors[0]?.message ?? "Input tidak valid." };
    }

    const { error } = await supabase
      .from("profiles")
      .update({
        emergency_target_months: parsed.data.emergency_target_months,
        savings_target_multiplier: parsed.data.savings_target_multiplier,
        updated_at: new Date().toISOString(),
      })
      .eq("id", user.id);
    if (error) return { error: error.message ?? "Gagal menyimpan target." };

    revalidateApp();
    return { success: true, message: "Target berhasil disimpan." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Terjadi kesalahan di server." };
  }
}

/** Simpan nama lengkap dan/atau avatar_url profil */
export async function saveProfileProfile(values: {
  full_name?: string;
  avatar_url?: string | null;
}): Promise<ActionState> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { error: "Sesi Anda telah berakhir. Silakan masuk kembali." };

    const payload: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (typeof values.full_name === "string") {
      const name = values.full_name.trim();
      if (!name) return { error: "Nama lengkap wajib diisi." };
      payload.full_name = name;
    }
    if ("avatar_url" in values) {
      payload.avatar_url = values.avatar_url;
    }

    const { error } = await supabase.from("profiles").update(payload).eq("id", user.id);
    if (error) return { error: error.message ?? "Gagal menyimpan profil." };

    revalidateApp();
    return { success: true, message: "Profil berhasil disimpan." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Terjadi kesalahan di server." };
  }
}
