import { z } from "zod";

export const ACCOUNT_TYPES = ["cash", "ewallet", "bank", "other"] as const;
export const ACCOUNT_PURPOSES = ["general", "emergency", "savings", "investment"] as const;
export const CATEGORY_TYPES = ["income", "expense"] as const;

const email = z
  .string()
  .min(1, "Email wajib diisi")
  .email("Format email tidak valid");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password wajib diisi"),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    full_name: z
      .string()
      .min(2, "Nama minimal 2 karakter")
      .max(60, "Nama maksimal 60 karakter"),
    email,
    password: z.string().min(8, "Password minimal 8 karakter"),
    confirm: z.string().min(1, "Konfirmasi password wajib diisi"),
  })
  .refine((v) => v.password === v.confirm, {
    message: "Konfirmasi password tidak sama",
    path: ["confirm"],
  });
export type RegisterValues = z.infer<typeof registerSchema>;

const amount = z
  .number({ invalid_type_error: "Nominal harus angka" })
  .int("Nominal harus bilangan bulat")
  .positive("Nominal harus lebih dari 0");

const uuid = z.string().uuid("Pilihan tidak valid");

/** Input datetime-local dalam WIB (yyyy-MM-ddTHH:mm); dikonversi ke ISO di Server Action */
const occurredAt = z
  .string()
  .min(1, "Tanggal dan jam wajib diisi")
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/, "Format tanggal tidak valid");

const note = z
  .string()
  .max(255, "Catatan maksimal 255 karakter")
  .optional();

export const transactionSchema = z.object({
  amount,
  account_id: uuid,
  occurred_at: occurredAt,
  category_id: uuid,
  note,
});
export type TransactionValues = z.infer<typeof transactionSchema>;

export const transferSchema = z
  .object({
    amount,
    account_id: uuid,
    to_account_id: uuid,
    occurred_at: occurredAt,
    note,
  })
  .refine((v) => v.account_id !== v.to_account_id, {
    message: "Sumber dana asal dan tujuan harus berbeda",
    path: ["to_account_id"],
  });
export type TransferValues = z.infer<typeof transferSchema>;

export const accountSchema = z.object({
  name: z
    .string()
    .min(1, "Nama wajib diisi")
    .max(60, "Nama maksimal 60 karakter"),
  type: z.enum(ACCOUNT_TYPES),
  purpose: z.enum(ACCOUNT_PURPOSES),
  opening_balance: z
    .number({ invalid_type_error: "Saldo awal harus angka" })
    .int("Saldo awal harus bilangan bulat")
    .min(0, "Saldo awal tidak boleh negatif"),
  is_active: z.boolean(),
});
export type AccountValues = z.infer<typeof accountSchema>;

export const categorySchema = z.object({
  type: z.enum(CATEGORY_TYPES),
  name: z
    .string()
    .min(1, "Nama wajib diisi")
    .max(60, "Nama maksimal 60 karakter"),
});
export type CategoryValues = z.infer<typeof categorySchema>;

export const targetSchema = z.object({
  emergency_target_months: z
    .number({ invalid_type_error: "Pilih salah satu" })
    .int()
    .min(3, "Minimal 3 bulan")
    .max(6, "Maksimal 6 bulan"),
  savings_target_multiplier: z
    .number({ invalid_type_error: "Masukkan angka" })
    .int("Harus bilangan bulat")
    .min(1, "Minimal 1 kali pemasukan bulanan"),
});
export type TargetValues = z.infer<typeof targetSchema>;
