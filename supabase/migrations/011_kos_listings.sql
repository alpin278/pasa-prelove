-- =============================================================================
-- Pasa Prelove — 011: Modul Info Kos (kos_listings, kos_reports, RLS, Storage)
-- =============================================================================

create table if not exists public.kos_listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null unique,
  title text not null,
  description text not null default '',
  price_monthly integer not null check (price_monthly > 0),
  kos_type text not null check (kos_type in ('putra','putri','campur')),
  address text not null,
  kecamatan text not null,
  nearest_campus text not null default 'lainnya',
  latitude double precision,
  longitude double precision,
  google_maps_url text,
  facilities text[] not null default '{}',
  bathroom text not null default 'luar' check (bathroom in ('dalam','luar')),
  electricity text not null default 'termasuk' check (electricity in ('termasuk','token')),
  rules text not null default '',
  whatsapp text not null,
  photos text[] not null default '{}',
  status text not null default 'tersedia' check (status in ('tersedia','penuh','diturunkan')),
  takedown_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists kos_listings_status_idx on public.kos_listings(status);
create index if not exists kos_listings_kecamatan_idx on public.kos_listings(kecamatan);
create index if not exists kos_listings_type_idx on public.kos_listings(kos_type);
create index if not exists kos_listings_price_idx on public.kos_listings(price_monthly);
create index if not exists kos_listings_campus_idx on public.kos_listings(nearest_campus);
create index if not exists kos_listings_owner_idx on public.kos_listings(owner_id);

-- Trigger: perbarui kolom updated_at saat kos diubah
create or replace function public.set_kos_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_kos_listings_updated_at on public.kos_listings;
create trigger trg_kos_listings_updated_at
  before update on public.kos_listings
  for each row
  execute function public.set_kos_updated_at();

-- RLS: kos_listings
alter table public.kos_listings enable row level security;
grant select, insert, update, delete on public.kos_listings to anon, authenticated, service_role;

drop policy if exists "kos publik baca" on public.kos_listings;
create policy "kos publik baca"
  on public.kos_listings
  for select
  using (status in ('tersedia', 'penuh'));

drop policy if exists "kos pemilik kelola" on public.kos_listings;
create policy "kos pemilik kelola"
  on public.kos_listings
  for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

drop policy if exists "kos admin penuh" on public.kos_listings;
create policy "kos admin penuh"
  on public.kos_listings
  for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "kos service role penuh" on public.kos_listings;
create policy "kos service role penuh"
  on public.kos_listings
  for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');

-- Tabel laporan kos (mengikuti pola public.reports untuk listing)
create table if not exists public.kos_reports (
  id uuid primary key default gen_random_uuid(),
  kos_id uuid not null references public.kos_listings(id) on delete cascade,
  pelapor_nama text not null,
  alasan text not null,
  status text not null default 'baru' check (status in ('baru', 'ditinjau', 'selesai')),
  dibuat_pada timestamptz not null default now()
);

create index if not exists idx_kos_reports_kos_id on public.kos_reports(kos_id);

alter table public.kos_reports enable row level security;
grant select, insert, update, delete on public.kos_reports to anon, authenticated, service_role;

drop policy if exists "kos_reports_insert_public" on public.kos_reports;
create policy "kos_reports_insert_public"
  on public.kos_reports
  for insert
  with check (true);

drop policy if exists "kos_reports_select_admin" on public.kos_reports;
create policy "kos_reports_select_admin"
  on public.kos_reports
  for select
  using (public.is_admin());

drop policy if exists "kos_reports_update_admin" on public.kos_reports;
create policy "kos_reports_update_admin"
  on public.kos_reports
  for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "kos_reports_delete_admin" on public.kos_reports;
create policy "kos_reports_delete_admin"
  on public.kos_reports
  for delete
  using (public.is_admin());

-- Storage RLS: izinkan pemilik mengunggah/mengelola foto kos di bucket listing-images folder kos/{owner_id}/
drop policy if exists "kos_images_storage_auth_insert" on storage.objects;
create policy "kos_images_storage_auth_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'listing-images'
    and (storage.foldername(name))[1] = 'kos'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

drop policy if exists "kos_images_storage_auth_update" on storage.objects;
create policy "kos_images_storage_auth_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (
      ((storage.foldername(name))[1] = 'kos' and (storage.foldername(name))[2] = auth.uid()::text)
      or public.is_admin()
    )
  );

drop policy if exists "kos_images_storage_auth_delete" on storage.objects;
create policy "kos_images_storage_auth_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (
      ((storage.foldername(name))[1] = 'kos' and (storage.foldername(name))[2] = auth.uid()::text)
      or public.is_admin()
    )
  );
