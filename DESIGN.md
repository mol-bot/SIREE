# DESIGN.md: Siree B2B Fishery Supply Chain & Multi-Agent HITL Platform (v4 - Varian B Clean Commerce)

## Brand Identity & Direction

- **Brand Concept:** The Flow of Trust
- **Tagline:** Connecting the Ocean to Every Kitchen.
- **Operating Hub:** Modern Processing Hub PPS Kutaraja Lampulo, Banda Aceh & Aceh Besar
- **Theme Mode:** Pure Light Mode (*Natural Maritime* Clean Commerce, zero dark mode)
- **Visual Direction:** Clean, modern B2B commerce whitespace discipline with borderless rounded-square photo stages, tailored to seafood procurement (Varian B).
- **Liveliness Dials:** `ENERGY 2 / RHYTHM 3 / MOTION 2`

## Natural Maritime Color System (Locked)

### Primary Brand & Actions
- **Deep Ocean:** `#123B4A` (`12.0:1 AAA` on white) - Wordmark, display/section headings, Hero left scrim, Slim Dark Footer.
- **Marine Primary Action:** `#155B78` (`7.65:1 AAA` on white) - Primary pill buttons, active navigation state, primary links.
- **Marine Hover:** `#0F475E`
- **Ocean Teal:** `#0F766E` (`5.47:1 AA` on white) - Live hub status indicator, AI Orchestrator & SNI accents.

### Surfaces & Hairlines
- **Primary Canvas:** `#FFFFFF` (Storefront and Operational Workspace; zero gray-box-on-gray-canvas nesting)
- **Secondary Soft Surface:** `#F5F8F9` (Side panels, subtle callouts, table hover)
- **Salt Mist:** `#F2F6F4` (Photo stage backdrop, Rute Pagi spotlight card)
- **Callout Ice:** `#DEEEF3` (Price Lock 90-Day spotlight card)
- **Subtle Tinted Surface:** `#EDF4F6` (Interactive hover chips, stepper pills)
- **Hairline Border:** `#DCE6E8`
- **Input Border (WCAG Non-Text >= 3:1):** `#789098`
- **Text Hierarchy:** Heading `#123B4A`, Body `#3F5057` (`8.2:1 AAA`), Secondary/Muted `#566062` (`6.3:1 AA`)

### Semantic & State Mapping (WCAG AA >= 4.5:1)
- **Success:** Text `#1B5C40` / BG `#EAF5EF` / Border `#B9DDCB`
- **Warning / HITL Pending:** Text `#7A4608` (or `#123B4A`) / BG `#FEF7E0` / Border `#E8C97A`
- **Quota Warning (`>= 80%`):** Accent `#B85116` (`--quota-warn`) on text note and active contract quota bar.
- **Danger / SNI Reject / Breach:** Text `#8F2929` / BG `#FDECEC` / Border `#F3C2C2`
- **Info / Waiting Payment:** Text `#155B78` / BG `#EAF3F6` / Border `#C0DCE4`

## Three-Role Typography System (Locked)

1. **Brand Display (`>= 28px`, Hero Editorial):** `'Ortica Linear', 'Newsreader', Georgia, serif` (600/700). Wordmark uses `'Plus Jakarta Sans'` / `'Source Sans 3'` ExtraBold (`28px`, tracking `-0.03em`).
2. **Interface UI & Operational Headings:** `'Source Sans 3', system-ui, sans-serif` (400 / 500 / 600 / 700) with `font-variant-numeric: tabular-nums`.
3. **Technical Identifiers:** `'IBM Plex Mono', monospace` (400 / 500 / 600) strictly for breadcrumbs, SKU, Batch ID, sensor temperatures, Gate Codes, and e-Faktur numbers.
4. **7-Step UI Scale:** Locked to `12, 13, 14, 16, 20, 28, 42px` (all human-readable UI text `>= 12px`; `10-11px` reserved strictly for notification counter badges and SVG chart/route micro labels).

## 7-Screen Clean Architecture (Varian B)

- **Header & Unified Navigation:** Desktop 2-tier clean header (slim utility strip with compact role indicator, live Hub Lampulo stock, delivery zone, Direct Pickup, Help, notifications, cart + main bar with official Siree logo, 5-commodity picker, pill search with conditional reset, and 7 unified portal links: `Beranda`, `Ringkasan`, `Katalog`, `Kontrak`, `Cold-Chain`, `e-Faktur`, `Hub`). On mobile (`<= 820px`), the header compacts to a single `56px` row (menu trigger, brand, expandable search icon, cart icon) paired with a 5-tab bottom nav (`Beranda`, `Ringkasan`, `Katalog`, `Cold-Chain`, `e-Faktur`) and full 7-item slide-out drawer.
- **Beranda (`view-home`):**
  1. **Side-Sliding Hero Carousel** (`20px` radius, horizontal slide transition, 6s auto-timer with subtle bottom progress bar, direct-on-image pointer drag/flick & touch/trackpad swipe, dot navigation, and keyboard arrows; zero floating glass chips, zero glowing orbs, zero corner arrow cluster).
  2. **Komoditas Inti Hub Lampulo** (5 borderless `1:1` rounded-square `16px` full-bleed photo tiles with clean title and tabular price meta below).
  3. **Asymmetric 2-Column B2B Spotlight** (`1.25fr` Price Lock 90 Hari in `#DEEEF3` + `0.75fr` Rute Pagi 05.00 WIB in `#F2F6F4`).
  4. **Siap Kirim Besok Pagi** (4-column borderless product deal grid with temperature zone pill `IQF -18,5°C` / `Chilled -1,2°C`, circular top-right `+` quick-add button, clean title, SKU/temp spec, bold price, and muted spot comparison).
  5. **Alur Cold-Chain** (calm hairline band hosting the verified Hub Lampulo to Dapur 05.00 WIB SVG flow).
- **6 Operational Views (`view-overview`, `view-catalog`, `view-contracts`, `view-coldchain`, `view-billing`, `view-hub`):** Pure white `#FFFFFF` canvas, hairline KPI strips without stacked card boxes, crisp `1.5px` Deep Ocean table headers, soft `#F5F8F9` secondary callout blocks, and full keyboard accessibility with modal/drawer focus traps.
- **Footer:** Slim Deep Ocean `#123B4A` bar with brand mark, contact links, and quick view triggers.

## Selective Motion Discipline (`public/motion.js`)

- **Primary Curve:** `cubic-bezier(0.22, 1, 0.36, 1)`
- **Hero Slider:** Smooth `520ms` horizontal track slide, 6s auto-timer that pauses on hover/focus/manual toggle, when off Beranda, or when the browser tab is hidden, and stops cleanly under `prefers-reduced-motion: reduce`.
- **Brand Mark & SVG Data Visuals:** Official Siree brand asset (`siree-logo.webp` / `siree-logo.png`), Cold-Chain flow line-art, morning route SVG diagram, cached animated SVG data curves with interactive tooltips and legend toggles, and HITL confirmation morph.
- **No Slop & Frame Discipline:** Zero `backdrop-filter` blur passes inside animated tracks, zero permanent full-width `will-change` layers, `decoding="async"` on all images, CSS containment on cards/offscreen sections, zero infinite ambient floating orbs, and zero stacked bounce animations.
