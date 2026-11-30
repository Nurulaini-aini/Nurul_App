import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

/** Format uang: Rp.9.000.000 (bilangan bulat, tanpa desimal) */
export const formatRupiah = (n: number) =>
  `${n < 0 ? "-" : ""}Rp.${Math.abs(n).toLocaleString("id-ID")}`;

/** Angka dari teks berformat: "Rp.9.000.000" atau "9.000.000" -> 9000000 */
export const parseRupiah = (s: string) => Number(s.replace(/\D/g, "") || 0);

/** Pemisah ribuan saja tanpa prefix: 9000000 -> "9.000.000" */
export const formatThousands = (n: number) => n.toLocaleString("id-ID");

/** Tanggal dd-MM-yyyy (WIB) */
export const formatDate = (d: string | Date) =>
  formatInTimeZone(d, "Asia/Jakarta", "dd-MM-yyyy");

/** Jam HH:mm (WIB) */
export const formatTime = (d: string | Date) =>
  formatInTimeZone(d, "Asia/Jakarta", "HH:mm");

/** Tanggal dan jam dd-MM-yyyy HH:mm (WIB) */
export const formatDateTime = (d: string | Date) =>
  formatInTimeZone(d, "Asia/Jakarta", "dd-MM-yyyy HH:mm");

/** Waktu sekarang dalam format input datetime-local (WIB): yyyy-MM-ddTHH:mm */
export const nowWibInput = () => formatInTimeZone(new Date(), "Asia/Jakarta", "yyyy-MM-dd'T'HH:mm");

/** ISO/Date -> nilai input datetime-local dalam WIB */
export const toWibInput = (d: string | Date) =>
  formatInTimeZone(d, "Asia/Jakarta", "yyyy-MM-dd'T'HH:mm");

/** Nilai input datetime-local (WIB) -> ISO UTC untuk disimpan ke database */
export const fromWibInput = (s: string) =>
  fromZonedTime(s, "Asia/Jakarta").toISOString();

/** Angka -> desimal koma gaya Indonesia: 4.9 -> "4,9" */
export const formatDecimalId = (n: number, digits = 1) =>
  n.toFixed(digits).replace(".", ",");
