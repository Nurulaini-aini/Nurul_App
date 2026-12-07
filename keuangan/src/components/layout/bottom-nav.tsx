"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  Home,
  Plus,
  Receipt,
  User,
  MinusCircle,
  PlusCircle,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function BottomNav() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = React.useState(false);

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  return (
    <>
      {menuOpen && (
        <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)}>
          <div className="absolute inset-0 bg-black/20" />
          <div className="absolute bottom-24 left-1/2 w-[min(280px,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl bg-white p-2 shadow-lg">
            <Link
              href="/transaksi/pengeluaran?new=1"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-800 hover:bg-pink-50"
            >
              <MinusCircle className="size-5 text-expense" />
              Tambah Pengeluaran
            </Link>
            <Link
              href="/transaksi/pemasukan?new=1"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-800 hover:bg-pink-50"
            >
              <PlusCircle className="size-5 text-income" />
              Tambah Pemasukan
            </Link>
            <Link
              href="/transaksi/pindah-dana?new=1"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-800 hover:bg-pink-50"
            >
              <ArrowLeftRight className="size-5 text-pink-500" />
              Pindah Dana
            </Link>
          </div>
        </div>
      )}

      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-pink-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-[480px] items-end justify-around px-2 pb-[env(safe-area-inset-bottom)] pt-2">
          <Link
            href="/ringkasan"
            className={cn(
              "flex min-w-[56px] flex-col items-center gap-1 py-1 text-[10px] font-medium",
              isActive("/ringkasan") ? "text-pink-500" : "text-slate-500"
            )}
          >
            <Home className={cn("size-5", isActive("/ringkasan") ? "text-pink-500" : "text-slate-400")} />
            Ringkasan
          </Link>
          <Link
            href="/transaksi/pengeluaran"
            className={cn(
              "flex min-w-[56px] flex-col items-center gap-1 py-1 text-[10px] font-medium",
              isActive("/transaksi") ? "text-pink-500" : "text-slate-500"
            )}
          >
            <Receipt className={cn("size-5", isActive("/transaksi") ? "text-pink-500" : "text-slate-400")} />
            Transaksi
          </Link>

          <div className="relative -mt-6">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="flex size-14 items-center justify-center rounded-full bg-pink-500 text-white shadow-lg shadow-pink-200 transition-transform active:scale-95"
              aria-label="Tambah transaksi"
            >
              {menuOpen ? <X className="size-6" /> : <Plus className="size-6" />}
            </button>
          </div>

          <Link
            href="/analisis"
            className={cn(
              "flex min-w-[56px] flex-col items-center gap-1 py-1 text-[10px] font-medium",
              isActive("/analisis") ? "text-pink-500" : "text-slate-500"
            )}
          >
            <BarChart3 className={cn("size-5", isActive("/analisis") ? "text-pink-500" : "text-slate-400")} />
            Analisis
          </Link>
          <Link
            href="/profil"
            className={cn(
              "flex min-w-[56px] flex-col items-center gap-1 py-1 text-[10px] font-medium",
              isActive("/profil") ? "text-pink-500" : "text-slate-500"
            )}
          >
            <User className={cn("size-5", isActive("/profil") ? "text-pink-500" : "text-slate-400")} />
            Profil
          </Link>
        </div>
      </nav>
    </>
  );
}