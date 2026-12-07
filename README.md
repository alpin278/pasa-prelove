# Pasa Prelove

Platform web jual beli barang preloved khusus **Kota Padang** (Fase 1: Function).
Dibangun dengan Next.js App Router, TypeScript, Tailwind CSS v4 (dengan token warna & font dari `DESIGN.md`), Bootstrap Icons, dan Supabase (Postgres, Auth, Storage, RLS).

## Fitur Fase Function yang Sudah Dibangun

1. **Skema Database & RLS Supabase** (`supabase/migrations/` & `supabase/schema_all.sql`)
   - Tabel: `profiles`, `categories`, `kecamatan`, `listings`, `listing_images`, `reports`, `wa_clicks`.
   - Row Level Security (RLS) penuh sesuai `PRD.md`:
     - Listing aktif & terjual bisa dibaca publik; listing `diturunkan` hanya pemilik & admin.
     - Penjual hanya dapat menulis/mengubah/menghapus listing miliknya sendiri (dan tidak dapat menayangkan ulang listing yang diturunkan admin).
     - `public_profiles` view hanya mengekspos `nama`, `kecamatan`, `foto_url`, `dibuat_pada` — kolom `whatsapp` tidak pernah terbuka ke publik.
     - Laporan (`reports`) bisa dibuat publik tanpa akun, hanya admin yang bisa membaca/mengelola.
     - Trigger otomatis: maksimal 8 foto per listing, auto-buat profil saat daftar, auto-sembunyikan listing setelah 3 laporan.
   - Data awal: 8 kategori + 11 kecamatan Kota Padang.
   - Bucket Storage `listing-images` dengan kebijakan folder per `auth.uid()`.

2. **Autentikasi Penjual & Perlindungan Rute**
   - Halaman `/masuk` dan `/daftar` dengan validasi nomor WhatsApp format internasional `62` dan pilihan 11 kecamatan Kota Padang.
   - Perlindungan rute `/dashboard/*` (khusus login) dan `/admin/*` (khusus peran `admin`) di `src/middleware.ts` dan Server Component layout.

3. **CRUD Listing & Kompresi Foto di Klien**
   - Dashboard penjual (`/dashboard`): ringkasan statistik, daftar barang, klik WhatsApp per listing.
   - Tambah (`/dashboard/tambah`), Ubah (`/dashboard/ubah/[id]`), Hapus, Tandai Terjual, Perbarui 30 hari untuk listing kedaluwarsa.
   - Kompresi foto di sisi klien (`src/lib/imageCompression.ts`) via HTML5 Canvas ke WebP/JPEG target di bawah 300 KB, maksimal 8 foto, diunggah ke Supabase Storage.

4. **Halaman Publik & Pelacakan Klik WhatsApp**
   - Beranda (`/`): pencarian, daftar kategori, listing terbaru.
   - Jelajah (`/jelajah`): pencarian kata kunci, filter kategori, rentang harga, kondisi, 11 kecamatan Kota Padang, hanya bisa nego, dan urutan (terbaru, termurah, termahal).
   - Detail barang (`/barang/[slug]`): SSR + metadata SEO + JSON-LD `Product`, galeri foto, tombol WhatsApp (`POST /api/wa-click` → RPC `record_wa_click` → catat ke `wa_clicks` & buka `wa.me` berisi pesan template).
   - Profil publik penjual (`/penjual/[id]`): hanya menampilkan nama, kecamatan, foto, dan daftar barang aktifnya.

## Menjalankan Secara Lokal

1. Salin `.env.local.example` menjadi `.env.local` dan isi kredensial proyek Supabase Anda.
2. Jalankan `supabase/schema_all.sql` di Supabase SQL Editor.
3. Jalankan server pengembangan:

```bash
npm run dev
```
