# Panduan Penyiapan & Migrasi Supabase — Pasa Prelove

## Urutan Migrasi SQL
1. `supabase/migrations/001_initial_schema.sql` — Skema dasar (`kecamatan`, `profiles`, `categories`, `listings`, `listing_images`, `reports`, `wa_clicks`) & trigger dasar.
2. `supabase/migrations/002_rls_and_storage.sql` — RLS dasar, RPC `record_wa_click`, dan bucket Storage `listing-images`.
3. `supabase/migrations/003_seed_data.sql` — Data awal 8 kategori & 11 kecamatan Kota Padang.
4. `supabase/migrations/004_ratings_and_super_admin.sql` — Kolom `role` & `is_active` pada `profiles`, tabel `transaction_codes` & `ratings`, serta RPC rating berbasis kode transaksi.
5. `supabase/migrations/005_separate_admin_role.sql` — Pemisahan murni peran admin dari penjual dan fungsi `is_active_seller` untuk baca publik (`anon`).
6. `supabase/migrations/006_donations_leaderboard.sql` — **(BARU)** Tabel `donations`, RLS donasi (`verified` publik, `pending` konfirmasi masuk, kelola khusus admin/super_admin), dan fungsi RPC `get_donation_leaderboard`.

*(Versi gabungan seluruh migrasi tersedia di `supabase/schema_all.sql`.)*
