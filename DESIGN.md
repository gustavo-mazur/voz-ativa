---
name: Urbana App
description: Design System for B2G PWA Piloto 2026 (Santa Helena, PR)
colors:
  primary: "#1A56DB"
  primary-light: "#EBF2FF"
  primary-deep: "#082269"
  neutral-bg: "#F9FAFB"
  neutral-dark: "#1F2937"
  neutral-border: "#D1D5DB"
  status-open: "#3B82F6"
  status-analysis: "#8B5CF6"
  status-progress: "#C27803"
  status-resolved: "#057A55"
  urgency-critical: "#E02424"
typography:
  display:
    fontFamily: "Geist Sans, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: "Geist Sans, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Geist Mono, Courier New, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.375
rounded:
  sm: "4px"
  md: "8px"
  control: "10px"
  lg: "12px"
  xl: "16px"
  card: "16px"
  2xl: "24px"
  full: "9999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.control}"
    height: "52px"
    padding: "0px 24px"
  button-primary-hover:
    backgroundColor: "#1545B8"
  input-urban:
    backgroundColor: "#f9fafb"
    textColor: "#1f2937"
    rounded: "{rounded.control}"
    height: "52px"
    padding: "0px 16px"
  card:
    backgroundColor: "#FFFFFF"
    rounded: "{rounded.card}"
    padding: "16px"
---

# Design System: Urbana App

## 1. Overview

**Creative North Star: "The Civic Beacon"**

Urbana App (Voz Ativa) is a civic technology platform serving as a communication bridge between Santa Helena's citizens and local government agents. The visual language rejects high-tech, over-stylized startup tropes in favor of clean, solid, and reliable municipal utilities. Density is optimized for mobile-first interaction (PWA), utilizing comfortable touch targets, spacious input fields, and highly legible typography to facilitate quick reporting under any network and ambient conditions.

**Key Characteristics:**
* **Accessible and Functional**: Big tap targets ($\ge$ 48px), clear outlines, and native-feeling viewport spacing.
* **Unambiguous Status Indicators**: Uses strong status colors with high text contrast to immediately convey report urgency and resolution status.
* **Typographic Rigor**: Strong sans-serif headers paired with clear monospace labels for protocol tracking numbers.

---

## 2. Colors

The color palette is anchored by a trust-inspiring municipal blue, supported by high-visibility status tones for reporting and clean neutrals.

