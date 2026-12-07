import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { getSupabaseConfig, isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

type CookieToSet = {
  name: string;
  value: string;
  options: CookieOptions;
};

/**
 * Endpoint logout server-side untuk memastikan supabase.auth.signOut() dipanggil
 * dan SEMUA cookie sesi Supabase (sb-*-auth-token, pecahan .0/.1, code-verifier)
 * benar-benar dihapus pada response header.
 */
export async function POST(request: NextRequest) {
  const response = NextResponse.json(
    { ok: true },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    }
  );

  if (isSupabaseConfigured()) {
    const { url, anonKey } = getSupabaseConfig();
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    });

    try {
      await supabase.auth.signOut();
    } catch {
      // Tetap lanjut hapus cookie sesi di bawah
    }
  }

  // Pastikan semua cookie sesi sb-* (termasuk chunk .0, .1, dst.) benar-benar terhapus
  for (const cookie of request.cookies.getAll()) {
    if (cookie.name.startsWith("sb-")) {
      response.cookies.set(cookie.name, "", {
        path: "/",
        maxAge: 0,
        expires: new Date(0),
      });
    }
  }

  return response;
}
