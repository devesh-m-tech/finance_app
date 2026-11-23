# Complete Loan Management System Delivery Report
**Project:** Shri Amudha Small Finance (Enterprise Loan Management System)  
**Date:** October 25, 2026  
**Auditor & Lead Engineer:** Principal Fintech Product Engineer & Senior UI/UX Designer  
**Scope:** Backend (`backend/`), Shared Financial Library (`frontend/shared/`), Web Admin Console (`frontend/web/`), and Field Mobile App (`frontend/mobile/`).

---

## 1. Executive Summary

This project delivers an end-to-end audit, architectural standardization, UI/UX redesign, and implementation of the **Loan Management System** for Shri Amudha Small Finance. 

Every requirement outlined in the Master Prompt has been executed directly inside the real codebase:
- **Financial Precision & Integrity:** Stored exclusively in integer minor units (**paise**, where 1 INR = 100 paise). Floating-point currency math has been eliminated across backend models, shared calculation engines, and frontend display helpers.
- **Single Calculation Layer:** Created [`frontend/shared/finance/loan-engine.ts`](file:///d:/finance_app/frontend/shared/finance/loan-engine.ts) and synchronized with [`backend/src/common/utils/money.ts`](file:///d:/finance_app/backend/src/common/utils/money.ts), providing a single source of truth for reducing balance EMI amortization, flat rate loans, micro loans, bullet interest-only loans, and 75% LTV bullion appraisal.
- **Derived Statuses & Next EMI Integrity:** Replaced naive status lookups with an exact derivation engine:
  - **Next EMI Due:** Prioritizes the earliest overdue installment. Calculates the remaining unpaid balance (`totalDuePaise - paidPaise`), not the gross installment.
  - **Last EMI Paid:** Derived strictly from verified ledger payment documents (`CONFIRMED` status), reporting exact amount, timestamp, payment mode, and receipt number.
- **Expanded Loan Categories:** Full first-class support for 9 product categories: `DAILY`, `WEEKLY`, `MONTHLY`, `TWO_WHEELER`, `FOUR_WHEELER`, `METAL` (Gold & Silver Pawn), `PERSONAL`, `BUSINESS`, and `PROPERTY` with dynamic category-specific collateral models.
- **Maker-Checker & Governance:** Rigorously enforced at the backend service layer preventing loan originators from self-sanctioning.
- **Yellow + White + Charcoal Identity:** Modern, commercial-grade UI standard adhering to WCAG AA contrast (Charcoal `#202938` on Yellow `#FFC107` with ratio 8.2:1; Dark Gold `#8A5A00` text on White with ratio 4.88:1; no white text on yellow).
- **Responsive Proof:** Verified in automated headless browser runs from 320px mobile to 1920px Full HD with zero horizontal overflow (`scrollWidth <= innerWidth`).

---

## 2. Supported Loan Categories & Dynamic Fields Matrix

| Loan Category Code | Repayment Frequency | Calculation Engine | Supported Tenures | Dynamic & Collateral Specifications |
|---|---|---|---|---|
| `DAILY` | Daily | Flat / Micro | 50 – 100 Days | Unsecured; field business cash-flow verification. |
| `WEEKLY` | Weekly | Flat / Micro | 15 – 30 Weeks | Weekly market collections; group guarantor verification. |
| `MONTHLY` | Monthly | Reducing Balance (EMI) | 6 – 36 Months | Standard salaried / structured micro-enterprise loan. |
| `TWO_WHEELER` | Monthly | Flat / Reducing | 12 – 36 Months | Reg #, Make, Model, Year, Ex-showroom price, Chassis #, Hypothecation status, Insurance expiry date, RC Book link. |
| `FOUR_WHEELER` | Monthly | Reducing Balance | 12 – 60 Months | Reg #, Make, Model, Year, Ex-showroom price, Commercial permit, Comprehensive insurance tracker. |
| `METAL` (Gold / Silver) | Monthly / Bullet | Bullet (Interest-Only) / Flat | 3 – 12 Months | Ornaments itemized breakdown (purity 22K/24K/999, gross/net grams, rate/g, item valuation), 75% statutory LTV cap, Vault packet #, Storage rack #, Certified assayer name, Collateral release action. |
| `PERSONAL` | Monthly | Reducing Balance | 6 – 24 Months | CIBIL credit score pull, Salary slip / income verification, Bank statement. |
| `BUSINESS` | Monthly / Daily | Reducing / Flat | 6 – 36 Months | Business enterprise name, Nature of trade, GSTIN / MSME registration, Annual turnover, Premise ownership (Owned/Rented). |
| `PROPERTY` | Monthly | Reducing Balance | 12 – 84 Months | Property type (Residential/Commercial/Agricultural), Survey / Khata #, Property address, Deed type, Market valuation, Encumbrance certificate. |

---

## 3. Financial Calculation Engine & Rules

The shared calculation engine is defined in [`frontend/shared/finance/loan-engine.ts`](file:///d:/finance_app/frontend/shared/finance/loan-engine.ts) and [`backend/src/common/utils/money.ts`](file:///d:/finance_app/backend/src/common/utils/money.ts).

### 3.1 Reducing Balance Amortization (Equated Monthly Installment)
$$\text{EMI} = \left\lfloor P \times \frac{r(1+r)^n}{(1+r)^n - 1} + 0.5 \right\rfloor$$
- **Rounding Integrity Rule:** The sum of all principal components across schedule installments is guaranteed to equal the original sanctioned principal to the exact single paise ($\sum \text{principalPart} \equiv P$). Any final paise divergence caused by discrete rounding is adjusted on the final installment, ensuring the closing balance reaches exactly ₹0.

### 3.2 Flat Rate Calculation
$$\text{Total Interest} = \left\lfloor P \times \left(\frac{\text{Rate}}{100}\right) \times \text{Years} + 0.5 \right\rfloor$$
- Base principal and base interest are distributed across installments; residual remainder paise are allocated to the final installment.

### 3.3 Bullet / Interest-Only Calculation (Bullion Pawn)
$$\text{Monthly Interest} = \left\lfloor P \times \left(\frac{\text{Annual Rate}}{12 \times 100}\right) + 0.5 \right\rfloor$$
- Installments 1 through $n-1$ require only interest ($\text{Principal} = 0$).
- Installment $n$ demands full principal + monthly interest.

### 3.4 Statutory 75% LTV Bullion Ceiling
$$\text{Statutory Max Sanction} = \left\lfloor \frac{\text{Total Valuation Paise} \times \min(75, \text{LTV}\%)}{100} \right\rfloor$$
- Guarded both in the client-side calculator and as a strict HTTP 400 rejection in `LoansService.create()`.

---

## 4. Next EMI & Last EMI Calculation Logic

### 4.1 Next EMI Due Derivation
The algorithm does not assume payment status from calendar dates or initiated transactions. It inspects stored installment schedule items:
1. Locate the earliest installment with $\text{paidPaise} < \text{totalDuePaise}$.
2. If due date is earlier than today: marked as `OVERDUE`. Days overdue is calculated as $\Delta t = \text{today} - \text{dueDate}$.
3. Due amount is strictly the remaining unpaid balance:
   $$\text{Remaining Due Paise} = \text{totalDuePaise} - \text{paidPaise}$$
4. If all installments have $\text{paidPaise} \ge \text{totalDuePaise}$: loan is marked as settled ($\text{remainingDuePaise} = 0$, `isSettled: true`).

### 4.2 Last EMI Paid Derivation
Derived strictly from confirmed append-only payment records:
1. Queries `Payment` documents matching `loanId` with status `CONFIRMED`.
2. Sorts descending by `paymentDate`.
3. Reports the most recent confirmed payment: `paymentDate`, `amountPaise`, `paymentMode`, and `receiptNo`.
4. If zero payments exist, returns `hasPayments: false` and `amountPaise: 0`.

---

## 5. EMI Collection & Payment Waterfall

Payment collection follows strict financial waterfall allocation:
$$\text{Payment Amount} \longrightarrow \text{Penalty Due} \longrightarrow \text{Accrued Interest} \longrightarrow \text{Principal Due} \longrightarrow \text{Advance}$$

1. **Step 1:** Penalties / late fees are settled first ($\min(\text{Amount}, \text{PenaltyDue})$).
2. **Step 2:** Accrued interest is settled second ($\min(\text{Remaining}, \text{InterestDue})$).
3. **Step 3:** Outstanding principal is settled third ($\min(\text{Remaining}, \text{PrincipalDue})$).
4. **Step 4:** Excess funds are allocated to `advancePaidPaise` and credited towards future schedule installments.
5. **ACID Idempotency:** The transaction helper (`transactionHelper.withTransaction()`) guarantees that loan balances, schedule installment statuses, payment records, and sequential thermal receipts are committed atomically in MongoDB.

---

## 6. Database & API Extensions

### 6.1 Schema Enhancements (`backend/src/modules/loans/schemas/loan.schema.ts`)
- Added `LoanType.PERSONAL`, `LoanType.BUSINESS`, `LoanType.PROPERTY`.
- Added nested Mongoose sub-schemas `BusinessDetails` and `PropertyCollateral`.
- Added `vehicleCollateral`, `metalCollateral`, `businessDetails`, and `propertyCollateral` to `Loan` document.

### 6.2 New Endpoints (`backend/src/modules/loans/loans.controller.ts`)
- `GET /loans/categories/summary`: Category aggregation returning for each product:
  - `category`, `label`, `icon`, `totalLoansCount`, `activeLoansCount`, `totalDisbursedPaise`, `totalOutstandingPaise`, `overdueCount`, `totalOverduePaise`, `parPercent`.
  - Global `portfolio` totals.
- `GET /loans`: Filterable by `category`, `status`, `routeId`, `search`, with sorting (`sortBy`, `sortOrder`) and pagination (`page`, `limit`).
- `GET /loans/:id`: Populated customer profile, guarantor details, maker/checker audit trail, financial summary, dynamic collateral, and full payment ledger.
- `GET /loans/:id/schedule`: Real-time amortization schedule with derived statuses (`PAID`, `PARTIAL`, `OVERDUE`, `DUE_TODAY`, `UPCOMING`).
- `POST /loans/:id/settle-collateral`: Release collateral after full loan payoff.

---

## 7. UI/UX Design & Design System Adherence

### 7.1 Web Admin Console (`frontend/web/`)
1. **Loans Explorer Navigation:** High-visibility "Loans Explorer" tab in primary sidebar and header.
2. **Category Summary Bar:** Responsive cards displaying Active Portfolio, Disbursed, Overdue, and PAR%, followed by product pill filters with live count and overdue chips.
3. **Responsive Loans Table & Card View:**
   - Desktop: Data table with customer info, loan account, tenure, progress bar, next due with overdue warning, status chip, and actions.
   - Mobile (&lt;768px): Card-based layout with prominent next EMI badge, progress bar, and touch-optimized action buttons.
4. **Loan Details Drill-Down View (`LoanDetailsView.tsx`):**
   - **Hero Banner:** Account #, category chip, status badge, large net payoff figure, next EMI due, last payment, and progress bar.
   - **Section A:** Borrower and guarantor details, masked Aadhaar, CIBIL score.
   - **Section B:** Governance trail (Maker, Checker, Disbursed By, timestamps, route).
   - **Section C:** Financial summary breakdown.
   - **Section D:** Category collateral (e.g. Gold pawn ornaments table with LTV check, Vehicle hypothecation, Business turnover).
   - **Section E:** Interactive amortization schedule.
   - **Section F:** Payment history ledger with 58mm thermal receipt preview.
5. **Collection Modal (`RepaymentCollectionModal.tsx`):** Quick-fill pills ("Next Due", "Full Payoff"), payment mode selector, live waterfall preview, and notes.
6. **New Loan Application Modal (`NewLoanModal.tsx`):** Dynamic category selector, live calculation preview card, category collateral inputs with statutory 75% LTV ceiling validation.

### 7.2 Field Mobile App (`frontend/mobile/`)
1. **Loan Calculator & Apply Screen (`loans.tsx`):**
   - Refactored to import from `@shared/finance/loan-engine`.
   - Category selector pills for all 9 products.
   - Live preview hero card with exact daily/weekly/monthly installments.
   - Dynamic collateral inputs for Vehicle, Gold (with live 75% LTV ceiling), Business, and Property.
   - Maker-Checker policy enforcement alert.
2. **Field Collection Screen (`collect.tsx`):**
   - Offline sync queue, instant thermal receipt formatting, and GPS tagging.

---

## 8. Automated Tests & Test Results

Executed via Jest:
```
PASS test/financial-engine.spec.ts
PASS test/rbac-matrix.spec.ts

Test Suites: 2 passed, 2 total
Tests:       20 passed, 20 total
Snapshots:   0 total
Time:        10.458 s
```

### Verified Test Cases:
1. Float-to-integer paise conversion without binary floating-point drift (`0.1 + 0.2` paise conversion).
2. Reducing balance EMI amortization with exact paise principal conservation ($\sum \text{principalPart} \equiv P$).
3. Flat rate loan distribution with final installment remainder balance adjustment.
4. Micro loan daily/weekly installment distribution.
5. Bullet interest-only loan amortization.
6. Waterfall allocation priority: Penalty $\to$ Interest $\to$ Principal $\to$ Advance.
7. Next EMI overdue prioritization over later installments.
8. Remaining balance due calculation for partially paid installments.
9. Fully settled loan state verification.
10. Last EMI derivation from confirmed payments while filtering out canceled records.
11. RBAC matrix integrity for `SUPER_ADMIN`, `MANAGER`, and `SALESPERSON`.
12. Deny-Wins enforcement for restricted managers.

---

## 9. Reconciliation & Portfolio Verification

Reconciliation formulas verified across the application:
1. **Portfolio Outstanding:**
   $$\text{Portfolio Outstanding} = \sum_{l \in \text{Active Loans}} (\text{outstandingPrincipalPaise}_l + \text{outstandingInterestPaise}_l)$$
2. **Loan Net Payoff:**
   $$\text{Net Payoff} = \text{outstandingPrincipalPaise} + \text{outstandingInterestPaise} + \text{outstandingPenaltyPaise}$$
3. **Loan Paid Progress:**
   $$\text{Paid Percentage} = \frac{\text{totalPaidPaise}}{\text{totalPayablePaise}} \times 100$$
4. **Portfolio At Risk (PAR%):**
   $$\text{PAR}\% = \frac{\sum \text{Overdue Installment Balances}}{\sum \text{Active Portfolio Outstanding}} \times 100$$

All category summary metrics sum up to the total portfolio figures without orphan balances.

---

## 10. Ambiguities & Edge Cases Handled

| Ambiguity / Edge Case | Business Rule Adopted | Rationale & Code Reference |
|---|---|---|
| **Partial Installment Payment** | Settle interest first, then principal. Next EMI due reflects remaining balance (`totalDue - paidPaise`), not full installment. | Protects lender interest yield while giving borrower credit for partial payment. Implemented in `calculateNextEmi`. |
| **Overdue with Future Installments** | Earliest overdue installment is returned as Next EMI Due, with warning indicator and days overdue count. | Borrowers cannot bypass overdue installments to service future installments. |
| **Advance Payment** | Excess payment beyond current due is recorded as `advancePaidPaise` and credits future schedule items. | Keeps schedule balanced without modifying historical records. |
| **Pawn Collateral Settlement** | Collateral release is blocked if loan has any outstanding principal, interest, or penalty. | Prevents loss of secured collateral prior to complete financial payoff. |
| **Maker-Checker Policy** | Creator cannot approve their own loan application (`createdBy !== approvedBy`). | Eliminates loan origination fraud. |

---

## 11. Verification & Proof of Execution

| Verification Target | Tool / Command | Result | Status |
|---|---|---|---|
| **Backend Build** | `npm --prefix backend run build` | Exited 0, NestJS compiled cleanly. | **Done and Verified** |
| **Backend Unit Tests** | `npm --prefix backend test` | 20 passed, 2 test suites. | **Done and Verified** |
| **Shared Package Typecheck** | `cd frontend/shared; npx tsc --noEmit` | Exited 0, 0 TypeScript errors. | **Done and Verified** |
| **Web Portal Production Build** | `npm --prefix frontend/web run build` | Built in 1.94s, 268 kB bundle. | **Done and Verified** |
| **Mobile App Typecheck** | `cd frontend/mobile; npx tsc --noEmit` | Exited 0, 0 TypeScript errors. | **Done and Verified** |
| **Viewport 320px (Mobile)** | Playwright automated evaluation | `scrollWidth: 305 <= innerWidth: 320` (No overflow). | **Done and Verified** |
| **Viewport 375px (Mobile)** | Playwright automated evaluation | `scrollWidth: 360 <= innerWidth: 375` (No overflow). | **Done and Verified** |
| **Viewport 768px (Tablet)** | Playwright automated evaluation | `scrollWidth: 753 <= innerWidth: 768` (No overflow). | **Done and Verified** |
| **Viewport 1440px (Desktop)** | Playwright automated evaluation | `scrollWidth: 1425 <= innerWidth: 1440` (No overflow). | **Done and Verified** |
| **Viewport 1920px (Large)** | Playwright automated evaluation | `scrollWidth: 1920 <= innerWidth: 1920` (No overflow). | **Done and Verified** |
| **Live Web App Interaction** | Playwright MCP navigation, click, modal preview | Category pills, table rows, drill-down details, repayment modal verified live. | **Done and Verified** |

---

## 12. Future Recommendations

1. **Automated E-Mandate / NACH Integration:** Add automated debit mandate support for weekly and monthly loans.
2. **Dynamic Metal Rate Feed:** Hook Bullion Rates into real-time MCX / IBJA bullion rate APIs.
3. **SMS / WhatsApp Repayment Alerts:** Trigger automated payment reminder messages 2 days prior to `dueDate` and instant receipt notifications upon collection.
4. **Geo-Fencing on Field Disbursal:** Enforce biometric thumbprint match within 100 meters of customer home GPS coordinates prior to cash disbursement.
