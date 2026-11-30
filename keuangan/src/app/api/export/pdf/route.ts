import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getExportRows, getExportTotals } from "@/lib/queries";
import { parseFilters } from "@/lib/filters";
import { buildPdf, pdfFilename } from "@/lib/export";

export const dynamic = "force-dynamic";

/** Ringkasan filter aktif untuk dicetak di kop laporan */
function filtersLabel(filters: ReturnType<typeof parseFilters>, type: string): string {
  const parts: string[] = [
    type === "income" ? "Jenis: Pemasukan" : "Jenis: Pengeluaran",
  ];
  if (filters.cats.length) parts.push(`${filters.cats.length} kategori dipilih`);
  if (filters.accts.length) parts.push(`${filters.accts.length} sumber dana dipilih`);
  if (!filters.cats.length && !filters.accts.length) parts.push("Tanpa filter kategori/sumber dana");
  return parts.join(" · ");
}

/** Ekspor PDF laporan dengan total pemasukan, pengeluaran, dan selisih */
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Tidak terautentikasi" }, { status: 401 });
  }

  const sp = request.nextUrl.searchParams;
  const type = sp.get("type") === "income" ? "income" : "expense";
  const filters = parseFilters(Object.fromEntries(sp));

  try {
    const [rows, totals] = await Promise.all([
      getExportRows(supabase, type, filters),
      getExportTotals(supabase, filters),
    ]);

    const bytes = buildPdf({
      rows,
      type,
      from: filters.from,
      to: filters.to,
      totals,
      filtersLabel: filtersLabel(filters, type),
    });

    return new Response(Buffer.from(bytes), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${pdfFilename(type, filters.from, filters.to)}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Gagal membuat PDF" },
      { status: 500 }
    );
  }
}
