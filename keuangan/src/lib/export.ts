import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import {
  formatDateTime,
  formatDate,
  formatRupiah,
  formatTime,
} from "@/lib/format";
import { TRANSACTION_TYPE_LABELS } from "@/lib/labels";
import type { TransactionView } from "@/lib/types";

/** Escape nilai untuk CSV (kutip ganda, koma, baris baru) */
const csvEscape = (v: string) =>
  /[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;

/**
 * CSV UTF-8 dengan BOM (terbuka benar di Excel).
 * Kolom: Tanggal, Jam, Jenis, Kategori, Sumber Dana, Catatan, Nominal, Waktu Dicatat.
 * Nominal ditulis angka murni agar bisa dihitung di Excel.
 */
export function buildCsv(rows: TransactionView[]): string {
  const header = [
    "Tanggal",
    "Jam",
    "Jenis",
    "Kategori",
    "Sumber Dana",
    "Catatan",
    "Nominal",
    "Waktu Dicatat",
  ];

  const lines = rows.map((r) =>
    [
      formatDate(r.occurred_at),
      formatTime(r.occurred_at),
      TRANSACTION_TYPE_LABELS[r.type],
      r.category_name ?? "",
      r.account_name,
      r.note ?? "",
      String(r.amount),
      formatDateTime(r.created_at),
    ]
      .map(csvEscape)
      .join(",")
  );

  return [header.join(","), ...lines].join("\r\n");
}

export function csvFilename(type: "income" | "expense", from: string | null, to: string | null): string {
  const label = type === "income" ? "pemasukan" : "pengeluaran";
  const f = from ?? "semua";
  const t = to ?? "semua";
  return `AiniFinance-${label}-${f}-${t}.csv`;
}

interface PdfInput {
  rows: TransactionView[];
  type: "income" | "expense";
  from: string | null;
  to: string | null;
  /** Total pemasukan & pengeluaran pada filter yang sama */
  totals: { income: number; expense: number };
  filtersLabel: string;
}

/**
 * PDF laporan: judul, periode & filter yang dipakai, tabel transaksi,
 * serta total pemasukan, total pengeluaran, dan selisih.
 * Nominal berformat Rp.9.000.000.
 */
export function buildPdf(input: PdfInput): Uint8Array {
  const { rows, type, from, to, totals, filtersLabel } = input;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  const title = type === "income" ? "Laporan Pemasukan" : "Laporan Pengeluaran";

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text(`AiniFinance — ${title}`, 40, 40);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(90);
  doc.text(`Periode: ${from ?? "Semua tanggal"} s/d ${to ?? "Semua tanggal"}`, 40, 56);
  doc.text(`Filter: ${filtersLabel}`, 40, 68);
  doc.text(`Dicetak: ${formatDateTime(new Date())} WIB`, 40, 80);

  autoTable(doc, {
    startY: 92,
    head: [["Tanggal", "Jam", "Kategori", "Sumber Dana", "Catatan", "Nominal"]],
    body: rows.map((r) => [
      formatDate(r.occurred_at),
      formatTime(r.occurred_at),
      r.category_name ?? "-",
      r.account_name,
      r.note ?? "-",
      formatRupiah(r.amount),
    ]),
    styles: { font: "helvetica", fontSize: 8, cellPadding: 4, textColor: [30, 41, 59] },
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [241, 245, 249] },
    columnStyles: { 5: { halign: "right" } },
    margin: { left: 40, right: 40 },
    didDrawPage: () => {
      doc.setFontSize(7);
      doc.setTextColor(140);
      const label = `Halaman ${doc.getNumberOfPages()}`;
      doc.text(label, pageWidth - 40, doc.internal.pageSize.getHeight() - 20, {
        align: "right",
      });
    },
  });

  // Total pemasukan, pengeluaran, dan selisih
  const lastTable = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable;
  const y = (lastTable?.finalY ?? 300) + 24;
  const selisih = totals.income - totals.expense;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(30, 41, 59);
  doc.text("Ringkasan (filter yang sama)", 40, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text("Total pemasukan", 40, y + 18);
  doc.text(formatRupiah(totals.income), 240, y + 18, { align: "right" });
  doc.text("Total pengeluaran", 40, y + 34);
  doc.text(formatRupiah(totals.expense), 240, y + 34, { align: "right" });
  doc.setFont("helvetica", "bold");
  doc.text("Selisih", 40, y + 52);
  doc.setTextColor(selisih >= 0 ? 5 : 185, selisih >= 0 ? 150 : 28, selisih >= 0 ? 100 : 28);
  doc.text(formatRupiah(selisih), 240, y + 52, { align: "right" });

  if (rows.length === 0) {
    doc.setTextColor(120);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("Tidak ada transaksi pada filter ini.", 40, 110);
  }

  return doc.output("arraybuffer") as unknown as Uint8Array;
}

export function pdfFilename(type: "income" | "expense", from: string | null, to: string | null): string {
  const label = type === "income" ? "pemasukan" : "pengeluaran";
  return `AiniFinance-${label}-${from ?? "semua"}-${to ?? "semua"}.pdf`;
}
