import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/queries";
import { ProfileForm } from "@/components/profile/profile-form";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const profile = await getProfile(supabase);
  const fullName = profile?.full_name || user.email?.split("@")[0] || "Pengguna";
  const avatarUrl = profile?.avatar_url ?? null;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-pink-text">Profil</h1>
        <p className="text-sm text-slate-500">Kelola nama dan foto profil Anda</p>
      </div>
      <ProfileForm fullName={fullName} avatarUrl={avatarUrl} />
    </div>
  );
}
