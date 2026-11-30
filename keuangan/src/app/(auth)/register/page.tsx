import type { Metadata } from "next";
import { RegisterForm } from "@/components/forms/register-form";

export const metadata: Metadata = { title: "Daftar" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">Buat akun baru</h1>
        <p className="text-sm text-slate-500">
          Kategori bawaan dan sumber dana &quot;Dompet&quot; dibuat otomatis setelah mendaftar.
        </p>
      </div>
      <RegisterForm next={next} />
    </div>
  );
}
