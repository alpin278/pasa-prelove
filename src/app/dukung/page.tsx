import type { Metadata } from "next";
import { getDonationLeaderboard } from "@/lib/queries";
import { SupportExperience } from "@/components/SupportExperience";

import { SITE_URL } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Dukung Admin",
  description:
    "Dukung biaya server dan pengembangan Pasa Prelove, marketplace barang preloved Kota Padang, melalui Saweria, Sociabuzz, atau QRIS serta lihat Papan Dukungan.",
  alternates: {
    canonical: `${SITE_URL}/dukung`,
  },
};

export const revalidate = 60;

export default async function DukungPage() {
  const leaderboard = await getDonationLeaderboard(10);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="rounded-[24px] bg-surface border border-line p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <span className="w-12 h-12 rounded-[14px] bg-pastel-pink text-accent-pink inline-flex items-center justify-center shrink-0">
            <i className="bi bi-heart-fill text-xl" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
              Dukung Pasa Prelove
            </h1>
            <p className="text-xs sm:text-sm text-muted">
              Halaman resmi dukungan &amp; Papan Dukungan Pasa Prelove Kota Padang.
            </p>
          </div>
        </div>

        <SupportExperience leaderboard={leaderboard} />
      </div>
    </div>
  );
}
