import type { Metadata } from "next";
import { KeranjangClient } from "@/components/KeranjangClient";

export const metadata: Metadata = {
  title: "Keranjang Minat",
};

export default function KeranjangPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Keranjang Minat
        </h1>
        <p className="text-sm text-muted">
          Daftar barang pilihan Anda tersimpan di peramban dan dikelompokkan per penjual.
        </p>
      </div>
      <KeranjangClient />
    </div>
  );
}
