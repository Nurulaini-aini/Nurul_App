import { Download, FileText } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ExportButtonsProps {
  /** Query string filter aktif (sudah termasuk tanda ? bila ada) */
  query: string;
}

/**
 * Tombol ekspor CSV dan PDF — request GET ke route handler server,
 * sehingga data difilter di server sebelum diunduh.
 */
export function ExportButtons({ query }: ExportButtonsProps) {
  const csvHref = `/api/export/csv${query}`;
  const pdfHref = `/api/export/pdf${query}`;

  return (
    <div className="flex flex-wrap gap-2">
      <a href={csvHref} download className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
        <Download className="size-4" /> Ekspor CSV
      </a>
      <a href={pdfHref} download className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
        <FileText className="size-4" /> Ekspor PDF
      </a>
    </div>
  );
}
