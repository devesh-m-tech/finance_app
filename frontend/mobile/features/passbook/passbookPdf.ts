import { Alert, Platform, Share } from 'react-native';
import type { Customer } from '../customers/customerStore';

function escapeHtml(value: string | number | undefined | null): string {
  const str = String(value ?? '');
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatInrHtml(paise: number | undefined): string {
  const rupees = Math.round((paise || 0) / 100);
  return `₹${rupees.toLocaleString('en-IN')}.00`;
}

function formatRsAscii(paise: number | undefined): string {
  const rupees = Math.round((paise || 0) / 100);
  return `Rs.${rupees.toLocaleString('en-IN')}.00`;
}

export function buildPassbookPdfHtml(customer: Customer): string {
  const totalLoanPaise = customer.totalLoanPaise || 0;
  const outstandingPaise = customer.outstandingPrincipalPaise || 0;
  const transactions = customer.paymentHistory || [];

  const sumTxPaidPaise = transactions
    .filter((tx) => tx.status !== 'CANCELLED')
    .reduce((sum, tx) => sum + (tx.amountPaise || 0), 0);

  const repaidPaise = Math.max(
    0,
    totalLoanPaise > 0 ? totalLoanPaise - outstandingPaise : sumTxPaidPaise
  );

  const totalPrincipalPaidPaise = transactions
    .filter((tx) => tx.status !== 'CANCELLED')
    .reduce((sum, tx) => sum + (tx.principalPaidPaise || 0), 0);

  const totalInterestPaidPaise = transactions
    .filter((tx) => tx.status !== 'CANCELLED')
    .reduce((sum, tx) => sum + (tx.interestPaidPaise || 0), 0);

  const progressPct =
    totalLoanPaise > 0
      ? Math.min(100, Math.round((repaidPaise / totalLoanPaise) * 100))
      : 0;

  const generatedDate = new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const borrowerBioVerified = !!(
    customer.biometrics?.verified ||
    customer.biometrics?.thumbprintTemplateHash ||
    customer.biometrics?.fingerprintTemplate
  );
  const guarantorBioVerified = !!(
    customer.guarantor?.biometrics?.verified ||
    customer.guarantor?.biometrics?.thumbprintTemplateHash ||
    customer.guarantor?.biometrics?.fingerprintTemplate
  );

  const txRowsHtml =
    transactions.length === 0
      ? `
        <tr>
          <td colspan="10" style="text-align:center; padding: 24px; color: #64748B; font-style: italic;">
            No installment payments recorded on this account yet. Collections will reflect chronologically here.
          </td>
        </tr>
      `
      : transactions
          .map((tx, idx) => {
            const prevPaise =
              tx.previousBalancePaise ??
              (tx.balanceAfterPaise || 0) + (tx.amountPaise || 0);
            return `
              <tr>
                <td class="center">${idx + 1}</td>
                <td>${escapeHtml(tx.collectedAt)}</td>
                <td class="mono bold">${escapeHtml(tx.receiptNo)}</td>
                <td>${escapeHtml(tx.paymentMode)}${
              tx.referenceNo ? `<br/><span class="sub">${escapeHtml(tx.referenceNo)}</span>` : ''
            }</td>
                <td class="right mono">${escapeHtml(formatInrHtml(prevPaise))}</td>
                <td class="right mono bold green">-${escapeHtml(formatInrHtml(tx.amountPaise))}</td>
                <td class="right mono">${escapeHtml(formatInrHtml(tx.principalPaidPaise))}</td>
                <td class="right mono">${escapeHtml(formatInrHtml(tx.interestPaidPaise))}</td>
                <td class="right mono bold">${escapeHtml(formatInrHtml(tx.balanceAfterPaise))}</td>
                <td>${escapeHtml(tx.collectedBy || 'Field Agent')}</td>
              </tr>
            `;
          })
          .join('');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Passbook Statement - ${escapeHtml(customer.customerCode)}</title>
  <style>
    @page { size: A4; margin: 14mm 12mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
      color: #0F172A;
      font-size: 11px;
      line-height: 1.45;
      background: #FFFFFF;
    }
    .header {
      background: linear-gradient(135deg, #0F172A 0%, #1E293B 100%);
      color: #FFFFFF;
      border-radius: 10px;
      padding: 18px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 4px solid #D4AF37;
      margin-bottom: 14px;
    }
    .brand-left { display: flex; align-items: center; gap: 12px; }
    .monogram {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      background: linear-gradient(135deg, #EAB308, #CA8A04);
      color: #0F172A;
      font-weight: 900;
      font-size: 17px;
      display: flex;
      align-items: center;
      justify-content: center;
      letter-spacing: 0.5px;
    }
    .org-name {
      font-size: 17px;
      font-weight: 800;
      letter-spacing: 0.7px;
      color: #FFFFFF;
    }
    .org-sub {
      font-size: 10px;
      color: #CBD5E1;
      margin-top: 2px;
    }
    .doc-badge-box { text-align: right; }
    .doc-title {
      display: inline-block;
      background: rgba(212, 175, 55, 0.2);
      color: #FDE047;
      border: 1px solid rgba(212, 175, 55, 0.5);
      font-size: 10px;
      font-weight: 800;
      padding: 3px 9px;
      border-radius: 20px;
      letter-spacing: 0.8px;
      margin-bottom: 4px;
    }
    .doc-meta { font-size: 10px; color: #E2E8F0; }
    .grid-2 { display: flex; gap: 12px; margin-bottom: 14px; }
    .info-card {
      flex: 1;
      border: 1px solid #E2E8F0;
      border-radius: 8px;
      padding: 11px 13px;
      background: #F8FAFC;
    }
    .info-card-title {
      font-size: 9.5px;
      font-weight: 800;
      color: #475569;
      text-transform: uppercase;
      letter-spacing: 0.7px;
      border-bottom: 1px solid #E2E8F0;
      padding-bottom: 5px;
      margin-bottom: 7px;
    }
    .kv-row { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 4px; font-size: 10.5px; }
    .kv-k { color: #64748B; }
    .kv-v { font-weight: 600; color: #0F172A; text-align: right; }
    .kpi-strip { display: flex; gap: 10px; margin-bottom: 14px; }
    .kpi-box { flex: 1; border: 1px solid #E2E8F0; border-radius: 8px; padding: 10px 12px; background: #FFFFFF; }
    .kpi-box.highlight { border-color: #B45309; background: #FFFBEB; }
    .kpi-label { font-size: 9px; font-weight: 700; color: #64748B; text-transform: uppercase; letter-spacing: 0.5px; }
    .kpi-val { font-size: 14.5px; font-weight: 800; color: #0F172A; margin-top: 3px; font-family: 'Courier New', Courier, monospace; }
    .kpi-sub { font-size: 9.5px; color: #64748B; margin-top: 2px; }
    .section-heading { font-size: 11px; font-weight: 800; color: #0F172A; text-transform: uppercase; letter-spacing: 0.6px; margin-bottom: 7px; display: flex; justify-content: space-between; align-items: center; }
    table { width: 100%; border-collapse: collapse; border: 1px solid #CBD5E1; border-radius: 6px; overflow: hidden; }
    thead { display: table-header-group; }
    th { background: #1E293B; color: #F8FAFC; font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.4px; padding: 7px 6px; text-align: left; border-bottom: 2px solid #D4AF37; }
    td { padding: 6.5px 6px; border-bottom: 1px solid #E2E8F0; font-size: 9.5px; color: #1E293B; vertical-align: top; }
    tbody tr:nth-child(even) { background: #F8FAFC; }
    tfoot td { background: #F1F5F9; font-weight: 800; border-top: 2px solid #CBD5E1; padding: 8px 6px; }
    .right { text-align: right; }
    .center { text-align: center; }
    .mono { font-family: 'Courier New', Courier, monospace; }
    .bold { font-weight: 700; }
    .green { color: #059669; }
    .sub { font-size: 8.5px; color: #64748B; }
    .footer { margin-top: 18px; padding-top: 12px; border-top: 1px dashed #CBD5E1; display: flex; justify-content: space-between; align-items: flex-end; break-inside: avoid; }
    .compliance-note { max-width: 65%; font-size: 9px; color: #64748B; line-height: 1.5; }
    .sign-box { text-align: center; min-width: 170px; }
    .sign-line { border-top: 1px solid #475569; margin-top: 24px; padding-top: 4px; font-size: 9.5px; font-weight: 700; color: #0F172A; }
    .pill-ok { color: #047857; font-weight: 700; }
    .pill-wait { color: #B45309; font-weight: 700; }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand-left">
      <div class="monogram">SA</div>
      <div>
        <div class="org-name">SHRI AMUDHA SMALL FINANCE</div>
        <div class="org-sub">Main Branch - Coimbatore • Micro-Credit, Gold & Vehicle Lending Ledger</div>
      </div>
    </div>
    <div class="doc-badge-box">
      <div class="doc-title">OFFICIAL LOAN PASSBOOK</div>
      <div class="doc-meta">Account: <strong>${escapeHtml(customer.customerCode)}</strong> &nbsp;|&nbsp; Loan: <strong>${escapeHtml(customer.loanCode || 'N/A')}</strong></div>
      <div class="doc-meta">Generated: ${escapeHtml(generatedDate)}</div>
    </div>
  </div>

  <div class="grid-2">
    <div class="info-card">
      <div class="info-card-title">Borrower Account Profile</div>
      <div class="kv-row"><span class="kv-k">Borrower Name</span><span class="kv-v">${escapeHtml(customer.name)}</span></div>
      <div class="kv-row"><span class="kv-k">Mobile Number</span><span class="kv-v">${escapeHtml(customer.mobile)}</span></div>
      <div class="kv-row"><span class="kv-k">Aadhaar / Voter ID</span><span class="kv-v">${escapeHtml(customer.maskedAadhaar || 'N/A')} • ${escapeHtml(customer.voterId || 'N/A')}</span></div>
      <div class="kv-row"><span class="kv-k">Address</span><span class="kv-v">${escapeHtml(customer.address || 'Coimbatore')}</span></div>
      <div class="kv-row"><span class="kv-k">Payout Bank</span><span class="kv-v">${escapeHtml(customer.bankAccount?.bankName || 'N/A')} (${escapeHtml(customer.bankAccount?.ifsc || '-')})</span></div>
    </div>

    <div class="info-card">
      <div class="info-card-title">Loan & Guarantor Security</div>
      <div class="kv-row"><span class="kv-k">Loan Facility</span><span class="kv-v">${escapeHtml(customer.loanType)}</span></div>
      <div class="kv-row"><span class="kv-k">Account Status</span><span class="kv-v">${escapeHtml(customer.status)} • CIBIL ${escapeHtml(customer.cibilScore || '-')}</span></div>
      <div class="kv-row"><span class="kv-k">Guarantor</span><span class="kv-v">${escapeHtml(customer.guarantor?.fullName || 'N/A')} (${escapeHtml(customer.guarantor?.relationship || 'Co-Signer')})</span></div>
      <div class="kv-row"><span class="kv-k">Guarantor Mobile</span><span class="kv-v">${escapeHtml(customer.guarantor?.mobile || 'N/A')}</span></div>
      <div class="kv-row">
        <span class="kv-k">Biometric Thumbprints</span>
        <span class="kv-v">
          Borrower: <span class="${borrowerBioVerified ? 'pill-ok' : 'pill-wait'}">${borrowerBioVerified ? 'Verified' : 'Pending'}</span> •
          Guarantor: <span class="${guarantorBioVerified ? 'pill-ok' : 'pill-wait'}">${guarantorBioVerified ? 'Verified' : 'Pending'}</span>
        </span>
      </div>
    </div>
  </div>

  <div class="kpi-strip">
    <div class="kpi-box">
      <div class="kpi-label">Total Sanctioned</div>
      <div class="kpi-val">${escapeHtml(formatInrHtml(totalLoanPaise))}</div>
      <div class="kpi-sub">Installment: ${escapeHtml(formatInrHtml(customer.installmentAmountPaise || 0))}</div>
    </div>
    <div class="kpi-box">
      <div class="kpi-label">Total Repaid</div>
      <div class="kpi-val green">${escapeHtml(formatInrHtml(repaidPaise))}</div>
      <div class="kpi-sub">${progressPct}% Loan Completed</div>
    </div>
    <div class="kpi-box">
      <div class="kpi-label">Principal / Interest Paid</div>
      <div class="kpi-val" style="font-size:12px;">${escapeHtml(formatInrHtml(totalPrincipalPaidPaise))} / ${escapeHtml(formatInrHtml(totalInterestPaidPaise))}</div>
      <div class="kpi-sub">${transactions.length} Recorded Receipt(s)</div>
    </div>
    <div class="kpi-box highlight">
      <div class="kpi-label">Remaining Balance</div>
      <div class="kpi-val" style="color:#B45309;">${escapeHtml(formatInrHtml(outstandingPaise))}</div>
      <div class="kpi-sub">Current Due: ${escapeHtml(formatInrHtml(customer.duePaise || 0))}</div>
    </div>
  </div>

  <div class="section-heading">
    <span>Collection Passbook Ledger (${transactions.length} Entries)</span>
    <span style="font-size:9.5px; color:#64748B; font-weight:600;">All figures in Indian Rupees (INR)</span>
  </div>

  <table>
    <thead>
      <tr>
        <th class="center" style="width:28px;">#</th>
        <th>Date & Time</th>
        <th>Receipt No</th>
        <th>Mode / Ref</th>
        <th class="right">Previous Bal</th>
        <th class="right">Paid</th>
        <th class="right">Principal</th>
        <th class="right">Interest</th>
        <th class="right">Balance After</th>
        <th>Collector</th>
      </tr>
    </thead>
    <tbody>
      ${txRowsHtml}
    </tbody>
    ${
      transactions.length > 0
        ? `
      <tfoot>
        <tr>
          <td colspan="5" class="right">STATEMENT TOTALS (${transactions.length} RECEIPTS)</td>
          <td class="right mono green">${escapeHtml(formatInrHtml(sumTxPaidPaise))}</td>
          <td class="right mono">${escapeHtml(formatInrHtml(totalPrincipalPaidPaise))}</td>
          <td class="right mono">${escapeHtml(formatInrHtml(totalInterestPaidPaise))}</td>
          <td class="right mono">${escapeHtml(formatInrHtml(outstandingPaise))}</td>
          <td>Verified</td>
        </tr>
      </tfoot>
      `
        : ''
    }
  </table>

  <div class="footer">
    <div class="compliance-note">
      <strong>Statement Verification & Compliance:</strong><br/>
      This digital loan passbook is generated from synchronized branch records of Shri Amudha Small Finance (Coimbatore). Biometric KYC templates are encrypted under DPDP Act 2023.
      ${
        customer.biometrics?.thumbprintTemplateHash
          ? `<br/>Biometric Ref: <span class="mono">${escapeHtml(customer.biometrics.thumbprintTemplateHash.slice(0, 28))}</span>`
          : ''
      }
    </div>
    <div class="sign-box">
      <div style="font-size:9px; color:#059669; font-weight:700;">DIGITALLY VERIFIED LEDGER</div>
      <div class="sign-line">Authorized Branch Signatory</div>
    </div>
  </div>
</body>
</html>
  `;
}

/**
 * Escapes printable ASCII string for PDF text objects.
 */
function pdfStr(input: string | number | undefined | null): string {
  return String(input ?? '')
    .replace(/₹/g, 'Rs.')
    .replace(/•/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function asciiToBase64(str: string): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < str.length; i += 3) {
    const c1 = str.charCodeAt(i) & 0xff;
    const has2 = i + 1 < str.length;
    const has3 = i + 2 < str.length;
    const c2 = has2 ? str.charCodeAt(i + 1) & 0xff : 0;
    const c3 = has3 ? str.charCodeAt(i + 2) & 0xff : 0;

    out += chars[c1 >> 2];
    out += chars[((c1 & 3) << 4) | (c2 >> 4)];
    out += has2 ? chars[((c2 & 15) << 2) | (c3 >> 6)] : '=';
    out += has3 ? chars[c3 & 63] : '=';
  }
  return out;
}

/**
 * Pure TypeScript/JS A4 PDF-1.4 generator so PDF export works even when
 * expo-print native module is not yet linked in an already-built binary.
 */
export function buildPurePdfDocument(customer: Customer): string {
  const totalLoanPaise = customer.totalLoanPaise || 0;
  const outstandingPaise = customer.outstandingPrincipalPaise || 0;
  const transactions = customer.paymentHistory || [];

  const sumTxPaidPaise = transactions
    .filter((tx) => tx.status !== 'CANCELLED')
    .reduce((sum, tx) => sum + (tx.amountPaise || 0), 0);
  const repaidPaise = Math.max(
    0,
    totalLoanPaise > 0 ? totalLoanPaise - outstandingPaise : sumTxPaidPaise
  );

  const pageStreams: string[] = [];
  const rowsPerFirstPage = 16;
  const rowsPerExtraPage = 28;

  const chunks: Array<typeof transactions> = [];
  if (transactions.length === 0) {
    chunks.push([]);
  } else {
    chunks.push(transactions.slice(0, rowsPerFirstPage));
    for (let idx = rowsPerFirstPage; idx < transactions.length; idx += rowsPerExtraPage) {
      chunks.push(transactions.slice(idx, idx + rowsPerExtraPage));
    }
  }

  let runningRowNumber = 0;

  chunks.forEach((chunk, pageIdx) => {
    const cmds: string[] = [];
    const drawText = (
      x: number,
      y: number,
      font: 'F1' | 'F2' | 'F3',
      size: number,
      text: string,
      rgb: [number, number, number] = [0.06, 0.09, 0.16]
    ) => {
      cmds.push(
        `BT /${font} ${size} Tf ${rgb[0]} ${rgb[1]} ${rgb[2]} rg 1 0 0 1 ${x} ${y} Tm (${pdfStr(
          text
        )}) Tj ET`
      );
    };

    const drawRect = (
      x: number,
      y: number,
      w: number,
      h: number,
      fillRgb?: [number, number, number],
      strokeRgb?: [number, number, number]
    ) => {
      if (fillRgb && strokeRgb) {
        cmds.push(
          `${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg ${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG 0.8 w ${x} ${y} ${w} ${h} re B`
        );
      } else if (fillRgb) {
        cmds.push(`${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg ${x} ${y} ${w} ${h} re f`);
      } else if (strokeRgb) {
        cmds.push(`${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG 0.8 w ${x} ${y} ${w} ${h} re S`);
      }
    };

    if (pageIdx === 0) {
      // Dark Navy Corporate Header Banner
      drawRect(36, 748, 523, 62, [0.06, 0.09, 0.16]);
      drawRect(36, 745, 523, 3, [0.83, 0.69, 0.22]);
      drawText(50, 788, 'F2', 15, 'SHRI AMUDHA SMALL FINANCE', [1, 1, 1]);
      drawText(
        50,
        772,
        'F1',
        8.5,
        'Main Branch - Coimbatore | Micro-Credit, Gold & Vehicle Lending Ledger',
        [0.8, 0.84, 0.9]
      );
      drawText(410, 788, 'F2', 10, 'OFFICIAL LOAN PASSBOOK', [0.98, 0.88, 0.45]);
      drawText(
        410,
        772,
        'F3',
        8.5,
        `ACC: ${customer.customerCode} | LOAN: ${customer.loanCode || 'N/A'}`,
        [0.9, 0.92, 0.96]
      );
      drawText(
        410,
        758,
        'F1',
        8,
        `Date: ${new Date().toLocaleDateString('en-IN')}`,
        [0.75, 0.8, 0.88]
      );

      // Borrower Profile & Security Box
      drawRect(36, 636, 256, 98, [0.97, 0.98, 0.99], [0.85, 0.88, 0.92]);
      drawText(46, 718, 'F2', 9, 'BORROWER ACCOUNT PROFILE', [0.28, 0.34, 0.42]);
      drawText(46, 702, 'F2', 9, `Name: ${customer.name}`);
      drawText(46, 688, 'F1', 8.5, `Mobile: ${customer.mobile}`);
      drawText(46, 675, 'F1', 8.5, `Aadhaar: ${customer.maskedAadhaar || 'N/A'} | Voter: ${customer.voterId || 'N/A'}`);
      drawText(46, 662, 'F1', 8.5, `Bank: ${customer.bankAccount?.bankName || 'N/A'} (${customer.bankAccount?.ifsc || '-'})`);
      drawText(46, 649, 'F1', 8.5, `Addr: ${(customer.address || 'Coimbatore').slice(0, 38)}`);

      drawRect(303, 636, 256, 98, [0.97, 0.98, 0.99], [0.85, 0.88, 0.92]);
      drawText(313, 718, 'F2', 9, 'LOAN & GUARANTOR SECURITY', [0.28, 0.34, 0.42]);
      drawText(313, 702, 'F2', 9, `Facility: ${customer.loanType}`);
      drawText(313, 688, 'F1', 8.5, `Status: ${customer.status} | CIBIL: ${customer.cibilScore || '-'}`);
      drawText(313, 675, 'F1', 8.5, `Guarantor: ${customer.guarantor?.fullName || 'N/A'}`);
      drawText(313, 662, 'F1', 8.5, `Guarantor Mob: ${customer.guarantor?.mobile || 'N/A'}`);
      const bioVerified = customer.biometrics?.verified || customer.biometrics?.thumbprintTemplateHash;
      drawText(
        313,
        649,
        'F1',
        8.5,
        `Biometric Thumbprint: ${bioVerified ? 'Verified & Stored' : 'Pending'}`
      );

      // 3 KPI Summary Boxes
      drawRect(36, 578, 168, 46, [1, 1, 1], [0.85, 0.88, 0.92]);
      drawText(46, 608, 'F2', 8, 'TOTAL SANCTIONED', [0.4, 0.45, 0.52]);
      drawText(46, 590, 'F3', 12, formatRsAscii(totalLoanPaise));

      drawRect(214, 578, 168, 46, [1, 1, 1], [0.85, 0.88, 0.92]);
      drawText(224, 608, 'F2', 8, 'TOTAL REPAID', [0.4, 0.45, 0.52]);
      drawText(224, 590, 'F3', 12, formatRsAscii(repaidPaise), [0.02, 0.59, 0.41]);

      drawRect(392, 578, 167, 46, [1, 0.98, 0.92], [0.71, 0.33, 0.04]);
      drawText(402, 608, 'F2', 8, 'REMAINING BALANCE', [0.71, 0.33, 0.04]);
      drawText(402, 590, 'F3', 12, formatRsAscii(outstandingPaise), [0.71, 0.33, 0.04]);
    } else {
      drawText(
        36,
        795,
        'F2',
        11,
        `SHRI AMUDHA SMALL FINANCE - PASSBOOK CONTINUATION (Page ${pageIdx + 1})`
      );
      drawText(
        36,
        780,
        'F1',
        8.5,
        `Account: ${customer.customerCode} | Borrower: ${customer.name}`
      );
    }

    // Table Header
    const tableStartY = pageIdx === 0 ? 542 : 746;
    drawText(36, tableStartY + 12, 'F2', 9.5, `COLLECTION PASSBOOK LEDGER (${transactions.length} ENTRIES)`);
    drawRect(36, tableStartY - 16, 523, 20, [0.12, 0.16, 0.23]);
    drawText(42, tableStartY - 9, 'F2', 7.5, '#', [1, 1, 1]);
    drawText(60, tableStartY - 9, 'F2', 7.5, 'DATE', [1, 1, 1]);
    drawText(132, tableStartY - 9, 'F2', 7.5, 'RECEIPT NO', [1, 1, 1]);
    drawText(220, tableStartY - 9, 'F2', 7.5, 'MODE', [1, 1, 1]);
    drawText(265, tableStartY - 9, 'F2', 7.5, 'PAID AMT', [1, 1, 1]);
    drawText(340, tableStartY - 9, 'F2', 7.5, 'PRIN / INT', [1, 1, 1]);
    drawText(432, tableStartY - 9, 'F2', 7.5, 'BALANCE', [1, 1, 1]);
    drawText(502, tableStartY - 9, 'F2', 7.5, 'COLLECTOR', [1, 1, 1]);

    let curY = tableStartY - 34;
    if (chunk.length === 0) {
      drawRect(36, curY - 12, 523, 26, [0.98, 0.99, 1], [0.88, 0.9, 0.94]);
      drawText(
        130,
        curY - 2,
        'F1',
        9,
        'No collection receipts recorded on this account yet.',
        [0.4, 0.45, 0.52]
      );
    } else {
      chunk.forEach((tx, idx) => {
        runningRowNumber += 1;
        if (idx % 2 === 1) {
          drawRect(36, curY - 5, 523, 20, [0.97, 0.98, 0.99]);
        }
        drawText(42, curY, 'F1', 7.8, String(runningRowNumber));
        drawText(60, curY, 'F1', 7.5, (tx.collectedAt || '').slice(0, 14));
        drawText(132, curY, 'F3', 7.5, (tx.receiptNo || '').slice(0, 15));
        drawText(220, curY, 'F1', 7.5, tx.paymentMode || 'CASH');
        drawText(265, curY, 'F3', 7.8, `-${formatRsAscii(tx.amountPaise)}`, [0.02, 0.55, 0.35]);
        drawText(
          340,
          curY,
          'F3',
          7.3,
          `${Math.round((tx.principalPaidPaise || 0) / 100)}/${Math.round(
            (tx.interestPaidPaise || 0) / 100
          )}`
        );
        drawText(432, curY, 'F3', 7.8, formatRsAscii(tx.balanceAfterPaise));
        drawText(502, curY, 'F1', 7.3, (tx.collectedBy || 'Staff').slice(0, 11));
        curY -= 21;
      });
    }

    // Footer on last page
    if (pageIdx === chunks.length - 1) {
      drawRect(36, 44, 523, 1, [0.82, 0.85, 0.89]);
      drawText(
        36,
        30,
        'F1',
        7.5,
        'Digitally verified passbook statement - Shri Amudha Small Finance (Coimbatore).',
        [0.42, 0.46, 0.53]
      );
      drawText(438, 30, 'F2', 8, 'Authorized Signatory', [0.06, 0.09, 0.16]);
    }

    pageStreams.push(cmds.join('\n'));
  });

  // Assemble PDF-1.4 objects & exact xref table
  const objects: string[] = [];
  const totalPages = pageStreams.length;
  const pageObjNums: number[] = [];

  // Objects: 1=Catalog, 2=Pages, 3=F1, 4=F2, 5=F3, then pairs of (Page, Content)
  const firstPageObj = 6;
  for (let i = 0; i < totalPages; i++) {
    pageObjNums.push(firstPageObj + i * 2);
  }

  objects.push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjNums
      .map((n) => `${n} 0 R`)
      .join(' ')}] /Count ${totalPages} >>\nendobj\n`
  );
  objects.push(`3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n`);
  objects.push(`4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n`);
  objects.push(`5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n`);

  pageStreams.forEach((stream, i) => {
    const pageObj = firstPageObj + i * 2;
    const contentObj = pageObj + 1;
    objects.push(
      `${pageObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ${contentObj} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentObj} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`
    );
  });

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return pdf;
}

function getOptionalModule<T = any>(loader: () => T): T | null {
  try {
    return loader();
  } catch {
    return null;
  }
}

export async function downloadPassbookPdf(customer: Customer): Promise<void> {
  const html = buildPassbookPdfHtml(customer);
  const safeCode = (customer.customerCode || 'ACC').replace(/[^a-zA-Z0-9_-]/g, '');
  const safeName = (customer.name || 'Borrower')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24);
  const fileName = `ShriAmudha_Passbook_${safeCode}_${safeName}.pdf`;

  const PrintMod = getOptionalModule<any>(() => require('expo-print'));
  const SharingMod = getOptionalModule<any>(() => require('expo-sharing'));
  const FileSystemMod = getOptionalModule<any>(() => require('expo-file-system/legacy'));

  if (Platform.OS === 'web') {
    if (PrintMod?.printAsync) {
      await PrintMod.printAsync({ html });
      return;
    }
    if (typeof window !== 'undefined' && typeof Blob !== 'undefined') {
      const blob = new Blob([buildPurePdfDocument(customer)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    Alert.alert('PDF Ready', 'Passbook PDF prepared.');
    return;
  }

  let pdfUri: string | null = null;
  let pdfBase64: string | null = null;

  // 1. Try native Expo Print HTML -> PDF if native module is linked in the running app
  if (PrintMod?.printToFileAsync) {
    try {
      const res = await PrintMod.printToFileAsync({ html, base64: false });
      pdfUri = res?.uri || null;
      if (pdfUri && FileSystemMod?.cacheDirectory && FileSystemMod?.copyAsync) {
        const namedUri = `${FileSystemMod.cacheDirectory}${fileName}`;
        try {
          await FileSystemMod.copyAsync({ from: pdfUri, to: namedUri });
          pdfUri = namedUri;
        } catch {
          // Keep original temp URI
        }
      }
    } catch {
      pdfUri = null;
    }
  }

  // 2. If native ExpoPrint isn't linked in an un-rebuilt binary, build genuine PDF-1.4 bytes in JS!
  if (!pdfUri) {
    const rawPdf = buildPurePdfDocument(customer);
    pdfBase64 = asciiToBase64(rawPdf);
    const targetDir = FileSystemMod?.cacheDirectory || FileSystemMod?.documentDirectory;
    if (targetDir && FileSystemMod?.writeAsStringAsync) {
      const localUri = `${targetDir}${fileName}`;
      await FileSystemMod.writeAsStringAsync(localUri, pdfBase64, {
        encoding: FileSystemMod?.EncodingType?.Base64 || 'base64',
      });
      pdfUri = localUri;
    }
  }

  const getBase64 = async (): Promise<string> => {
    if (pdfBase64) return pdfBase64;
    if (pdfUri && FileSystemMod?.readAsStringAsync) {
      return await FileSystemMod.readAsStringAsync(pdfUri, {
        encoding: FileSystemMod?.EncodingType?.Base64 || 'base64',
      });
    }
    return asciiToBase64(buildPurePdfDocument(customer));
  };

  const openNativeShare = async () => {
    if (pdfUri && SharingMod?.isAvailableAsync) {
      try {
        const canShare = await SharingMod.isAvailableAsync();
        if (canShare) {
          await SharingMod.shareAsync(pdfUri, {
            mimeType: 'application/pdf',
            UTI: 'com.adobe.pdf',
            dialogTitle: `Download / Share ${fileName}`,
          });
          return;
        }
      } catch {
        // Fallback below if ExpoSharing native module is not linked yet
      }
    }

    if (PrintMod?.printAsync) {
      try {
        await PrintMod.printAsync({ html });
        return;
      } catch {
        // Fallback below
      }
    }

    await Share.share({
      title: fileName,
      message: `SHRI AMUDHA SMALL FINANCE - PASSBOOK\nBorrower: ${customer.name} (${customer.customerCode})\nLoan: ${customer.loanType}\nTotal Sanctioned: ${formatRsAscii(customer.totalLoanPaise)}\nRemaining Balance: ${formatRsAscii(customer.outstandingPrincipalPaise)}`,
    });
  };

  // Android direct Downloads folder saver via StorageAccessFramework (works in existing APK too!)
  if (Platform.OS === 'android' && FileSystemMod?.StorageAccessFramework) {
    Alert.alert(
      'Passbook PDF Ready',
      `${fileName} is ready.\nChoose how you want to download or open it:`,
      [
        {
          text: 'Save to Downloads',
          onPress: async () => {
            try {
              const perms =
                await FileSystemMod.StorageAccessFramework.requestDirectoryPermissionsAsync();
              if (!perms?.granted) return;

              const b64 = await getBase64();
              const destUri = await FileSystemMod.StorageAccessFramework.createFileAsync(
                perms.directoryUri,
                fileName,
                'application/pdf'
              );
              await FileSystemMod.writeAsStringAsync(destUri, b64, {
                encoding: FileSystemMod?.EncodingType?.Base64 || 'base64',
              });
              Alert.alert(
                'Passbook PDF Downloaded ✓',
                `${fileName} saved cleanly to your chosen folder.`
              );
            } catch (err: any) {
              Alert.alert('Save Info', err?.message || 'Opening share option instead.');
              await openNativeShare();
            }
          },
        },
        {
          text: 'Open / Share PDF',
          onPress: () => {
            openNativeShare().catch((e) =>
              Alert.alert('Share Error', e?.message || 'Unable to open PDF viewer.')
            );
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
    return;
  }

  await openNativeShare();
}
