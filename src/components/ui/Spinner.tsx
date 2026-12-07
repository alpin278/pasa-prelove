interface SpinnerProps {
  size?: "xs" | "sm" | "md" | "lg";
  tone?: "brand" | "white" | "muted" | "danger";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<SpinnerProps["size"]>, string> = {
  xs: "w-3.5 h-3.5",
  sm: "w-4 h-4",
  md: "w-5 h-5",
  lg: "w-8 h-8",
};

const TONE_CLASSES: Record<NonNullable<SpinnerProps["tone"]>, string> = {
  brand: "text-brand-600",
  white: "text-white",
  muted: "text-muted",
  danger: "text-danger",
};

/**
 * Spinner bermerek Pasa Prelove (teal konsisten, hanya memakai animasi transform).
 */
export function Spinner({
  size = "sm",
  tone = "brand",
  className = "",
}: SpinnerProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`animate-spin shrink-0 ${SIZE_CLASSES[size]} ${TONE_CLASSES[tone]} ${className}`}
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="3"
        className="opacity-25"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        className="opacity-95"
      />
    </svg>
  );
}

export function AuthTransitionScreen({
  title = "Memproses...",
  subtitle = "Sebentar ya, Pasa Prelove sedang menyiapkan halaman Anda.",
}: {
  title?: string;
  subtitle?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-[60vh] flex items-center justify-center px-4 py-12"
    >
      <div className="w-full max-w-sm rounded-[24px] bg-surface border border-line p-8 text-center space-y-5 shadow-sm">
        <div className="inline-flex items-center justify-center gap-2 font-display text-lg font-extrabold tracking-tight text-brand-700">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-[11px] bg-brand-600 text-white text-sm">
            <i className="bi bi-bag-heart" aria-hidden="true" />
          </span>
          <span>Pasa Prelove</span>
        </div>

        <div className="flex justify-center">
          <div className="w-14 h-14 rounded-full bg-pastel-teal flex items-center justify-center">
            <Spinner size="lg" tone="brand" />
          </div>
        </div>

        <div className="space-y-1">
          <p className="font-display text-base font-bold text-ink">{title}</p>
          <p className="text-xs sm:text-sm text-muted leading-relaxed">
            {subtitle}
          </p>
        </div>
      </div>
    </div>
  );
}
