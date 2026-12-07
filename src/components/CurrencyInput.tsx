"use client";

import { extractPureDigits, formatRibuanId } from "@/lib/constants";

interface CurrencyInputProps {
  id?: string;
  name?: string;
  value: string;
  onChange: (pureDigits: string) => void;
  placeholder?: string;
  required?: boolean;
  ariaLabel?: string;
  compact?: boolean;
}

/**
 * Input harga yang memformat angka secara langsung saat diketik (misal Rp1.000.000),
 * tetapi menyimpan dan mengirimkan nilai angka murni ("1000000").
 */
export function CurrencyInput({
  id,
  name,
  value,
  onChange,
  placeholder = "0",
  required = false,
  ariaLabel,
  compact = false,
}: CurrencyInputProps) {
  const pureValue = extractPureDigits(value);
  const displayValue = formatRibuanId(pureValue);

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value;
    // Batasi maksimal 12 digit (sampai ratusan miliar Rupiah)
    const nextPure = extractPureDigits(raw).slice(0, 12);
    onChange(nextPure);
  }

  return (
    <div className="relative flex items-center">
      <span
        aria-hidden="true"
        className={`pointer-events-none select-none font-semibold text-muted absolute ${
          compact ? "left-2.5 text-xs" : "left-3.5 text-sm"
        }`}
      >
        Rp
      </span>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        required={required}
        aria-label={ariaLabel}
        value={displayValue}
        onChange={handleInputChange}
        placeholder={placeholder}
        className={`w-full rounded-[12px] border border-line text-ink tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-500 ${
          compact
            ? "pl-7 pr-2.5 py-2 bg-page text-sm"
            : "pl-9 pr-3.5 py-2.5 bg-surface text-base"
        }`}
      />
      {name && <input type="hidden" name={name} value={pureValue} />}
    </div>
  );
}
