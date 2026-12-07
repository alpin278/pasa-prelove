/**
 * Daftar rute autentikasi Pasa Prelove yang tampil bersih tanpa
 * Navbar utama, MobileBottomNav, dan Footer.
 *
 * Kelola daftar rute auth di satu tempat agar konsisten di seluruh shell.
 */
export const AUTH_ROUTE_PREFIXES = [
  "/masuk",
  "/daftar",
  "/auth",
  "/lupa-sandi",
  "/reset-sandi",
  "/lupa-password",
  "/reset-password",
] as const;

export function isAuthRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const normalized =
    pathname.endsWith("/") && pathname.length > 1
      ? pathname.slice(0, -1)
      : pathname;

  return AUTH_ROUTE_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}
