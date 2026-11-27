---
name: "Elite Motors — Luxury Automotive Design System"
description: "Cinematic dark-mode design system with warm champagne gold accents, editorial serif headings, and crisp sans-serif UI for Elite Motors luxury car showroom."
---

## Overview

Elite Motors is a luxury automotive showroom platform for new and certified pre-owned vehicles priced in PKR, serving discerning car buyers in English (LTR) and Urdu (RTL). The visual language pairs deep obsidian surfaces with warm champagne gold accents and editorial serif typography to convey trust, exclusivity, and calm precision.

## Colors

The palette anchors on deep obsidian (`#0B0B0C`) and charcoal surfaces (`#141416`, `#1A1A1D`) to frame automotive photography like a gallery. Warm gold (`#C9A24B`) and light gold (`#E6C77A`) are reserved strictly for primary actions, active states, and key highlights. Semantic hues (`#3DBE7A`, `#E5534B`, `#E0A93B`) communicate availability, errors, and verification states only.

```yaml
colors:
  background: "#0B0B0C"
  on-background: "#F5F2EA"
  surface: "#141416"
  on-surface: "#F5F2EA"
  surface-container-low: "#141416"
  on-surface-container-low: "#F5F2EA"
  surface-container: "#1A1A1D"
  on-surface-container: "#F5F2EA"
  card: "#1A1A1D"
  on-card: "#F5F2EA"
  border: "#2A2A2E"
  outline: "#2A2A2E"
  primary: "#C9A24B"
  on-primary: "#0B0B0C"
  gold-light: "#E6C77A"
  on-gold-light: "#0B0B0C"
  text-primary: "#F5F2EA"
  text-muted: "#9A978F"
  success: "#3DBE7A"
  on-success: "#0B0B0C"
  error: "#E5534B"
  on-error: "#0B0B0C"
  warning: "#E0A93B"
  on-warning: "#0B0B0C"
```

## Typography

**Playfair Display** brings editorial prestige to hero headlines and section titles, while **Inter** handles UI controls, specifications, and tabular PKR pricing with high legibility. For Urdu (RTL) views, **Noto Nastaliq Urdu** serves headings and **Noto Naskh Arabic** serves body copy. Use `tabular-nums` on all prices, mileage, years, and installment figures.

```yaml
typography:
  display-lg:
    fontFamily: "Playfair Display"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 56px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Playfair Display"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.25px
  display-md:
    fontFamily: "Playfair Display"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.25px
  display-md-mobile:
    fontFamily: "Playfair Display"
    fontSize: 26px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.2px
  headline-lg:
    fontFamily: "Playfair Display"
    fontSize: 30px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Playfair Display"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.1px
  headline-sm:
    fontFamily: "Playfair Display"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  urdu-headline:
    fontFamily: "Noto Nastaliq Urdu"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: 0px
  urdu-body:
    fontFamily: "Noto Naskh Arabic"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop layouts use a 12-column centered container (`max-w-7xl`, 24px gutters) with generous vertical breathing room between sections. Mobile layouts (390px) collapse multi-column grids to single-column stacks with 16px horizontal padding and a sticky bottom action bar (Call, WhatsApp, Inquiry). All spacing adheres strictly to an 8px grid with a 4px half-step.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Depth is achieved through tonal stepping from `#0B0B0C` (canvas) to `#141416` (surface panels) and `#1A1A1D` (cards), bounded by crisp 1px `#2A2A2E` hairline borders. Primary gold buttons carry a subtle warm gold glow on hover, while modals, drawers, and sticky headers use a dark surface with a soft backdrop blur.

## Shapes

Buttons and form inputs use a 12px (`md`) radius for a refined, modern automotive silhouette. Vehicle cards, summary panels, and modals use a 16px (`lg`) radius, while status badges, spec chips, and language toggles use full pill (`9999px`) or 8px (`DEFAULT`) rounding.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are poised and tactile: button hovers and input focus rings respond in 150ms, car card thumbnails scale subtly (`1.03`) on hover, and drawers or bottom sheets enter smoothly over 250ms with deceleration easing.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 250ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Copy is trustworthy, exclusive, modern, and calm. Actions are verb-led ("Browse Cars", "Book Test Drive", "Pay Token Amount", "Calculate Installment"). Prices always use `PKR` with comma-separated thousands (e.g., `PKR 8,950,000`), phone inputs default to `+92`, and thin-line 1.5px stroke icons (`Material Symbols Outlined`) pair with clear labels.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
