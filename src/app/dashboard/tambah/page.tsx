import type { Metadata } from "next";
import { requireSeller } from "@/lib/auth";
import { getCategories, getKecamatanList } from "@/lib/queries";
import { ListingForm } from "@/components/dashboard/ListingForm";

export const metadata: Metadata = {
  title: "Tambah Barang",
};

export default async function TambahListingPage() {
  const [{ user, profile }, categories, kecamatanList] = await Promise.all([
    requireSeller("/dashboard/tambah"),
    getCategories(),
    getKecamatanList(),
  ]);

  const realCategories = categories.filter(
    (c) => !c.id.startsWith("default-")
  );

  return (
    <div className="bg-surface border border-line rounded-[20px] p-6">
      <h1 className="font-display text-2xl font-bold text-ink mb-1">
        Tambah Barang Preloved
      </h1>
      <p className="text-sm text-muted mb-6">
        Barang langsung tayang selama 30 hari di Pasa Prelove Kota Padang.
      </p>

      {realCategories.length === 0 ? (
        <div className="p-4 rounded-[12px] bg-pastel-orange text-sm text-ink">
          Data kategori belum tersedia di database Supabase. Pastikan file{" "}
          <code>supabase/migrations/003_seed_data.sql</code> sudah dijalankan.
        </div>
      ) : (
        <ListingForm
          mode="create"
          userId={user.id}
          categories={realCategories}
          kecamatanList={kecamatanList}
          defaultKecamatan={profile?.kecamatan}
        />
      )}
    </div>
  );
}
