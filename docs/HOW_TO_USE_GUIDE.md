# Shri Amudha Small Finance (SASF) — User Guide & System Workflow

> **Welcome to Shri Amudha Small Finance!**  
> This comprehensive guide explains how to start, configure, and operate the entire Loan Management & Field Collection system across Mobile, Web, and Backend.

---

## 1. System Overview

Shri Amudha Small Finance is an enterprise-grade financial management system built for micro-lending, daily/weekly collections, vehicle finance, and gold pawn loans. It connects three core environments through a single live backend and database:

1. **Android Mobile App (`frontend/mobile`)**: For Field Salespersons and on-the-go Managers. Features real-time API sync, route-based collections, offline-resilient local cache, Bluetooth ESC/POS thermal printing, and WhatsApp/SMS bill dispatch.
2. **Web Admin Panel (`frontend/web`)**: For Branch Managers and Super Admins. Features loan underwriting, KYC document audits, portfolio tracking, and P&L statements.
3. **Enterprise Backend & Database (`backend/`)**: Built on NestJS, MongoDB (with ACID transactions), and Redis for real-time waterfall payment calculations and strict role security.

---

## 2. User Roles & Permissions

The application enforces strict **Role-Based Access Control (RBAC)** across the mobile app and backend APIs:

| Feature / Action | 👑 Super Admin | 👔 Branch Manager | 🛵 Salesperson (Field Agent) |
| :--- | :---: | :---: | :---: |
| **All Modules & Settings** | Full Access | Operational Only | Field Tasks Only |
| **Profit & Loss (P&L) Reports** | ✅ Full Access | ❌ **Blocked (403)** | ❌ **Blocked (403)** |
| **Manage Salesperson Accounts** | ✅ Create / Deactivate | ❌ No Access | ❌ No Access |
| **Approve High-Value Loans** | ✅ Overrides & Sanctions | ✅ Up to Ceiling Limit | ❌ No Access |
| **Customer Onboarding (KYC & CIBIL)** | ✅ Yes | ✅ Yes | ✅ Yes |
| **Create Loan Applications** | ✅ Yes | ✅ Yes | ✅ Yes |
| **Collect Cash & Repayments** | ✅ Yes | ✅ Yes | ✅ Yes |
| **WhatsApp & SMS Receipts** | ✅ Yes | ✅ Yes | ✅ Yes |
| **Bluetooth Thermal Printing** | ✅ Yes | ✅ Yes | ✅ Yes |
| **End-of-Day Cash Handover** | ✅ Review & Close | ✅ Receive & Verify | ✅ Submit Daily Cash |

---

## 3. How to Start the Project

### Prerequisites
- **Node.js**: v18 or v20 LTS
- **MongoDB**: v7+ (running locally on port `27017` or via Docker)
- **Redis**: running locally on port `6379` (optional for local dev, used for background queues)

### Quick Start Commands

#### 1. Start Backend & Database
```bash
# Terminal 1: Navigate to backend
cd backend

# Install dependencies (first time only)
npm install

# Seed default database (Default Super Admin, Sample Customers, Active Loans)
npm run seed

# Start the NestJS API server (Runs on http://localhost:3000)
npm run start:dev
```
*The backend API documentation is automatically accessible at `http://localhost:3000/api/docs`.*

#### 2. Start Mobile App (Field Collection App)
```bash
# Terminal 2: Navigate to mobile app
cd frontend/mobile

# Start Expo development server
npx expo start
```
- Press **`a`** to open in an Android Emulator or connected physical device.
- Or scan the QR code using the **Expo Go** app on your Android phone.
- Press **`w`** to preview the mobile layout in your web browser.

#### 3. Start Web Admin Panel
```bash
# Terminal 3: Navigate to web admin
cd frontend/web

# Install dependencies (first time only)
npm install

# Start Vite dev server (Runs on http://localhost:5173)
npm run dev
```

---

## 4. End-to-End Operational Workflow

The diagram below illustrates how a typical loan journey flows from customer onboarding to daily recovery and end-of-day accounting:

```mermaid
flowchart TD
    A[Super Admin / Manager] -->|1. Creates User| B[Salesperson Account]
    B -->|2. Logs In Mobile App| C[Field Dashboard & Routes]
    
    C -->|3. Onboards Borrower| D[KYC & CIBIL Credit Check]
    D -->|4. Submits Application| E[Loan Approval & Sanction]
    
    E -->|5. Loan Disbursed| F[Active EMI Schedule]
    F -->|6. Daily Collection Run| G[Cash Collected at Doorstep]
    
    G -->|7. Instant Bill Generation| H[WhatsApp / SMS & ESC/POS Print]
    G -->|8. Real-time Backend Sync| I[MongoDB Ledger & Balance Update]
    
    I -->|9. Evening Branch Return| J[Cash Handover & Denomination Reconciliation]
    J -->|10. Verified by Manager| K[Daily Branch Closure]
    K -->|11. Super Admin Audit| L[Profit & Loss P&L Financial Report]
```

---

## 5. Step-by-Step Usage Guide

### Step 1: User Setup & Salesperson Invitation (Super Admin)
1. Log in to the application as **Super Admin** (`admin@shriamudha.com`).
2. Go to the **Profile / Settings** screen (or **Salesperson Management** tab).
3. Tap **Add Salesperson**:
   - Enter Full Name, Email ID, Mobile Number, and Assigned Collection Route (e.g., `RT1 - Main Market`).
   - Click **Create Account**.
4. The backend securely saves the salesperson in MongoDB, hashes credentials, and sends an activation email with login instructions.
5. Inactive or leaving staff can be deactivated in one click using the toggle switch.

---

### Step 2: New Customer Onboarding & KYC
When a field agent visits a prospective borrower:
1. Open the **Customers** tab and tap **+ New Customer**.
2. **Basic Details**: Fill in Applicant Name, Mobile Number, Father/Spouse Name, and Address.
3. **CIBIL Credit Bureau Pull**:
   - Enter PAN or Aadhaar number.
   - Tap **Check CIBIL Score**.
   - The system instantly queries the bureau API and displays the credit score (e.g., `742 - Excellent`, `680 - Good`, `520 - High Risk`).
4. **KYC & Document Upload**:
   - Snap photos of Aadhaar Card, PAN Card, and Bank Passbook.
   - Attach Guarantor details and guarantor ID proofs.
5. **Biometric Capture**:
   - Connect or authenticate using device biometric fingerprint for applicant and guarantor.
6. Tap **Submit Customer**. The borrower is assigned a unique Customer ID (e.g., `CUST-1049`).

---

### Step 3: Loan Application & Automatic EMI Calculation
1. Open the **Loans** menu and tap **New Loan Application**.
2. Select the customer from the directory.
3. Choose the **Loan Category**:
   - **Daily Loan (Micro-business)**: 60 to 100 days tenure.
   - **Weekly Loan**: 10 to 25 weeks tenure.
   - **Monthly Flat / Reducing**: 6 to 36 months tenure.
   - **Vehicle Finance (2-Wheeler / 4-Wheeler)**: Requires vehicle RC and engine number.
   - **Gold Pawn Loan**: Requires gross weight, net weight, purity (karat), and valuation.
4. Enter **Principal Amount** and **Interest Rate**:
   - The application dynamically calculates the **exact installment (EMI)**, total repayment amount, and schedule dates automatically.
5. **Sanction & Maker-Checker Rule**:
   - Standard loans are approved by the Branch Manager.
   - High-value loans above ceiling limits appear in the Super Admin queue for override approval.
   - Once approved, funds are disbursed (Cash or Bank Transfer), activating the repayment schedule.

---

### Step 4: Daily Field Cash Collection
1. In the morning, the Salesperson logs into the mobile app and navigates to the **Collection Sheet** (`Today's Due`).
2. The screen displays borrowers sorted by geographic route order with their installment due today.
3. Tap on a customer's name (e.g., `M. Murugan — Due ₹500`).
4. Enter the amount collected:
   - **Exact Due**: Clears today's installment.
   - **Partial Payment**: System credits towards interest and principal according to the statutory waterfall rule.
   - **Advance / Extra Payment**: System credits towards upcoming EMIs.
5. Tap **Record Cash Collection**:
   - The transaction is recorded in MongoDB with an atomic ledger balance decrement.
   - The customer's total outstanding balance updates immediately.

---

### Step 5: WhatsApp / SMS Bills & Thermal Printing
Immediately upon saving a collection, the **Receipt Action Sheet** appears:

