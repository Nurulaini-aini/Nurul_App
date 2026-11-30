import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

/** Filter transaksi yang diparse dari query string URL */
export interface TransactionFilters {
  from: string | null; // yyyy-MM-dd (WIB)
  to: string | null; // yyyy-MM-dd (WIB)
  cats: string[]; // uuid kategori
  accts: string[]; // uuid sumber dana
  page: number;
}

type SearchParams = Record<string, string | string[] | undefined>;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Parse filter dari searchParams halaman (aman terhadap nilai aneh) */
export function parseFilters(sp: SearchParams): TransactionFilters {
  const from = first(sp.from);
  const to = first(sp.to);
  const cat = first(sp.cat);
  const acct = first(sp.acct);
  const page = Number(first(sp.page) ?? "1");

  return {
    from: from && DATE_RE.test(from) ? from : null,
    to: to && DATE_RE.test(to) ? to : null,
    cats: (cat ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => UUID_RE.test(s)),
    accts: (acct ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => UUID_RE.test(s)),
    page: Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1,
  };
}

/** Rentang tanggal (WIB) -> batas UTC untuk query occurred_at */
export function filtersToRange(f: Pick<TransactionFilters, "from" | "to">): {
  from: string | null;
  to: string | null;
} {
  return {
    from: f.from ? fromZonedTime(`${f.from}T00:00:00`, "Asia/Jakarta").toISOString() : null,
    to: f.to ? fromZonedTime(`${f.to}T23:59:59.999`, "Asia/Jakarta").toISOString() : null,
  };
}

/** Susun query string dari filter (untuk tautan, pagination, dan ekspor) */
export function buildFilterQuery(
  f: Partial<TransactionFilters>,
  extra: Record<string, string | undefined> = {}
): string {
  const p = new URLSearchParams();
  if (f.from) p.set("from", f.from);
  if (f.to) p.set("to", f.to);
  if (f.cats?.length) p.set("cat", f.cats.join(","));
  if (f.accts?.length) p.set("acct", f.accts.join(","));
  if (f.page && f.page > 1) p.set("page", String(f.page));
  for (const [k, v] of Object.entries(extra)) {
    if (v) p.set(k, v);
  }
  const s = p.toString();
  return s ? `?${s}` : "";
}

export type QuickRangeKey = "hari-ini" | "7-hari" | "bulan-ini" | "bulan-lalu" | "tahun-ini";

export const QUICK_RANGES: { key: QuickRangeKey; label: string }[] = [
  { key: "hari-ini", label: "Hari ini" },
  { key: "7-hari", label: "7 hari" },
  { key: "bulan-ini", label: "Bulan ini" },
  { key: "bulan-lalu", label: "Bulan lalu" },
  { key: "tahun-ini", label: "Tahun ini" },
];

const pad = (n: number) => String(n).padStart(2, "0");
const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** Hitung rentang tanggal pintasan berdasarkan hari ini (WIB) */
export function quickRange(key: QuickRangeKey): { from: string; to: string } {
  const today = formatInTimeZone(new Date(), "Asia/Jakarta", "yyyy-MM-dd");
  const [y, m, d] = today.split("-").map(Number);

  switch (key) {
    case "hari-ini":
      return { from: today, to: today };
    case "7-hari": {
      const start = new Date(Date.UTC(y, m - 1, d - 6));
      return { from: start.toISOString().slice(0, 10), to: today };
    }
    case "bulan-ini":
      return { from: `${y}-${pad(m)}-01`, to: `${y}-${pad(m)}-${pad(daysInMonth(y, m))}` };
    case "bulan-lalu": {
      const prev = new Date(Date.UTC(y, m - 2, 1));
      const py = prev.getUTCFullYear();
      const pm = prev.getUTCMonth() + 1;
      return { from: `${py}-${pad(pm)}-01`, to: `${py}-${pad(pm)}-${pad(daysInMonth(py, pm))}` };
    }
    case "tahun-ini":
      return { from: `${y}-01-01`, to: `${y}-12-31` };
  }
}

/** Awal dan akhir bulan berjalan dalam WIB (yyyy-MM-dd) */
export function thisMonthRange(): { from: string; to: string } {
  return quickRange("bulan-ini");
}
