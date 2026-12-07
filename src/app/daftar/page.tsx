import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Daftar Penjual",
};

export default function DaftarPage() {
  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-surface border border-line rounded-[20px] p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-ink mb-1">
          Daftar Akun Penjual
        </h1>
        <p className="text-sm text-muted mb-6">
          Gratis tanpa biaya langganan. Listing langsung tayang di seluruh Kota Padang.
        </p>
        <RegisterForm />
      </div>
    </div>
  );
}
