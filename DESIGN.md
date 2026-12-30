# DESIGN.md: Siree B2B Fishery Supply Chain & Multi-Agent HITL Platform (v3 — Figma Sync)

## Brand Identity & Architecture Direction

- **Brand Concept:** The Flow of Trust
- **Tagline:** Connecting the Ocean to Every Kitchen.
- **Operating Hub:** Modern Processing Hub PPS Kutaraja Lampulo, Banda Aceh & Aceh Besar
- **Theme Mode:** Pure Light Mode (*Natural Maritime* Enterprise B2B — locked per user decision & 7-screen Figma source `8DuqZfkIz3eemKcrGSArNJ`)
- **7-Screen Figma Architecture:**
  1. `2:5` **Beranda B2B Seafood (`view-home`)** — Full-bleed rounded Hero Banner with 4 floating parallax chips, 5 Commodity Circles, 4 Ready-to-Ship Morning SKUs, 4 Value Pillars, 90-Day Price Lock CTA Banner.
  2. `2:370` **Ringkasan & Multi-Agent (`view-overview`)** — 4 Operational KPIs, Central Orchestrator 5-Step Execution Stepper, Agen 1 HITL Draft Table (inline qty edit + 1-click approve), Agen 2 & Agen 3 Quick Cards, Consumption Trend Animated Curve Chart, and Admin Escalation Tickets Table.
  3. `2:714` **Katalog Ready-to-Cook (`view-catalog`)** — Filter pills (`Semua (6)`, `IQF`, `Chilled`), Grid / B2B Table toggle, 6 SKU cards (PRD v2.0 locked pricing) with Whole/Fillet toggle, quota progress bar, `Smart Reorder (25 kg)`, and `+ Keranjang`.
  4. `2:1079` **Kontrak Price Lock (`view-contracts`)** — Active contract quota warning banner (`>= 80%`) + inline CFO Top-Up input, Spot vs Price Lock Animated Curve Chart, Deterministic Savings Calculator, and New Contract Form.
  5. `2:1294` **Cold-Chain & Rute Pagi (`view-coldchain`)** — Live Reefer Cabin Temp badge, Agen 3 HITL Handover Card (mandatory Reusable Ice Gel check + temp), 24-Hour Cold-Chain Animated Curve Chart, Morning Route (`05.00 WIB`) & Direct Pickup Gate Code Generator (`LMP-PICK-*`), and 4-Hour Freezer/Cooler Log Table.
  6. `2:1546` **e-Faktur & Audit SPPG (`view-billing`)** — 1-click `Unduh Paket Audit SPPG (4 Dokumen)`, Agen 2 HITL Weight Discrepancy Escalation Banner, and filterable Invoice & e-Faktur Table (`Lihat e-Faktur`, `Bayar Tagihan`, `Cetak e-Faktur`).
  7. `2:1748` **Hub Lampulo & ESG (`view-hub`)** — Inbound TPI & Hard-Block QC SNI (`Simulasi SNI 8.6` / `Simulasi SNI 6.4 (422)`), Actual Net Yield (45%–58%) & Zero Waste Maggot BSF Control, and Deterministic ESG Calculator (`Ekspor CSV`, `Sertifikat Dapur Hijau`).

## Natural Maritime Color System (Light Enterprise B2B)

### Primary Brand & Actions
- **Deep Ocean:** `#123B4A` (`12.0:1 AAA` on white) — Wordmark, display/section headings, Hero left gradient scrim, Slim Dark Footer.
- **Marine Primary Action:** `#155B78` (`7.65:1 AAA` on white) — Primary buttons (`Cari`, `Jalankan Cek Stok Agen 1`, `+ Keranjang`, `Setujui 1-Klik`), Search pill border, active Portal Nav underline, breadcrumbs.
- **Ocean Teal:** `#0F766E` (`5.47:1 AA` on white) — Live sensor status dots, AI Orchestrator / HITL badges, SNI & ESG accents.

