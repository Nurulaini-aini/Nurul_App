"use client";

import * as React from "react";
import { formatThousands } from "@/lib/format";
import { cn } from "@/lib/utils";

interface MoneyInputProps {
  /** Nilai numerik murni (tanpa titik), mis. 9000000 */
  value: number;
  onChange: (value: number) => void;
  onBlur?: () => void;
  name?: string;
  id?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  /** Tampilkan prefix "Rp." di dalam kolom */
  showPrefix?: boolean;
}

/**
 * Input Rupiah: titik pemisah ribuan muncul otomatis saat mengetik,
 * nilai yang dikirim ke form selalu angka bulat murni.
 */
export const MoneyInput = React.forwardRef<HTMLInputElement, MoneyInputProps>(
  (
    { value, onChange, onBlur, name, id, placeholder = "0", disabled, className, showPrefix = true },
    ref
  ) => {
    const [text, setText] = React.useState(() => (value ? formatThousands(value) : ""));

    React.useEffect(() => {
      setText((prev) => {
        const parsed = Number(prev.replace(/\D/g, "") || 0);
        // Sinkronkan hanya bila perubahan datang dari luar (mis. reset form)
        if (parsed !== value) return value ? formatThousands(value) : "";
        return prev;
      });
    }, [value]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const digits = e.target.value.replace(/\D/g, "");
      const num = digits ? Number(digits) : 0;
      setText(digits ? formatThousands(num) : "");
      onChange(num);
    };

    return (
      <div className="relative">
        {showPrefix && (
          <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm text-slate-500">
            Rp.
          </span>
        )}
        <input
          ref={ref}
          id={id}
          name={name}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={text}
          placeholder={placeholder}
          disabled={disabled}
          onChange={handleChange}
          onBlur={onBlur}
          className={cn(
            "flex h-9 w-full rounded-md border border-input bg-white px-3 py-1 text-sm tabular-nums shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
            showPrefix && "pl-12",
            className
          )}
        />
      </div>
    );
  }
);
MoneyInput.displayName = "MoneyInput";
