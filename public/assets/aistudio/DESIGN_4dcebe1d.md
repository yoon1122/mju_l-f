---
name: Academic Vault & Recovery
colors:
  surface: '#f9f9ff'
  surface-dim: '#dad9df'
  surface-bright: '#f9f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f3f9'
  surface-container: '#eeedf3'
  surface-container-high: '#e8e7ee'
  surface-container-highest: '#e2e2e8'
  on-surface: '#1a1c20'
  on-surface-variant: '#434750'
  inverse-surface: '#2f3035'
  inverse-on-surface: '#f1f0f6'
  outline: '#737781'
  outline-variant: '#c3c6d2'
  surface-tint: '#365e9e'
  primary: '#00234e'
  on-primary: '#ffffff'
  primary-container: '#003876'
  on-primary-container: '#7ea4e8'
  inverse-primary: '#abc7ff'
  secondary: '#0051d5'
  on-secondary: '#ffffff'
  secondary-container: '#316bf3'
  on-secondary-container: '#fefcff'
  tertiary: '#00234e'
  on-tertiary: '#ffffff'
  tertiary-container: '#003876'
  on-tertiary-container: '#76a3f3'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d7e3ff'
  primary-fixed-dim: '#abc7ff'
  on-primary-fixed: '#001b3f'
  on-primary-fixed-variant: '#194684'
  secondary-fixed: '#dbe1ff'
  secondary-fixed-dim: '#b4c5ff'
  on-secondary-fixed: '#00174b'
  on-secondary-fixed-variant: '#003ea8'
  tertiary-fixed: '#d7e3ff'
  tertiary-fixed-dim: '#abc7ff'
  on-tertiary-fixed: '#001b3f'
  on-tertiary-fixed-variant: '#00458f'
  background: '#f9f9ff'
  on-background: '#1a1c20'
  surface-variant: '#e2e2e8'
  myongji-deep: '#00234e'
  myongji-core: '#003876'
  myongji-bright: '#0b4a94'
  interactive-blue: '#2563eb'
  interactive-light: '#3b82f6'
  dark-bg-deep: '#0b111e'
  dark-bg-card: '#182234'
  dark-bg-elevated: '#1e293b'
  status-found: '#059669'
  status-found-bg-dark: '#064e3b'
  status-holding: '#d97706'
  status-holding-bg-dark: '#78350f'
  status-urgent: '#dc2626'
  status-urgent-bg-dark: '#7f1d1d'
typography:
  display:
    fontFamily: Plus Jakarta Sans
    fontSize: 40px
    fontWeight: '800'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.015em
  headline-lg-mobile:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 22px
    fontWeight: '700'
    lineHeight: 30px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
    letterSpacing: -0.005em
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.03em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  gutter-sm: 1rem
  margin: 2rem
  margin-sm: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2.5rem
---

## Brand & Style

The design system serves a mission-critical campus lost-and-found platform. Its brand identity communicates institutional credibility, swift resolution, and relief from the distress of losing valuable personal effects. Students, faculty, and administrative staff require an immediate, friction-free environment where claims, verification, and item identification happen seamlessly under the university's trusted auspices.

### Visual Style: Dual-Fidelity Academic Modernism
The aesthetic balances structured corporate authority with high-clarity digital utility.
- **Dignified Utility:** Information density is carefully calibrated. Key tracking numbers, campus zones, and timestamp logs are organized with tabular precision without feeling clinical or cluttered.
- **Dual-Mode Luminance Harmony:** The interface honors institutional heritage in light mode through pristine surfaces anchored by foundational university blues, while transitioning to an ultra-deep navy/charcoal architecture in dark mode that prevents eye strain during late-night campus studies.
- **Immediate State Affordance:** High-chroma status indicators (recovered, under verification, unclaimed) cut through neutral backdrops across both color modes, ensuring rapid status comprehension at a glance.

## Colors

The color palette is derived directly from the institutional heritage of Myongji Blue, engineered for both system-level `prefers-color-scheme` adaptation and manual interface toggling.

### Color Archetypes & Semantic Mapping
- **Primary (`#003876`)**: The cornerstone identity blue. Used in light mode for top-level headers, primary brand seals, prominent badges, and dominant navigation chrome.
- **Secondary (`#2563eb`) & Interactive (`#3b82f6`)**: Radiant interactive blues engineered for buttons, focused search controls, active tab underlines, and key affordances. In dark mode, `#3b82f6` becomes the primary interactive accent to guarantee minimum AA/AAA contrast ratios against deep backdrops.
- **Tertiary (`#0b4a94`)**: Mid-tone royal anchor used for secondary button outlines, table heading backgrounds, and contextual callout borders.

