import React, { useState } from 'react';
import { colors } from '@shared/theme/colors';
import { typography, formatPaiseToRupees } from '@shared/theme/typography';
import { spacing, radii, shadows } from '@shared/theme/spacing';

export interface FullLoanDetails {
  loan: any;
  financialSummary: {
    principalPaise: number;
    totalInterestPaise: number;
    totalPayablePaise: number;
    installmentAmountPaise: number;
    totalPaidPaise: number;
    outstandingPrincipalPaise: number;
    outstandingInterestPaise: number;
    outstandingPenaltyPaise: number;
    netPayoffPaise: number;
    paidPercentage: number;
    overdueInstallmentsCount: number;
    totalOverduePaise: number;
    nextEmi: {
      installmentNo: number | null;
      dueDate: string | null;
      remainingDuePaise: number;
      isOverdue: boolean;
      daysOverdue: number;
      isSettled: boolean;
      status: string;
    };
    lastEmi: {
      paymentCode?: string;
      receiptNo?: string;
      paymentDate?: string | null;
      amountPaise: number;
      paymentMode?: string;
      hasPayments: boolean;
    };
    isFullySettled: boolean;
  };
  payments: any[];
}

interface Props {
  details: FullLoanDetails;
  onBack: () => void;
  onCollectPayment: (loan: any) => void;
  onReleaseCollateral?: (loanId: string) => void;
  isMobile?: boolean;
}

