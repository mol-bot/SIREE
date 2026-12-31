-- ============================================================================
-- SIREE - Platform Rantai Pasok Perikanan B2B (PPS Kutaraja Lampulo, Banda Aceh)
-- Migration 003: Non-Agent Audit Trail Reviewer Name Columns
-- Target: Supabase (PostgreSQL 15+)
-- ============================================================================

ALTER TABLE public.contracts
  ADD COLUMN IF NOT EXISTS approved_by_name TEXT;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS approved_by_name TEXT;

ALTER TABLE public.invoices
  ADD COLUMN IF NOT EXISTS verified_by_cfo_name TEXT;

ALTER TABLE public.cold_chain_logs
  ADD COLUMN IF NOT EXISTS verified_by_name TEXT;
