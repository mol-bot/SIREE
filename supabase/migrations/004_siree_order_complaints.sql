-- Migration 004: Persist complaint category & notes on orders when status becomes DISPUTED
-- Idempotent migration for PostgreSQL / Supabase

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS complaint_category TEXT,
  ADD COLUMN IF NOT EXISTS complaint_notes TEXT;