export const LoanDetailsView: React.FC<Props> = ({
  details,
  onBack,
  onCollectPayment,
  onReleaseCollateral,
  isMobile = false,
}) => {
  const { loan, financialSummary, payments } = details;
  const [activeTab, setActiveTab] = useState<'schedule' | 'ledger' | 'collateral'>('schedule');
  const [viewingReceipt, setViewingReceipt] = useState<any | null>(null);

  const isOverdue = financialSummary.overdueInstallmentsCount > 0 || loan.status === 'OVERDUE';

  const getStatusBadge = (status: string) => {
    let bg: string = colors.neutralSoft;
    let text: string = colors.neutralText;
    let border: string = colors.border;

    if (isOverdue && status !== 'CLOSED') {
      bg = colors.errorBg;
      text = colors.errorText;
      border = colors.errorBorder;
    } else if (status === 'ACTIVE' || status === 'DISBURSED') {
      bg = colors.successBg;
      text = colors.successText;
      border = colors.successBorder;
    } else if (status === 'APPROVED') {
      bg = colors.infoBg;
      text = colors.infoText;
      border = colors.infoBorder;
    } else if (status === 'SUBMITTED') {
      bg = colors.warningBg;
      text = colors.warningText;
      border = colors.warningBorder;
    } else if (status === 'CLOSED') {
      bg = colors.neutralSoft;
      text = colors.neutralText;
      border = colors.borderStrong;
    }

    return (
      <span
        style={{
          display: 'inline-block',
          padding: '3px 10px',
          borderRadius: `${radii.pill}px`,
          fontSize: '12px',
          fontWeight: '700',
          backgroundColor: bg,
          color: text,
          border: `1px solid ${border}`,
        }}
      >
        {isOverdue && status !== 'CLOSED' ? 'OVERDUE' : status}
      </span>
    );
  };

  const getInstallmentStatusBadge = (status: string) => {
    let bg: string = colors.neutralSoft;
    let text: string = colors.neutralText;
    let border: string = colors.border;

    if (status === 'PAID') {
      bg = colors.successBg;
      text = colors.successText;
      border = colors.successBorder;
    } else if (status === 'OVERDUE') {
      bg = colors.errorBg;
      text = colors.errorText;
      border = colors.errorBorder;
    } else if (status === 'DUE_TODAY') {
      bg = colors.primarySoft;
      text = colors.primaryText;
      border = colors.primaryBorder;
    } else if (status === 'PARTIAL' || status === 'PARTIALLY_PAID') {
      bg = colors.warningBg;
      text = colors.warningText;
      border = colors.warningBorder;
    }

    return (
      <span
        style={{
          display: 'inline-block',
          padding: '2px 8px',
          borderRadius: `${radii.pill}px`,
          fontSize: '11px',
          fontWeight: '700',
          backgroundColor: bg,
          color: text,
          border: `1px solid ${border}`,
        }}
      >
        {status}
      </span>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Top Header Navigation */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button
          onClick={onBack}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 14px',
            backgroundColor: colors.surface,
            border: `1px solid ${colors.borderStrong}`,
            borderRadius: `${radii.sm}px`,
            fontSize: '13px',
            fontWeight: '700',
            color: colors.charcoal,
            cursor: 'pointer',
            boxShadow: shadows.sm,
          }}
        >
          <span>←</span> Back to Loans List
        </button>

        {['ACTIVE', 'DISBURSED', 'OVERDUE'].includes(loan.status) && (
          <button
            onClick={() => onCollectPayment(loan)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '10px 20px',
              backgroundColor: colors.primary,
              border: `1px solid ${colors.primaryHover}`,
              borderRadius: `${radii.sm}px`,
              fontSize: '14px',
              fontWeight: '700',
              color: colors.onPrimary,
              cursor: 'pointer',
              boxShadow: shadows.sm,
            }}
          >
            <span>💳</span> Collect / Repay EMI
          </button>
        )}
      </div>

      {/* Financial Hero Banner */}
      <div
        style={{
          backgroundColor: colors.surface,
          borderRadius: `${radii.md}px`,
          border: `1px solid ${isOverdue ? colors.errorBorder : colors.borderStrong}`,
          boxShadow: shadows.md,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            backgroundColor: colors.primarySoft,
            borderBottom: `1px solid ${colors.primaryBorder}`,
            padding: '16px 20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '24px' }}>📄</span>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '20px', fontWeight: '800', color: colors.charcoal, fontVariantNumeric: 'tabular-nums' }}>
                  {loan.loanCode}
                </span>
                <span
                  style={{
                    backgroundColor: colors.surface,
                    padding: '2px 8px',
                    borderRadius: `${radii.pill}px`,
                    fontSize: '12px',
                    fontWeight: '700',
                    color: colors.charcoal,
                    border: `1px solid ${colors.borderStrong}`,
                  }}
                >
                  {loan.loanType}
                </span>
              </div>
              <div style={{ fontSize: '13px', color: colors.textSecondary, marginTop: '2px' }}>
                Borrower: <strong>{loan.customerId?.fullName}</strong> ({loan.customerId?.customerCode})
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {getStatusBadge(loan.status)}
          </div>
        </div>

        {/* 4-KPI Financial Strip */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)',
            gap: '16px',
            padding: '20px',
          }}
        >
          {/* Net Payoff */}
          <div>
            <div style={{ fontSize: '12px', fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase' }}>
              Net Payoff Balance
            </div>
            <div style={{ fontSize: '26px', fontWeight: '800', color: colors.charcoal, fontVariantNumeric: 'tabular-nums', marginTop: '4px' }}>
              {formatPaiseToRupees(financialSummary.netPayoffPaise, false)}
            </div>
            <div style={{ fontSize: '12px', color: colors.textSecondary, marginTop: '2px' }}>
              Principal: {formatPaiseToRupees(financialSummary.outstandingPrincipalPaise, false)}
            </div>
          </div>

          {/* Next EMI Due */}
          <div>
            <div style={{ fontSize: '12px', fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase' }}>
              Next EMI Due
            </div>
            {financialSummary.isFullySettled ? (
              <div style={{ fontSize: '18px', fontWeight: '700', color: colors.successText, marginTop: '8px' }}>
                Loan Fully Settled ✨
              </div>
            ) : financialSummary.nextEmi ? (
              <div>
                <div style={{ fontSize: '26px', fontWeight: '800', color: financialSummary.nextEmi.isOverdue ? colors.errorText : colors.charcoal, fontVariantNumeric: 'tabular-nums', marginTop: '4px' }}>
                  {formatPaiseToRupees(financialSummary.nextEmi.remainingDuePaise, false)}
                </div>
                <div style={{ fontSize: '12px', color: financialSummary.nextEmi.isOverdue ? colors.errorText : colors.textSecondary, marginTop: '2px', fontWeight: '600' }}>
                  {financialSummary.nextEmi.isOverdue
                    ? `⚠️ Overdue by ${financialSummary.nextEmi.daysOverdue} days`
                    : `Due: ${financialSummary.nextEmi.dueDate ? new Date(financialSummary.nextEmi.dueDate).toLocaleDateString('en-IN') : '-'}`}
                </div>
              </div>
            ) : (
              <div style={{ fontSize: '14px', color: colors.textSecondary, marginTop: '6px' }}>None due</div>
            )}
          </div>

          {/* Last EMI Paid */}
          <div>
            <div style={{ fontSize: '12px', fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase' }}>
              Last Payment Recorded
            </div>
            {financialSummary.lastEmi.hasPayments ? (
              <div>
                <div style={{ fontSize: '26px', fontWeight: '800', color: colors.charcoal, fontVariantNumeric: 'tabular-nums', marginTop: '4px' }}>
                  {formatPaiseToRupees(financialSummary.lastEmi.amountPaise, false)}
                </div>
                <div style={{ fontSize: '12px', color: colors.textSecondary, marginTop: '2px' }}>
                  {new Date(financialSummary.lastEmi.paymentDate!).toLocaleDateString('en-IN')} • {financialSummary.lastEmi.paymentMode || 'CASH'}
                </div>
              </div>
            ) : (
              <div style={{ fontSize: '14px', color: colors.textSecondary, marginTop: '8px' }}>
                No payments recorded yet
              </div>
            )}
          </div>

          {/* Progress Bar */}
          <div>
            <div style={{ fontSize: '12px', fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase' }}>
              Repayment Progress
            </div>
            <div style={{ fontSize: '26px', fontWeight: '800', color: colors.charcoal, fontVariantNumeric: 'tabular-nums', marginTop: '4px' }}>
              {financialSummary.paidPercentage}%
            </div>
            <div
              style={{
                width: '100%',
                height: '8px',
                backgroundColor: colors.borderStrong,
                borderRadius: '4px',
                overflow: 'hidden',
                marginTop: '6px',
              }}
            >
              <div
                style={{
                  width: `${financialSummary.paidPercentage}%`,
                  height: '100%',
                  backgroundColor: isOverdue ? colors.error : colors.primary,
                }}
              />
            </div>
            <div style={{ fontSize: '11px', color: colors.textSecondary, marginTop: '4px' }}>
              Paid {formatPaiseToRupees(financialSummary.totalPaidPaise, false)} of {formatPaiseToRupees(financialSummary.totalPayablePaise, false)}
            </div>
          </div>
        </div>
      </div>

      {/* Grid of Section Details A, B, C */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, 1fr)',
          gap: '16px',
        }}
      >
        {/* Section A: Customer Details */}
        <div
          style={{
            backgroundColor: colors.surface,
            borderRadius: `${radii.md}px`,
            border: `1px solid ${colors.borderStrong}`,
            padding: '16px',
            boxShadow: shadows.sm,
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: '700', color: colors.charcoal, textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: '12px', borderBottom: `1px solid ${colors.border}`, paddingBottom: '8px' }}>
            👤 Section A: Borrower & Guarantor
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
            <div>
              <span style={{ color: colors.textSecondary }}>Borrower Name: </span>
              <strong>{loan.customerId?.fullName}</strong>
            </div>
            <div>
              <span style={{ color: colors.textSecondary }}>Customer Code: </span>
              <span style={{ fontFamily: 'monospace' }}>{loan.customerId?.customerCode}</span>
            </div>
            <div>
              <span style={{ color: colors.textSecondary }}>Contact Mobile: </span>
              <strong>{loan.customerId?.mobile}</strong>
            </div>
            <div>
              <span style={{ color: colors.textSecondary }}>Masked Aadhaar: </span>
              <span>{loan.customerId?.maskedAadhaar || 'Not provided'}</span>
            </div>
            <div>
              <span style={{ color: colors.textSecondary }}>CIBIL Credit Score: </span>
              <strong style={{ color: (loan.customerId?.cibilScore || 0) >= 700 ? colors.successText : colors.warningText }}>
                {loan.customerId?.cibilScore || 'Not pulled'}
              </strong>
            </div>
            <div>
              <span style={{ color: colors.textSecondary }}>Address: </span>
              <span>{loan.customerId?.address?.line1 || 'Address on file'}, {loan.customerId?.address?.city}</span>
            </div>
            {loan.customerId?.guarantor && (
              <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: `1px dashed ${colors.border}` }}>
                <span style={{ color: colors.textSecondary }}>Guarantor: </span>
                <strong>{loan.customerId.guarantor.fullName}</strong> ({loan.customerId.guarantor.relationship})
                <div style={{ fontSize: '12px', color: colors.textSecondary }}>Tel: {loan.customerId.guarantor.mobile}</div>
              </div>
            )}
          </div>
        </div>

        {/* Section B: Application & Workflow */}
        <div
          style={{
            backgroundColor: colors.surface,
            borderRadius: `${radii.md}px`,
            border: `1px solid ${colors.borderStrong}`,
            padding: '16px',
            boxShadow: shadows.sm,
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: '700', color: colors.charcoal, textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: '12px', borderBottom: `1px solid ${colors.border}`, paddingBottom: '8px' }}>
            📑 Section B: Governance & Workflow
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
            <div>
              <span style={{ color: colors.textSecondary }}>Assigned Officer: </span>
              <strong>{loan.assignedTo?.fullName || 'Unassigned'}</strong>
            </div>
            <div>
              <span style={{ color: colors.textSecondary }}>Assigned Route: </span>
              <span style={{ fontWeight: '600' }}>{loan.assignedRouteId || 'ROUTE-001'}</span>
            </div>
            <div>
              <span style={{ color: colors.textSecondary }}>Maker (Created By): </span>
              <span>{loan.createdBy?.fullName || 'System'}</span>
            </div>
            <div>
              <span style={{ color: colors.textSecondary }}>Checker (Approved By): </span>
              <span>{loan.approvedBy?.fullName || 'Pending'} {loan.approvedAt ? `(${new Date(loan.approvedAt).toLocaleDateString('en-IN')})` : ''}</span>
            </div>
            <div>
              <span style={{ color: colors.textSecondary }}>Disbursed Date: </span>
              <span>{loan.disbursedAt ? new Date(loan.disbursedAt).toLocaleDateString('en-IN') : 'Not disbursed'}</span>
            </div>
            <div>
              <span style={{ color: colors.textSecondary }}>Maturity Date: </span>
              <span>{loan.maturityDate ? new Date(loan.maturityDate).toLocaleDateString('en-IN') : '-'}</span>
            </div>
            <div>
              <span style={{ color: colors.textSecondary }}>Amortization Method: </span>
              <strong>{loan.calculationType}</strong> ({loan.repaymentFrequency})
            </div>
          </div>
        </div>

        {/* Section C: Financial Balances */}
        <div
          style={{
            backgroundColor: colors.surface,
            borderRadius: `${radii.md}px`,
            border: `1px solid ${colors.borderStrong}`,
            padding: '16px',
            boxShadow: shadows.sm,
          }}
        >
          <div style={{ fontSize: '13px', fontWeight: '700', color: colors.charcoal, textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: '12px', borderBottom: `1px solid ${colors.border}`, paddingBottom: '8px' }}>
            💰 Section C: Financial Balances
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: colors.textSecondary }}>Principal Sanctioned:</span>
              <strong>{formatPaiseToRupees(loan.principalPaise, false)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: colors.textSecondary }}>Interest Rate:</span>
              <strong>{loan.interestRatePercent}% p.a.</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: colors.textSecondary }}>Total Interest:</span>
              <strong>{formatPaiseToRupees(loan.totalInterestPaise, false)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: colors.textSecondary }}>Total Payable:</span>
              <strong>{formatPaiseToRupees(loan.totalPayablePaise, false)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: colors.textSecondary }}>EMI Amount:</span>
              <strong style={{ color: colors.primaryText }}>{formatPaiseToRupees(loan.installmentAmountPaise, false)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: `1px dashed ${colors.border}`, paddingTop: '6px' }}>
              <span style={{ color: colors.textSecondary }}>Total Paid:</span>
              <strong style={{ color: colors.successText }}>{formatPaiseToRupees(loan.totalPaidPaise || 0, false)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: colors.textSecondary }}>Outstanding Balance:</span>
              <strong style={{ color: isOverdue ? colors.errorText : colors.charcoal }}>
                {formatPaiseToRupees(financialSummary.netPayoffPaise, false)}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* Section D: Category-Specific Dynamic Fields (Conditional) */}
      {(loan.metalCollateral || loan.vehicleCollateral || loan.businessDetails || loan.propertyCollateral) && (
        <div
          style={{
            backgroundColor: colors.surface,
            borderRadius: `${radii.md}px`,
            border: `1px solid ${colors.borderStrong}`,
            padding: '20px',
            boxShadow: shadows.sm,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div style={{ fontSize: '15px', fontWeight: '800', color: colors.charcoal, textTransform: 'uppercase', letterSpacing: '0.4px' }}>
              🛡️ Section D: Category Collateral & Dynamic Specifications
            </div>

            {/* Collateral Settlement Action */}
            {financialSummary.isFullySettled && onReleaseCollateral && (
              <button
                onClick={() => onReleaseCollateral(loan._id)}
                style={{
                  padding: '6px 14px',
                  backgroundColor: colors.successBg,
                  color: colors.successText,
                  border: `1px solid ${colors.successBorder}`,
                  borderRadius: `${radii.sm}px`,
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                Release Collateral to Customer
              </button>
            )}
          </div>

          {/* Metal Collateral (Gold & Silver Pawn) */}
          {loan.metalCollateral && (
            <div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)',
                  gap: '12px',
                  backgroundColor: colors.primarySoft,
                  padding: '14px',
                  borderRadius: `${radii.sm}px`,
                  border: `1px solid ${colors.primaryBorder}`,
                  marginBottom: '14px',
                  fontSize: '13px',
                }}
              >
                <div>
                  <span style={{ color: colors.textSecondary }}>Metal Type: </span>
                  <strong>{loan.metalCollateral.metalType}</strong>
                </div>
                <div>
                  <span style={{ color: colors.textSecondary }}>Total Net Weight: </span>
                  <strong>{loan.metalCollateral.totalNetGrams}g</strong>
                </div>
                <div>
                  <span style={{ color: colors.textSecondary }}>Market Valuation: </span>
                  <strong>{formatPaiseToRupees(loan.metalCollateral.totalValuationPaise, false)}</strong>
                </div>
                <div>
                  <span style={{ color: colors.textSecondary }}>LTV Ceiling (75%): </span>
                  <strong>{loan.metalCollateral.ltvPercent}%</strong>
                </div>
                <div>
                  <span style={{ color: colors.textSecondary }}>Vault Packet #: </span>
                  <span style={{ fontFamily: 'monospace', fontWeight: '700' }}>{loan.metalCollateral.vaultPacketNumber}</span>
                </div>
                <div>
                  <span style={{ color: colors.textSecondary }}>Storage Rack: </span>
                  <span>{loan.metalCollateral.storageRackNumber || 'RACK-A-01'}</span>
                </div>
                <div>
                  <span style={{ color: colors.textSecondary }}>Certified Assayer: </span>
                  <span>{loan.metalCollateral.appraiserName}</span>
                </div>
                <div>
                  <span style={{ color: colors.textSecondary }}>Collateral Status: </span>
                  <strong style={{ color: loan.metalCollateral.status === 'RELEASED' ? colors.successText : colors.primaryText }}>
                    {loan.metalCollateral.status || 'IN_VAULT'}
                  </strong>
                </div>
              </div>

              {/* Ornaments List */}
              {loan.metalCollateral.ornaments && loan.metalCollateral.ornaments.length > 0 && (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                    <thead>
                      <tr style={{ backgroundColor: colors.bg, borderBottom: `1px solid ${colors.borderStrong}` }}>
                        <th style={{ padding: '8px 10px', textAlign: 'left' }}>Item Description</th>
                        <th style={{ padding: '8px 10px', textAlign: 'left' }}>Purity</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right' }}>Gross Wt (g)</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right' }}>Net Wt (g)</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right' }}>Rate / g</th>
                        <th style={{ padding: '8px 10px', textAlign: 'right' }}>Valuation</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loan.metalCollateral.ornaments.map((orn: any, i: number) => (
                        <tr key={i} style={{ borderBottom: `1px solid ${colors.border}` }}>
                          <td style={{ padding: '8px 10px', fontWeight: '600' }}>{orn.itemName}</td>
                          <td style={{ padding: '8px 10px' }}>{orn.karatOrPurity}</td>
                          <td style={{ padding: '8px 10px', textAlign: 'right' }}>{orn.grossWeightGrams}</td>
                          <td style={{ padding: '8px 10px', textAlign: 'right' }}>{orn.netWeightGrams}</td>
                          <td style={{ padding: '8px 10px', textAlign: 'right' }}>{formatPaiseToRupees(orn.ratePerGramPaise, false)}</td>
                          <td style={{ padding: '8px 10px', textAlign: 'right', fontWeight: '700' }}>{formatPaiseToRupees(orn.itemValuationPaise, false)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Vehicle Collateral */}
          {loan.vehicleCollateral && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)',
                gap: '12px',
                fontSize: '13px',
              }}
            >
              <div>
                <span style={{ color: colors.textSecondary }}>Registration #: </span>
                <strong style={{ fontFamily: 'monospace' }}>{loan.vehicleCollateral.registrationNumber}</strong>
              </div>
              <div>
                <span style={{ color: colors.textSecondary }}>Make & Model: </span>
                <strong>{loan.vehicleCollateral.make} {loan.vehicleCollateral.model}</strong>
              </div>
              <div>
                <span style={{ color: colors.textSecondary }}>Model Year: </span>
                <span>{loan.vehicleCollateral.year || 2024}</span>
              </div>
              <div>
                <span style={{ color: colors.textSecondary }}>Chassis #: </span>
                <span style={{ fontFamily: 'monospace' }}>{loan.vehicleCollateral.chassisNumber || 'Verified'}</span>
              </div>
              <div>
                <span style={{ color: colors.textSecondary }}>Hypothecation Status: </span>
                <strong style={{ color: colors.primaryText }}>{loan.vehicleCollateral.hypothecationStatus || 'HYPOTHECATED'}</strong>
              </div>
              <div>
                <span style={{ color: colors.textSecondary }}>Insurance Expiry: </span>
                <span>{loan.vehicleCollateral.insuranceExpiryDate ? new Date(loan.vehicleCollateral.insuranceExpiryDate).toLocaleDateString('en-IN') : 'Active'}</span>
              </div>
            </div>
          )}

          {/* Business Details */}
          {loan.businessDetails && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(3, 1fr)',
                gap: '12px',
                fontSize: '13px',
              }}
            >
              <div>
                <span style={{ color: colors.textSecondary }}>Enterprise Name: </span>
                <strong>{loan.businessDetails.businessName}</strong>
              </div>
              <div>
                <span style={{ color: colors.textSecondary }}>Business Type: </span>
                <span>{loan.businessDetails.businessType}</span>
              </div>
              <div>
                <span style={{ color: colors.textSecondary }}>GSTIN: </span>
                <span style={{ fontFamily: 'monospace' }}>{loan.businessDetails.gstin || 'Unregistered MSME'}</span>
              </div>
              <div>
                <span style={{ color: colors.textSecondary }}>Annual Turnover: </span>
                <strong>{formatPaiseToRupees(loan.businessDetails.annualTurnoverPaise, false)}</strong>
              </div>
              <div>
                <span style={{ color: colors.textSecondary }}>Premise Ownership: </span>
                <span>{loan.businessDetails.premiseOwnership}</span>
              </div>
            </div>
          )}

          {/* Property Collateral */}
          {loan.propertyCollateral && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(3, 1fr)',
                gap: '12px',
                fontSize: '13px',
              }}
            >
              <div>
                <span style={{ color: colors.textSecondary }}>Property Type: </span>
                <strong>{loan.propertyCollateral.propertyType}</strong>
              </div>
              <div>
                <span style={{ color: colors.textSecondary }}>Survey / Khata #: </span>
                <span style={{ fontFamily: 'monospace', fontWeight: '700' }}>{loan.propertyCollateral.surveyNumber}</span>
              </div>
              <div>
                <span style={{ color: colors.textSecondary }}>Market Valuation: </span>
                <strong>{formatPaiseToRupees(loan.propertyCollateral.marketValuationPaise, false)}</strong>
              </div>
              <div>
                <span style={{ color: colors.textSecondary }}>Address: </span>
                <span>{loan.propertyCollateral.propertyAddress}</span>
              </div>
              <div>
                <span style={{ color: colors.textSecondary }}>Deed Type: </span>
                <span>{loan.propertyCollateral.deedType}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tabs: Amortization Schedule vs Payment History Ledger */}
      <div
        style={{
          backgroundColor: colors.surface,
          borderRadius: `${radii.md}px`,
          border: `1px solid ${colors.borderStrong}`,
          boxShadow: shadows.sm,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            borderBottom: `1px solid ${colors.borderStrong}`,
            backgroundColor: colors.bg,
          }}
        >
          <button
            onClick={() => setActiveTab('schedule')}
            style={{
              padding: '12px 20px',
              border: 'none',
              backgroundColor: activeTab === 'schedule' ? colors.surface : 'transparent',
              borderBottom: activeTab === 'schedule' ? `2px solid ${colors.primary}` : 'none',
              fontWeight: activeTab === 'schedule' ? '700' : '600',
              color: activeTab === 'schedule' ? colors.charcoal : colors.textSecondary,
              cursor: 'pointer',
              fontSize: '13px',
            }}
          >
            📅 Amortization Repayment Schedule ({(loan.schedule || []).length} Installments)
          </button>
          <button
            onClick={() => setActiveTab('ledger')}
            style={{
              padding: '12px 20px',
              border: 'none',
              backgroundColor: activeTab === 'ledger' ? colors.surface : 'transparent',
              borderBottom: activeTab === 'ledger' ? `2px solid ${colors.primary}` : 'none',
              fontWeight: activeTab === 'ledger' ? '700' : '600',
              color: activeTab === 'ledger' ? colors.charcoal : colors.textSecondary,
              cursor: 'pointer',
              fontSize: '13px',
            }}
          >
            📜 Payment History Ledger ({payments.length} Payments)
          </button>
        </div>

        {/* Tab 1: Amortization Schedule */}
        {activeTab === 'schedule' && (
          <div style={{ padding: '16px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: colors.bg, borderBottom: `2px solid ${colors.borderStrong}` }}>
                  <th style={{ padding: '10px 12px', fontWeight: '700', color: colors.textSecondary }}>#</th>
                  <th style={{ padding: '10px 12px', fontWeight: '700', color: colors.textSecondary }}>Due Date</th>
                  <th style={{ padding: '10px 12px', fontWeight: '700', color: colors.textSecondary }}>Principal</th>
                  <th style={{ padding: '10px 12px', fontWeight: '700', color: colors.textSecondary }}>Interest</th>
                  <th style={{ padding: '10px 12px', fontWeight: '700', color: colors.textSecondary }}>Penalty</th>
                  <th style={{ padding: '10px 12px', fontWeight: '700', color: colors.textSecondary }}>Total Due</th>
                  <th style={{ padding: '10px 12px', fontWeight: '700', color: colors.textSecondary }}>Paid</th>
                  <th style={{ padding: '10px 12px', fontWeight: '700', color: colors.textSecondary }}>Balance</th>
                  <th style={{ padding: '10px 12px', fontWeight: '700', color: colors.textSecondary }}>Status</th>
                  <th style={{ padding: '10px 12px', fontWeight: '700', color: colors.textSecondary }}>Paid Date</th>
                </tr>
              </thead>
              <tbody>
                {(loan.schedule || []).map((item: any, idx: number) => {
                  const balancePaise = Math.max(0, item.totalDuePaise - item.paidPaise);
                  return (
                    <tr
                      key={idx}
                      style={{
                        borderBottom: `1px solid ${colors.border}`,
                        backgroundColor: item.status === 'OVERDUE' ? 'rgba(239, 68, 68, 0.04)' : idx % 2 === 0 ? colors.surface : colors.bg,
                      }}
                    >
                      <td style={{ padding: '10px 12px', fontWeight: '700' }}>{item.installmentNo}</td>
                      <td style={{ padding: '10px 12px' }}>{new Date(item.dueDate).toLocaleDateString('en-IN')}</td>
                      <td style={{ padding: '10px 12px', fontVariantNumeric: 'tabular-nums' }}>{formatPaiseToRupees(item.principalDuePaise, false)}</td>
                      <td style={{ padding: '10px 12px', fontVariantNumeric: 'tabular-nums' }}>{formatPaiseToRupees(item.interestDuePaise, false)}</td>
                      <td style={{ padding: '10px 12px', fontVariantNumeric: 'tabular-nums' }}>{formatPaiseToRupees(item.penaltyDuePaise || 0, false)}</td>
                      <td style={{ padding: '10px 12px', fontWeight: '700', fontVariantNumeric: 'tabular-nums' }}>{formatPaiseToRupees(item.totalDuePaise, false)}</td>
                      <td style={{ padding: '10px 12px', fontWeight: '600', color: colors.successText, fontVariantNumeric: 'tabular-nums' }}>
                        {formatPaiseToRupees(item.paidPaise || 0, false)}
                      </td>
                      <td style={{ padding: '10px 12px', fontWeight: '700', color: balancePaise > 0 ? colors.errorText : colors.textSecondary, fontVariantNumeric: 'tabular-nums' }}>
                        {formatPaiseToRupees(balancePaise, false)}
                      </td>
                      <td style={{ padding: '10px 12px' }}>{getInstallmentStatusBadge(item.status)}</td>
                      <td style={{ padding: '10px 12px', color: colors.textSecondary, fontSize: '12px' }}>
                        {item.paidDate ? new Date(item.paidDate).toLocaleDateString('en-IN') : '-'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Payment History Ledger */}
        {activeTab === 'ledger' && (
          <div style={{ padding: '16px', overflowX: 'auto' }}>
            {payments.length === 0 ? (
              <div style={{ padding: '32px', textAlign: 'center', color: colors.textSecondary }}>
                No repayments have been recorded for this loan yet.
              </div>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', textAlign: 'left' }}>
                <thead>
                  <tr style={{ backgroundColor: colors.bg, borderBottom: `2px solid ${colors.borderStrong}` }}>
                    <th style={{ padding: '10px 12px', fontWeight: '700', color: colors.textSecondary }}>Receipt #</th>
                    <th style={{ padding: '10px 12px', fontWeight: '700', color: colors.textSecondary }}>Date & Time</th>
                    <th style={{ padding: '10px 12px', fontWeight: '700', color: colors.textSecondary }}>Collected By</th>
                    <th style={{ padding: '10px 12px', fontWeight: '700', color: colors.textSecondary }}>Amount Paid</th>
                    <th style={{ padding: '10px 12px', fontWeight: '700', color: colors.textSecondary }}>Mode</th>
                    <th style={{ padding: '10px 12px', fontWeight: '700', color: colors.textSecondary }}>Waterfall Settle</th>
                    <th style={{ padding: '10px 12px', fontWeight: '700', color: colors.textSecondary, textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p, idx) => (
                    <tr key={p._id || idx} style={{ borderBottom: `1px solid ${colors.border}` }}>
                      <td style={{ padding: '10px 12px', fontWeight: '700', fontFamily: 'monospace' }}>{p.receiptNo}</td>
                      <td style={{ padding: '10px 12px' }}>{new Date(p.paymentDate).toLocaleString('en-IN')}</td>
                      <td style={{ padding: '10px 12px' }}>{p.collectedBy?.fullName || 'Agent'}</td>
                      <td style={{ padding: '10px 12px', fontWeight: '800', color: colors.charcoal, fontVariantNumeric: 'tabular-nums' }}>
                        {formatPaiseToRupees(p.amountPaise, false)}
                      </td>
                      <td style={{ padding: '10px 12px' }}>
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '4px',
                            fontSize: '11px',
                            fontWeight: '700',
                            backgroundColor: colors.bg,
                            border: `1px solid ${colors.borderStrong}`,
                          }}
                        >
                          {p.paymentMode}
                        </span>
                      </td>
                      <td style={{ padding: '10px 12px', fontSize: '11px', color: colors.textSecondary }}>
                        Principal: {formatPaiseToRupees(p.principalPaidPaise || 0, false)} | Interest: {formatPaiseToRupees(p.interestPaidPaise || 0, false)}
                        {p.penaltyPaidPaise > 0 ? ` | Penalty: ${formatPaiseToRupees(p.penaltyPaidPaise, false)}` : ''}
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                        {p.receiptThermalPayload && (
                          <button
                            onClick={() => setViewingReceipt(p)}
                            style={{
                              padding: '4px 8px',
                              backgroundColor: colors.surface,
                              border: `1px solid ${colors.borderStrong}`,
                              borderRadius: `${radii.sm}px`,
                              fontSize: '11px',
                              fontWeight: '600',
                              cursor: 'pointer',
                            }}
                          >
                            🖨️ Receipt
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>

      {/* 58mm Thermal Receipt Modal Preview */}
      {viewingReceipt && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(32, 41, 56, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: `${radii.md}px`,
              maxWidth: '380px',
              width: '100%',
              padding: '20px',
              boxShadow: shadows.lg,
              border: `1px solid ${colors.borderStrong}`,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div style={{ fontSize: '14px', fontWeight: '800', color: colors.charcoal }}>
                Thermal Receipt ({viewingReceipt.receiptNo})
              </div>
              <button
                onClick={() => setViewingReceipt(null)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontSize: '18px',
                  cursor: 'pointer',
                  color: colors.textSecondary,
                }}
              >
                ✕
              </button>
            </div>

            <pre
              style={{
                fontFamily: 'monospace',
                fontSize: '11px',
                lineHeight: '1.4',
                backgroundColor: '#F8F9FA',
                padding: '12px',
                borderRadius: '6px',
                border: '1px solid #E5E7EB',
                overflowX: 'auto',
                whiteSpace: 'pre-wrap',
                color: '#111827',
              }}
            >
              {viewingReceipt.receiptThermalPayload}
            </pre>

            <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
              <button
                onClick={() => {
                  window.print();
                }}
                style={{
                  flex: 1,
                  padding: '8px',
                  backgroundColor: colors.primary,
                  color: colors.onPrimary,
                  border: 'none',
                  borderRadius: `${radii.sm}px`,
                  fontSize: '13px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                Print Receipt
              </button>
              <button
                onClick={() => setViewingReceipt(null)}
                style={{
                  padding: '8px 16px',
                  backgroundColor: colors.surface,
                  border: `1px solid ${colors.borderStrong}`,
                  borderRadius: `${radii.sm}px`,
                  fontSize: '13px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
