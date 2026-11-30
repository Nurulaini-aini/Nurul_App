import { redirect } from "next/navigation";
import { createClient, getUser } from "@/lib/supabase/server";
import { getProfile } from "@/lib/queries";
import { Sidebar } from "@/components/layout/sidebar";

/** Layout halaman utama: cek sesi + sidebar (desktop & mobile) */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const profile = await getProfile(supabase);
  const fullName = profile?.full_name || user.email?.split("@")[0] || "Pengguna";

  return (
    <div className="min-h-screen bg-slate-50">
      <Sidebar fullName={fullName} />
      <div className="lg:pl-64">
        <main className="mx-auto w-full max-w-6xl px-4 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
