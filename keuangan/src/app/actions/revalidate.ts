"use server";

import { revalidatePath } from "next/cache";

/** Segarkan seluruh halaman yang menampilkan data setelah perubahan */
export async function revalidateApp() {
  revalidatePath("/ringkasan");
  revalidatePath("/transaksi/pengeluaran");
  revalidatePath("/transaksi/pemasukan");
  revalidatePath("/transaksi/pindah-dana");
  revalidatePath("/analisis");
  revalidatePath("/pengaturan/sumber-dana");
  revalidatePath("/pengaturan/kategori");
  revalidatePath("/pengaturan/target");
}
