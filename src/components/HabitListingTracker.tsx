"use client";

import { useEffect } from "react";
import { recordHabitSignal } from "@/lib/habitTracker";

export function HabitListingTracker({
  categorySlug,
  kecamatan,
  judul,
}: {
  categorySlug?: string | null;
  kecamatan?: string | null;
  judul?: string | null;
}) {
  useEffect(() => {
    recordHabitSignal({
      categorySlug,
      kecamatan,
      keyword: judul,
      weight: 3,
    });
  }, [categorySlug, kecamatan, judul]);

  return null;
}
