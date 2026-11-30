"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  LayoutDashboard,
  LogOut,
  Menu,
  PieChart,
  PlusCircle,
  MinusCircle,
  Tags,
  Target,
  Wallet,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Utama",
    items: [{ href: "/ringkasan", label: "Ringkasan", icon: LayoutDashboard }],
  },
  {
    title: "Transaksi",
    items: [
      { href: "/transaksi/pengeluaran", label: "Pengeluaran", icon: MinusCircle },
      { href: "/transaksi/pemasukan", label: "Pemasukan", icon: PlusCircle },
      { href: "/transaksi/pindah-dana", label: "Pindah Dana", icon: ArrowLeftRight },
    ],
  },
  {
    title: "Analisis",
    items: [{ href: "/analisis", label: "Analisis Keuangan", icon: PieChart }],
  },
  {
    title: "Pengaturan",
    items: [
      { href: "/pengaturan/sumber-dana", label: "Sumber Dana", icon: Wallet },
      { href: "/pengaturan/kategori", label: "Kategori", icon: Tags },
      { href: "/pengaturan/target", label: "Target Keuangan", icon: Target },
    ],
  },
];

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {NAV_GROUPS.map((group) => (
        <div key={group.title}>
          <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {group.title}
          </p>
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + "/");
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    )}
                  >
                    <Icon className="size-4 shrink-0" />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarFooter() {
  return (
    <form action={logoutAction} className="border-t border-slate-200 p-3">
      <button
        type="submit"
        className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-red-50 hover:text-red-600"
      >
        <LogOut className="size-4" />
        Keluar
      </button>
    </form>
  );
}

/** Sidebar desktop + drawer mobile */
export function Sidebar({ fullName }: { fullName: string }) {
  const [open, setOpen] = React.useState(false);
  const pathname = usePathname();

  React.useEffect(() => setOpen(false), [pathname]);

  return (
    <>
      {/* Topbar mobile */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
        <Link href="/ringkasan" className="flex items-center gap-2 font-semibold text-slate-900">
          <Wallet className="size-5 text-primary" />
          Catatan Keuangan
        </Link>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-md p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Buka menu"
        >
          <Menu className="size-5" />
        </button>
      </header>

      {/* Overlay mobile */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
              <span className="flex items-center gap-2 font-semibold">
                <Wallet className="size-5 text-primary" />
                Catatan Keuangan
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Tutup menu"
              >
                <X className="size-5" />
              </button>
            </div>
            <div className="border-b border-slate-100 px-4 py-3">
              <p className="truncate text-sm font-medium text-slate-900">{fullName}</p>
            </div>
            <NavLinks onNavigate={() => setOpen(false)} />
            <SidebarFooter />
          </aside>
        </div>
      )}

      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-14 items-center gap-2 border-b border-slate-200 px-5 font-semibold text-slate-900">
          <Wallet className="size-5 text-primary" />
          Catatan Keuangan
        </div>
        <div className="border-b border-slate-100 px-5 py-3">
          <p className="truncate text-sm text-slate-500">Masuk sebagai</p>
          <p className="truncate text-sm font-medium text-slate-900">{fullName}</p>
        </div>
        <NavLinks />
        <SidebarFooter />
      </aside>
    </>
  );
}
