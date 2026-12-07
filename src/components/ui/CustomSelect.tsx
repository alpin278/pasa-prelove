"use client";

import { useEffect, useRef, useState } from "react";

export interface CustomSelectOption {
  value: string;
  label: string;
  icon?: string;
}

interface CustomSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: CustomSelectOption[];
  ariaLabel?: string;
  className?: string;
  triggerBg?: "page" | "surface";
  disabled?: boolean;
  defaultIcon?: string;
}

export function CustomSelect({
  id,
  value,
  onChange,
  options,
  ariaLabel,
  className = "",
  triggerBg = "page",
  disabled = false,
  defaultIcon,
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected = options.find((opt) => opt.value === value) ?? options[0];
  const activeIcon = selected?.icon ?? defaultIcon;

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function handleSelect(nextValue: string) {
    setOpen(false);
    if (nextValue !== value) {
      onChange(nextValue);
    }
  }

  return (
    <div
      ref={containerRef}
      className={`relative ${open ? "z-30" : "z-auto"} ${className}`}
    >
      <button
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        className={`w-full px-3 py-2 rounded-[12px] border text-sm text-ink flex items-center justify-between gap-2 transition-opacity duration-150 disabled:opacity-60 cursor-pointer ${
          triggerBg === "surface" ? "bg-surface" : "bg-page"
        } ${
          open
            ? "border-brand-500 ring-2 ring-brand-500/30"
            : "border-line hover:border-brand-500/70"
        }`}
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          {activeIcon && (
            <i
              className={`bi ${activeIcon} text-brand-700 text-xs shrink-0`}
              aria-hidden="true"
            />
          )}
          <span className="truncate font-medium">
            {selected?.label ?? "Pilih..."}
          </span>
        </span>
        <i
          className={`bi bi-chevron-down text-[11px] text-muted shrink-0 transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 right-0 top-full mt-1.5 z-30 min-w-full rounded-[14px] border border-line bg-surface-elevated shadow-lg py-1.5 max-h-64 overflow-y-auto animate-modal-card"
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => handleSelect(opt.value)}
                  className={`w-full px-3 py-2 text-left text-sm flex items-center justify-between gap-2 transition-opacity duration-150 cursor-pointer ${
                    isSelected
                      ? "bg-pastel-teal text-brand-700 font-semibold"
                      : "text-ink hover:bg-page"
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    {opt.icon && (
                      <i
                        className={`bi ${opt.icon} text-xs shrink-0`}
                        aria-hidden="true"
                      />
                    )}
                    <span className="truncate">{opt.label}</span>
                  </span>
                  {isSelected && (
                    <i
                      className="bi bi-check2 text-brand-700 text-base shrink-0"
                      aria-hidden="true"
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
