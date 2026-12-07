"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { registerAction, type AuthActionState } from "@/app/actions/auth";
import { KECAMATAN_PADANG } from "@/lib/constants";
import { CustomSelect } from "@/components/ui/CustomSelect";

const initialState: AuthActionState = {};

export function RegisterForm() {
  const [kecamatan, setKecamatan] = useState("");
  const [state, formAction, pending] = useActionState(
    registerAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">
      {state.error && (
        <div className="p-3 rounded-[12px] bg-danger/10 border border-danger/30 text-danger text-sm">
          {state.error}
        </div>
      )}

      {state.message && (
        <div className="p-3 rounded-[12px] bg-pastel-green border border-accent-green/40 text-ink text-sm">
          {state.message}
        </div>
      )}

      <div>
        <label htmlFor="nama" className="block text-sm font-medium text-ink mb-1">
          Nama Penjual / Toko
        </label>
        <input
          id="nama"
          name="nama"
          type="text"
          required
          minLength={2}
          placeholder="Contoh: Uni Sari / Prelove Padang"
          className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div>
        <label htmlFor="email" className="block text-sm font-medium text-ink mb-1">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="nama@contoh.com"
          className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div>
        <label
          htmlFor="password"
          className="block text-sm font-medium text-ink mb-1"
        >
          Kata Sandi
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          placeholder="Minimal 6 karakter"
          className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div>
        <label
          htmlFor="whatsapp"
          className="block text-sm font-medium text-ink mb-1"
        >
          Nomor WhatsApp (Format 62)
        </label>
        <input
          id="whatsapp"
          name="whatsapp"
          type="tel"
          required
          placeholder="6281234567890"
          className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <p className="text-xs text-muted mt-1">
          Awali dengan 62 (misal 62812...). Nomor tidak ditampilkan sebagai teks mentah di halaman publik, hanya dipakai untuk tautan wa.me.
        </p>
      </div>

      <div>
        <label
          htmlFor="kecamatan"
          className="block text-sm font-medium text-ink mb-1"
        >
          Kecamatan di Kota Padang
        </label>
        <CustomSelect
          id="kecamatan"
          name="kecamatan"
          value={kecamatan}
          onChange={setKecamatan}
          triggerBg="surface"
          size="md"
          placeholder="Pilih kecamatan..."
          ariaLabel="Kecamatan di Kota Padang"
          defaultIcon="bi-geo-alt"
          options={KECAMATAN_PADANG.map((kec) => ({
            value: kec.nama,
            label: kec.nama,
            icon: "bi-geo-alt",
          }))}
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="w-full py-2.5 px-4 rounded-[12px] bg-brand-600 hover:opacity-95 active:scale-[0.99] disabled:opacity-60 text-white font-semibold transition-[transform,opacity] duration-150 cursor-pointer"
      >
        {pending ? "Mendaftarkan..." : "Daftar Sebagai Penjual"}
      </button>

      <p className="text-sm text-center text-muted">
        Sudah punya akun?{" "}
        <Link href="/masuk" className="text-brand-700 font-semibold hover:underline">
          Masuk di sini
        </Link>
      </p>
    </form>
  );
}
