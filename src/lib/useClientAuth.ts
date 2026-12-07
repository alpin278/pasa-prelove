"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isAdminRole } from "@/lib/constants";

export interface ClientAuthState {
  loaded: boolean;
  isLoggedIn: boolean;
  userId: string | null;
  nama: string | null;
  email: string | null;
  fotoUrl: string | null;
  role: string | null;
  isAdmin: boolean;
}

const GUEST_STATE: ClientAuthState = {
  loaded: true,
  isLoggedIn: false,
  userId: null,
  nama: null,
  email: null,
  fotoUrl: null,
  role: null,
  isAdmin: false,
};

const INITIAL_STATE: ClientAuthState = {
  ...GUEST_STATE,
  loaded: false,
};

let cachedState: ClientAuthState | null = null;
const listeners = new Set<(state: ClientAuthState) => void>();
let initStarted = false;
let authFetchSeq = 0;

function broadcast(next: ClientAuthState) {
  cachedState = next;
  for (const fn of listeners) fn(next);
}

/**
 * Bersihkan state auth klien secara sinkron agar Navbar & MobileBottomNav
 * langsung kembali ke tampilan tamu tanpa menunggu reload manual.
 */
export function clearClientAuthState() {
  authFetchSeq += 1;
  broadcast({ ...GUEST_STATE });
}

export async function refreshClientAuthState(): Promise<ClientAuthState> {
  const mySeq = ++authFetchSeq;

  if (!isSupabaseConfigured()) {
    const next = { ...GUEST_STATE };
    if (mySeq === authFetchSeq) broadcast(next);
    return next;
  }

  try {
    const supabase = createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (mySeq !== authFetchSeq) return cachedState ?? GUEST_STATE;

    if (error || !user) {
      broadcast({ ...GUEST_STATE });
      return GUEST_STATE;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("nama, foto_url, role, peran")
      .eq("id", user.id)
      .maybeSingle();

    if (mySeq !== authFetchSeq) return cachedState ?? GUEST_STATE;

    const resolvedRole = (profile?.role ?? profile?.peran ?? "seller") as string;
    const next: ClientAuthState = {
      loaded: true,
      isLoggedIn: true,
      userId: user.id,
      nama:
        (profile?.nama as string | null) ??
        (user.user_metadata?.nama as string | undefined) ??
        user.email?.split("@")[0] ??
        "Akun",
      email: user.email ?? null,
      fotoUrl: (profile?.foto_url as string | null) ?? null,
      role: resolvedRole,
      isAdmin: isAdminRole(resolvedRole),
    };
    broadcast(next);
    return next;
  } catch {
    if (mySeq === authFetchSeq) broadcast({ ...GUEST_STATE });
    return GUEST_STATE;
  }
}

export function clearBrowserSupabaseCookies() {
  if (typeof document === "undefined") return;
  const parts = document.cookie.split(";");
  for (const part of parts) {
    const eqIdx = part.indexOf("=");
    const name = (eqIdx >= 0 ? part.slice(0, eqIdx) : part).trim();
    if (name.startsWith("sb-")) {
      document.cookie = `${name}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
    }
  }
}

export function useClientAuth(): ClientAuthState {
  const [state, setState] = useState<ClientAuthState>(
    () => cachedState ?? INITIAL_STATE
  );

  useEffect(() => {
    listeners.add(setState);

    if (!initStarted && isSupabaseConfigured()) {
      initStarted = true;
      void refreshClientAuthState();

      try {
        const supabase = createClient();
        supabase.auth.onAuthStateChange((event, session) => {
          if (event === "SIGNED_OUT" || !session?.user) {
            clearClientAuthState();
            return;
          }
          if (
            event === "SIGNED_IN" ||
            event === "TOKEN_REFRESHED" ||
            event === "USER_UPDATED"
          ) {
            void refreshClientAuthState();
          }
        });
      } catch {
        // Abaikan bila gagal berlangganan auth
      }
    } else if (!initStarted) {
      initStarted = true;
      broadcast({ ...GUEST_STATE });
    } else if (cachedState) {
      setState(cachedState);
    }

    return () => {
      listeners.delete(setState);
    };
  }, []);

  return state;
}
