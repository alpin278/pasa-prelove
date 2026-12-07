import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig, isSupabaseConfigured } from "./config";
import { isAdminRole } from "@/lib/constants";

type CookieToSet = {
  name: string;
  value: string;
  options: CookieOptions;
};

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  if (!isSupabaseConfigured()) {
    return supabaseResponse;
  }

  const { url, anonKey } = getSupabaseConfig();

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: CookieToSet[]) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;

  const isDashboardRoute = pathname.startsWith("/dashboard");
  const isAdminRoute = pathname.startsWith("/admin");
  const isAuthPage = pathname === "/masuk" || pathname === "/daftar";

  if ((isDashboardRoute || isAdminRoute) && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/masuk";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && (isDashboardRoute || isAdminRoute || isAuthPage)) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, peran, is_active")
      .eq("id", user.id)
      .single();

    const effectiveRole = profile?.role ?? profile?.peran;
    const userIsAdmin = isAdminRole(effectiveRole) && profile?.is_active !== false;

    // Akun admin / super_admin dipisahkan murni dari dashboard penjual
    if (isDashboardRoute && userIsAdmin) {
      const adminUrl = request.nextUrl.clone();
      adminUrl.pathname = "/admin";
      adminUrl.search = "";
      return NextResponse.redirect(adminUrl);
    }

    // Rute /admin hanya untuk admin dan super_admin aktif
    if (isAdminRoute && !userIsAdmin) {
      const dashboardUrl = request.nextUrl.clone();
      dashboardUrl.pathname = "/dashboard";
      dashboardUrl.searchParams.set("galat", "khusus-admin");
      return NextResponse.redirect(dashboardUrl);
    }

    if (isAuthPage) {
      const targetUrl = request.nextUrl.clone();
      if (userIsAdmin) {
        targetUrl.pathname = "/admin";
        targetUrl.search = "";
      } else {
        const nextParam = request.nextUrl.searchParams.get("next");
        targetUrl.pathname =
          nextParam && nextParam.startsWith("/") && !nextParam.startsWith("/admin")
            ? nextParam
            : "/dashboard";
        targetUrl.search = "";
      }
      return NextResponse.redirect(targetUrl);
    }
  }

  return supabaseResponse;
}
