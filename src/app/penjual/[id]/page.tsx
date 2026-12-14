import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSellerPublicData } from "@/lib/queries";
import { SellerPublicProfile } from "@/components/SellerPublicProfile";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const { seller } = await getSellerPublicData(id);
  if (!seller) {
    return { title: "Penjual Tidak Ditemukan" };
  }
  return {
    title: `${seller.nama}, Penjual di ${seller.kecamatan}`,
    description: `Lihat daftar barang preloved aktif dan ulasan transaksi dari ${seller.nama} di ${seller.kecamatan}, Kota Padang.`,
  };
}

export default async function ProfilPublikPenjualPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getSellerPublicData(id);

  if (!data.seller) {
    notFound();
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <SellerPublicProfile {...data} seller={data.seller} />
    </div>
  );
}
