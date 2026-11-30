"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Filter, Search, X } from "lucide-react";
import { QUICK_RANGES, buildFilterQuery, quickRange, type TransactionFilters } from "@/lib/filters";
import type { Option } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MultiSelect } from "@/components/ui/multi-select";

interface TransactionFiltersBarProps {
  basePath: string;
  filters: TransactionFilters;
  categoryOptions: Option[];
  accountOptions: Option[];
}

/**
 * Bar filter halaman transaksi: rentang tanggal + pintasan, kategori,
 * dan sumber dana. Semua state diterapkan ke query string URL.
 */
export function TransactionFiltersBar({
  basePath,
  filters,
  categoryOptions,
  accountOptions,
}: TransactionFiltersBarProps) {
  const router = useRouter();
  const [from, setFrom] = React.useState(filters.from ?? "");
  const [to, setTo] = React.useState(filters.to ?? "");
  const [cats, setCats] = React.useState<string[]>(filters.cats);
  const [accts, setAccts] = React.useState<string[]>(filters.accts);

  // Sinkronkan dengan URL saat filter berubah (mis. tombol hapus filter)
  React.useEffect(() => {
    setFrom(filters.from ?? "");
    setTo(filters.to ?? "");
    setCats(filters.cats);
    setAccts(filters.accts);
  }, [filters.from, filters.to, filters.cats, filters.accts]);

  const push = (next: { from: string | null; to: string | null; cats: string[]; accts: string[] }) => {
    router.push(
      basePath +
        buildFilterQuery({ from: next.from, to: next.to, cats: next.cats, accts: next.accts, page: 1 })
    );
  };

  const apply = () => push({ from: from || null, to: to || null, cats, accts });

  const applyQuick = (key: (typeof QUICK_RANGES)[number]["key"]) => {
    const range = quickRange(key);
    setFrom(range.from);
    setTo(range.to);
    push({ ...range, cats, accts });
  };

  const reset = () => {
    setFrom("");
    setTo("");
    setCats([]);
    setAccts([]);
    push({ from: null, to: null, cats: [], accts: [] });
  };

  const hasFilter = !!(from || to || cats.length || accts.length);

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <Filter className="size-3.5" />
          Pintasan
        </span>
        {QUICK_RANGES.map((q) => (
          <Button key={q.key} variant="outline" size="sm" onClick={() => applyQuick(q.key)}>
            {q.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="filter-from">Dari tanggal</Label>
          <Input
            id="filter-from"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="filter-to">Sampai tanggal</Label>
          <Input id="filter-to" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label>Kategori</Label>
          <MultiSelect
            options={categoryOptions}
            selected={cats}
            onChange={setCats}
            placeholder="kategori"
          />
        </div>
        <div className="space-y-1.5">
          <Label>Sumber dana</Label>
          <MultiSelect
            options={accountOptions}
            selected={accts}
            onChange={setAccts}
            placeholder="sumber dana"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="sm" onClick={apply}>
          <Search className="size-4" /> Terapkan filter
        </Button>
        {hasFilter && (
          <Button size="sm" variant="ghost" onClick={reset}>
            <X className="size-4" /> Hapus filter
          </Button>
        )}
      </div>
    </div>
  );
}
