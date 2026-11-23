# UI/UX Audit & Standardization Baseline Report

**Project:** Shri Amudha Small Finance (Enterprise Micro-Lending & Field Collections)  
**Date:** October 25, 2026  
**Auditor:** Principal Frontend Engineer & Senior Product Designer  
**Status:** Redesign Fully Implemented & Verified (Phases 1-15 Completed)  

---

## 1. Technical Stack & Architecture

- **Architecture:** Monorepo with npm workspaces (`shared`, `mobile`, `web`)
- **Languages:** TypeScript 5.3.3 across all workspaces
- **Frameworks & UI:**
  - `frontend/web`: React 18.2.0, Vite 5.0.12, Lucide React 0.323.0
  - `frontend/mobile`: React 18.3.1, React Native 0.76.7, Expo ~52.0.0, Expo Router ~4.0.0, React Native Web 0.19.13
  - `frontend/shared`: Platform-agnostic TypeScript modules for design tokens, motion, permissions, i18n, and form schemas
- **Styling Architecture:**
  - Token-driven system in `@shared/theme` (`colors.ts`, `typography.ts`, `spacing.ts`)
  - React Native `StyleSheet` in mobile components
  - Inline and modular CSS in web portal
- **Routing & State:**
  - Mobile: File-based routing with Expo Router (`app/` directory)
  - Web: Single-page administrative dashboard with tabbed sub-modules
  - Auth & State: React Context (`AuthContext`) with RBAC permission evaluator and offline sync queue (`AsyncStorage`)

---

## 2. Baseline Build & Test Inspection

Prior to modifications, a baseline verification check was executed:
- `npm run lint:shared`:
  - `shared/index.ts(6,1): error TS2308: Module './permissions' has already exported a member named 'SystemRole'.`
  - `shared/permissions/Can.tsx: error TS17004: Cannot use JSX unless the '--jsx' flag is provided.`
- `npm run lint:mobile`:
  - `components/ExternalLink.tsx(11,7): error TS2322: Type 'string' is not assignable to typed routes.`
  - Inherited `shared/index.ts` conflict.
- `npm run build:web`:
  - Failed due to `shared/index.ts` export ambiguity.

*Resolution plan:* Fix the `shared/index.ts` export ambiguity, add `"jsx": "react-jsx"` to `shared/tsconfig.json`, and cast `href` in `ExternalLink.tsx` to establish clean baseline builds.

---

## 3. Screen-by-Screen Inventory & Issue Table

