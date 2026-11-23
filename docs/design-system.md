# Design System Specification & Token Guide

**Standardization Identity:** Yellow + White + Charcoal  
**Base Grid:** 4px Spatial Grid  
**Target Viewports:** Mobile-First (320px, 360px, 375px, 390px, 414px, 430px, 600px, 768px, 1024px, 1280px, 1440px, 1920px)  
**Accessibility Target:** WCAG AA (4.5:1 for body text, 3:1 for large text and UI boundaries)  

---

## 1. Color Palette Tokens (Dual-Theme System)

### 1.1 Light Theme Tokens (White & Yellow Priority, Zero Gray)

| Token Name | Value | Purpose & Application Rules | WCAG AA Contrast |
|---|---|---|---|
| `primary` | `#FFC107` | Radiant Golden Yellow: Primary CTAs, active indicators, highlights. | 1.15:1 vs #FFF (Never white text) |
| `primary-deep` | `#D97706` | Rich Amber: Pressed state, icon highlights, borders on yellow. | 1.84:1 vs #FFF |
| `primary-soft` | `#FEF3C7` | Warm Sunny Yellow Cream: Tinted cards, active rows/pills. | Background |
| `primary-border` | `#FDE68A` | Sunny Warm Yellow Border: Card outlines, divider accents. | Boundary |
| `on-primary` | `#111827` | **Crisp Jet Black Text on yellow (never white, never gray).** | **11.2:1 (AAA)** |
| `primary-text` | `#92400E` | Rich Golden Amber text on white (passes AA with high legibility). | **5.42:1 (AA)** |
| `bg` | `#FFFFFF` | **Pure Crisp White Canvas Background (Zero dull gray).** | Background |
| `bg-secondary` | `#FFFDF0` | Warm Ivory / Soft Yellow-White secondary background. | Background |
| `surface` | `#FFFFFF` | Pure White Cards, inputs, sheets, modal surfaces. | Surface |
| `text` | `#111827` | Deep Pitch Black Text (Maximum crispness, no washed out gray). | **15.8:1 (AAA)** |
| `text-secondary` | `#374151` | High-Clarity Charcoal Secondary Text (Readable & sharp). | **9.2:1 (AAA)** |
| `border` | `#FDE68A` | Subtle Sunny Yellow Card & Input Borders (No cold gray borders). | Boundary |
| `border-strong` | `#F59E0B` | Vibrant Amber Yellow active/focused borders. | Boundary |
| `success` | `#15803D` | Positive state (Paid, Approved, Valid). Paired with label/icon. | **5.1:1 (AA)** |
| `error` | `#DC2626` | Destructive actions, overdue loans, validation errors. | **4.71:1 (AA)** |
| `info` | `#2563EB` | Informational highlights. | **4.56:1 (AA)** |
| `warning` | `#B45309` | Warning / Pending state. | **5.32:1 (AA)** |

### 1.2 Dark Theme Tokens (Obsidian Black & Glowing Gold)

| Token Name | Value | Purpose & Application Rules | WCAG AA Contrast |
|---|---|---|---|
| `bg` | `#0A0B0E` | Deep Obsidian Pitch Black Canvas (Zero muddy gray). | Background |
| `bg-secondary` | `#12141A` | Pure dark secondary background. | Background |
| `surface` | `#171922` | Deep obsidian card surface. | Surface |
| `surface-elevated`| `#1F222E` | Floating navigation bar, sheets, modals. | Elevated Surface |
| `primary` | `#FFD54F` | Radiant Warm Yellow: Primary CTAs, active nav, key numbers. | Accent |
| `primary-deep` | `#FBBF24` | Pressed state, accents. | Accent |
| `primary-soft` | `rgba(255, 213, 79, 0.16)` | Soft warm yellow glow for active pill indicators. | Background |
| `on-primary` | `#0A0B0E` | **Pitch Black Text on yellow.** | **13.5:1 (AAA)** |
| `text` | `#FFFFFF` | **Pure Bright White Primary Text (Striking against dark).** | **18.2:1 (AAA)** |
| `text-secondary` | `#E5E7EB` | Clear Bright Secondary Text (High clarity, not murky gray). | **12.4:1 (AAA)** |
| `border` | `#3B3526` | Subtle Warm Golden-Yellow Border (No cold gray borders). | Boundary |
| `border-strong` | `#FBBF24` | Radiant Golden Yellow active borders. | Boundary |
| `success` | `#4ADE80` | Positive state (Paid, Approved). | **9.6:1 (AAA)** |
| `error` | `#F87171` | Overdue loans, error states. | **6.4:1 (AA)** |
| `info` | `#60A5FA` | Informational status chips. | **7.1:1 (AAA)** |
| `warning` | `#FBBF24` | Pending / cautionary state chips. | **9.8:1 (AAA)** |

---

## 2. Spacing Scale & Control Dimensions