- 🟢 **Send WhatsApp Bill**:
  - Automatically formats a professional Tamil / English bilingual receipt with Customer Name, Loan Code, Amount Paid, Remaining Balance, and Date.
  - Tapping opens WhatsApp directly to send the receipt message with one touch.
- 💬 **Send SMS Bill**:
  - Dispatches an instant confirmation SMS to the borrower's registered mobile number.
- 🖨️ **Print Bluetooth Thermal Receipt**:
  - Connects to any standard 58mm or 80mm Bluetooth thermal printer.
  - Generates official ESC/POS receipt slips featuring company name, GST, date-time stamp, and signature line.

---

### Step 6: End-of-Day Cash Handover & Balancing
At the end of the collection shift, the field agent returns to the branch:
1. Open the **Handover** screen in the mobile app.
2. The screen displays the **System Total** (total cash and UPI received today).
3. The salesperson enters the physical cash denomination count:
   - ₹500 notes $\times$ count
   - ₹200 notes $\times$ count
   - ₹100 notes $\times$ count
   - ₹50 / ₹20 / ₹10 / coins
4. The screen highlights any discrepancy (**Matched**, **Shortage**, or **Excess**).
5. Tap **Submit Handover**.
6. The Branch Manager verifies the physical cash count, confirms the handover, and locks the daily batch.

---

### Step 7: Financial Analytics & Profit and Loss (Super Admin Exclusive)
1. Log in as **Super Admin**.
2. Open the **Financials / P&L** tab.
3. View real-time organizational accounting:
   - **Total Interest Income**: Earned across active Daily, Weekly, Monthly, Vehicle, and Gold loans.
   - **Fee Income**: Documentation fees, processing charges, and late penalty recoveries.
   - **Operational Expenses**: Field fuel, printing, office rent, and salaries.
   - **Net Profit Margin**: Calculated monthly and year-to-date.
4. Export official financial statements as PDF / Excel for auditors.

*(Note: If a Branch Manager or Salesperson attempts to call or view the P&L module, the backend responds with `403 Forbidden` to ensure confidential profit figures remain private.)*

---

## 6. Mobile Screen Quick Reference

| Tab / Screen | Purpose & Actions |
| :--- | :--- |
| **Home (`index.tsx`)** | Today's KPI cards (Target, Collected, Remaining), Quick Action buttons, Collection Route list. |
| **Collect (`collect.tsx`)** | Rapid borrower search, loan balance lookup, cash/UPI payment submission, receipt launcher. |
| **Customers (`customers.tsx`)** | Alphabetical borrower directory, phone dialer, location addresses, KYC document histories. |
| **Receipts (`receipts.tsx`)** | Audit trail of today's payments, reprint thermal receipts, cancel mistaken payments with remark. |
| **Analytics (`two.tsx`)** | Portfolio performance, loan product distribution, and Super Admin exclusive P&L reports. |
| **New Customer (`new-customer.tsx`)** | Form for Aadhaar/PAN, live CIBIL score verification, and biometric capture. |
| **Loans (`loans.tsx`)** | Dynamic EMI calculator, loan tenure selection, and application submissions. |
| **Handover (`handover.tsx`)** | Cash note denomination counter and manager reconciliation screen. |
| **Profile (`profile.tsx`)** | User details, language toggle (English / தமிழ்), and Salesperson management. |

---

## 7. Key Safety Rules & Best Practices

1. **Integer Arithmetic (Paise Precision)**:
   - All amounts inside the database and calculations are stored in integer paise (`₹1.00 = 100 paise`). This guarantees zero rounding discrepancies.
2. **Atomic Double-Entry Bookkeeping**:
   - Every collection generates a paired receipt record and loan balance ledger update simultaneously in a single transaction.
3. **Data Security**:
   - Passwords are never sent via plain email. All API endpoints require Bearer JWT authentication with strict server-side validation.
4. **Android Production Deployment**:
   - When deploying to production or the Google Play Store, configure `EXPO_PUBLIC_API_URL` to your production HTTPS domain (e.g., `https://api.shriamudha.com/api`) in `frontend/mobile/.env`.

---

*For technical assistance, bug reports, or feature enhancements, refer to the technical documentation in `docs/architecture.md` and `docs/api-overview.md`.*
