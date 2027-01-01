# Kualli AutoTrack — DESIGN.md ("Atelier & Bay Telemetry")

## Visual World
**Atelier & Bay Telemetry**: Built for Mexican Detailing/PPF/Ceramic studios, Bodywork & Paint cabins (*Hojalatería y Pintura*), and Precision Mechanical bays. Refuses the generic "SaaS-card kit" (identical rounded white cards floating with soft drop shadows) in favor of **machined bay dossiers, architectural hairline ledgers, high-contrast obsidian wet-bay headers, and caliper-red telemetry accents**.

## Physical Scene & Surface Polarity
- **Persuade & Auth (`/`, `/probar`, `/login`)**: Deep Obsidian Wet-Bay `#0B0E13` and Gunmetal `#121720`—evoking a dark PPF/ceramic inspection tunnel lit by linear overhead LED strips.
- **Operate & Customer Custody (`/taller`, `/taller/auto/[id]`, `/taller/ajustes`, `/auto/[public_token]`, `/admin`)**: Mineral Bay Concrete `#ECEEF2` paired with crisp `#FFFFFF` architectural slabs and `#0B0E13` instrumentation headers—engineered for high-glare sunlit Mexican workshop floors while keeping native app authority.

## Color System
- `--bay-obsidian`: `#0B0E13` (primary dark ground & instrumentation headers)
- `--bay-gunmetal`: `#131822` (elevated dark structural bays)
- `--bay-concrete`: `#ECEEF2` (daylight workshop floor canvas)
- `--bay-slab`: `#FFFFFF` (machined dossier surface)
- `--bay-rule`: `#CBD5E1` (daylight 1px structural rule) / `rgba(255,255,255,0.12)` (dark structural rule)
- `--caliper-red`: `#DC2626` (automotive primary brand CTA & live telemetry marker)
- `--led-cobalt`: `#1D4ED8` (active process stage & focus ring)
- `--signal-whatsapp`: `#15803D` / `#16A34A` (WhatsApp handoff & completed custody stages)
- `--amber-tag`: `#B45309` on `#FEF3C7` (trial countdowns & 1-tap removable demo tags)

## Typography
- **Display & Vehicle Models (`--font-display`)**: `Barlow Condensed` (600, 700, 800) — motorsport pit-board & workshop bay signage proportions, tight tracking (`-0.01em` to `-0.02em`), uppercase or sentence-case high-impact titles and KPI numerals.
- **UI & Prose (`--font-sans`)**: `Barlow` (400, 500, 600, 700) — clean industrial legibility at `16px+` mobile input sizes with `tabular-nums`.
- **Technical Codes & Plates (`--font-mono`)**: `Fira Code` (500, 700) — strictly for Mexican stamped license plates (`<LicensePlateBadge />`), public tracking tokens, and timestamps.

## Structural & Native Mobile Rules
- **Corner Geometry**: Machined `6px` (`rounded-md`) and `8px` (`rounded-lg`) corners across slabs, inputs, and controls—never bubbly `24px` SaaS cards.
- **Elevation**: Declared once via crisp `1px` structural borders and header color-blocking—zero muddy multi-blur grey drop shadows.
- **Mobile-Native Feel**: `viewport-fit=cover`, `interactive-widget=resizes-content`, `100svh` marketing hero, `100dvh` sheets with `overscroll-behavior: contain`, `16px` input floor (no iOS zoom), `@media (hover: hover) and (pointer: fine)` hover gating, `100ms ease-out` `:active` tactile press feedback, and `prefers-reduced-motion` compliance.
