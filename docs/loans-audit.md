# Comprehensive Loan Management System Audit
**Project:** Shri Amudha Small Finance (Enterprise Loan Management System)  
**Date:** October 25, 2026  
**Auditor:** Principal Fintech Engineer & Senior Product Designer  
**Scope:** Backend (`backend/`), Shared Financial Library (`frontend/shared/`), Web Portal (`frontend/web/`), and Field Mobile App (`frontend/mobile/`).

---

## 1. Executive Summary

This audit assesses the Loans and Collections architecture across the entire stack. The application is a specialized fintech platform for micro-lending, field collections, vehicle finance, and gold/silver bullion pawn loans. 

The baseline architecture has strong foundations:
- **Currency Precision:** Stored exclusively in integer minor units (**paise**, where ₹1.00 = 100 paise) across backend Mongoose schemas and API contracts.
- **Maker-Checker Security:** Enforced at the service layer preventing self-approval by loan originators.
- **Regulatory Ceilings:** 75% LTV statutory ceiling check enforced on gold/silver bullion loans.
- **Append-Only Payment Records:** Payments generate immutable sequential receipt numbers (`RCP-XXXXXX`) and thermal printer payloads.

However, several architectural gaps and financial inconsistencies were identified:
1. **Calculation Duplication:** Calculation logic was duplicated in `frontend/mobile/app/loans.tsx` rather than importing from a single shared financial calculation package in `frontend/shared/`.
2. **Next EMI & Last EMI Derivation Inconsistencies:** The Next EMI due was naively reading the first pending schedule entry rather than prioritizing the earliest overdue installment and calculating the remaining installment balance (`totalDuePaise - paidPaise`). Last EMI was not strictly linked to successful ledger payment records.
3. **Missing Category Aggregation Endpoints:** The backend lacked a dedicated `GET /loans/categories/summary` endpoint providing real-time portfolio metrics (disbursed, outstanding, overdue, PAR%) grouped by loan category.
4. **Loan Category Coverage:** Supported types in schema (`DAILY`, `WEEKLY`, `MONTHLY`, `TWO_WHEELER`, `FOUR_WHEELER`, `METAL`) required formal expansion to support `PERSONAL`, `BUSINESS`, and `PROPERTY` loan products with dynamic category-specific fields.
5. **Admin Portal Loan Views:** Web portal lacked a dedicated Category-Wise Loan Management Explorer, interactive EMI schedule viewer, and comprehensive multi-section Loan Details drill-down (Sections A-D).

---

## 2. Technology Stack & Architectural Inventory

| Layer | Technology | Details |
|---|---|---|
| **Backend Framework** | NestJS 10.3 + Express | Modular architecture with Guards, Interceptors, Decorators, and Mongoose plugins. |
| **Database** | MongoDB 6.0+ via Mongoose 8.1 | Soft delete plugin, sequential counter generator, transaction helper for ACID atomic writes. |
| **Shared Engine** | TypeScript monorepo package | Design tokens, RBAC permissions, i18n (English/Tamil), form validation engine. |
| **Web Admin Portal** | React 18 + Vite + TypeScript | Responsive admin console with role simulator, KYC verification, handover management. |
| **Field Mobile App** | React Native + Expo Router (SDK 51) | Field collection app with GPS tagging, 58mm Bluetooth thermal printing, offline sync. |
| **Design System** | Yellow + White + Charcoal | Primary: `#FFC107`, Hover: `#E0A800`, Primary Text: `#8A5A00`, Charcoal: `#202938`, Surface: `#FFFFFF`. |

---

## 3. Supported Loan Products & Schemas

### 3.1 Loan Categories in System

| Loan Category Code | Repayment Frequency | Calculation Type | Tenures Supported | Collateral / Dynamic Fields |
|---|---|---|---|---|
| `DAILY` | Daily | Flat / Micro | 50 – 100 Days | Unsecured / Field business verification |
| `WEEKLY` | Weekly | Flat / Micro | 15 – 30 Weeks | Group guarantor / Nominee verification |
| `MONTHLY` | Monthly | Reducing Balance (EMI) | 6 – 36 Months | Salary / Bank statement verification |
| `TWO_WHEELER` | Monthly | Flat / Reducing | 12 – 36 Months | Registration #, Chassis #, Engine #, Make, Model, RC book, Insurance expiry |
| `FOUR_WHEELER` | Monthly | Reducing Balance | 12 – 60 Months | Registration #, Chassis #, Engine #, Commercial permit, Comprehensive insurance |
| `METAL` (Gold / Silver) | Monthly / Bullet | Bullet / Reducing | 3 – 12 Months | Ornaments breakdown, Karat/Purity, Gross/Net weight, Market rate, 75% LTV ceiling, Vault packet #, Rack #, Assayer name |
| `PERSONAL` | Monthly | Reducing Balance | 6 – 24 Months | Income verification, CIBIL score, Salary slip |
| `BUSINESS` | Daily / Monthly | Flat / Reducing | 6 – 36 Months | Trade name, GSTIN, Shop ownership, Daily cash flow |
| `PROPERTY` | Monthly | Reducing Balance | 12 – 84 Months | Survey/Khata #, Property address, Deed valuation, Encumbrance certificate |

