import Link from "next/link";
import { redirect } from "next/navigation";
import { PlusCircle, MinusCircle } from "lucide-react";
import { getUser, createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/queries";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Sidebar } from "@/components/layout/sidebar";

/** Layout halaman utama: responsif mobile (bottom nav) + desktop (sidebar + top bar) */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect("/login");

  const supabase = await createClient();
  const profile = await getProfile(supabase);
  const fullName = profile?.full_name || user.email?.split("@")[0] || "Pengguna";
  const avatarUrl = profile?.avatar_url ?? null;
  const initials = fullName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase() ?? "")
    .join("") || "U";

  return (
    <div className="min-h-screen bg-pink-50">
      <Sidebar />
      <div className="md:pl-64">
        {/* Desktop top bar */}
        <div className="hidden md:flex items-center justify-between border-b border-pink-100 bg-white/80 px-6 py-3 backdrop-blur">
          <p className="text-sm font-medium text-slate-700">
            Hi, <span className="font-semibold text-pink-text">{fullName}</span>
          </p>
          <div className="flex items-center gap-3">
            <Link
              href="/transaksi/pengeluaran?new=1"
              className="inline-flex items-center gap-2 rounded-full border border-[#D64550]/40 bg-white px-4 py-2 text-sm font-medium text-[#D64550] shadow-sm hover:bg-red-50"
            >
              <MinusCircle className="size-4" /> Tambah Pengeluaran
            </Link>
            <Link
              href="/transaksi/pemasukan?new=1"
              className="inline-flex items-center gap-2 rounded-full border border-[#2E9E73]/40 bg-white px-4 py-2 text-sm font-medium text-[#2E9E73] shadow-sm hover:bg-emerald-50"
            >
              <PlusCircle className="size-4" /> Tambah Pemasukan
            </Link>
            <Link href="/profil" className="shrink-0" aria-label="Profil">
              {avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={avatarUrl} alt="Foto profil" className="size-10 rounded-full object-cover ring-2 ring-pink-200" />
              ) : (
                <div className="flex size-10 items-center justify-center rounded-full bg-pink-200 text-sm font-bold text-pink-text">
                  {initials}
                </div>
              )}
            </Link>
          </div>
        </div>

        {/* Content: mobile keeps max-w 480px + bottom padding; desktop wider */}
        <div className="mx-auto w-full max-w-[480px] px-4 pb-24 pt-4 md:max-w-[1280px] md:px-6 md:pb-6 md:pt-6 lg:px-8">
          {children}
        </div>
      </div>

      <div className="md:hidden">
        <BottomNav />
      </div>
    </div>
  );
}
