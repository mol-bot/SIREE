# DESIGN.md: NaviWave B2B Seafood Procurement & Cold-Chain Portal

## Design Read

Reading this as: B2B cold-chain seafood procurement and logistics operations portal for Indonesian hotel/restaurant executive chefs and logistics CS admins, in a Maritime Cold-Chain Editorial style grounded in the NaviWave brand logo, dial **ENERGY 2 / RHYTHM 2 / MOTION 1**.

## Three Dials

- **ENERGY: 2 (Balanced)**: Confident maritime hierarchy with crisp ledger typography and deliberate seafoam teal accents; neither loud marketing hype nor lifeless generic SaaS chrome.
- **RHYTHM: 2 (Consistent with purposeful breaks)**: Structured operational workspace that varies section composition by task (asymmetric command header, hairline KPI ledger strip, split demand-forecast workbench, editorial product catalog grid, split simulator workbench, structured manifest tables).
- **MOTION: 1 (Restrained functional states)**: Fast hover/focus/active transitions, smooth drawer/modal slide-in, and zero continuous floating, bouncing, or decorative scroll-reveal theatrics. All non-essential motion stops under `prefers-reduced-motion: reduce`.

## Brand Palette (Derived from `assets/logo.png`)

Limit: 2 core colors + 1 accent color + neutral structural tones. Verified for WCAG AA contrast (4.5:1 normal text, 3:1 large text) in both Light and Dark themes.

### Light Theme (Default: Cold-Chain Daylight / Prep Kitchen)
- **Canvas**: `#F4F7F9` (Cool maritime paper)
- **Surface / Card**: `#FFFFFF` (Clean manifest sheet)
- **Subtle Surface**: `#EAF0F4` (Cold-storage ledger tint)
- **Core Ink (Primary Maritime Navy)**: `#0B1F3A` (from NaviWave logo wordmark and wave outline)
- **Secondary Ink**: `#3D526A` (Navy-tinted muted text, 7.6:1 on white)
- **Hairline Border**: `#D4DFE8` (Strong border: `#B6C7D6`)
- **Single Accent (Seafoam Teal)**: `#0F766E` (hover: `#0B5E58`, subtle tint: `#E6F4F2`, contrast 5.4:1 on white)

### Dark Theme (Night Dispatch / Cold-Storage Console)
- **Canvas**: `#081322` (Deep maritime hull)
- **Surface / Card**: `#0F2036` (Bridge console panel)
- **Subtle Surface**: `#162C47` (Raised ledger strip)
- **Core Ink**: `#EAF1F7` (Crisp salt-white text)
- **Secondary Ink**: `#9BB0C4` (Hull-tinted slate, 7.2:1 on `#0F2036`)
- **Hairline Border**: `#203A59` (Strong border: `#2E4E75`)
- **Single Accent (Seafoam Teal)**: `#3CC4B6` (hover: `#5AD4C7`, subtle tint: `rgba(60, 196, 182, 0.14)`, contrast 8.1:1 on `#0F2036`)

### Semantic Functional States (Data Status Only)
- **Safe / Verified Paid**: Uses primary Seafoam Teal accent (`#0F766E` light / `#3CC4B6` dark)
- **Warning / Pending**: `#A64D04` on `#FEF3E6` (light) / `#F5B056` on `rgba(245, 176, 86, 0.14)` (dark)
- **Critical / Due**: `#B42318` on `#FDECEC` (light) / `#F87970` on `rgba(248, 121, 112, 0.14)` (dark)

## Typography

- **Headings (`Plus Jakarta Sans`, 600-800)**: Indonesian-crafted geometric sans with clear proportion for Bahasa Indonesia headings and confident B2B authority.
- **Body & Interface (`IBM Plex Sans`, 400-600)**: Engineered for industrial readability across dense procurement tables, contracts, and forms.
- **Ledger Numerals & Codes (`IBM Plex Mono`, 400-600, `tabular-nums`)**: Strictly restricted to prices (`Rp`), weights (`kg`), SKU codes, invoice IDs, and GPS coordinates so columns align vertically. Never used for decorative headings.

## Identity Motif & Visual Decisions (R-31 Reasons)

1. **Color**: Deep Maritime Navy and Seafoam Teal come directly from `assets/logo.png`, giving NaviWave immediate visual ownership without purple-blue AI gradients or low-contrast neon cyan.
2. **Layout**: Task-specific compositions per view (hairline KPI strip, asymmetric 65/35 forecast split, horizontal price-lock simulator workbench, clean full-bleed catalog media) match RHYTHM 2 and avoid repetitive card-grid templates.
3. **Typography**: Pairing `Plus Jakarta Sans` + `IBM Plex Sans` + tabular `IBM Plex Mono` replaces AI defaults (`Inter`/`Outfit`) and separates editorial clarity from financial ledger precision.
4. **Spacing**: Generous section rhythm (`28px-36px`), tighter intra-group gaps (`10px-16px`), and hairline `1px` dividers reduce container clutter and eliminate nested boxes.
5. **Radius & Elevation**: Disciplined scale (`4px` badges/tags, `8px` buttons/inputs, `12px` cards/modals) avoids pill-everything; soft elevation shadow appears only on interactive overlays (modals, cart drawer, toasts) rather than floating every static card.
6. **Icons**: Custom-authored `1.75px` stroke inline SVGs replace all raw emojis so every navigation item, status indicator, and action shares one crisp visual weight.
