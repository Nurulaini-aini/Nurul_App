import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Account,
  AccountBalance,
  Category,
  CategoryType,
  ExpenseDistributionRow,
  FinancialHealth,
  MonthlyCashflow,
  Profile,
  Summary,
  TransactionView,
} from "./types";
import { filtersToRange, type TransactionFilters } from "./filters";

export const PAGE_SIZE = 20;
export const EXPORT_LIMIT = 5000;

type SC = SupabaseClient;

export async function getProfile(supabase: SC): Promise<Profile | null> {
  const { data } = await supabase.from("profiles").select("*").maybeSingle();
  return (data as Profile | null) ?? null;
}

export async function getSummary(supabase: SC): Promise<Summary> {
  const { data, error } = await supabase.rpc("fn_summary");
  if (error) throw new Error(error.message);
  return data as unknown as Summary;
}

export async function getFinancialHealth(supabase: SC): Promise<FinancialHealth> {
  const { data, error } = await supabase.rpc("fn_financial_health");
  if (error) throw new Error(error.message);
  return data as unknown as FinancialHealth;
}

export async function getCashflow(supabase: SC, year: number): Promise<MonthlyCashflow[]> {
  const { data, error } = await supabase.rpc("fn_monthly_cashflow", { p_year: year });
  if (error) throw new Error(error.message);
  return (data as unknown as MonthlyCashflow[]) ?? [];
}

/** Distribusi pengeluaran per kategori lewat RPC database */
export async function getExpenseDistribution(
  supabase: SC,
  from: string,
  to: string
): Promise<ExpenseDistributionRow[]> {
  const { data, error } = await supabase.rpc("fn_expense_distribution", {
    p_from: from,
    p_to: to,
  });
  if (error) throw new Error(error.message);
  return (data as unknown as ExpenseDistributionRow[]) ?? [];
}

/**
 * Distribusi pengeluaran dengan filter kategori/sumber dana tambahan.
 * RPC tidak menerima filter tsb, jadi agregasi dilakukan di server aplikasi.
 */
export async function getExpenseDistributionFiltered(
  supabase: SC,
  f: TransactionFilters
): Promise<ExpenseDistributionRow[]> {
  const range = filtersToRange(f);
  let q = supabase
    .from("v_transactions")
    .select("category_id, category_name, amount")
    .eq("type", "expense");
  if (range.from) q = q.gte("occurred_at", range.from);
  if (range.to) q = q.lte("occurred_at", range.to);
  if (f.cats.length) q = q.in("category_id", f.cats);
  if (f.accts.length) q = q.in("account_id", f.accts);

  const { data, error } = await q;
  if (error) throw new Error(error.message);

  const map = new Map<string, { name: string; total: number }>();
  let grand = 0;
  for (const row of (data ?? []) as {
    category_id: string | null;
    category_name: string | null;
    amount: number;
  }[]) {
    const key = row.category_id ?? "lainnya";
    const name = row.category_name ?? "Lainnya";
    const cur = map.get(key) ?? { name, total: 0 };
    cur.total += row.amount;
    map.set(key, cur);
    grand += row.amount;
  }

  return [...map.entries()]
    .map(([category_id, v]) => ({
      category_id,
      category_name: v.name,
      total: v.total,
      percentage: grand > 0 ? Math.round((v.total * 1000) / grand) / 10 : 0,
    }))
    .sort((a, b) => b.total - a.total);
}