### Dark Mode System Architecture
In dark mode, the interface avoids harsh pure black in favor of deep atmospheric navies and carbon slates:
- **Canvas Base (`#0b111e` / `#0f172a`)**: The global page foundation that preserves depth without washing out chromatic elements.
- **Surfaces & Cards (`#182234` / `#1e293b`)**: Elevated container panels that provide crisp structural separation from the background.
- **Text & Contrast Surfaces**: Primary headings leverage `#f8fafc` (pure bright slate), body paragraphs use `#e2e8f0`, and supporting metadata defaults to `#94a3b8`.
- **Status Identifiers**: "Found/Claimed" resolves to Emerald (`#059669` light / `#34d399` text on `#064e3b` container dark); "In Custody/Review" uses Amber (`#d97706` light / `#fbbf24` text on `#78350f` container dark); "Urgent/Unclaimed" uses Crimson (`#dc2626` light / `#f87171` text on `#7f1d1d` container dark).

## Typography

The type system relies on **Plus Jakarta Sans** for alphanumeric characters, paired systemically with standard modern Korean gothic system fallbacks (Pretendard, Apple SD Gothic Neo, Noto Sans KR) to guarantee fluid rendering across Korean campus naming conventions and building designations.

### Typographic Rules
- **Hierarchical Discipline:** Section headings, item IDs, and campus building tags are set with deliberate optical weights (600 and 700) to ensure immediate visual triage when searching listings.
- **Tabular Figures & Tracking:** Dates, item identifiers, and student verification sequences employ monospaced numeric features (`font-variant-numeric: tabular-nums`) to maintain vertical scanning fidelity across card lists and tabular logs.
- **Light/Dark Contrast Calibration:** In light mode, body copy defaults to `#181c20` for maximal optical punch. In dark mode, body typography defaults to `#e2e8f0` while captions and supporting metadata adopt `#94a3b8` to completely eradicate halation artifacts on dark surfaces.

## Layout & Spacing

The design system implements an 8-point layout rhythm engineered for clean responsiveness across mobile student devices, tablets, and university administrative workstations.

### Layout Grid & Viewport Behavior
- **Desktop (≥ 1200px):** 12-column grid capped at 1280px maximum content width. Section margins scale to `margin: 2rem` (32px) with `gutter: 1.5rem` (24px). Sidebar search filters sit inside a dedicated 3-column dock, leaving a 9-column dynamic card feed.
- **Tablet (768px – 1199px):** 8-column grid with `gutter: 1rem` (16px) and `margin: 1.5rem` (24px). Filter criteria compress into a top scrolling ribbon or drawer.
- **Mobile (< 768px):** 4-column responsive grid with `margin-sm: 1rem` (16px) and `gutter-sm: 1rem` (16px). Item listings collapse into full-width stacked touch cards. Bottom utility bars remain fixed for instant report filing and claims lookup.

### Spacing Tokens
- `space-xs` (4px) and `space-sm` (8px): Used strictly for badge internal margins, icon-to-label gaps, and chip padding.
- `space-md` (16px): Standard container padding for lost-and-found cards, form field vertical intervals, and modal interior gutters.
- `space-lg` (24px) and `space-xl` (40px): Section segmentations separating campus center locators, item photo galleries, and report confirmation workflows.

## Elevation & Depth

Depth is conveyed through **tonal container layering** reinforced by **crisp, low-contrast border definitions** in place of diffuse, muddy drop shadows. This keeps the interface clean, functional, and razor-sharp across both viewing modes.

### Light Mode Elevation
- **Canvas Base (Level 0):** `#f7f9ff` creates a gentle, cool canvas that eliminates stark white glare.
- **Resting Panels & Cards (Level 1):** Solid `#ffffff` surface surrounded by a 1px structural outline (`#c3c6d2` or `#e0e3e8`) paired with an ambient tint shadow: `0 1px 3px rgba(0, 35, 78, 0.04), 0 1px 2px rgba(0, 35, 78, 0.02)`.
- **Raised Interactive Cards (Level 2):** On hover or focus, cards translate slightly with an ambient shadow: `0 8px 20px rgba(0, 56, 118, 0.08)`, and border prominence switches to `#2563eb`.
- **Modals & Flyouts (Level 3):** Verification modals float over a dimmed 40% `#001b3f` backdrop with `0 16px 36px rgba(0, 35, 78, 0.16)`.

