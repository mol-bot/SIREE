-- ============================================================================
-- SIREE — Platform Rantai Pasok Perikanan B2B (PPS Kutaraja Lampulo, Banda Aceh)
-- Migration 001: Core Schema, PRD Traceability Tables, RLS Policies & Seed Data
-- Target: Supabase (PostgreSQL 15+)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. TABEL UTAMA
-- ============================================================================

-- 1.1 Mitra (Restoran, Hotel, Katering, Dapur SPPG/MBG Banda Aceh & Aceh Besar)
CREATE TABLE IF NOT EXISTS public.mitra (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('SPPG', 'HOTEL', 'RESTAURANT', 'CATERING')),
  address TEXT NOT NULL,
  district TEXT NOT NULL,
  pic_name TEXT NOT NULL,
  whatsapp TEXT NOT NULL,
  npwp TEXT,
  credit_verified BOOLEAN NOT NULL DEFAULT FALSE,
  top_days INTEGER NOT NULL DEFAULT 0 CHECK (top_days >= 0),
  credit_limit_rp BIGINT NOT NULL DEFAULT 50000000,
  credit_used_rp BIGINT NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'AKTIF',
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.2 Profiles (Terhubung ke auth.users Supabase)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('chef_sppg', 'cfo', 'logistics', 'admin')),
  mitra_id TEXT REFERENCES public.mitra(id) ON DELETE SET NULL,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.3 Products (4 Komoditas Inti Siree — Chilled & IQF, 100% Net Yield, 0% Glazing)
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  sku TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  fish_type TEXT NOT NULL CHECK (fish_type IN ('TONGKOL', 'KAKAP_MERAH', 'TENGGIRI', 'KERAPU')),
  category TEXT NOT NULL CHECK (category IN ('Chilled', 'IQF')),
  cut_spec TEXT NOT NULL DEFAULT 'Fillet Ready-to-Cook (Pin-Boned, 100% Net Yield, 0% Glazing)',
  pack_weight_kg NUMERIC(10, 2) NOT NULL DEFAULT 5.00,
  catalog_price_rp INTEGER NOT NULL CHECK (catalog_price_rp > 0),
  price_lock_rp INTEGER NOT NULL CHECK (price_lock_rp > 0),
  cold_storage_stock_kg NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (cold_storage_stock_kg >= 0),
  sni_score NUMERIC(3, 1) NOT NULL DEFAULT 8.4 CHECK (sni_score >= 7.0 AND sni_score <= 9.0),
  net_yield_ratio NUMERIC(4, 2) NOT NULL DEFAULT 0.50,
  img_whole TEXT NOT NULL,
  img_fillet TEXT NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.4 Contracts (Price Lock Contract 1–3 Bulan)
