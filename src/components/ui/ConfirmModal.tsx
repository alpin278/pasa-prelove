"use client";

import { Modal } from "./Modal";

export type ConfirmVariant = "danger" | "warning" | "primary";

interface ConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
  loading?: boolean;
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Ya, Lanjutkan",
  cancelLabel = "Batal",
  variant = "primary",
  loading = false,
}: ConfirmModalProps) {
  const iconBadge =
    variant === "danger" ? (
      <span className="w-10 h-10 rounded-full bg-danger/15 text-danger inline-flex items-center justify-center">
        <i className="bi bi-exclamation-triangle-fill text-lg" aria-hidden="true" />
      </span>
    ) : variant === "warning" ? (
      <span className="w-10 h-10 rounded-full bg-pastel-orange text-warning inline-flex items-center justify-center">
        <i className="bi bi-exclamation-circle-fill text-lg" aria-hidden="true" />
      </span>
    ) : (
      <span className="w-10 h-10 rounded-full bg-pastel-teal text-brand-700 inline-flex items-center justify-center">
        <i className="bi bi-check-circle-fill text-lg" aria-hidden="true" />
      </span>
    );

  const confirmBtnClass =
    variant === "danger"
      ? "bg-danger text-white"
      : "bg-brand-600 text-white";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      icon={iconBadge}
      closeDisabled={loading}
      footer={
        <>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            className="w-full sm:w-auto px-4 py-2.5 rounded-[12px] border border-line bg-surface text-sm font-semibold text-ink hover:opacity-80 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-brand-500 transition-opacity duration-150 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`w-full sm:w-auto px-4 py-2.5 rounded-[12px] text-sm font-semibold hover:opacity-95 active:scale-[0.99] disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-brand-500 transition-[transform,opacity] duration-150 cursor-pointer ${confirmBtnClass}`}
          >
            {loading ? "Memproses..." : confirmLabel}
          </button>
        </>
      }
    >
      <div className="text-muted">{description}</div>
    </Modal>
  );
}
