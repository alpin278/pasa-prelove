import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Masuk Penjual",
};

export default async function MasukPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const nextPath = params.next ?? "/dashboard";

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-surface border border-line rounded-[20px] p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-ink mb-1">
          Masuk ke Pasa Prelove
        </h1>
        <p className="text-sm text-muted mb-6">
          Kelola barang preloved Anda di Kota Padang. Pembeli tidak perlu akun untuk mencari barang.
        </p>
        <LoginForm nextPath={nextPath} />
      </div>
    </div>
  );
}
