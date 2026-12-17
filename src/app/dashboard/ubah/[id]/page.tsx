import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireSeller } from "@/lib/auth";
import { getCategories, getKecamatanList } from "@/lib/queries";
import { ListingForm } from "@/components/dashboard/ListingForm";
import type { Kondisi } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Ubah Barang",
};

export default async function UbahListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, profile } = await requireSeller(`/dashboard/ubah/${id}`);
  const supabase = await createClient();

  const [{ data: listing }, categories, kecamatanList] = await Promise.all([
    supabase
      .from("listings")
      // select * supaya kolom kelurahan ikut terbaca sesudah migrasi 014,
      // dan halaman tetap jalan sebelum migrasi (kelurahan belum ada)
      .select("*, listing_images(url, urutan)")
      .eq("id", id)
      .eq("seller_id", user.id)
      .single(),
    getCategories(),
    getKecamatanList(),
  ]);

  if (!listing) {
    notFound();
  }

  if (listing.status === "diturunkan") {
    redirect("/dashboard");
  }

  const imageUrls = [...(listing.listing_images ?? [])]
    .sort((a, b) => a.urutan - b.urutan)
    .map((img) => img.url);

  return (
    <div className="bg-surface border border-line rounded-[20px] p-6">
      <h1 className="font-display text-2xl font-bold text-ink mb-1">
        Ubah Barang
      </h1>
      <p className="text-sm text-muted mb-6">
        Perbarui informasi barang atau foto Anda.
      </p>

      <ListingForm
        mode="edit"
        userId={user.id}
        categories={categories}
        kecamatanList={kecamatanList}
        defaultKecamatan={profile?.kecamatan}
        initialData={{
          id: listing.id,
          judul: listing.judul,
          category_id: listing.category_id,
          harga: Number(listing.harga),
          bisa_nego: listing.bisa_nego,
          kondisi: listing.kondisi as Kondisi,
          kecamatan: listing.kecamatan,
          kelurahan: listing.kelurahan ?? null,
          deskripsi: listing.deskripsi,
          imageUrls,
        }}
      />
    </div>
  );
}