---

## 4. Financial Integrity Audit: Calculations & Inconsistencies

### 4.1 Inconsistencies Identified Across Codebase

| # | Component / File | Current Implementation | Identified Flaw / Financial Risk | Corrective Action |
|---|---|---|---|---|
| 1 | `backend/src/common/utils/money.ts` | `calculateFlatLoan` uses `(tenureMonths / 12)` | If tenure is provided in days or weeks, caller had to manually divide by 30 or 4.33 causing rounding variances. | Standardize schedule generator accepting tenure and frequency explicitly with exact paise distribution. |
| 2 | `frontend/mobile/app/loans.tsx` | Local calculation formulas inline inside `useMemo` | Duplicates backend logic, causing discrepancies between frontend preview and backend sanctioned amounts. | Extract calculation engine to `frontend/shared/finance/loan-engine.ts` used by both Web and Mobile. |
| 3 | `backend/src/modules/payments/payments.service.ts` | Installment settlement loops through schedule items | Advances were allocated to `advancePaidPaise` in payment schema, but excess amount was not reducing future schedule installment balances cleanly. | Implement complete waterfall: (1) Penalty -> (2) Interest -> (3) Principal -> (4) Earliest unpaid installment balance. |
| 4 | `Next EMI Due` Calculation | Derived as `schedule.find(s => s.status === 'PENDING')` | Fails when an earlier installment is `OVERDUE` or `PARTIAL`. Next due must be the earliest unpaid/partial installment. | Derivation formula: Find earliest installment with `paidPaise < totalDuePaise`. Due amount = `totalDuePaise - paidPaise`. |
| 5 | `Last EMI Paid` Calculation | No dedicated utility; UI inferred from schedule | If multiple partial payments were made on an installment, the exact last payment date and receipt number was obscured. | Derive strictly from confirmed ledger payment entries sorted descending by `paymentDate`. |
| 6 | `backend/test/rbac-matrix.spec.ts` | Jest `rootDir` is `src`, missing `test/` folder; mock returns truthy for all calls | Running `npm test` exited with code 1; mock in test caused false negative on `PermissionsGuard`. | Update Jest configuration and fix test mock to differentiate `IS_PUBLIC_KEY` from permission metadata. |

---

## 5. Security & Maker-Checker Compliance

1. **Maker-Checker Policy:**
   - Originators (`createdBy`) are strictly barred from approving loans (`approvedBy`).
   - Only `MANAGER` and `SUPER_ADMIN` can approve applications.
   - For loans exceeding ₹50,000, secondary sanction is required if the feature flag `twoLevelApprovalAboveAmount` is active.
2. **Deny-Wins Manager Restrictions:**
   - If a Branch Manager has restrictions (e.g. `blockedModules: ['pnl', 'expenses']`), access is denied immediately with HTTP 403.
3. **Salesperson Hard Boundaries:**
   - Field salespeople have read/write access strictly scoped to their assigned routes (`assignedRouteId`) and assigned customers. They cannot sanction loans or approve disbursements.

---

## 6. Implementation Action Plan

1. **Checkpoint 2:** Build Unified Shared Financial Engine (`frontend/shared/finance/loan-engine.ts`) with unit tests covering all interest methods, waterfall allocation, status derivation, and edge cases.
2. **Checkpoint 3:** Extend Backend API with `GET /loans/categories/summary`, enhanced filtering/sorting/pagination on `GET /loans`, full `GET /loans/:id` details with populated collateral, and atomic payment collection.
3. **Checkpoint 4:** Standardize Web Admin Portal with a dedicated **Loans & Category Management** explorer, category metrics, desktop tables, loan account details (Sections A-D), interactive EMI schedule, and repayment modal.
4. **Checkpoint 5:** Standardize Mobile App (`loans.tsx`, collection, details) with responsive cards, live shared engine preview, and collateral appraisal.
5. **Checkpoint 6:** Execute automated tests, Playwright responsive verification, and generate the final delivery report.
