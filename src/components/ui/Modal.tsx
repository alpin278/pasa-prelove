"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  icon?: React.ReactNode;
  maxWidthClass?: string;
  closeDisabled?: boolean;
}

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  icon,
  maxWidthClass = "max-w-md",
  closeDisabled = false,
}: ModalProps) {
  const [mounted, setMounted] = useState(false);
  const titleId = useId();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !closeDisabled) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose, closeDisabled]);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-[2px] animate-modal-overlay"
      onClick={() => {
        if (!closeDisabled) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidthClass} max-h-[90dvh] overflow-y-auto rounded-[20px] bg-surface border border-line text-ink p-5 sm:p-6 shadow-xl animate-modal-card`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            {icon && <div className="shrink-0 mt-0.5">{icon}</div>}
            <h2
              id={titleId}
              className="font-display text-lg sm:text-xl font-bold text-ink leading-snug"
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            disabled={closeDisabled}
            onClick={onClose}
            aria-label="Tutup modal"
            className="w-9 h-9 rounded-[12px] inline-flex items-center justify-center text-muted hover:text-ink hover:opacity-85 disabled:opacity-40 focus:outline-none focus:ring-2 focus:ring-brand-500 transition-opacity duration-150 shrink-0 cursor-pointer"
          >
            <i className="bi bi-x-lg text-sm" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-3 text-sm text-ink leading-relaxed">{children}</div>

        {footer && (
          <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
