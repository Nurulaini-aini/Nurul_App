"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { buildFilterQuery, quickRange } from "@/lib/filters";

type PeriodKey = "bulan-ini" | "bulan-lalu" | "tahun-ini" | "kustom";

interface AnalisisControlsProps {
  year: number;
  period: PeriodKey | null; // null = kustom tanpa preset aktif
  from: string;
  to: string;
}

/**
 * Kontrol halaman Analisis:
 * - pemilih tahun untuk bar chart arus kas
 * - periode pie chart (pintasan + rentang tanggal kustom)
 * Semua perubahan ditulis ke query string URL.
 */
export function AnalisisControls({ year, period, from, to }: AnalisisControlsProps) {
  const router = useRouter();
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 5 }, (_, i) => currentYear - i);
  const [customFrom, setCustomFrom] = React.useState(from);
  const [customTo, setCustomTo] = React.useState(to);

  const push = (next: Partial<{ year: number; from: string; to: string; period: string }>) => {
    const params = new URLSearchParams();
    const y = next.year ?? year;
    const f = next.from ?? from;
    const t = next.to ?? to;
    const p = next.period ?? period ?? "kustom";
    params.set("year", String(y));
    params.set("from", f);
    params.set("to", t);
    params.set("period", p);
    router.push(`/analisis?${params.toString()}`);
  };

  const presets: { key: Exclude<PeriodKey, "kustom">; label: string }[] = [
    { key: "bulan-ini", label: "Bulan ini" },
    { key: "bulan-lalu", label: "Bulan lalu" },
    { key: "tahun-ini", label: "Tahun ini" },
  ];

  const applyPreset = (key: Exclude<PeriodKey, "kustom">) => {
    const range = quickRange(key);
    setCustomFrom(range.from);
    setCustomTo(range.to);
    push({ ...range, period: key });
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Tahun bar chart */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="year-select">Tahun arus kas</Label>
            <Select
              id="year-select"
              value={String(year)}
              onChange={(e) => push({ year: Number(e.target.value) })}
              className="w-36"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </Select>
          </div>
          <p className="pb-1.5 text-xs text-slate-500">
            Januari–Desember {year}, pemasukan vs pengeluaran per bulan.
          </p>
        </div>
      </div>

      {/* Periode pie chart */}
      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <p className="mb-2 text-sm font-medium text-slate-700">Periode distribusi pengeluaran</p>
        <div className="mb-3 flex flex-wrap gap-2">
          {presets.map((p) => (
            <Button
              key={p.key}
              size="sm"
              variant={period === p.key ? "default" : "outline"}
              onClick={() => applyPreset(p.key)}
            >
              {p.label}
            </Button>
          ))}
          <Button
            size="sm"
            variant={period === "kustom" || !period ? "default" : "outline"}
            onClick={() => push({ period: "kustom" })}
          >
            Rentang kustom
          </Button>
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <Label htmlFor="pie-from" className="text-xs">
              Dari
            </Label>
            <Input
              id="pie-from"
              type="date"
              value={customFrom}
              onChange={(e) => setCustomFrom(e.target.value)}
              className="w-40"
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="pie-to" className="text-xs">
              Sampai
            </Label>
            <Input
              id="pie-to"
              type="date"
              value={customTo}
              onChange={(e) => setCustomTo(e.target.value)}
              className="w-40"
            />
          </div>
          <Button
            size="sm"
            onClick={() => push({ from: customFrom, to: customTo, period: "kustom" })}
            disabled={!customFrom || !customTo}
          >
            Terapkan
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Susun query string analisis dari filter kategori/sumber dana dan periode */
export function buildAnalisisQuery(
  year: number,
  from: string,
  to: string,
  cats: string[],
  accts: string[],
  period: string
): string {
  return buildFilterQuery({ from, to, cats, accts, page: 1 }, { year: String(year), period });
}
