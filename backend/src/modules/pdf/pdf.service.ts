import { Injectable } from '@nestjs/common';

@Injectable()
export class PdfService {
  private baseStyles(): string {
    return `
      body {
        font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
        padding: 32px;
        color: #1F2937;
        background: #FFFFFF;
        line-height: 1.5;
        font-size: 13px;
      }
      .brand-header {
        text-align: center;
        border-bottom: 3px solid #D97706;
        padding-bottom: 16px;
        margin-bottom: 24px;
      }
      .org-name {
        font-size: 24px;
        font-weight: 800;
        color: #1F2937;
        letter-spacing: 0.5px;
        margin: 0;
      }
      .org-sub {
        font-size: 13px;
        color: #6B7280;
        margin-top: 4px;
      }
      .doc-title {
        font-size: 18px;
        font-weight: 700;
        text-align: center;
        margin: 16px 0;
        padding: 6px;
        background: #FEF3C7;
        border: 1px solid #FCD34D;
        border-radius: 4px;
        color: #92400E;
        text-transform: uppercase;
      }
      .section-card {
        border: 1px solid #E5E7EB;
        border-radius: 6px;
        padding: 12px 16px;
        margin-bottom: 16px;
      }
      .section-head {
        font-weight: 700;
        font-size: 13px;
        color: #4B5563;
        border-bottom: 1px solid #F3F4F6;
        padding-bottom: 6px;
        margin-bottom: 10px;
        text-transform: uppercase;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        margin: 12px 0;
      }
      th, td {
        padding: 8px 10px;
        border: 1px solid #E5E7EB;
        font-size: 12px;
        text-align: left;
      }
      th {
        background: #F9FAFB;
        font-weight: 600;
        color: #374151;
      }
      .highlight {
        background: #FFFBEB;
        font-weight: 700;
      }
      .signature-row {
        display: flex;
        justify-content: space-between;
        margin-top: 48px;
        padding-top: 16px;
      }
      .signature-box {
        text-align: center;
        width: 200px;
        border-top: 1px dashed #9CA3AF;
        padding-top: 8px;
        font-size: 11px;
        color: #4B5563;
      }
      .footer {
        text-align: center;
        margin-top: 40px;
        font-size: 10px;
        color: #9CA3AF;
        border-top: 1px solid #E5E7EB;
        padding-top: 8px;
      }
      .notice-alert {
        background: #FEE2E2;
        border: 2px solid #EF4444;
        color: #991B1B;
        padding: 12px;
        border-radius: 6px;
        margin-bottom: 16px;
        font-weight: 600;
      }
    `;
  }

