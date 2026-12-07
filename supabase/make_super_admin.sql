-- =============================================================================
-- Pasa Prelove — Buat & Aktifkan Akun Super Admin Terpisah
-- Langkah:
-- 1. Di Supabase Dashboard -> Authentication -> Users -> Add user -> Create new user:
--    Masukkan Email & Password khusus Super Admin (centang Auto Confirm User).
-- 2. Ganti 'email-super-admin-anda@gmail.com' di bawah dengan email tersebut,
--    lalu klik Run di Supabase SQL Editor.
-- =============================================================================

INSERT INTO public.profiles (id, nama, whatsapp, kecamatan, peran, role, is_active)
SELECT
  u.id,
  'Super Admin',
  '628000000000',
  'Padang Barat',
  'super_admin',
  'super_admin',
  true
FROM auth.users u
WHERE lower(u.email) = lower('email-super-admin-anda@gmail.com')
ON CONFLICT (id) DO UPDATE
SET nama = 'Super Admin',
    role = 'super_admin',
    peran = 'super_admin',
    is_active = true;

-- Pastikan akun penjual "apin" tetap murni sebagai seller:
UPDATE public.profiles
SET role = 'seller',
    peran = 'seller'
WHERE id = '5a9f8ac7-b669-4480-ab5a-c83afb685cc6';

-- Verifikasi daftar akun & role:
SELECT u.email, p.nama, p.role, p.is_active
FROM public.profiles p
JOIN auth.users u ON u.id = p.id;
