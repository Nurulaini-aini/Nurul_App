/** Layout halaman auth: kartu tengah dengan identitas aplikasi */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-pink-50 px-4 py-10">
      <div className="mb-6 text-center">
        <div className="text-2xl font-bold tracking-tight">
          <span className="text-pink-500">Aini</span>
          <span className="text-slate-800">Finance</span>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Catat pemasukan dan pengeluaran dengan mudah
        </p>
      </div>
      <div className="w-full max-w-md rounded-2xl border border-pink-100 bg-white p-6 shadow-sm">
        {children}
      </div>
      <p className="mt-6 text-center text-xs text-slate-400">
        Data Anda aman tersimpan di Supabase dengan Row Level Security
      </p>
    </div>
  );
}