  generateReceiptHtml(data: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Receipt ${data.receiptNo}</title>
        <style>${this.baseStyles()}</style>
      </head>
      <body>
        <div class="brand-header">
          <div class="org-name">SHRI AMUDHA SMALL FINANCE</div>
          <div class="org-sub">Field Collection & Loan Servicing Division • Reg. No. SF-TN-642</div>
        </div>
        <div class="doc-title">Official Payment Receipt</div>
        <table>
          <tr><th style="width: 30%;">Receipt Number</th><td><strong>${data.receiptNo}</strong></td></tr>
          <tr><th>Customer Name</th><td>${data.customerName || 'N/A'}</td></tr>
          <tr><th>Loan Reference Code</th><td>${data.loanCode || 'N/A'}</td></tr>
          <tr><th>Date & Time of Payment</th><td>${new Date().toLocaleString('en-IN')}</td></tr>
          <tr><th>Field Officer / Cashier</th><td>${data.collectedByName || 'Officer'}</td></tr>
          <tr><th>Penalty Allocation</th><td>₹${((data.penaltyPaidPaise || 0) / 100).toFixed(2)}</td></tr>
          <tr><th>Interest Allocation</th><td>₹${((data.interestPaidPaise || 0) / 100).toFixed(2)}</td></tr>
          <tr><th>Principal Allocation</th><td>₹${((data.principalPaidPaise || 0) / 100).toFixed(2)}</td></tr>
          <tr class="highlight"><th>TOTAL PAID AMOUNT</th><td style="color: #047857; font-size: 16px;">₹${((data.amountPaise || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td></tr>
          <tr><th>Remaining Loan Balance</th><td>₹${((data.remainingBalancePaise || 0) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td></tr>
        </table>
        <div class="signature-row">
          <div class="signature-box">Customer Signature / Thumbprint</div>
          <div class="signature-box">Authorized Officer Signature</div>
        </div>
        <div class="footer">Computer-generated official receipt • Thank you for banking with Shri Amudha Small Finance.</div>
      </body>
      </html>
    `;
  }

  generateLoanApplicationHtml(loan: any, customer: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Loan Application - ${loan.loanCode}</title>
        <style>${this.baseStyles()}</style>
      </head>
      <body>
        <div class="brand-header">
          <div class="org-name">SHRI AMUDHA SMALL FINANCE</div>
          <div class="org-sub">Coimbatore Main Branch • Micro & Collateral Lending Division</div>
        </div>
        <div class="doc-title">Loan Application Form</div>

        <div class="section-card">
          <div class="section-head">1. Borrower Information</div>
          <table>
            <tr><th style="width: 25%;">Full Name</th><td>${customer.fullName}</td><th style="width: 25%;">Customer Code</th><td>${customer.customerCode}</td></tr>
            <tr><th>Mobile Number</th><td>${customer.mobile}</td><th>Date of Birth</th><td>${customer.dob || 'N/A'}</td></tr>
            <tr><th>Aadhaar Number</th><td>${customer.maskedAadhaar || 'Verified'}</td><th>PAN Number</th><td>${customer.maskedPan || 'N/A'}</td></tr>
            <tr><th>Voter ID</th><td>${customer.voterId || 'N/A'}</td><th>CIBIL Score</th><td>${customer.cibilScore || 'N/A'}</td></tr>
            <tr><th>Address</th><td colspan="3">${customer.address?.line1 || ''}, ${customer.address?.city || ''}, ${customer.address?.state || ''} - ${customer.address?.pincode || ''}</td></tr>
          </table>
        </div>

        <div class="section-card">
          <div class="section-head">2. Loan Request Terms</div>
          <table>
            <tr><th style="width: 25%;">Loan Code</th><td>${loan.loanCode}</td><th style="width: 25%;">Product Category</th><td>${loan.loanType}</td></tr>
            <tr><th>Principal Amount</th><td style="font-weight: 700;">₹${((loan.principalPaise || 0) / 100).toLocaleString('en-IN')}</td><th>Interest Rate</th><td>${loan.interestRatePercent}% p.a.</td></tr>
            <tr><th>Tenure</th><td>${loan.tenure} ${loan.tenureUnit}</td><th>Calculation Method</th><td>${loan.calculationType}</td></tr>
            <tr><th>Repayment Frequency</th><td>${loan.repaymentFrequency}</td><th>Installment Amount</th><td style="font-weight: 700;">₹${((loan.installmentAmountPaise || 0) / 100).toLocaleString('en-IN')}</td></tr>
            <tr><th>GST Exemption</th><td>${loan.noGst ? 'Exempted (No GST)' : 'Standard GST Applied'}</td><th>Penalty Clause</th><td>${loan.penaltyType === 'FIXED_DAILY' ? `Fixed ₹${(loan.penaltyValue || 1000) / 100}/day` : `${loan.penaltyValue || 2}%/month`}</td></tr>
          </table>
        </div>

        ${customer.guarantor ? `
        <div class="section-card">
          <div class="section-head">3. Guarantor Undertaking</div>
          <table>
            <tr><th style="width: 25%;">Guarantor Name</th><td>${customer.guarantor.fullName}</td><th style="width: 25%;">Relationship</th><td>${customer.guarantor.relationship}</td></tr>
            <tr><th>Mobile</th><td>${customer.guarantor.mobile}</td><th>Aadhaar / Voter ID</th><td>${customer.guarantor.maskedAadhaar || customer.guarantor.voterId || 'Provided'}</td></tr>
          </table>
        </div>
        ` : ''}

        <div class="signature-row">
          <div class="signature-box">Applicant Signature / Thumbprint</div>
          <div class="signature-box">Guarantor Signature</div>
          <div class="signature-box">Appraisal Officer / Manager</div>
        </div>
        <div class="footer">Shri Amudha Small Finance • Confidential Loan File</div>
      </body>
      </html>
    `;
  }

  generateLoanAgreementHtml(loan: any, customer: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Loan Sanction Agreement - ${loan.loanCode}</title>
        <style>${this.baseStyles()}</style>
      </head>
      <body>
        <div class="brand-header">
          <div class="org-name">SHRI AMUDHA SMALL FINANCE</div>
          <div class="org-sub">Non-Banking Small Finance Division • Sanction Order & Master Agreement</div>
        </div>
        <div class="doc-title">Loan Sanction & Borrower Agreement</div>

        <p>This Loan Sanction & Borrower Agreement is executed on <strong>${new Date().toLocaleDateString('en-IN')}</strong> between <strong>SHRI AMUDHA SMALL FINANCE</strong> (the "Lender") and <strong>${customer.fullName}</strong> (the "Borrower"), residing at ${customer.address?.line1 || ''}, ${customer.address?.city || ''}.</p>

        <div class="section-card">
          <div class="section-head">Schedule of Financial Terms</div>
          <table>
            <tr><th style="width: 30%;">Sanctioned Loan Code</th><td>${loan.loanCode}</td></tr>
            <tr><th>Principal Sum Disbursed</th><td><strong>₹${((loan.principalPaise || 0) / 100).toLocaleString('en-IN')}</strong></td></tr>
            <tr><th>Agreed Interest Rate</th><td>${loan.interestRatePercent}% Annual Percentage Rate</td></tr>
            <tr><th>Total Financial Charges</th><td>₹${((loan.totalInterestPaise || 0) / 100).toLocaleString('en-IN')}</td></tr>
            <tr><th>Total Repayable Amount</th><td><strong>₹${((loan.totalPayablePaise || 0) / 100).toLocaleString('en-IN')}</strong></td></tr>
            <tr><th>Tenure & Installments</th><td>${loan.tenure} ${loan.tenureUnit} (${loan.schedule?.length || loan.tenure} installments of ₹${((loan.installmentAmountPaise || 0) / 100).toLocaleString('en-IN')})</td></tr>
            <tr><th>Repayment Frequency</th><td>${loan.repaymentFrequency}</td></tr>
            <tr><th>Statutory Taxes</th><td>${loan.noGst ? 'NO GST (Exempted Micro Credit Facility)' : 'Applicable GST included'}</td></tr>
            <tr><th>Default Penalty</th><td>${loan.penaltyType === 'FIXED_DAILY' ? `Fixed ₹${(loan.penaltyValue || 1000) / 100} per day overdue` : `${loan.penaltyValue || 2}% per month penal interest`}</td></tr>
          </table>
        </div>

        <div class="section-card">
          <div class="section-head">Key Covenants & Default Remedies</div>
          <ol style="padding-left: 20px; margin: 0; font-size: 11px; color: #4B5563;">
            <li>The Borrower unconditionally promises to repay all installments punctually according to the agreed repayment schedule.</li>
            <li>In the event of default exceeding 15 days, the Lender reserves the statutory right to repossess hypothecated collateral or auction pledged bullion as permitted by applicable laws.</li>
            <li>All legal notices and communication dispatched to the registered address/phone shall constitute valid delivery.</li>
          </ol>
        </div>

        <div class="signature-row">
          <div class="signature-box">Borrower Signature</div>
          <div class="signature-box">Guarantor Signature</div>
          <div class="signature-box">For Shri Amudha Small Finance</div>
        </div>
        <div class="footer">Page 1 of 1 • Shri Amudha Small Finance Master Loan Agreement</div>
      </body>
      </html>
    `;
  }

  generatePawnTicketHtml(loan: any, customer: any): string {
    const isSilver = loan.loanType === 'SILVER' || loan.metalCollateral?.metalType === 'SILVER';
    const metalName = isSilver ? 'Silver' : 'Gold';
    const ornaments = loan.metalCollateral?.ornaments || [];

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${metalName} Pawn Ticket - ${loan.loanCode}</title>
        <style>${this.baseStyles()}</style>
      </head>
      <body>
        <div class="brand-header">
          <div class="org-name">SHRI AMUDHA SMALL FINANCE</div>
          <div class="org-sub">Bullion & Jewellery Pawn Lending • Vault Security Division</div>
        </div>
        <div class="doc-title">${metalName} Loan Pledge Ticket & Vault Receipt</div>

        <div class="section-card">
          <div class="section-head">1. Pledge Account & Borrower Details</div>
          <table>
            <tr><th style="width: 25%;">Pledge Loan Code</th><td>${loan.loanCode}</td><th style="width: 25%;">Vault Packet No</th><td style="font-weight: 700; color: #D97706;">${loan.metalCollateral?.vaultPacketNumber || 'PKT-VLT-001'}</td></tr>
            <tr><th>Borrower Name</th><td>${customer.fullName}</td><th>Customer Code</th><td>${customer.customerCode}</td></tr>
            <tr><th>Storage Rack</th><td>${loan.metalCollateral?.storageRackNumber || 'RACK-A-01'}</td><th>Appraiser Name</th><td>${loan.metalCollateral?.appraiserName || 'Certified Bullion Appraiser'}</td></tr>
          </table>
        </div>

        <div class="section-card">
          <div class="section-head">2. Itemized Pledged ${metalName} Ornaments</div>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Description</th>
                <th>Purity</th>
                <th>Gross (g)</th>
                <th>Stone (g)</th>
                <th>Net (g)</th>
                <th>Valuation (₹)</th>
              </tr>
            </thead>
            <tbody>
              ${ornaments.length > 0 ? ornaments.map((o: any, idx: number) => `
                <tr>
                  <td>${idx + 1}</td>
                  <td>${o.itemName}</td>
                  <td>${o.karatOrPurity}</td>
                  <td>${o.grossWeightGrams}</td>
                  <td>${o.stoneWeightGrams || 0}</td>
                  <td><strong>${o.netWeightGrams}</strong></td>
                  <td>₹${((o.itemValuationPaise || 0) / 100).toLocaleString('en-IN')}</td>
                </tr>
              `).join('') : `
                <tr>
                  <td>1</td>
                  <td>${metalName} Ornaments Pledge</td>
                  <td>${isSilver ? '925' : '22K'}</td>
                  <td>${loan.metalCollateral?.totalGrossGrams || 0}</td>
                  <td>0</td>
                  <td><strong>${loan.metalCollateral?.totalNetGrams || 0}</strong></td>
                  <td>₹${((loan.metalCollateral?.totalValuationPaise || 0) / 100).toLocaleString('en-IN')}</td>
                </tr>
              `}
              <tr class="highlight">
                <td colspan="5"><strong>TOTAL NET WEIGHT & VALUATION</strong></td>
                <td><strong>${loan.metalCollateral?.totalNetGrams || 0} g</strong></td>
                <td><strong>₹${((loan.metalCollateral?.totalValuationPaise || 0) / 100).toLocaleString('en-IN')}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="section-card">
          <div class="section-head">3. Loan & Advance Details</div>
          <table>
            <tr><th style="width: 30%;">Sanctioned Principal</th><td>₹${((loan.principalPaise || 0) / 100).toLocaleString('en-IN')}</td></tr>
            <tr><th>Assessed LTV Percentage</th><td>${loan.metalCollateral?.ltvPercent || (isSilver ? 70 : 75)}% (Statutory Max ${isSilver ? 70 : 75}%)</td></tr>
            <tr><th>Interest Rate</th><td>${loan.interestRatePercent}% p.a.</td></tr>
            <tr><th>Repayment Scheme</th><td>Bullet / Monthly Interest Servicing</td></tr>
          </table>
        </div>

        <div class="signature-row">
          <div class="signature-box">Pledger / Borrower Signature</div>
          <div class="signature-box">Bullion Appraiser</div>
          <div class="signature-box">Vault Custodian / Manager</div>
        </div>
        <div class="footer">Please retain this original pledge ticket to redeem your bullion. Partial or total redemption requires identity proof.</div>
      </body>
      </html>
    `;
  }

  generateCollateralReleaseHtml(loan: any, customer: any): string {
    const isVehicle = loan.loanType === 'TWO_WHEELER' || loan.loanType === 'FOUR_WHEELER';
    const isMetal = loan.loanType === 'METAL' || loan.loanType === 'SILVER';

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>NOC & Collateral Release - ${loan.loanCode}</title>
        <style>${this.baseStyles()}</style>
      </head>
      <body>
        <div class="brand-header">
          <div class="org-name">SHRI AMUDHA SMALL FINANCE</div>
          <div class="org-sub">Collateral Management & Credit Settlement Department</div>
        </div>
        <div class="doc-title">${isVehicle ? 'VEHICLE NO-OBJECTION CERTIFICATE (NOC)' : 'COLLATERAL RELEASE & REDEMPTION CERTIFICATE'}</div>

        <p>This is to certify that <strong>${customer.fullName}</strong> (Customer Code: ${customer.customerCode}) has satisfactorily settled and closed loan account <strong>${loan.loanCode}</strong> in full with zero outstanding balance.</p>

        <div class="section-card">
          <div class="section-head">Loan Payoff Summary</div>
          <table>
            <tr><th style="width: 30%;">Loan Code</th><td>${loan.loanCode}</td></tr>
            <tr><th>Principal Disbursed</th><td>₹${((loan.principalPaise || 0) / 100).toLocaleString('en-IN')}</td></tr>
            <tr><th>Total Paid Paise</th><td>₹${((loan.totalPaidPaise || loan.totalPayablePaise || 0) / 100).toLocaleString('en-IN')}</td></tr>
            <tr><th>Outstanding Balance</th><td style="color: #047857; font-weight: 700;">₹0.00 (NIL DUES)</td></tr>
          </table>
        </div>

        ${isVehicle ? `
        <div class="section-card">
          <div class="section-head">Hypothecation Cancellation Details (For RTO Authority)</div>
          <table>
            <tr><th style="width: 30%;">Vehicle Registration</th><td><strong>${loan.vehicleCollateral?.registrationNumber || 'N/A'}</strong></td></tr>
            <tr><th>Vehicle Make & Model</th><td>${loan.vehicleCollateral?.make || ''} ${loan.vehicleCollateral?.model || ''}</td></tr>
            <tr><th>Chassis Number</th><td>${loan.vehicleCollateral?.chassisNumber || 'Verified on RC'}</td></tr>
            <tr><th>Hypothecation Status</th><td style="color: #047857; font-weight: 700;">NOC ISSUED • HYPOTHECATION REMOVED</td></tr>
          </table>
          <p style="font-size: 11px; margin-top: 8px;">The Registering Authority (RTO) is hereby requested to remove the lien/hypothecation in favour of Shri Amudha Small Finance from the Registration Certificate of the above vehicle.</p>
        </div>
        ` : ''}

        ${isMetal ? `
        <div class="section-card">
          <div class="section-head">Bullion Handover Confirmation</div>
          <table>
            <tr><th style="width: 30%;">Vault Packet No</th><td>${loan.metalCollateral?.vaultPacketNumber || 'N/A'}</td></tr>
            <tr><th>Pledged Net Grams</th><td>${loan.metalCollateral?.totalNetGrams || 0} grams</td></tr>
            <tr><th>Handover Condition</th><td>Handed over in sealed original condition without defect</td></tr>
          </table>
        </div>
        ` : ''}

        <div class="signature-row">
          <div class="signature-box">Customer Acknowledgement</div>
          <div class="signature-box">Authorized Signatory & Seal</div>
        </div>
        <div class="footer">Official No-Objection Certificate • Shri Amudha Small Finance</div>
      </body>
      </html>
    `;
  }

  generateOverdueNoticeHtml(loan: any, customer: any): string {
    const isFourWheeler = loan.loanType === 'FOUR_WHEELER';
    const noticeHeading = isFourWheeler
      ? 'Four Wheeler Loan – Overdue notice form'
      : `${loan.loanType.replace('_', ' ')} LOAN – DEMAND & OVERDUE NOTICE`;

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>Demand Notice - ${loan.loanCode}</title>
        <style>${this.baseStyles()}</style>
      </head>
      <body>
        <div class="brand-header">
          <div class="org-name">SHRI AMUDHA SMALL FINANCE</div>
          <div class="org-sub">Legal & Collections Recovery Division • Registered Office: Coimbatore</div>
        </div>

        <div class="notice-alert">
          URGENT NOTICE: IMMEDIATE ATTENTION REQUIRED REGARDING OVERDUE REPAYMENT
        </div>

        <div class="doc-title">${noticeHeading}</div>

        <p>Date: <strong>${new Date().toLocaleDateString('en-IN')}</strong></p>
        <p>
          To,<br>
          <strong>${customer.fullName}</strong><br>
          Customer Code: ${customer.customerCode}<br>
          Address: ${customer.address?.line1 || ''}, ${customer.address?.city || ''}, ${customer.address?.state || ''} - ${customer.address?.pincode || ''}<br>
          Mobile: ${customer.mobile}
        </p>

        <p>Dear Borrower,</p>
        <p>Subject: <strong>Final Demand Notice for Overdue Installment(s) under Loan Account ${loan.loanCode}</strong></p>

        <p>We draw your immediate attention to your ${loan.loanType.replace('_', ' ')} loan sanctioned by Shri Amudha Small Finance. Our records indicate that scheduled installments remain unpaid beyond the grace period.</p>

        <div class="section-card">
          <div class="section-head">Delinquency & Arrears Statement</div>
          <table>
            <tr><th style="width: 35%;">Loan Reference</th><td>${loan.loanCode}</td></tr>
            <tr><th>Principal Arrears</th><td>₹${((loan.outstandingPrincipalPaise || 0) / 100).toLocaleString('en-IN')}</td></tr>
            <tr><th>Interest Due</th><td>₹${((loan.outstandingInterestPaise || 0) / 100).toLocaleString('en-IN')}</td></tr>
            <tr><th>Penal Charges Accrued</th><td>₹${((loan.outstandingPenaltyPaise || 0) / 100).toLocaleString('en-IN')}</td></tr>
            <tr class="highlight"><th>TOTAL DEMAND AMOUNT</th><td style="color: #DC2626; font-size: 15px;">₹${(((loan.outstandingPrincipalPaise || 0) + (loan.outstandingInterestPaise || 0) + (loan.outstandingPenaltyPaise || 0)) / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td></tr>
          </table>
        </div>

        ${isFourWheeler && loan.vehicleCollateral ? `
        <div class="section-card">
          <div class="section-head">Hypothecated Security Details</div>
          <table>
            <tr><th style="width: 35%;">Vehicle Registration</th><td><strong>${loan.vehicleCollateral.registrationNumber}</strong></td></tr>
            <tr><th>Make & Model</th><td>${loan.vehicleCollateral.make} ${loan.vehicleCollateral.model}</td></tr>
          </table>
          <p style="font-size: 11px; color: #DC2626; margin-top: 8px;"><strong>NOTICE OF REPOSSESSION:</strong> Please note that if the demand amount is not settled within 7 days from the receipt of this notice, the lender shall initiate formal repossession proceedings of the hypothecated four wheeler vehicle under contract terms.</p>
        </div>
        ` : ''}

        <p>You are hereby demanded to remit the total demand amount within <strong>seven (7) days</strong> from today, failing which we shall be constrained to initiate legal recovery and reporting of default status to credit bureaus.</p>

        <div class="signature-row">
          <div class="signature-box">For Shri Amudha Small Finance<br>Authorized Recovery Officer</div>
        </div>
        <div class="footer">Shri Amudha Small Finance Legal Recovery Unit • Demand Notice</div>
      </body>
      </html>
    `;
  }

  generateNachMandateHtml(loan: any, customer: any): string {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>NACH Mandate - ${loan.loanCode}</title>
        <style>${this.baseStyles()}</style>
      </head>
      <body>
        <div class="brand-header">
          <div class="org-name">NATIONAL AUTOMATED CLEARING HOUSE (NACH)</div>
          <div class="org-sub">National Payments Corporation of India • Electronic Clearing Service (Debit Mandate)</div>
        </div>
        <div class="doc-title">NACH / ECS Debit Mandate Authorization</div>

        <table>
          <tr><th style="width: 30%;">Sponsor Bank Code</th><td>AMUDHA001</td><th style="width: 30%;">Utility Code</th><td>NACH00000000492</td></tr>
          <tr><th>To Debit (tick)</th><td colspan="3">☑ SB / Current Account / Other</td></tr>
          <tr><th>Bank Account Number</th><td colspan="3"><strong>${customer.bankAccount?.accountNumber || '____________________'}</strong></td></tr>
          <tr><th>Bank Name & Branch</th><td colspan="3">${customer.bankAccount?.bankName || '____________________'}, ${customer.bankAccount?.branch || 'Coimbatore'}</td></tr>
          <tr><th>IFSC / MICR Code</th><td colspan="3"><strong>${customer.bankAccount?.ifsc || '____________________'}</strong></td></tr>
          <tr><th>Maximum Amount (₹)</th><td colspan="3">₹${(((loan.installmentAmountPaise || 0) * 2) / 100).toLocaleString('en-IN')} (Upto double EMI)</td></tr>
          <tr><th>Frequency</th><td colspan="3">${loan.repaymentFrequency}</td></tr>
          <tr><th>Loan Reference Code</th><td>${loan.loanCode}</td><th>Customer ID</th><td>${customer.customerCode}</td></tr>
        </table>

        <p style="font-size: 11px; margin-top: 16px; color: #4B5563;">I hereby authorize Shri Amudha Small Finance to debit my bank account listed above for regular collection of monthly/weekly EMI dues. I confirm that the bank details provided are accurate.</p>

        <div class="signature-row">
          <div class="signature-box">Account Holder Signature (As in Bank Records)</div>
          <div class="signature-box">Authorized Signatory (Shri Amudha)</div>
        </div>
        <div class="footer">Official NPCI Compliant NACH Authorization Mandate</div>
      </body>
      </html>
    `;
  }
}
