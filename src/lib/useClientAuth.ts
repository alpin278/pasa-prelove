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
  role: string | null;
  isAdmin: boolean;
}

const DEFAULT_STATE: ClientAuthState = {
  loaded: false,
  isLoggedIn: false,
  userId: null,
  nama: null,
  role: null,
  isAdmin: false,
};

let cachedState: ClientAuthState | null = null;
const listeners = new Set<(state: ClientAuthState) => void>();
let initStarted = false;

function broadcast(next: ClientAuthState) {
  cachedState = next;
  for (const fn of listeners) fn(next);
}

async function fetchAuthState() {
  if (!isSupabaseConfigured()) {
    broadcast({ ...DEFAULT_STATE, loaded: true });
    return;
  }

  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      broadcast({ ...DEFAULT_STATE, loaded: true });
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("nama, role, peran")
      .eq("id", user.id)
      .maybeSingle();

    const resolvedRole = (profile?.role ?? profile?.peran ?? "seller") as string;
    broadcast({
      loaded: true,
      isLoggedIn: true,
      userId: user.id,
      nama: (profile?.nama as string | null) ?? user.email?.split("@")[0] ?? "Akun",
      role: resolvedRole,
      isAdmin: isAdminRole(resolvedRole),
    });
  } catch {
    broadcast({ ...DEFAULT_STATE, loaded: true });
  }
}

export function useClientAuth(): ClientAuthState {
  const [state, setState] = useState<ClientAuthState>(
    () => cachedState ?? DEFAULT_STATE
  );

  useEffect(() => {
    listeners.add(setState);

    if (!initStarted && isSupabaseConfigured()) {
      initStarted = true;
      void fetchAuthState();

      try {
        const supabase = createClient();
        supabase.auth.onAuthStateChange(() => {
          void fetchAuthState();
        });
      } catch {
        // Abaikan bila gagal berlangganan auth
      }
    } else if (!initStarted) {
      initStarted = true;
      broadcast({ ...DEFAULT_STATE, loaded: true });
    } else if (cachedState) {
      setState(cachedState);
    }

    return () => {
      listeners.delete(setState);
    };
  }, []);

  return state;
}
