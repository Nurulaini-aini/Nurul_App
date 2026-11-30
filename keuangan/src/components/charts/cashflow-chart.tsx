"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatRupiah } from "@/lib/format";
import type { MonthlyCashflow } from "@/lib/types";

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

interface CashflowTooltipProps {
  active?: boolean;
  payload?: {
    name?: string;
    value?: number;
    color?: string;
    payload?: MonthlyCashflow & { label: string };
  }[];
}

function CashflowTooltip({ active, payload }: CashflowTooltipProps) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
      <p className="mb-1 font-semibold text-slate-800">{row.label}</p>
      <p className="text-emerald-600">Pemasukan: {formatRupiah(row.income)}</p>
      <p className="text-red-600">Pengeluaran: {formatRupiah(row.expense)}</p>
      <p className={row.net >= 0 ? "text-emerald-700" : "text-red-700"}>
        Selisih: {formatRupiah(row.net)}
      </p>
    </div>
  );
}

/** Bar chart arus kas 12 bulan pada satu tahun (pemasukan vs pengeluaran) */
export function CashflowChart({ data, year }: { data: MonthlyCashflow[]; year: number }) {
  const chartData = data.map((row) => {
    const month = Number(row.month_start.slice(5, 7)) - 1;
    return { ...row, label: `${MONTH_NAMES[month]} ${year}` };
  });

  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
          <YAxis
            tick={{ fontSize: 11 }}
            tickLine={false}
            axisLine={false}
            width={70}
            tickFormatter={(v: number) => `${(v / 1_000_000).toLocaleString("id-ID")} jt`}
          />
          <Tooltip content={<CashflowTooltip />} cursor={{ fill: "hsl(210 40% 96% / 0.6)" }} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="income" name="Pemasukan" fill="#059669" radius={[3, 3, 0, 0]} />
          <Bar dataKey="expense" name="Pengeluaran" fill="#dc2626" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