| Token | Dimension | Application |
|---|---|---|
| `spacing[1]` | 4px | Minimal padding, internal icon-text gaps, tight borders |
| `spacing[2]` | 8px | Compact gaps, badge padding, list item internal margins |
| `spacing[3]` | 12px | Small gaps, input vertical padding, icon-label spacing |
| `spacing[4]` | 16px | Standard padding: mobile page padding, card padding, form gaps |
| `spacing[5]` | 20px | Medium separation: card margins, section headers |
| `spacing[6]` | 24px | Card padding on desktop, section separation |
| `spacing[8]` | 32px | Large section rhythm, modal header gaps |
| `spacing[10]` | 40px | Major page separation |
| `radii.sm` | 10px | Small inputs, nested tags, action badges |
| `radii.md` | 14px | Standard buttons, dialog controls, notification cards |
| `radii.lg` | 18px | Premium rounded cards (14-20px range) |
| `radii.pill` | 999px | Status badges, category filter pills |
| `radii.circle`| 50% | Circular action buttons, avatar images |
| `controls.hSm` | 36px | Compact buttons, table inline action buttons |
| `controls.hMd` | 44px | Standard buttons, touch target baseline (>= 44px) |
| `controls.hLg` | 48px | Primary full-width CTA buttons, large inputs |

---

## 3. Typography Scale & Tabular Numerals

- **Font Family:** `Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
- **Tamil Font Fallback:** `"Noto Sans Tamil", system-ui, sans-serif`
- **Monetary Amounts:** Standardized tabular numerals (`font-variant-numeric: tabular-nums`, `fontVariant: ['tabular-nums']`)

| Semantic Token | Mobile Size | Desktop Size | Weight | Line Height | Application |
|---|---|---|---|---|---|
| `--text-page-title` | 24-28px | 28px | 700 (Bold) | 1.25 | Screen headers, modal titles |
| `--text-section` | 18-22px | 22px | 600 (Semibold) | 1.3 | Group headers, section titles |
| `--text-card-title` | 16-18px | 18px | 600 (Semibold) | 1.35 | Card titles, list row names |
| `--text-body` | 14-16px | 16px | 400 (Regular) | 1.5 | Primary body text |
| `--text-secondary` | 12-14px | 14px | 400 (Regular) | 1.45 | Metadata, subtitles, hints |
| `--text-caption` | 12px | 12px | 500 (Medium) | 1.4 | Timestamps, badge text |
| `--text-figure` | 28-32px | 36px | 700 (Bold) | 1.1 | Currency amounts, hero KPIs |

---

## 4. Navigation Architecture & Floating Center Action

### 4.1 Floating Bottom Navigation Bar
- **Surface Elevation:** Light: `#FFFFFF` with 1px border `#E5E7EB` + soft shadow; Dark: `#292F39` with 1px border `#343B47`.
- **Dimensions:** Height 70px, elevated bottom float with 12px margin on mobile, 24px border radius.
- **Scroll Buffer:** Every scrollable screen includes `paddingBottom: 96px` to ensure content never hides behind the bar or floating button.
- **Safe Area Insets:** Integrates with `useSafeAreaInsets()` on native and `env(safe-area-inset-bottom)` on web.

### 4.2 Floating Center Action Button (Collect Payment)
- **Positioning:** Centered at index 2 (`top: -14px`), circular shape (50px x 50px).
- **Coloring:** Primary Yellow (`#FFC107` Light / `#FFD54F` Dark) with contrasting Charcoal icon (`#202938` / `#1A1D23`).
- **Elevated Ring:** 3px outline border matching the navigation background (`#FFFFFF` Light / `#292F39` Dark).
- **Wired Action:** Direct trigger for `/(tabs)/collect` (Primary collection flow). Fully role-aware.
- **Touch Target:** Exceeds 50px x 50px, compliant with WCAG accessibility guidelines.

---

## 5. Shared Reusable Components

1. **Card / StatCard**:
   - Light: White surface, 1px `#E5E7EB` border, subtle shadow.
   - Dark: Elevated charcoal `#20252E`, 1px `#343B47` border.
   - Radius 14-18px, padding 16-20px. Highlights key figures with yellow, never floods the whole card.
2. **Button**:
   - `primary`: Yellow background, charcoal text (`#202938`), 44-48px height, 14px radius.
   - `secondary`: Surface background with neutral border.
   - `destructive`: Red background / soft red tint.
   - Loading state: Animated activity spinner preserving button dimensions.
3. **Input / Select / Search**:
   - Height 44px, label positioned above, helper and validation error text.
   - Dynamic borders (`#E5E7EB` Light / `#343B47` Dark). Focus ring in yellow.
4. **Badge / StatusChip**:
   - Soft background + strong text. Never conveys status by color alone (always pairs icon with label text).
5. **CountUp**:
   - Physics-based count animation with Indian currency grouping (`₹1,25,000.00`). Tabular numerals.

