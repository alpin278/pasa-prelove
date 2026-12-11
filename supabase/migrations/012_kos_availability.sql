-- =============================================================================
-- Pasa Prelove -- 012: Ketersediaan kamar kos (sisa kamar)
-- =============================================================================

alter table public.kos_listings
  add column if not exists rooms_total integer
    check (rooms_total is null or rooms_total >= 1),
  add column if not exists rooms_available integer
    check (rooms_available is null or rooms_available >= 0),
  add column if not exists availability_updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'kos_rooms_available_lte_total'
      and conrelid = 'public.kos_listings'::regclass
  ) then
    alter table public.kos_listings
      add constraint kos_rooms_available_lte_total
      check (
        rooms_total is null
        or rooms_available is null
        or rooms_available <= rooms_total
      );
  end if;
end $$;

-- Kos lama yang belum punya data kamar dianggap baru diperbarui saat migrasi berjalan
update public.kos_listings
set availability_updated_at = updated_at
where availability_updated_at > updated_at;
