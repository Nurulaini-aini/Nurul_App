import { Wallet } from "lucide-react";

/** Layout halaman auth: kartu tengah dengan identitas aplikasi */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-10">
      <div className="mb-6 text-center">
        <span className="inline-flex items-center gap-2 text-xl font-bold text-slate-900">
          <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-white">
            <Wallet className="size-5" />
          </span>
          Catatan Keuangan Personal
        </span>
        <p className="mt-1 text-sm text-slate-500">
          Pemasukan, pengeluaran, dan kesehatan keuangan Anda dalam satu tempat
        </p>
      </div>
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        {children}
      </div>
      <p className="mt-6 text-center text-xs text-slate-400">
        Data Anda aman tersimpan di Supabase dengan Row Level Security
      </p>
    </div>
  );
}
