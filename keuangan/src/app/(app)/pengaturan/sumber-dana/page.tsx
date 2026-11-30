import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { getAccountBalances } from "@/lib/queries";
import { AccountList } from "@/components/settings/account-list";

export const metadata: Metadata = { title: "Sumber Dana" };

/** Halaman kelola sumber dana: dompet, e-wallet, bank, beserta tujuannya */
export default async function SumberDanaPage() {
  const supabase = await createClient();
  const balances = await getAccountBalances(supabase);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Sumber Dana</h1>
        <p className="text-sm text-slate-500">
          Kelola dompet, e-wallet, dan bank — termasuk tujuannya: umum, dana darurat, tabungan, atau
          investasi. Saldo dihitung otomatis.
        </p>
      </div>
      <AccountList rows={balances} />
    </div>
  );
}
