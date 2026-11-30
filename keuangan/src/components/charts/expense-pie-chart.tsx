"use client";

import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { formatRupiah } from "@/lib/format";
import type { ExpenseDistributionRow } from "@/lib/types";

const COLORS = [
  "#2563eb",
  "#dc2626",
  "#059669",
  "#d97706",
  "#7c3aed",
  "#0891b2",
  "#db2777",
  "#65a30d",
  "#475569",
  "#ea580c",
  "#0d9488",
  "#9333ea",
];

interface PieTooltipProps {
  active?: boolean;
  payload?: {
    payload?: ExpenseDistributionRow;
  }[];
}

function PieTooltip({ active, payload }: PieTooltipProps) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold text-slate-800">{row.category_name}</p>
      <p>{formatRupiah(row.total)}</p>
      <p className="text-slate-500">{row.percentage}%</p>
    </div>
  );
}

/** Pie chart distribusi pengeluaran per kategori (urut terbesar) */
export function ExpensePieChart({ data }: { data: ExpenseDistributionRow[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-72 items-center justify-center text-sm text-slate-500">
        Belum ada pengeluaran pada periode ini.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="total"
            nameKey="category_name"
            cx="50%"
            cy="45%"
            outerRadius={95}
            label={(props) => {
              const p = props as unknown as { category_name?: string; percentage?: number };
              return p.percentage !== undefined && p.percentage >= 8
                ? `${p.category_name ?? ""} ${p.percentage}%`
                : "";
            }}
            labelLine={false}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="#fff" />
            ))}
          </Pie>
          <Tooltip content={<PieTooltip />} />
          <Legend
            verticalAlign="bottom"
            height={48}
            formatter={(value: string) => (
              <span style={{ fontSize: 12, color: "#334155" }}>{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
