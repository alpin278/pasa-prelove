import type { Metadata } from "next";
import Link from "next/link";
import { requireSeller } from "@/lib/auth";
import { getKecamatanList } from "@/lib/queries";
import { KosForm } from "@/components/dashboard/KosForm";

export const metadata: Metadata = {
  title: "Tambah Info Kos — Dashboard",
};

export default async function TambahKosPage() {
  const [{ user, profile }, kecamatanList] = await Promise.all([
    requireSeller("/dashboard/kos/tambah"),
    getKecamatanList(),
  ]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Pasang Info Kos Baru
          </h1>
          <p className="text-sm text-muted">
            Lengkapi informasi kamar, fasilitas, dan lokasi agar pencari kos
            mudah menghubungi Anda via WhatsApp.
          </p>
        </div>
        <Link
          href="/dashboard/kos"
          className="px-3.5 py-2 rounded-[12px] border border-line text-xs font-semibold text-ink hover:border-brand-500 shrink-0"
        >
          Kembali
        </Link>
      </div>

      <div className="bg-surface border border-line rounded-[20px] p-5 md:p-6">
        <KosForm
          mode="create"
          userId={user.id}
          kecamatanList={kecamatanList}
          defaultKecamatan={profile?.kecamatan}
          defaultWhatsapp={profile?.whatsapp}
        />
      </div>
    </div>
  );
}