CREATE TABLE IF NOT EXISTS public.contracts (
  id TEXT PRIMARY KEY,
  mitra_id TEXT NOT NULL REFERENCES public.mitra(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  locked_price_rp INTEGER NOT NULL CHECK (locked_price_rp > 0),
  spot_price_rp INTEGER NOT NULL CHECK (spot_price_rp > 0),
  quota_kg NUMERIC(10, 2) NOT NULL CHECK (quota_kg > 0),
  used_kg NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (used_kg >= 0),
  duration_months INTEGER NOT NULL DEFAULT 3 CHECK (duration_months BETWEEN 1 AND 3),
  valid_until DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('PENDING', 'ACTIVE', 'TOPUP_REQUESTED', 'EXPIRED')),
  topup_requested BOOLEAN NOT NULL DEFAULT FALSE,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.5 Orders (Pesanan Masuk: Manual & Draft AI HITL + Direct On-Site Pickup)
CREATE TABLE IF NOT EXISTS public.orders (
  id TEXT PRIMARY KEY,
  order_code TEXT UNIQUE NOT NULL,
  mitra_id TEXT NOT NULL REFERENCES public.mitra(id) ON DELETE RESTRICT,
  source TEXT NOT NULL DEFAULT 'MANUAL' CHECK (source IN ('MANUAL', 'AI_DRAFT')),
  fulfillment_type TEXT NOT NULL DEFAULT 'COLD_CHAIN_DELIVERY' CHECK (fulfillment_type IN ('COLD_CHAIN_DELIVERY', 'DIRECT_PICKUP')),
  status TEXT NOT NULL DEFAULT 'CONFIRMED' CHECK (
    status IN ('DRAFT_AI', 'CONFIRMED', 'PROCESSING', 'PACKED_QC', 'IN_TRANSIT', 'READY_FOR_PICKUP', 'DITERIMA_DAPUR', 'PAID_CLOSED', 'DISPUTED', 'CANCELLED')
  ),
  delivery_slot TEXT NOT NULL,
  total_net_yield_kg NUMERIC(10, 2) NOT NULL CHECK (total_net_yield_kg > 0),
  actual_received_kg NUMERIC(10, 2),
  total_price_rp BIGINT NOT NULL CHECK (total_price_rp >= 0),
  items_json JSONB NOT NULL DEFAULT '[]'::JSONB,
  batch_code TEXT,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.6 Invoices (Tagihan, e-Faktur & SPPG Audit Pack)
CREATE TABLE IF NOT EXISTS public.invoices (
  id TEXT PRIMARY KEY,
  invoice_code TEXT UNIQUE NOT NULL,
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  mitra_id TEXT NOT NULL REFERENCES public.mitra(id) ON DELETE RESTRICT,
  tax_regime TEXT NOT NULL DEFAULT 'PPH_FINAL_05' CHECK (tax_regime IN ('PPH_FINAL_05', 'PPH_BADAN_PKP')),
  subtotal_rp BIGINT NOT NULL CHECK (subtotal_rp >= 0),
  tax_rp BIGINT NOT NULL CHECK (tax_rp >= 0),
  total_rp BIGINT NOT NULL CHECK (total_rp >= 0),
  payment_status TEXT NOT NULL DEFAULT 'MENUNGGU_PEMBAYARAN' CHECK (
    payment_status IN ('MENUNGGU_VERIFIKASI_CFO', 'MENUNGGU_PEMBAYARAN', 'JATUH_TEMPO', 'LUNAS', 'ESKALASI_CFO', 'DIBATALKAN')
  ),
  payment_method TEXT DEFAULT 'Belum Dibayar',
  due_date DATE NOT NULL,
  audit_checklist_json JSONB NOT NULL DEFAULT '{"surat_pesanan":true,"berita_acara_terima_berat":false,"draf_efaktur":false,"bukti_suhu_serah_terima":false}'::JSONB,
  eskalasi_cfo BOOLEAN NOT NULL DEFAULT FALSE,
  verified_by_cfo UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.7 Cold Chain Logs (Freezer -18°C s.d. -20°C & Cooler Box -2°C s.d. 0°C)
CREATE TABLE IF NOT EXISTS public.cold_chain_logs (
  id TEXT PRIMARY KEY,
  unit_name TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('CHILLED', 'FROZEN_IQF')),
  temperature_c NUMERIC(5, 2) NOT NULL,
  threshold_min_c NUMERIC(5, 2) NOT NULL,
  threshold_max_c NUMERIC(5, 2) NOT NULL,
  is_anomaly BOOLEAN NOT NULL DEFAULT FALSE,
  ice_gel_verified BOOLEAN NOT NULL DEFAULT FALSE,
  handover_verified BOOLEAN NOT NULL DEFAULT FALSE,
  order_id TEXT REFERENCES public.orders(id) ON DELETE SET NULL,
  batch_code TEXT,
  notes TEXT,
  verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.8 Agent Runs (Central Orchestrator Audit Trail & HITL Gate — Append-Only)
CREATE TABLE IF NOT EXISTS public.agent_runs (
  id TEXT PRIMARY KEY,
  correlation_id TEXT NOT NULL,
  agent_name TEXT NOT NULL CHECK (agent_name IN ('demand_auto_replenishment', 'billing_efaktur_audit', 'cold_chain_morning_route', 'siree_ai_concierge')),
  trigger_event TEXT NOT NULL CHECK (trigger_event IN ('STOCK_CHECK', 'ORDER_DELIVERED', 'COLD_CHAIN_CHECK', 'USER_CHAT_QUERY')),
  mitra_id TEXT REFERENCES public.mitra(id) ON DELETE SET NULL,
  order_id TEXT REFERENCES public.orders(id) ON DELETE SET NULL,
  execution_mode TEXT NOT NULL DEFAULT 'deterministic_fallback',
  input_snapshot_json JSONB NOT NULL DEFAULT '{}'::JSONB,
  payload_json JSONB NOT NULL,
  execution_steps_json JSONB NOT NULL DEFAULT '[]'::JSONB,
  guardrail_verified BOOLEAN NOT NULL DEFAULT TRUE,
  hitl_status TEXT NOT NULL CHECK (
    hitl_status IN (
      'MENUNGGU_PERSETUJUAN',
      'MENUNGGU_PERSETUJUAN_CHEF',
      'MENUNGGU_VERIFIKASI_CFO',
      'MENUNGGU_VERIFIKASI_LOGISTIK',
      'APPROVED',
      'EDITED_APPROVED',
      'REJECTED',
      'ESCALATED',
      'ESKALASI_ADMIN',
      'INFO_TERJAWAB'
    )
  ),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_by_name TEXT,
  reviewed_at TIMESTAMPTZ,
  review_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.9 Inbound QC Batches (SNI 2729:2021 >= 7 Hard Constraint)
CREATE TABLE IF NOT EXISTS public.inbound_batches (
  id TEXT PRIMARY KEY,
  batch_code TEXT UNIQUE NOT NULL,
  source_tpi TEXT NOT NULL DEFAULT 'PPS Kutaraja Lampulo, Banda Aceh',
  fish_type TEXT NOT NULL CHECK (fish_type IN ('TONGKOL', 'KAKAP_MERAH', 'TENGGIRI', 'KERAPU')),
  raw_weight_kg NUMERIC(10, 2) NOT NULL CHECK (raw_weight_kg > 0),
  net_fillet_kg NUMERIC(10, 2) NOT NULL CHECK (net_fillet_kg > 0),
  actual_yield_pct NUMERIC(5, 2) NOT NULL,
  sni_organoleptic_score NUMERIC(3, 1) NOT NULL CHECK (sni_organoleptic_score >= 7.0 AND sni_organoleptic_score <= 9.0),
  storage_mode TEXT NOT NULL CHECK (storage_mode IN ('Chilled', 'IQF')),
  qc_status TEXT NOT NULL DEFAULT 'QC_PASSED',
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.10 Zero Waste Monetization Logs (Maggot BSF & Pakan Ternak)
CREATE TABLE IF NOT EXISTS public.waste_monetization_logs (
  id TEXT PRIMARY KEY,
  batch_code TEXT NOT NULL,
  waste_weight_kg NUMERIC(10, 2) NOT NULL CHECK (waste_weight_kg > 0),
  buyer_partner TEXT NOT NULL,
  revenue_rp BIGINT NOT NULL DEFAULT 0,
  logged_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 1.11 Escalation Tickets (Agen 4 AI Concierge -> Admin Manusia via WhatsApp)
CREATE TABLE IF NOT EXISTS public.escalation_tickets (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  user_name TEXT NOT NULL,
  user_role TEXT NOT NULL,
  mitra_id TEXT REFERENCES public.mitra(id) ON DELETE SET NULL,
  current_page TEXT,
  question TEXT NOT NULL,
  reason TEXT NOT NULL,
  summary TEXT NOT NULL,
  whatsapp_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED')),
  resolved_by TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- 2. HELPER FUNCTIONS UNTUK ROW LEVEL SECURITY (RLS)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_user_mitra_id()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT mitra_id FROM public.profiles WHERE id = auth.uid();
$$;

-- ============================================================================
-- 3. AKTIVASI ROW LEVEL SECURITY (RLS) DI SEMUA TABEL
-- ============================================================================

ALTER TABLE public.mitra ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cold_chain_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inbound_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.waste_monetization_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.escalation_tickets ENABLE ROW LEVEL SECURITY;

-- Profiles: user membaca profilnya sendiri; admin melihat semua
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.current_user_role() = 'admin');

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Mitra: chef_sppg hanya melihat mitra miliknya; cfo/logistics/admin melihat semua
CREATE POLICY "mitra_select_scoped" ON public.mitra
  FOR SELECT USING (
    public.current_user_role() IN ('admin', 'cfo', 'logistics')
    OR id = public.current_user_mitra_id()
  );

CREATE POLICY "mitra_manage_admin" ON public.mitra
  FOR ALL USING (public.current_user_role() = 'admin');

-- Products: semua user terautentikasi dapat membaca katalog; hanya admin yang mengubah
CREATE POLICY "products_read_authenticated" ON public.products
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "products_write_admin" ON public.products
  FOR ALL USING (public.current_user_role() = 'admin');

-- Contracts: chef_sppg hanya mitra sendiri; cfo & admin akses penuh
CREATE POLICY "contracts_select_scoped" ON public.contracts
  FOR SELECT USING (
    public.current_user_role() IN ('admin', 'cfo')
    OR mitra_id = public.current_user_mitra_id()
  );

CREATE POLICY "contracts_insert_chef_or_cfo" ON public.contracts
  FOR INSERT WITH CHECK (
    public.current_user_role() IN ('admin', 'cfo')
    OR (public.current_user_role() = 'chef_sppg' AND mitra_id = public.current_user_mitra_id())
  );

CREATE POLICY "contracts_update_cfo_admin" ON public.contracts
  FOR UPDATE USING (public.current_user_role() IN ('admin', 'cfo'));

-- Orders: chef_sppg hanya mitra sendiri; logistics/cfo/admin baca; chef/logistics/admin update sesuai peran
CREATE POLICY "orders_select_scoped" ON public.orders
  FOR SELECT USING (
    public.current_user_role() IN ('admin', 'cfo', 'logistics')
    OR mitra_id = public.current_user_mitra_id()
  );

CREATE POLICY "orders_insert_chef_or_admin" ON public.orders
  FOR INSERT WITH CHECK (
    public.current_user_role() = 'admin'
    OR (public.current_user_role() = 'chef_sppg' AND mitra_id = public.current_user_mitra_id())
  );

CREATE POLICY "orders_update_authorized" ON public.orders
  FOR UPDATE USING (
    public.current_user_role() IN ('admin', 'logistics')
    OR (public.current_user_role() = 'chef_sppg' AND mitra_id = public.current_user_mitra_id())
  );

-- Invoices: chef_sppg hanya baca invoice miliknya; cfo & admin akses penuh verifikasi
CREATE POLICY "invoices_select_scoped" ON public.invoices
  FOR SELECT USING (
    public.current_user_role() IN ('admin', 'cfo')
    OR mitra_id = public.current_user_mitra_id()
  );

CREATE POLICY "invoices_manage_cfo_admin" ON public.invoices
  FOR ALL USING (public.current_user_role() IN ('admin', 'cfo'));

-- Cold Chain Logs: logistics & admin tulis/baca; chef_sppg & cfo baca untuk audit transparansi
CREATE POLICY "cold_chain_select_all_auth" ON public.cold_chain_logs
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "cold_chain_write_logistics_admin" ON public.cold_chain_logs
  FOR INSERT WITH CHECK (public.current_user_role() IN ('logistics', 'admin'));

CREATE POLICY "cold_chain_update_logistics_admin" ON public.cold_chain_logs
  FOR UPDATE USING (public.current_user_role() IN ('logistics', 'admin'));

-- Agent Runs: scoped by role & mitra; append-only (no DELETE policy)
CREATE POLICY "agent_runs_select_scoped" ON public.agent_runs
  FOR SELECT USING (
    public.current_user_role() IN ('admin', 'cfo', 'logistics')
    OR mitra_id = public.current_user_mitra_id()
  );

CREATE POLICY "agent_runs_update_hitl_scoped" ON public.agent_runs
  FOR UPDATE USING (
    public.current_user_role() = 'admin'
    OR (public.current_user_role() = 'chef_sppg' AND agent_name = 'demand_auto_replenishment' AND mitra_id = public.current_user_mitra_id())
    OR (public.current_user_role() = 'cfo' AND agent_name = 'billing_efaktur_audit')
    OR (public.current_user_role() = 'logistics' AND agent_name = 'cold_chain_morning_route')
  );

-- Inbound & Waste Logs: baca untuk audit, tulis untuk admin/logistics
CREATE POLICY "inbound_select_auth" ON public.inbound_batches
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "inbound_write_admin" ON public.inbound_batches
  FOR ALL USING (public.current_user_role() = 'admin');

CREATE POLICY "waste_select_auth" ON public.waste_monetization_logs
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "waste_write_admin" ON public.waste_monetization_logs
  FOR ALL USING (public.current_user_role() = 'admin');

-- Escalation Tickets: user melihat tiketnya sendiri; admin/cfo melihat & menyelesaikan semua
CREATE POLICY "escalation_select_scoped" ON public.escalation_tickets
  FOR SELECT USING (
    public.current_user_role() IN ('admin', 'cfo')
    OR mitra_id = public.current_user_mitra_id()
  );

CREATE POLICY "escalation_insert_auth" ON public.escalation_tickets
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "escalation_update_admin_cfo" ON public.escalation_tickets
  FOR UPDATE USING (public.current_user_role() IN ('admin', 'cfo'));

-- ============================================================================
-- 4. SEED DATA REALISTIS BANDA ACEH & ACEH BESAR (PPS KUTARAJA LAMPULO)
-- ============================================================================

INSERT INTO public.mitra (id, name, type, address, district, pic_name, whatsapp, npwp, credit_verified, top_days, credit_limit_rp, credit_used_rp, status, lat, lng)
VALUES
  ('MITRA-BNA-001', 'Dapur SPPG Banda Aceh 01 (Syiah Kuala)', 'SPPG', 'Jl. Teuku Nyak Arief No. 48, Kopelma Darussalam, Kec. Syiah Kuala, Banda Aceh', 'Syiah Kuala, Banda Aceh', 'Ibu Cut Rahmawati (Pengelola SPPG)', '0812-6901-1101', '01.441.202.1-101.000', TRUE, 14, 150000000, 48500000, 'AKTIF', 5.5719, 95.3694),
  ('MITRA-AB-002', 'Dapur SPPG Aceh Besar (Darussalam)', 'SPPG', 'Jl. Inong Balee No. 12, Limpok, Kec. Darussalam, Kab. Aceh Besar', 'Darussalam, Aceh Besar', 'Bpk. Teuku Fauzan (Koordinator Gizi)', '0812-6901-1102', '01.441.202.2-101.000', TRUE, 14, 120000000, 31200000, 'AKTIF', 5.5653, 95.3772),
  ('MITRA-BNA-003', 'Hermes Palace Hotel Banda Aceh', 'HOTEL', 'Jl. T. Panglima Nyak Makam, Lambhuk, Kec. Ulee Kareng, Banda Aceh', 'Ulee Kareng, Banda Aceh', 'Chef Reza Aryandi (Executive Chef)', '0811-6802-203', '02.318.904.5-101.000', TRUE, 14, 100000000, 27600000, 'AKTIF', 5.5535, 95.3446),
  ('MITRA-BNA-004', 'Kyriad Muraya Hotel Aceh', 'HOTEL', 'Jl. Teuku Moh. Daud Beureueh No. 5, Simpang Lima, Banda Aceh', 'Kuta Alam, Banda Aceh', 'Chef Hendra Saputra (Sous Chef)', '0811-6802-204', '02.774.118.3-101.000', TRUE, 7, 80000000, 19800000, 'AKTIF', 5.5546, 95.3237),
  ('MITRA-BNA-005', 'Restoran Seafood Lampulo & Ulee Lheue', 'RESTAURANT', 'Jl. Sultan Iskandar Muda No. 88, Ulee Lheue, Kec. Meuraxa, Banda Aceh', 'Meuraxa, Banda Aceh', 'Bpk. Bang Yus (Owner & Kitchen Lead)', '0813-6012-5505', '03.112.660.9-101.000', FALSE, 0, 40000000, 8400000, 'AKTIF', 5.5608, 95.2869)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.products (id, sku, name, fish_type, category, cut_spec, pack_weight_kg, catalog_price_rp, price_lock_rp, cold_storage_stock_kg, sni_score, net_yield_ratio, img_whole, img_fillet, description)
VALUES
  ('tongkol-iqf', 'SKU-TGL-IQF-01', 'Ikan Tongkol / Suree Fillet (IQF)', 'TONGKOL', 'IQF', 'Fillet Ready-to-Cook IQF, Pin-Boned Bebas Duri, 100% Net Yield, 0% Glazing', 10, 74000, 62000, 420, 8.5, 0.50, './assets/tongkol_utuh.png', './assets/tongkol_fillet.png', 'Ikan tongkol (suree) segar tangkapan perairan Aceh dari PPS Kutaraja Lampulo, diproses fillet bebas duri dan dibekukan cepat IQF -18°C s.d. -20°C.'),
  ('tongkol-chilled', 'SKU-TGL-CHL-02', 'Ikan Tongkol / Suree Fillet (Chilled)', 'TONGKOL', 'Chilled', 'Fillet Segar Chilled (-2°C s.d. 0°C), Vakum Harian, 100% Net Yield', 5, 78000, 66000, 85, 8.6, 0.50, './assets/tongkol_utuh.png', './assets/tongkol_fillet.png', 'Fillet tongkol segar harian tanpa beku untuk kuah asam keueng, tumis, dan siklus menu harian SPPG Banda Aceh.'),
  ('kakap-chilled', 'SKU-KKP-CHL-03', 'Ikan Kakap Merah Fillet (Chilled)', 'KAKAP_MERAH', 'Chilled', 'Skin-on / Skinless Fillet Chilled, Pin-Boned, 100% Net Yield', 5, 118000, 98000, 145, 8.4, 0.50, './assets/kakap_utuh.png', './assets/kakap_fillet.png', 'Kakap merah tangkapan laut dalam Pulo Aceh dengan daging putih kenyal manis, lulus skor organoleptik SNI 2729:2021.'),
  ('kakap-iqf', 'SKU-KKP-IQF-04', 'Ikan Kakap Merah Fillet (IQF)', 'KAKAP_MERAH', 'IQF', 'Fillet IQF Vakum 1 kg x 5 Pack, 100% Net Yield, 0% Glazing', 5, 114000, 95000, 260, 8.4, 0.50, './assets/kakap_utuh.png', './assets/kakap_fillet.png', 'Buffer stock fillet kakap merah beku cepat untuk proteksi harga kontrak 1–3 bulan hotel dan restoran.'),
  ('tenggiri-iqf', 'SKU-TGR-IQF-05', 'Ikan Tenggiri Fillet / Steak (IQF)', 'TENGGIRI', 'IQF', 'Steak & Fillet Bebas Duri IQF, 100% Net Yield, 0% Glazing', 5, 112000, 95000, 210, 8.5, 0.50, './assets/tenggiri_utuh.png', './assets/tenggiri_fillet.png', 'Tenggiri segar Lampulo bertekstur padat untuk steak panggang, gulai Aceh, dan olahan protein tinggi SPPG.'),
  ('kerapu-iqf', 'SKU-KRP-IQF-06', 'Ikan Kerapu Fillet Premium (IQF)', 'KERAPU', 'IQF', 'Fillet Fine-Dining Pin-Boned IQF, 100% Net Yield, 0% Glazing', 5, 152000, 128000, 110, 8.7, 0.50, './assets/kerapu_utuh.png', './assets/kerapu_fillet.png', 'Kerapu kualitas hotel berbintang dari perairan Sabang & Aceh Besar, siap porsi untuk kukus, tim, dan pan-seared.')
ON CONFLICT (id) DO NOTHING;
