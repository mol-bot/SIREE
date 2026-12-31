# DESIGN.md: Siree B2B Fishery Supply Chain & Multi-Agent HITL Platform (v4 - Varian B Clean Commerce)

## Brand Identity & Direction

- **Brand Concept:** The Flow of Trust
- **Tagline:** Connecting the Ocean to Every Kitchen.
- **Operating Hub:** Modern Processing Hub PPS Kutaraja Lampulo, Banda Aceh & Aceh Besar
- **Theme Mode:** Pure Light Mode (*Natural Maritime* Clean Commerce, zero dark mode)
- **Visual Direction:** Clean, modern, non-slop marketplace aesthetic inspired by eBay's whitespace discipline and borderless rounded-square stages, tailored to B2B seafood procurement (Varian B).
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
- **Quota Warning (`>= 80%`):** Text `#9A3412` / Bar `#B85116`
- **Danger / SNI Reject / Breach:** Text `#8F2929` / BG `#FDECEC` / Border `#F3C2C2`
- **Info / Waiting Payment:** Text `#155B78` / BG `#EAF3F6` / Border `#C0DCE4`

## Three-Role Typography System (Locked)

1. **Brand Display (`>= 28px`, Hero Editorial):** `'Ortica Linear', 'Newsreader', Georgia, serif` (600/700). Wordmark uses `'Plus Jakarta Sans'` / `'Source Sans 3'` ExtraBold (`26px`, tracking `-0.03em`).
2. **Interface UI & Operational Headings:** `'Source Sans 3', system-ui, sans-serif` (400 / 500 / 600 / 700) with `font-variant-numeric: tabular-nums`.
3. **Technical Identifiers:** `'IBM Plex Mono', monospace` (400 / 500 / 600) strictly for breadcrumbs, SKU, Batch ID, sensor temperatures, Gate Codes, and e-Faktur numbers.

## 7-Screen Clean Architecture (Varian B)

- **2-Tier Clean Header:** Slim white utility bar (role, live Hub Lampulo stock, delivery zone, quick actions, bell, cart) + crisp main bar (brand, commodity picker, pill search with `1.5px` Deep Ocean border, primary pill CTA, and compact portal navigation).
- **Beranda (`view-home`):**
  1. **Side-Sliding Hero Carousel** (`20px` radius, horizontal slide transition, 6s auto-timer with subtle bottom progress bar, direct-on-image pointer drag/flick & touch/trackpad swipe, dot navigation, and keyboard arrows; zero floating glass chips, zero glowing orbs, zero corner arrow cluster).
  2. **Komoditas Inti PPS Lampulo** (5 borderless `1:1` rounded-square `16px` full-bleed photo tiles with clean title and tabular price meta below).
  3. **Asymmetric 2-Column B2B Spotlight** (`1.25fr` Price Lock 90 Hari in `#DEEEF3` + `0.75fr` Rute Pagi 05.00 WIB in `#F2F6F4`).
  4. **Siap Kirim Besok Pagi** (4-column borderless product deal grid with circular top-right `+` quick-add button, clean title, SKU/temp spec, bold price, and muted spot comparison).
  5. **Alur Rantai Dingin** (calm hairline band hosting the verified PPS Lampulo to Dapur 05.00 WIB SVG flow).
- **6 Operational Views (`view-overview`, `view-catalog`, `view-contracts`, `view-coldchain`, `view-billing`, `view-hub`):** Pure white `#FFFFFF` canvas, hairline KPI strips without stacked card boxes, crisp `1.5px` Deep Ocean table headers, soft `#F5F8F9` secondary callout blocks, and full keyboard accessibility with modal/drawer focus traps.
- **Footer:** Slim Deep Ocean `#123B4A` bar with brand mark, contact links, and quick view triggers.

## Selective Motion Discipline (`public/motion.js`)

- **Primary Curve:** `cubic-bezier(0.22, 1, 0.36, 1)`
- **Hero Slider:** Smooth `520ms` horizontal track slide, 6s auto-timer that pauses on hover/focus/manual toggle, and stops cleanly under `prefers-reduced-motion: reduce`.
- **Charts & Brand SVG:** Self-drawing 4-layer Siree wave mark, Cold-Chain flow line-art, animated SVG data curves with interactive tooltips, and HITL confirmation morph.
- **No Slop Motion:** Zero infinite ambient floating orbs, zero decorative pulsing status lights, zero stacked bounce animations.
