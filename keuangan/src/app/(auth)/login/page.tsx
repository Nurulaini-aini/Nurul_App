import type { Metadata } from "next";
import { LoginForm } from "@/components/forms/login-form";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-slate-900">Masuk ke akun Anda</h1>
        <p className="text-sm text-slate-500">Gunakan email dan password yang terdaftar.</p>
      </div>
      <LoginForm next={next} />
    </div>
  );
}
