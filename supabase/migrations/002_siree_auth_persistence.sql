-- ============================================================================
-- SIREE - Platform Rantai Pasok Perikanan B2B (PPS Kutaraja Lampulo, Banda Aceh)
-- Migration 002: Persistent Backend Auth Table (public.app_users)
-- Target: Supabase (PostgreSQL 15+)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.app_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('chef_sppg', 'cfo', 'logistics', 'admin')),
  mitra_id TEXT REFERENCES public.mitra(id) ON DELETE SET NULL,
  mitra_name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index case-insensitive untuk lookup login & cek duplikasi email registrasi
CREATE UNIQUE INDEX IF NOT EXISTS idx_app_users_email_lower
  ON public.app_users (LOWER(email));

CREATE INDEX IF NOT EXISTS idx_app_users_mitra_id
  ON public.app_users (mitra_id);

-- Aktifkan RLS tanpa policy baca publik/anon agar password_hash tidak pernah
-- terekspos lewat Supabase PostgREST. Koneksi backend Node.js (service role /
-- DB owner) mengakses tabel ini secara langsung untuk autentikasi JWT.
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
