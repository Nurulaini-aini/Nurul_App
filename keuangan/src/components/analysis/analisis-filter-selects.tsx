"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { Option } from "@/lib/types";
import { MultiSelect } from "@/components/ui/multi-select";

interface AnalisisFilterSelectsProps {
  year: number;
  period: string;
  from: string;
  to: string;
  cats: string[];
  accts: string[];
  categoryOptions: Option[];
  accountOptions: Option[];
}

/**
 * Filter kategori & sumber dana halaman Analisis (untuk pie chart).
 * Pilihan ditulis ke query string URL: ?year&from&to&cat&acct.
 */
export function AnalisisFilterSelects({
  year,
  period,
  from,
  to,
  cats,
  accts,
  categoryOptions,
  accountOptions,
}: AnalisisFilterSelectsProps) {
  const router = useRouter();

  const push = (nextCats: string[], nextAccts: string[]) => {
    const p = new URLSearchParams();
    p.set("year", String(year));
    p.set("from", from);
    p.set("to", to);
    p.set("period", period || "kustom");
    if (nextCats.length) p.set("cat", nextCats.join(","));
    if (nextAccts.length) p.set("acct", nextAccts.join(","));
    router.push(`/analisis?${p.toString()}`);
  };

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Kategori (pie chart)
        </p>
        <MultiSelect
          options={categoryOptions}
          selected={cats}
          onChange={(v) => push(v, accts)}
          placeholder="kategori"
          className="min-w-[200px]"
        />
      </div>
      <div className="space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Sumber dana (pie chart)
        </p>
        <MultiSelect
          options={accountOptions}
          selected={accts}
          onChange={(v) => push(cats, v)}
          placeholder="sumber dana"
          className="min-w-[200px]"
        />
      </div>
      {(cats.length > 0 || accts.length > 0) && (
        <button
          type="button"
          onClick={() => push([], [])}
          className="pb-2 text-xs font-medium text-primary hover:underline"
        >
          Hapus filter tambahan
        </button>
      )}
    </div>
  );
}