### Dark Mode Elevation
- **Canvas Base (Level 0):** `#0b111e` foundational canvas.
- **Resting Panels & Cards (Level 1):** `#182234` cards framed with a subtle 1px border (`#1e293b`). No heavy drop shadows are applied; elevation is communicated through the contrast step between `#0b111e` and `#182234`.
- **Raised Interactive Cards (Level 2):** Elevated to `#1e293b` with a crisp `#3b82f6` 1px border accent and a subtle indigo glow: `0 4px 16px rgba(37, 99, 235, 0.15)`.
- **Modals & Overlays (Level 3):** `#1e293b` surface with a 1px `#334155` rim border elevated with `0 20px 40px rgba(0, 0, 0, 0.60)` over a 70% black backdrop.

## Shapes

The design system adopts a disciplined **Rounded (Level 2)** shape standard (0.5rem base radius). This geometry merges contemporary software aesthetics with institutional structure.

### Geometric Rules
- **Inputs, Buttons, and Selectors (0.5rem / 8px):** Search input bars, submit buttons, action dropdowns, and text area boundaries maintain consistent 8px curves.
- **Item Cards and Data Surfaces (`rounded-lg` / 1rem / 16px):** Lost/found item cards, verification containers, and campus drop-off summaries use 16px corner radii to establish welcoming, contained focal points.
- **Campus Badges & Category Tags (`rounded-full`):** Building location indicators (e.g., "인문캠퍼스 본관", "자연캠퍼스 명진당") and claim status indicators are strictly pill-shaped (`rounded-full`) to immediately distinguish contextual metadata from interactive square inputs.

## Components

### Buttons
- **Primary:** Solid Myongji Blue (`#003876` in light mode; `#2563eb` in dark mode) with high-contrast white text (`#ffffff`). Includes a subtle 0.99 active scale animation on click/tap.
- **Secondary:** Light mode utilizes `#ebeef3` surface with `#003876` text; dark mode uses `#1e293b` surface with `#3b82f6` text and a subtle 1px border (`#334155`).
- **Tertiary / Ghost:** Borderless transparent button with `#2563eb` text (light) or `#60a5fa` text (dark), designed for cancel actions, secondary table links, and auxiliary filters.

### Chips & Status Badges
- **Status: Found / Returned:** Light mode uses a pale emerald container (`#d1fae5`) with `#065f46` text; dark mode uses `#064e3b` container with `#34d399` text.
- **Status: In Custody (안심보관):** Light mode uses amber container (`#fef3c7`) with `#92400e` text; dark mode uses `#78350f` container with `#fbbf24` text.
- **Status: Unclaimed / Lost:** Light mode uses crimson container (`#fee2e2`) with `#991b1b` text; dark mode uses `#7f1d1d` container with `#f87171` text.
- Badges always pair with an icon or circular indicator dot to preserve clarity for colorblind users.

### Item Cards (Lost & Found Feed)
- **Structure:** 4:3 ratio image placeholder with object-fit containment, positioned above or to the left of the item details.
- **Content Blocks:** Item name in `title-md`, followed by building zone pill, category label, and formatted timestamp in `body-sm`.
- **Card Framing:** 
  - Light mode: Pure `#ffffff` surface, 1px `#e0e3e8` border, text `#181c20`.
  - Dark mode: `#182234` surface, 1px `#1e293b` border, text `#f8fafc`.

### Input Fields & Campus Search Bar
- **Global Search:** 48px height with a prominent magnifying search icon in `#2563eb` (light) or `#3b82f6` (dark).
- **Surface Styling:**
  - Light mode: `#ebeef3` background, `#181c20` text, placeholder `#737781`.
  - Dark mode: `#111827` background, `#f8fafc` text, placeholder `#64748b`.
- **Focus State:** 2px ring in `#2563eb` with crisp zero-offset edge definition.

### Checkboxes & Radio Toggles
- 18px diameter/square controls with an accessible 1.5px border (`#737781` in light; `#64748b` in dark).
- Selected state fills solidly with `#2563eb` (light) or `#3b82f6` (dark), displaying a clean white checkmark or centered radio dot.

### Student Verification & Custody Callout
- Prominent verification banner for Myongji SSO login status. Left border features a 4px accent line (`#003876` in light; `#3b82f6` in dark).
- Light mode container: `#f1f4f9`; Dark mode container: `#182234`. Provides quick actionable verification links to reclaim custody directly from campus student security.