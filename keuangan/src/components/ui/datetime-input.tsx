"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface DateTimeInputProps {
  /** Nilai format WIB: yyyy-MM-ddTHH:mm */
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  name?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Date-time picker lokal (nilai dalam WIB, sesuai tampilan dd-MM-yyyy HH:mm).
 * Konversi ke UTC dilakukan di schema/Server Action.
 */
export const DateTimeInput = React.forwardRef<HTMLInputElement, DateTimeInputProps>(
  ({ value, onChange, onBlur, name, id, disabled, className }, ref) => {
    return (
      <input
        ref={ref}
        id={id}
        name={name}
        type="datetime-local"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        className={cn(
          "flex h-9 w-full rounded-md border border-input bg-white px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
      />
    );
  }
);
DateTimeInput.displayName = "DateTimeInput";
