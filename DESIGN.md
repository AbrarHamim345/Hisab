---
version: "1.0"
name: Hisab Glassmorphic Mint & Ash
description: Light-mode frosted glass ledger aesthetic pairing off-white and cool ash surfaces with crisp emerald mint accents for surplus and deep rose coral for deficit.
colors:
  canvas-base: "#F8FAFC"
  canvas-ash: "#F1F5F9"
  ambient-mint: "#DCFCE7"
  ambient-sage: "#A7F3D0"
  glass-surface: "#FFFFFF"
  glass-border: "#FFFFFF"
  border-subtle: "#E2E8F0"
  ink-primary: "#0F172A"
  ink-secondary: "#475569"
  ink-muted: "#64748B"
  primary: "#059669"
  primary-bright: "#10B981"
  primary-soft: "#ECFDF5"
  danger: "#E11D48"
  danger-soft: "#FFF1F2"
  warning: "#D97706"
  warning-soft: "#FFFBEB"
typography:
  display-xl:
    fontFamily: Plus Jakarta Sans
    fontSize: 36px
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: -0.025em
  heading-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: -0.015em
  heading-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.35
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.55
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: 0.04em
  numeric-kpi:
    fontFamily: JetBrains Mono
    fontSize: 28px
    fontWeight: 600
    lineHeight: 1.15
    fontFeature: "tnum"
  numeric-table:
    fontFamily: JetBrains Mono
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
    fontFeature: "tnum"
rounded:
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
components:
  glass-card:
    backgroundColor: "{colors.glass-surface}"
    rounded: "{rounded.lg}"
    padding: 24px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
    padding: 12px
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "#FFFFFF"
    rounded: "{rounded.sm}"
    padding: 12px
  input-field:
    backgroundColor: "{colors.canvas-base}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.sm}"
    padding: 12px
---

# Hisab — Glassmorphic Mint & Ash

## Overview

Hisab is a personal and academic financial ledger built to make monthly income, expense sources, and carry-forward (`উদ্বৃত্ত` surplus / `ঘাটতি` deficit) mathematics unmistakable at a glance. The interface balances calm off-white and cool ash surfaces with frosted glass panels and saturated emerald or rose signals only where financial direction matters.

## Colors

- **Canvas (`#F8FAFC` / `#F1F5F9`):** Soft off-white and light ash layers establish quiet contrast behind translucent cards without visual fatigue.
- **Ambient Mint (`#DCFCE7` / `#A7F3D0`):** Subtle, low-opacity radial wash behind the top shell and hero balance summary, giving physical depth to `backdrop-blur` glass layers.
- **Primary Emerald (`#059669` / `#10B981`):** Reserved for income streams, positive carry-forward surplus (`উদ্বৃত্ত`), active navigation state, and primary actions.
- **Expense Rose (`#E11D48`):** Reserved for expense sources, outflows, and negative carry-forward deficit (`ঘাটতি`).
- **Ink Slate (`#0F172A` / `#475569` / `#64748B`):** High-contrast cool slate typography passing WCAG AA across translucent surfaces.

## Typography

- **UI & Headings (`Plus Jakarta Sans`):** Clean geometric sans with tight display tracking for financial headings and clear hierarchy.
- **Monetary Figures (`JetBrains Mono` with `tnum`):** Tabular figures ensure every BDT (`৳`) amount, rollover step, and ledger column aligns vertically.

## Layout

- **Asymmetric Executive Shell:** Top translucent navigation bar (`64px` height, single line on desktop) with connection badge (Java API Live vs. Offline Demo Mode) and quick `+ Add Entry` CTA.
- **Dashboard Composition:** Asymmetric hero split (`65%` Net Balance + Rollover Equation Story / `35%` Quick Entry & Sync Status) followed by a 4-card KPI strip, interactive trend/breakdown charts, and recent ledger activity.
- **Container Width:** Centered `max-w-7xl` (`1280px`) with `24px` outer gutters on desktop and `16px` on mobile.

## Elevation & Depth

- **Frosted Glass Layering:** Cards use `bg-white/75 backdrop-blur-md border border-white/85` paired with a soft emerald-ash tinted shadow (`0 10px 30px -12px rgba(15, 23, 42, 0.08)` and inner specular highlight `inset 0 1px 0 rgba(255, 255, 255, 0.9)`).
- **Accessibility Fallbacks:** Under `@media (prefers-reduced-transparency: reduce)`, translucent cards automatically fall back to solid `#FFFFFF` with `#CBD5E1` borders.

## Shapes

- **Consistent Soft Geometry:** Major containers and glass panels use `24px` (`rounded-3xl`) or `16px` (`rounded-2xl`); controls, inputs, and buttons use `12px` (`rounded-xl`); status chips use `9999px` (`rounded-full`).

## Components

- **KPI Glass Card:** Title label, tabular BDT value, signed delta/carry-forward badge (`উদ্বৃত্ত` / `ঘাটতি`), and crisp Phosphor icon badge.
- **Rollover Math Waterfall Card:** Explicit visual equation `(Opening Carry-Forward + Monthly Income) - Monthly Expense = Closing Balance` with color-coded positive/negative chips.
- **Sources & Entries Drawer/Modal:** Tabbed Income vs. Expense source cards aggregating entry lists, inline add/edit/delete forms, and live totals.
- **Reports Center:** Period selector (`Monthly` / `6-Month Calendar Half` / `6-Month Rolling` / `Yearly`), `Include Previous Rollover` toggle, and 3 report tabs (`Overall Summary`, `Source-wise Breakdown`, `Entry-wise Ledger + CSV Export`).

## Do's and Don'ts

- **Do** format every monetary figure in BDT (`৳`) using tabular numerals and explicit `+` / `-` sign indicators for rollover adjustments.
- **Do** keep purple, violet, and indigo hues completely absent from the palette.
- **Do** support `prefers-reduced-motion` and keyboard focus rings (`#059669`) on every interactive control.
- **Don't** place placeholder text inside inputs without a visible `<label>` above the field.
- **Don't** hardcode backend URLs; always route through `import.meta.env.VITE_API_BASE_URL` with clean fallback to `localStorage` demo mode.
