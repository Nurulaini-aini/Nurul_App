/** Tipe enum database */
export type AccountType = "cash" | "ewallet" | "bank" | "other";
export type AccountPurpose = "general" | "emergency" | "savings" | "investment";
export type CategoryType = "income" | "expense";
export type TransactionType = "income" | "expense" | "transfer";

/** Baris tabel public.profiles */
export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url?: string | null;
  emergency_target_months: number;
  savings_target_multiplier: number;
  created_at: string;
  updated_at: string;
}

/** Baris tabel public.accounts */
export interface Account {
  id: string;
  user_id: string;
  name: string;
  type: AccountType;
  purpose: AccountPurpose;
  opening_balance: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/** Baris view public.v_account_balances */
export interface AccountBalance {
  id: string;
  user_id: string;
  name: string;
  type: AccountType;
  purpose: AccountPurpose;
  opening_balance: number;
  is_active: boolean;
  balance: number;
}

/** Baris tabel public.categories */
export interface Category {
  id: string;
  user_id: string;
  type: CategoryType;
  name: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

/** Baris tabel public.transactions */
export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  account_id: string;
  to_account_id: string | null;
  category_id: string | null;
  note: string | null;
  occurred_at: string;
  created_at: string;
  updated_at: string;
}

/** Baris view public.v_transactions (dengan nama akun & kategori) */
export interface TransactionView {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  account_id: string;
  account_name: string;
  to_account_id: string | null;
  to_account_name: string | null;
  category_id: string | null;
  category_name: string | null;
  note: string | null;
  occurred_at: string;
  created_at: string;
}

/** Hasil RPC fn_summary() */
export interface Summary {
  total_balance: number;
  income_this_month: number;
  expense_this_month: number;
  emergency_balance: number;
  savings_balance: number;
  investment_balance: number;
}

/** Baris RPC fn_monthly_cashflow(year) */
export interface MonthlyCashflow {
  month_start: string;
  income: number;
  expense: number;
  net: number;
}

/** Baris RPC fn_expense_distribution(from, to) */
export interface ExpenseDistributionRow {
  category_id: string;
  category_name: string;
  total: number;
  percentage: number;
}

/** Hasil RPC fn_financial_health() */
export interface FinancialHealth {
  monthly_income: number;
  score: number;
  level: string;
  emergency: {
    balance: number;
    target: number;
    target_months: number;
    months_covered: number;
    fulfilled: boolean;
    points: number;
  };
  savings: {
    balance: number;
    target: number;
    target_multiplier: number;
    unlocked: boolean;
    fulfilled: boolean;
    points: number;
  };
  investment: {
    balance: number;
    unlocked: boolean;
    points: number;
  };
}

/** Bentuk umum hasil Server Action */
export interface ActionState {
  error?: string;
  success?: boolean;
  message?: string;
}

/** Opsi untuk select form */
export interface Option {
  value: string;
  label: string;
}