### Primary
* **Municipal Blue** (#1A56DB / `brand.500`): The primary driver of action and brand presence. Used for primary CTAs, active tab selections, and main brand elements.
* **Soft Blue** (#EBF2FF / `brand.50`): Tinted background for highlights, toasts, and selected states.
* **Deep Navy** (#082269 / `brand.800`): High-contrast text on blue backgrounds or active press states.

### Status & Urgency
Reporting state is carried by a four-step status system; report priority is carried by a separate three-step urgency scale. Each uses a 500-weight dot/accent over a 50-weight tint with 700-weight text.
* **Aberto** (#3B82F6 / `blue.500`): A report that has been received and is awaiting triage.
* **Em análise** (#8B5CF6 / `purple.500`): Under municipal review.
* **Em execução** (#C27803 / `amber.500`): Work is in progress.
* **Resolvido** (#057A55 / `green.500`): Closed and confirmed. Also the Normal-urgency tone.
* **Urgência Atenção** (#C27803 / `amber.500`) and **Urgência Crítico** (#E02424 / `red.500`): Elevated-priority reports.

### Neutral
* **Header Slate** (#1F2937 / `gray.800`): Primary color for headings, titles, and high-importance body copy.
* **Muted Border** (#D1D5DB / `gray.300`): Standard border color for interactive inputs and inactive states.
* **Canvas Gray** (#F9FAFB / `gray.50`): Default soft gray background for page layout and container inputs.
* **Pure White** (#FFFFFF): Background for cards, dialog sheets, and content containers.

### Named Rules
**The Rarity of Blue Rule.** Primary blue is reserved strictly for interactive actions (buttons, active navigation, active inputs). Never use blue for passive elements, backgrounds, or decorative strokes.

---

## 3. Typography

**Display Font:** Geist Sans (variable, self-hosted; with system sans-serif fallbacks)
**Body Font:** Geist Sans (variable, self-hosted; with system sans-serif fallbacks)
**Label/Mono Font:** Geist Mono (for protocol IDs and code strings)

The type system is the matched Geist family: Geist Sans carries the geometric structure for reading clarity, while its companion Geist Mono brings technical precision to alphanumeric protocol tracking. One family, two voices — no contrast pairing to maintain.

### Hierarchy
* **Display** (Bold 700, 2.25rem / 36px, 1.25): Hero screen titles and onboarding headers.
* **Headline** (Semibold 600, 1.5rem / 24px, 1.25): Section headings and card titles.
* **Title** (Semibold 600, 1.125rem / 18px, 1.375): Sub-sections and list items.
* **Body** (Regular 400, 1rem / 16px, 1.5): Standard reading text and input values. Max line-length is capped at 65ch.
* **Label** (Medium 500, 0.75rem / 12px, 1.375): Caption labels, uppercase buttons, and metadata.
* **Monospace** (Geist Mono, Regular 400, 0.75rem / 12px, 1.375): Protocol codes (e.g. `SHL-2026-0050`).

### Named Rules
**The 16px iOS Safe Rule.** Text inputs must have a font size of at least 16px to prevent iOS Safari from automatically zooming into the input field on focus, breaking the viewport layout.

---

## 4. Elevation

Urbana App is near-flat: hierarchy is carried by borders (1px `gray.200`/`gray.100`) and background tints. Resting cards may take a single soft `sm` shadow; deeper shadows are reserved for elements that float above scrollable content (FABs, toasts, map overlays). Depth scales with how far an element is meant to read above the page, never as decoration.

### Shadow Vocabulary
* **Resting Shadow** (`box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05)` / `shadows.sm`): The single soft shadow a list/content card may carry at rest, paired with a 1px border.
* **Lifted Shadow** (`box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.10), 0 2px 4px -1px rgba(0, 0, 0, 0.06)` / `shadows.md`): Elevated chips over photos/maps and hover state of interactive cards.
* **Floating Shadow** (`box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)` / `shadows.lg`): Reserved for Floating Action Buttons (FABs), Toast notices, and floating map controls to separate them from the main scrollable content.

### Named Rules
**The Flat Canvas Rule.** Cards and containers must lie flat against the page using clean borders (1px, #D1D5DB) and contrast backgrounds. Do not stack drop shadows on nested cards.

---

## 5. Components

### Radius Vocabulary
Corner radius is tokenized, not literal. Use the role, not the number:
* **`control` (10px):** Buttons, inputs, inline alerts — every form control.
* **`lg` (12px):** Small inner elements (skeleton thumbnails, nested media).
* **`card` / `xl` (16px):** Cards, panels, sheets, selectable tiles, floating filter rails. `card` and `xl` are the same value; prefer `card` semantically.
* **`2xl` (24px):** Reserved for large celebratory/hero surfaces (e.g. the resolution overlay) only.
* **`full`:** Pills, status chips, avatars, the FAB.

### Buttons
* **Shape:** Curved edges with the `control` radius (10px).
* **Primary:** Height of 52px, background in brand blue (#1A56DB), white text, padding (0 24px).
* **Hover / Focus:** Transitions smoothly (0.2s) to brand.600 (#1545B8) on hover. Focus rings display a 4px light blue glow (`0 0 0 4px rgba(26, 86, 219, 0.18)`).
* **Danger:** Solid red background (#E02424), hover transitions to (#C81E1E), active to (#9B1C1C).

### Inputs / Fields
* **Style:** Height of 52px, `control` radius (10px), background Canvas Gray (#F9FAFB), border 1px (#D1D5DB), text ≥16px (the iOS rule).
* **Focus:** Shifts background to Pure White (#FFFFFF), border to 2px brand blue (#1A56DB), and displays a subtle shadow ring.
* **Error:** Border shifts to 2px red (#E02424) with a light red glow.

### Cards / Containers
* **Corner Style:** `card` radius (16px). Selectable tiles (e.g. category picker) share it.
* **Background:** Pure White (#FFFFFF) over the Canvas Gray (#F9FAFB) page.
* **Border:** 1px `gray.200`/`gray.100`.
* **Shadow Strategy:** Resting `sm` shadow; `md` on hover. See Elevation. Never nest cards.
* **Internal Padding:** 16px (`spacing.md`); roomy cards use 20–24px.

### Status Chip
* **Shape:** Full-radius pill (`radius: full`).
* **Anatomy:** 500-weight color dot + 700-weight label on a 50-weight tint, e.g. **Resolvido** = green text (#03543F / `green.700`) on light green (#F3FAF7 / `green.50`).
* **Statuses:** Aberto (blue), Em análise (purple), Em execução (amber), Resolvido (green) — see Colors → Status & Urgency.

### Floating Action Button (FAB)
* **Style:** 56x56px circular button (`radius: full`), brand blue (#1A56DB) background, elevated by `shadows.lg`.
* **Placement:** Fixed, horizontally centered, floating above the bottom navigation bar (offset for the safe-area inset).

---

## 6. Do's and Don'ts

### Do
* **Do** use a minimum height of 52px for primary mobile tap targets (buttons and inputs).
* **Do** display protocol tracking numbers exclusively in Geist Mono (`mono`) to distinguish system IDs from user-generated content.
* **Do** pair high-contrast text on status chips (e.g. green text (#03543F / `green.700`) on light green (#F3FAF7 / `green.50`)).
* **Do** reach for radius by role (`control` / `card` / `2xl` / `full`) — never a literal pixel value like `14px`.

### Don't
* **Don't** use colored left borders or side stripes on cards to convey status. Use clear status text badges instead.
* **Don't** use text gradients or transparent blurs for headers. Ensure solid background and text contrast.
* **Don't** allow body text size to drop below 14px on mobile screens.
