import { isSupabaseConfigured } from "@/lib/supabase/config";

export function SetupNotice() {
  if (isSupabaseConfigured()) return null;

  return (
    <div className="max-w-6xl mx-auto px-4 pt-4">
      <div className="p-4 rounded-[16px] bg-pastel-orange border border-warning/40 text-sm text-ink">
        <p className="font-semibold">
          <i className="bi bi-exclamation-triangle mr-1.5" aria-hidden="true" />
          Supabase belum tersambung
        </p>
        <p className="text-muted mt-1">
          Salin <code>.env.local.example</code> menjadi <code>.env.local</code>,
          isi <code>NEXT_PUBLIC_SUPABASE_URL</code> dan{" "}
          <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, lalu jalankan skrip SQL di
          folder <code>supabase/migrations/</code>.
        </p>
      </div>
    </div>
  );
}