### Supporting Maritime & Surfaces
- **Storefront Canvas:** `#FFFFFF` (Beranda)
- **Workspace Canvas:** `#F5F8F9` (Operational Views & Slim Utility Bar)
- **Card Surface:** `#FFFFFF` with `1px solid #DCE6E8` border
- **Soft Callout / Banner:** `#DEEEF3` (Price Lock 90-Day Banner)
- **Subtle Tinted Surface:** `#EDF4F6` (Product thumbnail stage, stepper steps)
- **Marine Blue:** `#286B80`, **Eucalyptus:** `#86A99C`, **Sea Glass:** `#B0CEC4`, **Salt Mist:** `#F2F6F4`
- **Text Hierarchy:** Heading `#123B4A`, Body `#3F5057` (`8.2:1 AAA`), Secondary/Muted `#566062` (`6.3:1 AA`)

### Semantic & State Mapping (WCAG AA >= 4.5:1, paired with label & icon)
- **Success:** Text `#1B5C40` / BG `#EAF5EF` / Border `#B9DDCB`
- **Warning / HITL Pending:** Text `#7A4608` (or `#123B4A`) / BG `#FEF7E0` / Border `#E8C97A`
- **Quota Warning (`>= 80%`):** Text `#9A3412` / Bar `#C2591A`
- **Danger / SNI Reject / Breach:** Text `#8F2929` / BG `#FDECEC` / Border `#F3C2C2`
- **Info / Waiting Payment:** Text `#155B78` / BG `#EAF3F6` / Border `#C0DCE4`

## Three-Role Typography System

1. **Brand Display (`>= 28px`, Hero Editorial):** `'Ortica Linear', 'Newsreader', Georgia, serif` (600/700 on Hero `44px / 52px`). Wordmark uses `'Plus Jakarta Sans'` / `'Source Sans 3'` ExtraBold (`27px`, tracking `-0.6px`).
2. **Interface UI & Operational Headings:** `'Source Sans 3', system-ui, sans-serif` (400 / 600 / 700) with `font-variant-numeric: tabular-nums`. Operational H1 `33px / 38px` bold `#123B4A`.
3. **Technical Identifiers:** `'IBM Plex Mono', monospace` (400 / 500 / 600) strictly for breadcrumbs, SKU, Batch ID, sensor temperatures (`-18.5°C`, `-1.2°C`), Gate Codes, and e-Faktur codes.

## Custom SVG Assets & Purposeful Motion System (`public/motion.js`)

- **Primary Curve:** `cubic-bezier(0.22, 1, 0.36, 1)` (crisp launch, calm settle; exits 30% faster).
- **Mouse-Reactive Spring Parallax:** Lerped pointer tracking on Hero floating metric chips (`-18°C IQF Certified`, `SNI 2729:2021`, `100% Net Yield`, `Tiba 05.00 WIB`) on fine-pointer desktop screens.
- **Ambient Cold-Chain Orbs & Organic Wave Lines:** Soft translucent `Ocean Teal` & `Sea Glass` floating orbs and ultra-thin SVG maritime wave paths in Hero/header backdrop.
- **Self-Drawing SVG Line-Art, Logo Reveal & Micro-Loaders:** Path-draw animation on the 4-layer Siree wave mark, Cold-Chain flow line-art (`PPS Lampulo -> Dapur`), and wave micro-loader during AI Orchestrator runs.
- **Animated SVG Data Curves:** Smooth `stroke-dashoffset` left-to-right path draw with interactive tooltips for Consumption Trend (Agen 1), Spot vs Price Lock Comparison, and 24-Hour Cold-Chain Temperature Log.
- **Tactile Micro-Interactions:** Spring press feedback, icon hover glide/spin, live sensor & `"Tanya Siree AI"` radar pulse, HITL button confirmation morph, and custom maritime wave-chat icon (no generic AI sparkle).
- **True `prefers-reduced-motion: reduce`:** Strips transforms, parallax, and looping animations cleanly (no `scale: 1` transition traps) while keeping gentle `150ms` opacity fades.
