"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { loginSchema, registerSchema } from "@/lib/schemas";
import type { ActionState } from "@/lib/types";

/** Pesan galat autentikasi dalam bahasa Indonesia */
function mapAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "Email atau password salah.";
  if (m.includes("email not confirmed"))
    return "Email belum dikonfirmasi. Silakan periksa kotak masuk email Anda.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "Email sudah terdaftar. Silakan gunakan email lain atau masuk.";
  if (m.includes("password should be at least") || m.includes("password is too short"))
    return "Password minimal 8 karakter.";
  if (m.includes("rate limit") || m.includes("too many") || m.includes("security purposes"))
    return "Terlalu banyak percobaan. Coba lagi beberapa saat lagi.";
  if (m.includes("network") || m.includes("fetch failed"))
    return "Gagal terhubung ke server. Periksa koneksi internet Anda.";
  return "Terjadi kesalahan. Silakan coba lagi.";
}

function safeNext(next: FormDataEntryValue | null): string {
  const value = typeof next === "string" ? next : "";
  return value.startsWith("/") && !value.startsWith("//") ? value : "/ringkasan";
}

export async function loginAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Input tidak valid." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) return { error: mapAuthError(error.message) };

  revalidatePath("/", "layout");
  redirect(safeNext(formData.get("next")));
}

export async function registerAction(
  _prev: ActionState,
  formData: FormData
): Promise<ActionState> {
  const parsed = registerSchema.safeParse({
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success) {
    return { error: parsed.error.errors[0]?.message ?? "Input tidak valid." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.full_name },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? ""}/login`,
    },
  });

  if (error) return { error: mapAuthError(error.message) };

  // Tanpa sesi berarti konfirmasi email aktif di Supabase
  if (!data.session) {
    return {
      success: true,
      message:
        "Pendaftaran berhasil. Silakan periksa email untuk mengonfirmasi akun, lalu masuk.",
    };
  }

  revalidatePath("/", "layout");
  redirect(safeNext(formData.get("next")));
}

export async function logoutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
