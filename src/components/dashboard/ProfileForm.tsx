"use client";

import { useActionState, useState } from "react";
import {
  updateProfileAction,
  type AuthActionState,
} from "@/app/actions/auth";
import { KECAMATAN_PADANG } from "@/lib/constants";
import type { Profile } from "@/lib/types";
import { CustomSelect } from "@/components/ui/CustomSelect";

const initialState: AuthActionState = {};

export function ProfileForm({ profile }: { profile: Profile }) {
  const [kecamatan, setKecamatan] = useState(profile.kecamatan);
  const [state, formAction, pending] = useActionState(
    updateProfileAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4 max-w-lg">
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
        <label htmlFor="nama" className="block text-sm font-semibold text-ink mb-1">
          Nama Penjual / Toko
        </label>
        <input
          id="nama"
          name="nama"
          type="text"
          required
          defaultValue={profile.nama}
          className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <div>
        <label
          htmlFor="whatsapp"
          className="block text-sm font-semibold text-ink mb-1"
        >
          Nomor WhatsApp (Format 62)
        </label>
        <input
          id="whatsapp"
          name="whatsapp"
          type="tel"
          required
          defaultValue={profile.whatsapp}
          className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
        <p className="text-xs text-muted mt-1">
          Hanya dipakai untuk tautan wa.me. Tidak ditampilkan sebagai teks mentah di profil publik.
        </p>
      </div>

      <div>
        <label
          htmlFor="kecamatan"
          className="block text-sm font-semibold text-ink mb-1"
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
        className="px-5 py-2.5 rounded-[12px] bg-brand-600 hover:opacity-95 active:scale-[0.99] disabled:opacity-60 text-white font-semibold transition-[transform,opacity] duration-150 cursor-pointer"
      >
        {pending ? "Menyimpan..." : "Simpan Profil"}
      </button>
    </form>
  );
}
