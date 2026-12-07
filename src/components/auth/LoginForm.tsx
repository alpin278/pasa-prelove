"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction, type AuthActionState } from "@/app/actions/auth";

const initialState: AuthActionState = {};

export function LoginForm({ nextPath }: { nextPath: string }) {
  const [state, formAction, pending] = useActionState(
    loginAction,
    initialState
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={nextPath} />

      {state.error && (
        <div className="p-3 rounded-[12px] bg-danger/10 border border-danger/30 text-danger text-sm">
          {state.error}
        </div>
      )}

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
          autoComplete="current-password"
          placeholder="Masukkan kata sandi"
          className="w-full px-3.5 py-2.5 rounded-[12px] border border-line bg-surface text-ink focus:outline-none focus:ring-2 focus:ring-brand-500"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="w-full py-2.5 px-4 rounded-[12px] bg-brand-600 hover:opacity-95 active:scale-[0.99] disabled:opacity-60 text-white font-semibold transition-[transform,opacity] duration-150 cursor-pointer"
      >
        {pending ? "Memproses..." : "Masuk"}
      </button>

      <p className="text-sm text-center text-muted">
        Belum punya akun penjual?{" "}
        <Link href="/daftar" className="text-brand-700 font-semibold hover:underline">
          Daftar sekarang
        </Link>
      </p>
    </form>
  );
}