/** N transaksi terakhir (untuk Ringkasan) */
export async function getRecentTransactions(
  supabase: SC,
  type: "income" | "expense",
  limit = 10
): Promise<TransactionView[]> {
  const { data, error } = await supabase
    .from("v_transactions")
    .select("*")
    .eq("type", type)
    .order("occurred_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data as TransactionView[]) ?? [];
}

/**
 * Terapkan filter pada v_transactions.
 * Catatan: fungsi ini sengaja bukan async — builder Supabase adalah thenable,
 * bila dikembalikan dari async function ia akan ter-await menjadi response.
 */
function baseTransactionQuery(
  supabase: SC,
  type: "income" | "expense" | "transfer",
  f: TransactionFilters
) {
  const range = filtersToRange(f);
  let q = supabase.from("v_transactions").select("*", { count: "exact" }).eq("type", type);
  if (range.from) q = q.gte("occurred_at", range.from);
  if (range.to) q = q.lte("occurred_at", range.to);
  if (f.cats.length) q = q.in("category_id", f.cats);
  if (f.accts.length) q = q.in("account_id", f.accts);
  return q;
}

/**
 * PostgREST membalas 416 "Requested range not satisfiable" bila awal rentang
 * melewati jumlah baris yang ada — misalnya ?page=99 pada data 50 baris.
 */
function isRangeNotSatisfiable(error: { code?: string; message: string }): boolean {
  return error.code === "PGRST103" || /range not satisfiable/i.test(error.message);
}

/**
 * Halaman daftar transaksi (20 baris) beserta jumlah totalnya.
 * Nomor halaman yang melebihi data diturunkan ke halaman terakhir yang ada,
 * sehingga bookmark lama / URL salah tidak berujung error 500.
 */
export async function getTransactionsPage(
  supabase: SC,
  type: "income" | "expense",
  f: TransactionFilters
): Promise<{ rows: TransactionView[]; count: number; page: number }> {
  const fetchPage = (page: number) => {
    const from = (page - 1) * PAGE_SIZE;
    return baseTransactionQuery(supabase, type, f)
      .order("occurred_at", { ascending: false })
      .range(from, from + PAGE_SIZE - 1);
  };

  const requested = Math.max(1, f.page);
  let res = await fetchPage(requested);

  if (res.error && isRangeNotSatisfiable(res.error)) {
    // Hitung total dengan mengambil satu baris pertama (offset 0 selalu valid)
    const probe = await baseTransactionQuery(supabase, type, f)
      .order("occurred_at", { ascending: false })
      .range(0, 0);
    if (probe.error) throw new Error(probe.error.message);

    const count = probe.count ?? 0;
    const target = Math.min(requested, Math.max(1, Math.ceil(count / PAGE_SIZE)));
    res = await fetchPage(target);
    if (res.error) throw new Error(res.error.message);

    return {
      rows: (res.data as TransactionView[]) ?? [],
      count: res.count ?? count,
      page: target,
    };
  }

  if (res.error) throw new Error(res.error.message);
  return { rows: (res.data as TransactionView[]) ?? [], count: res.count ?? 0, page: requested };
}

/** Data ekspor: daftar sesuai filter, dibatasi 5.000 baris */
export async function getExportRows(
  supabase: SC,
  type: "income" | "expense",
  f: TransactionFilters
): Promise<TransactionView[]> {
  const q = baseTransactionQuery(supabase, type, f);
  const { data, error } = await q.order("occurred_at", { ascending: false }).limit(EXPORT_LIMIT);
  if (error) throw new Error(error.message);
  return (data as TransactionView[]) ?? [];
}

/** Total pemasukan & pengeluaran pada filter yang sama (untuk total di PDF) */
export async function getExportTotals(
  supabase: SC,
  f: TransactionFilters
): Promise<{ income: number; expense: number }> {
  const range = filtersToRange(f);

  const build = (type: "income" | "expense") => {
    let q = supabase.from("v_transactions").select("amount").eq("type", type);
    if (range.from) q = q.gte("occurred_at", range.from);
    if (range.to) q = q.lte("occurred_at", range.to);
    if (f.cats.length) q = q.in("category_id", f.cats);
    if (f.accts.length) q = q.in("account_id", f.accts);
    return q;
  };

  const [inc, exp] = await Promise.all([build("income"), build("expense")]);
  if (inc.error) throw new Error(inc.error.message);
  if (exp.error) throw new Error(exp.error.message);

  const sum = (rows: { amount: number }[] | null) =>
    (rows ?? []).reduce((acc, r) => acc + r.amount, 0);

  return { income: sum(inc.data), expense: sum(exp.data) };
}

/** Daftar pindah dana terakhir */
export async function getTransfers(supabase: SC, limit = 20): Promise<TransactionView[]> {
  const { data, error } = await supabase
    .from("v_transactions")
    .select("*")
    .eq("type", "transfer")
    .order("occurred_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  return (data as TransactionView[]) ?? [];
}

/** Saldo seluruh sumber dana (termasuk nonaktif) */
export async function getAccountBalances(supabase: SC): Promise<AccountBalance[]> {
  const { data, error } = await supabase
    .from("v_account_balances")
    .select("*")
    .order("is_active", { ascending: false })
    .order("name");
  if (error) throw new Error(error.message);
  return (data as AccountBalance[]) ?? [];
}

export async function getAccounts(supabase: SC): Promise<Account[]> {
  const { data, error } = await supabase
    .from("accounts")
    .select("*")
    .order("name");
  if (error) throw new Error(error.message);
  return (data as Account[]) ?? [];
}

export async function getCategories(supabase: SC, type?: CategoryType): Promise<Category[]> {
  let q = supabase.from("categories").select("*").order("name");
  if (type) q = q.eq("type", type);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data as Category[]) ?? [];
}
