import { formatRatingScore } from "@/lib/constants";

interface StarRatingBadgeProps {
  avgRating: number;
  ratingCount: number;
  size?: "sm" | "md";
}

export function StarRatingBadge({
  avgRating,
  ratingCount,
  size = "sm",
}: StarRatingBadgeProps) {
  const isSmall = size === "sm";

  const hasRating = ratingCount > 0;
  const displayScore = hasRating ? formatRatingScore(avgRating) : "0";
  const safeCount = hasRating ? ratingCount : 0;

  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold tabular-nums whitespace-nowrap shrink-0 ${
        hasRating ? "text-ink" : "text-muted"
      } ${isSmall ? "text-[11px]" : "text-sm"}`}
    >
      <i
        className={`bi ${
          hasRating ? "bi-star-fill text-warning" : "bi-star-fill text-warning/70"
        }`}
        aria-hidden="true"
      />
      <span>{displayScore}</span>
      <span className="font-normal text-muted">({safeCount})</span>
    </span>
  );
}
