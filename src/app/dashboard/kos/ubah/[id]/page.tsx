import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireSeller } from "@/lib/auth";
import { getKecamatanList } from "@/lib/queries";
import type { KosBathroom, KosElectricity, KosType } from "@/lib/kos";
import { KosForm } from "@/components/dashboard/KosForm";

export const metadata: Metadata = {
  title: "Ubah Info Kos — Dashboard",
};

export default async function UbahKosPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [{ user }, kecamatanList] = await Promise.all([
    requireSeller(`/dashboard/kos/ubah/${id}`),
    getKecamatanList(),
  ]);

  const supabase = await createClient();
  const { data: kos } = await supabase
    .from("kos_listings")
    .select("*")
    .eq("id", id)
    .eq("owner_id", user.id)
    .single();

  if (!kos) {
    notFound();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink">
            Ubah Info Kos
          </h1>
          <p className="text-sm text-muted">
            Perbarui detail kos <strong className="text-ink">{kos.title}</strong>.
          </p>
        </div>
        <Link
          href="/dashboard/kos"
          className="px-3.5 py-2 rounded-[12px] border border-line text-xs font-semibold text-ink hover:border-brand-500 shrink-0"
        >
          Kembali
        </Link>
      </div>

      {kos.status === "diturunkan" ? (
        <div className="p-5 rounded-[16px] bg-danger/10 border border-danger/30 text-sm text-danger space-y-1">
          <p className="font-semibold">
            Info kos ini sedang diturunkan oleh admin.
          </p>
          {kos.takedown_reason && (
            <p className="text-xs">Alasan: {kos.takedown_reason}</p>
          )}
        </div>
      ) : (
        <div className="bg-surface border border-line rounded-[20px] p-5 md:p-6">
          <KosForm
            mode="edit"
            userId={user.id}
            kecamatanList={kecamatanList}
            initialData={{
              id: kos.id,
              title: kos.title,
              description: kos.description ?? "",
              price_monthly: Number(kos.price_monthly),
              kos_type: kos.kos_type as KosType,
              address: kos.address,
              kecamatan: kos.kecamatan,
              nearest_campus: kos.nearest_campus ?? "lainnya",
              latitude:
                kos.latitude !== null && kos.latitude !== undefined
                  ? Number(kos.latitude)
                  : null,
              longitude:
                kos.longitude !== null && kos.longitude !== undefined
                  ? Number(kos.longitude)
                  : null,
              google_maps_url: kos.google_maps_url ?? null,
              facilities: Array.isArray(kos.facilities)
                ? kos.facilities.map(String)
                : [],
              bathroom: (kos.bathroom === "dalam"
                ? "dalam"
                : "luar") as KosBathroom,
              electricity: (kos.electricity === "token"
                ? "token"
                : "termasuk") as KosElectricity,
              rules: kos.rules ?? "",
              whatsapp: kos.whatsapp,
              rooms_total:
                kos.rooms_total !== null && kos.rooms_total !== undefined
                  ? Number(kos.rooms_total)
                  : null,
              rooms_available:
                kos.rooms_available !== null &&
                kos.rooms_available !== undefined
                  ? Number(kos.rooms_available)
                  : null,
              photos: Array.isArray(kos.photos) ? kos.photos.map(String) : [],
            }}
          />
        </div>
      )}
    </div>
  );
}
