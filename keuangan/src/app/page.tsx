import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";

/** Halaman utama: dialihkan ke /ringkasan bila login, ke /login bila belum */
export default async function Home() {
  const user = await getUser();
  redirect(user ? "/ringkasan" : "/login");
}
