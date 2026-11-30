import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PAGE_SIZE } from "@/lib/queries";
import { buildFilterQuery, type TransactionFilters } from "@/lib/filters";
import { cn } from "@/lib/utils";

interface PaginationProps {
  basePath: string;
  filters: TransactionFilters;
  count: number;
}

/** Paginasi 20 baris per halaman, tetap mempertahankan filter di URL */
export function Pagination({ basePath, filters, count }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  if (totalPages <= 1) return null;

  const page = Math.min(filters.page, totalPages);
  const pageHref = (p: number) => basePath + buildFilterQuery({ ...filters, page: p });

  return (
    <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
      <p className="text-sm text-slate-500">
        Total {count.toLocaleString("id-ID")} transaksi · Halaman {page} dari {totalPages}
      </p>
      <div className="flex items-center gap-2">
        {page > 1 ? (
          <Link
            href={pageHref(page - 1)}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 hover:bg-slate-50"
          >
            <ChevronLeft className="size-4" /> Sebelumnya
          </Link>
        ) : (
          <span
            className={cn(
              "inline-flex h-8 cursor-not-allowed items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-3 text-sm text-slate-400"
            )}
          >
            <ChevronLeft className="size-4" /> Sebelumnya
          </span>
        )}
        {page < totalPages ? (
          <Link
            href={pageHref(page + 1)}
            className="inline-flex h-8 items-center gap-1 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 hover:bg-slate-50"
          >
            Berikutnya <ChevronRight className="size-4" />
          </Link>
        ) : (
          <span className="inline-flex h-8 cursor-not-allowed items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-3 text-sm text-slate-400">
            Berikutnya <ChevronRight className="size-4" />
          </span>
        )}
      </div>
    </div>
  );
}
