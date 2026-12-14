import type { Metadata } from "next";
import Link from "next/link";
import { requireSeller } from "@/lib/auth";
import { getSellerPublicData } from "@/lib/queries";
import { SellerPublicProfile } from "@/components/SellerPublicProfile";
import { CopyProfileLinkButton } from "@/components/CopyProfileLinkButton";

export const metadata: Metadata = {
  title: "Profil Publik",
};

export const dynamic = "force-dynamic";

export default async function DashboardProfilPublikPage() {
  const { profile } = await requireSeller("/dashboard/profil-publik");

  if (!profile?.id) {
    return (
      <div className="bg-surface border border-line rounded-[20px] p-6">
        <h1 className="font-display text-2xl font-bold text-ink mb-1">Profil Publik</h1>
        <p className="text-sm text-danger">Data profil tidak ditemukan.</p>
      </div>
    );
  }

  const data = await getSellerPublicData(profile.id);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">Profil Publik</h1>
          <p className="text-sm text-muted">Beginilah profil Anda dilihat pembeli.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <CopyProfileLinkButton path={`/penjual/${profile.id}`} />
          <Link
            href={`/penjual/${profile.id}`}
            target="_blank"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[12px] border border-line text-sm font-semibold text-ink hover:bg-pastel-teal/60 transition-colors"
          >
            <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
            Buka Halaman Publik
          </Link>
        </div>
      </div>
      {data.seller ? (
        <SellerPublicProfile {...data} seller={data.seller} />
      ) : (
        <div className="bg-surface border border-line rounded-[20px] p-10 text-center text-sm text-muted">
          Profil publik belum tersedia.
        </div>
      )}
    </div>
  );
}
