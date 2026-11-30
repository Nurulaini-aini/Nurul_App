import type {
  AccountPurpose,
  AccountType,
  CategoryType,
  TransactionType,
} from "./types";

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  cash: "Dompet",
  ewallet: "E-wallet",
  bank: "Bank",
  other: "Lainnya",
};

export const ACCOUNT_PURPOSE_LABELS: Record<AccountPurpose, string> = {
  general: "Umum",
  emergency: "Dana darurat",
  savings: "Tabungan",
  investment: "Investasi",
};

export const CATEGORY_TYPE_LABELS: Record<CategoryType, string> = {
  expense: "Pengeluaran",
  income: "Pemasukan",
};

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  expense: "Pengeluaran",
  income: "Pemasukan",
  transfer: "Pindah dana",
};