| # | Screen / Module | File Path | Discovered Issues | Root Cause | Fix Location |
|---|---|---|---|---|---|
| 1 | **Root App Shell (Mobile)** | `frontend/mobile/app/_layout.tsx` | Fixed 440px phone box with dark `#0f172a` backdrop on web; `height: 100vh` causing viewport bugs on mobile web; double scrollbars. | Hardcoded `mobileFrame` and `webWrapper` styles trapping web/desktop in rigid container. | `frontend/mobile/app/_layout.tsx` |
| 2 | **Root HTML (Mobile Web)** | `frontend/mobile/app/+html.tsx` | Dark background `#0f172a` flashing, no `viewport-fit=cover`. | Hardcoded `#0f172a` in `responsiveBackground`. | `frontend/mobile/app/+html.tsx` |
| 3 | **Bottom Tab Bar** | `frontend/mobile/app/(tabs)/_layout.tsx` | Tab labels cut off vertically at bottom; unwanted "Tab Two" tab displayed in bar causing 6 cramped items. | Height fixed at 64px without safe area inset; `two.tsx` registered by Expo Router because it was not hidden with `href: null`. | `frontend/mobile/app/(tabs)/_layout.tsx` |
| 4 | **Home Dashboard (Salesperson)** | `frontend/mobile/app/(tabs)/index.tsx` | Target & Achieved percentages in gold text (`#B8860B`) failing WCAG AA on white cards; Quick action buttons oversized/asymmetric; emojis as icons without accessible names; "Submit →" in low contrast gold. | Missing WCAG AA tokens (`--color-primary-text`), raw emoji buttons, hardcoded button heights (120px). | `frontend/mobile/app/(tabs)/index.tsx` |
| 5 | **Home Dashboard (Manager / Admin)** | `frontend/mobile/app/(tabs)/index.tsx` | Inconsistent card heights in 2-column KPI grid; P&L restricted banner using raw grey/border colors; pulse indicator styling unstandardized. | Lack of standardized `StatCard` / `Card` grid tokens. | `frontend/mobile/app/(tabs)/index.tsx` |
| 6 | **Customer Directory** | `frontend/mobile/app/(tabs)/customers.tsx` | Search input embedded in yellow header bar with inconsistent padding; due amount in gold text failing contrast; CIBIL badges unaligned. | Inconsistent header slotting; missing accessible contrast tokens. | `frontend/mobile/app/(tabs)/customers.tsx` |
| 7 | **Payment Collection** | `frontend/mobile/app/(tabs)/collect.tsx` | Receipt card has oversized fonts and cramped action buttons; payment mode buttons lack standardized 44px tap target padding; print/share buttons lack accessible icon structure. | Ad-hoc card styles and button dimensions. | `frontend/mobile/app/(tabs)/collect.tsx` |
| 8 | **Receipts Ledger** | `frontend/mobile/app/(tabs)/receipts.tsx` | Mode badges and amount alignments misaligned across rows; action buttons cramped in a narrow row. | Inconsistent row heights and badge layout. | `frontend/mobile/app/(tabs)/receipts.tsx` |
| 9 | **User Profile & Settings** | `frontend/mobile/app/(tabs)/profile.tsx` | Avatar circle has dark gold background; language toggle buttons lack standardized border and active state tokens; info rows lack standard spacing. | Hardcoded background colors and button styling. | `frontend/mobile/app/(tabs)/profile.tsx` |
| 10 | **New Customer Wizard** | `frontend/mobile/app/new-customer.tsx` | Hardcoded `paddingTop: 50` on header; raw `TextInput` with inconsistent padding and borders; step progress bar lacks proper contrast; hardware capture cards inconsistent. | Not using shared `Input`, `Header`, and standardized token scale. | `frontend/mobile/app/new-customer.tsx` |
| 11 | **Cash Handover** | `frontend/mobile/app/handover.tsx` | Hardcoded `paddingTop: 50`; denomination inputs use raw borders and small text; discrepancy card uses bright red/amber fills with poor typography rhythm. | Custom inputs instead of design tokens; unstandardized card containers. | `frontend/mobile/app/handover.tsx` |
| 12 | **Loan Calculator & Application** | `frontend/mobile/app/loans.tsx` | Horizontal tab buttons cramped; hero preview card font sizes unstandardized; collateral forms have uneven padding. | Ad-hoc styling and non-tokenized radius/spacing values. | `frontend/mobile/app/loans.tsx` |
| 13 | **Design System Playground** | `frontend/mobile/app/design-system.tsx` | Demonstrates outdated color palette (`#B8860B`, `#F1E6B8`) and legacy card variants. | Legacy tokens in showcase. | `frontend/mobile/app/design-system.tsx` |
| 14 | **Restricted Area (403)** | `frontend/mobile/app/no-access.tsx` | Lock icon in oversized circle; yellow background mismatch; return button placement inconsistent. | Ad-hoc styling. | `frontend/mobile/app/no-access.tsx` |
| 15 | **Admin Portal Layout (Web)** | `frontend/web/src/App.tsx` | Brand header has harsh gold bottom border; sidebar buttons lack standardized 44px height and yellow pill active indicator; no responsive sidebar rail for tablet/mobile. | Desktop-only inline styles without token integration. | `frontend/web/src/App.tsx` |
| 16 | **Web Dashboard & KPI Cards** | `frontend/web/src/App.tsx` | Fixed 3-column grid overflows on tablet/mobile screens; numeric figures not using tabular figures; inconsistent card padding. | Missing responsive CSS grid and typography tokens. | `frontend/web/src/App.tsx` |
| 17 | **KYC & Approval Tables (Web)** | `frontend/web/src/App.tsx` | Tables lack fixed 44px header height; rows lack 48-56px rhythm; actions lack standardized buttons; no horizontal scroll affordance. | Inline tables without standard table component. | `frontend/web/src/App.tsx` |
| 18 | **Workflow & Form Builders (Web)** | `frontend/web/src/App.tsx` | Inconsistent input heights (34px vs 44px); color tokens hardcoded; state stepper buttons lack standard pills. | Non-standardized control heights. | `frontend/web/src/App.tsx` |
| 19 | **Bullion Masters & Rates (Web)** | `frontend/web/src/App.tsx` | Inputs have raw borders and uneven padding; rate publish button lacks standard primary styling. | Inline styling instead of shared input/button tokens. | `frontend/web/src/App.tsx` |
| 20 | **P&L and Audit Ledger (Web)** | `frontend/web/src/App.tsx` | Grid columns overflow small screens; ledger rows lack tabular numbers and monospace metadata. | Inflexible grid layout. | `frontend/web/src/App.tsx` |

---

## 4. Shared Component Inventory & Gaps

1. **Button (`frontend/mobile/components/Button.tsx`)**:
   - Needs strict variant mapping:
     - `primary`: Yellow (`#FFC107`), Charcoal text (`#202938`), active (`#E5A000`).
     - `secondary`: Surface (`#FFFFFF`), border (`#D1D5DB`), text (`#202938`).
     - `outline`: Transparent, border (`#FFC107` / `--color-primary-border`), text (`#8A5A00` or `#202938`).
     - `destructive`: Danger soft background or clean border, danger text (`#DC2626`).
   - Standardized heights: sm = 36px, md = 44px, lg = 48px. Minimum touch target = 44px.
2. **Input (`frontend/mobile/components/Input.tsx`)**:
   - Standardized height 44px, radius 8px (`--radius-sm`).
   - Clean neutral border `#E5E7EB`, focus ring `#FFC107`, helper and error text spacing.
3. **Card (`frontend/mobile/components/Card.tsx`)**:
   - Neutral card: `#FFFFFF` surface, `#E5E7EB` 1px border, subtle shadow `0 1px 2px rgba(32, 41, 56, 0.06)`. No heavy yellow borders.
   - Tinted variants (soft yellow, soft gold, soft green) use verified WCAG AA combinations.
4. **Badge (`frontend/mobile/components/Badge.tsx`)**:
   - Status badges must combine icon and text: Paid, Pending, Overdue, Active, etc.
   - Soft background + strong text (e.g. Success: `#E8F7EE` bg, `#16A34A` text).
5. **Header (`frontend/mobile/components/Header.tsx`)**:
   - Standard 56px height, consistent horizontal padding (16px), safe-area handling, charcoal text and back arrow.
6. **Navigation / Tab Bar (`frontend/mobile/app/(tabs)/_layout.tsx`)**:
   - Standard 64px height + `safe-area-inset-bottom`.
   - Active indicator: soft-yellow pill or primary yellow highlight with charcoal text.
   - Hide unused starter routes (`two.tsx`).
