import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getExportRows } from "@/lib/queries";
import { parseFilters } from "@/lib/filters";
import { buildCsv, csvFilename } from "@/lib/export";

export const dynamic = "force-dynamic";

/**
 * Ekspor CSV: data difilter di server mengikuti query string halaman
 * (from, to, cat, acct, type). Encoding UTF-8 dengan BOM untuk Excel.
 */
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
    const rows = await getExportRows(supabase, type, filters);
    const csv = buildCsv(rows);

    return new Response("\uFEFF" + csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${csvFilename(type, filters.from, filters.to)}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Gagal membuat CSV" },
      { status: 500 }
    );
  }
}
