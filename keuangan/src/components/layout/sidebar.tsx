"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  LayoutDashboard,
  LogOut,
  PieChart,
  PlusCircle,
  MinusCircle,
  Tags,
  Target,
  User,
  Wallet,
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
  {
    title: "",
    items: [{ href: "/profil", label: "Profil", icon: User }],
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
                        ? "bg-pink-100 text-pink-500"
                        : "text-slate-600 hover:bg-pink-50 hover:text-pink-500"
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

/** Sidebar desktop/tablet (md+) */
export function Sidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-pink-100 bg-white md:flex">
      <div className="flex h-14 items-center gap-2 border-b border-pink-100 px-5 font-semibold">
        <span className="text-lg tracking-tight">
          <span className="text-pink-500">Aini</span>
          <span className="text-slate-800">Finance</span>
        </span>
      </div>
      <NavLinks />
      <SidebarFooter />
    </aside>
  );
}
