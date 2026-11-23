import React, { useState } from 'react';
import { colors } from '@shared/theme/colors';
import { typography, formatPaiseToRupees } from '@shared/theme/typography';
import { spacing, radii, shadows } from '@shared/theme/spacing';

export interface LoanItem {
  _id: string;
  loanCode: string;
  loanType: string;
  principalPaise: number;
  totalInterestPaise: number;
  totalPayablePaise: number;
  installmentAmountPaise: number;
  outstandingPrincipalPaise: number;
  outstandingInterestPaise: number;
  outstandingPenaltyPaise: number;
  totalPaidPaise: number;
  status: string;
  repaymentFrequency: string;
  tenure: number;
  tenureUnit: string;
  disbursedAt?: string;
  customerId?: {
    _id: string;
    customerCode: string;
    fullName: string;
    mobile: string;
    address?: { line1?: string; city?: string };
    maskedAadhaar?: string;
  };
  assignedTo?: {
    fullName: string;
    employeeCode?: string;
  };
  nextEmi?: {
    installmentNo: number | null;
    dueDate: string | null;
    remainingDuePaise: number;
    isOverdue: boolean;
    daysOverdue: number;
    isSettled: boolean;
    status: string;
  };
  remainingBalancePaise?: number;
}

interface Props {
  loans: LoanItem[];
  totalLoans: number;
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  statusFilter: string;
  onStatusFilterChange: (s: string) => void;
  onSelectLoan: (loanId: string) => void;
  onCollectLoan: (loan: LoanItem) => void;
  onApproveLoan?: (loanId: string) => void;
  onDisburseLoan?: (loanId: string) => void;
  onNewLoanClick: () => void;
  currentRole: string;
  isMobile?: boolean;
}

export const LoansListView: React.FC<Props> = ({
  loans,
  totalLoans,
  currentPage,
  totalPages,
  onPageChange,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onSelectLoan,
  onCollectLoan,
  onApproveLoan,
  onDisburseLoan,
  onNewLoanClick,
  currentRole,
  isMobile = false,
}) => {
  const getStatusBadge = (status: string, isOverdue: boolean) => {
    let bg: string = colors.neutralSoft;
    let text: string = colors.neutralText;
    let border: string = colors.border;

    if (isOverdue || status === 'OVERDUE') {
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
          padding: '2px 8px',
          borderRadius: `${radii.pill}px`,
          fontSize: '11px',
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

  const getCategoryIcon = (type: string) => {
    switch (type) {
      case 'DAILY':
        return '🗓️';
      case 'WEEKLY':
        return '📅';
      case 'MONTHLY':
        return '🏢';
      case 'TWO_WHEELER':
        return '🛵';
      case 'FOUR_WHEELER':
        return '🚗';
      case 'METAL':
        return '💎';
      case 'PERSONAL':
        return '👤';
      case 'BUSINESS':
        return '🏬';
      case 'PROPERTY':
        return '🏠';
      default:
        return '📄';
    }
  };

  return (
    <div
      style={{
        backgroundColor: colors.surface,
        borderRadius: `${radii.md}px`,
        border: `1px solid ${colors.borderStrong}`,
        boxShadow: shadows.sm,
        padding: '20px',
      }}
    >
      {/* Controls & Filter Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', gap: '8px', flex: '1 1 300px', flexWrap: 'wrap' }}>
          <input
            type="text"
            placeholder="Search borrower name, code, loan code..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: `${radii.sm}px`,
              border: `1px solid ${colors.borderStrong}`,
              fontSize: '13px',
              minWidth: '240px',
              flex: 1,
              outline: 'none',
              backgroundColor: colors.surface,
              color: colors.charcoal,
            }}
          />

          <select
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: `${radii.sm}px`,
              border: `1px solid ${colors.borderStrong}`,
              fontSize: '13px',
              fontWeight: '600',
              outline: 'none',
              backgroundColor: colors.surface,
              color: colors.charcoal,
              cursor: 'pointer',
            }}
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="OVERDUE">Overdue</option>
            <option value="SUBMITTED">Submitted (Pending)</option>
            <option value="APPROVED">Approved (Ready to Disburse)</option>
            <option value="CLOSED">Closed / Settled</option>
          </select>
        </div>

        {currentRole !== 'SALESPERSON' && (
          <button
            onClick={onNewLoanClick}
            style={{
              padding: '10px 18px',
              backgroundColor: colors.primary,
              color: colors.onPrimary,
              border: `1px solid ${colors.primaryHover}`,
              borderRadius: `${radii.sm}px`,
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: shadows.sm,
            }}
          >
            <span>➕</span> New Loan Application
          </button>
        )}
      </div>

      {/* Loan Count & Results Header */}
      <div style={{ fontSize: '13px', fontWeight: '600', color: colors.textSecondary, marginBottom: '12px' }}>
        Showing {loans.length} of {totalLoans} loans
      </div>

      {/* Main Table View (Desktop) or Card View (Mobile) */}
      {loans.length === 0 ? (
        <div
          style={{
            padding: '48px 16px',
            textAlign: 'center',
            backgroundColor: colors.bg,
            borderRadius: `${radii.sm}px`,
            border: `1px dashed ${colors.borderStrong}`,
          }}
        >
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>📂</div>
          <div style={{ fontSize: '15px', fontWeight: '700', color: colors.charcoal }}>
            No loan accounts match current filters
          </div>
          <div style={{ fontSize: '13px', color: colors.textSecondary, marginTop: '4px' }}>
            Try adjusting your search criteria or loan category filter.
          </div>
        </div>
      ) : isMobile ? (
        /* Mobile Cards List */
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {loans.map((loan) => {
            const isOverdue = loan.nextEmi?.isOverdue || loan.status === 'OVERDUE';
            const paidPercent =
              loan.totalPayablePaise > 0
                ? Math.min(100, Math.round(((loan.totalPaidPaise || 0) / loan.totalPayablePaise) * 100))
                : 0;
            const remainingPaise =
              (loan.outstandingPrincipalPaise || 0) +
              (loan.outstandingInterestPaise || 0) +
              (loan.outstandingPenaltyPaise || 0);

            return (
              <div
                key={loan._id}
                onClick={() => onSelectLoan(loan._id)}
                style={{
                  backgroundColor: colors.surface,
                  padding: '14px',
                  borderRadius: `${radii.sm}px`,
                  border: `1px solid ${isOverdue ? colors.errorBorder : colors.borderStrong}`,
                  cursor: 'pointer',
                  boxShadow: shadows.sm,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span style={{ fontSize: '16px' }}>{getCategoryIcon(loan.loanType)}</span>
                    <span style={{ fontSize: '14px', fontWeight: '800', color: colors.charcoal }}>
                      {loan.loanCode}
                    </span>
                  </div>
                  {getStatusBadge(loan.status, isOverdue)}
                </div>

                <div style={{ marginTop: '8px' }}>
                  <div style={{ fontSize: '15px', fontWeight: '700', color: colors.charcoal }}>
                    {loan.customerId?.fullName || 'Unknown Customer'}
                  </div>
                  <div style={{ fontSize: '12px', color: colors.textSecondary }}>
                    {loan.customerId?.customerCode} • {loan.customerId?.mobile}
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginTop: '10px',
                    paddingTop: '8px',
                    borderTop: `1px solid ${colors.border}`,
                    fontSize: '12px',
                  }}
                >
                  <div>
                    <span style={{ color: colors.textSecondary }}>Principal: </span>
                    <span style={{ fontWeight: '700', color: colors.charcoal }}>
                      {formatPaiseToRupees(loan.principalPaise, false)}
                    </span>
                  </div>
                  <div>
                    <span style={{ color: colors.textSecondary }}>Outstanding: </span>
                    <span style={{ fontWeight: '700', color: colors.charcoal }}>
                      {formatPaiseToRupees(remainingPaise, false)}
                    </span>
                  </div>
                </div>

                {/* Next EMI Due Pill */}
                {loan.status !== 'CLOSED' && loan.nextEmi && (
                  <div
                    style={{
                      marginTop: '8px',
                      padding: '6px 10px',
                      borderRadius: `${radii.sm}px`,
                      backgroundColor: isOverdue ? colors.errorBg : colors.primarySoft,
                      border: `1px solid ${isOverdue ? colors.errorBorder : colors.primaryBorder}`,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '12px',
                    }}
                  >
                    <span style={{ color: isOverdue ? colors.errorText : colors.primaryText, fontWeight: '700' }}>
                      {isOverdue ? `⚠️ Due: ${loan.nextEmi.daysOverdue}d ago` : `Next Due: ${loan.nextEmi.dueDate ? new Date(loan.nextEmi.dueDate).toLocaleDateString('en-IN') : '-'}`}
                    </span>
                    <span style={{ fontWeight: '800', color: colors.charcoal }}>
                      {formatPaiseToRupees(loan.nextEmi.remainingDuePaise, false)}
                    </span>
                  </div>
                )}

                <div style={{ marginTop: '10px', display: 'flex', gap: '8px' }}>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectLoan(loan._id);
                    }}
                    style={{
                      flex: 1,
                      padding: '8px',
                      backgroundColor: colors.surface,
                      border: `1px solid ${colors.borderStrong}`,
                      borderRadius: `${radii.sm}px`,
                      fontSize: '12px',
                      fontWeight: '700',
                      color: colors.charcoal,
                      cursor: 'pointer',
                    }}
                  >
                    View Details
                  </button>

                  {['ACTIVE', 'DISBURSED', 'OVERDUE'].includes(loan.status) && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onCollectLoan(loan);
                      }}
                      style={{
                        flex: 1,
                        padding: '8px',
                        backgroundColor: colors.primary,
                        border: `1px solid ${colors.primaryHover}`,
                        borderRadius: `${radii.sm}px`,
                        fontSize: '12px',
                        fontWeight: '700',
                        color: colors.onPrimary,
                        cursor: 'pointer',
                      }}
                    >
                      Collect EMI
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Desktop Table View */
        <div style={{ overflowX: 'auto', border: `1px solid ${colors.borderStrong}`, borderRadius: `${radii.sm}px` }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
            <thead>
              <tr style={{ backgroundColor: colors.bg, borderBottom: `2px solid ${colors.borderStrong}` }}>
                <th style={{ padding: '12px 14px', fontWeight: '700', color: colors.textSecondary }}>Borrower</th>
                <th style={{ padding: '12px 14px', fontWeight: '700', color: colors.textSecondary }}>Loan Account</th>
                <th style={{ padding: '12px 14px', fontWeight: '700', color: colors.textSecondary }}>Disbursal & Tenure</th>
                <th style={{ padding: '12px 14px', fontWeight: '700', color: colors.textSecondary }}>Repayment Progress</th>
                <th style={{ padding: '12px 14px', fontWeight: '700', color: colors.textSecondary }}>Next EMI Due</th>
                <th style={{ padding: '12px 14px', fontWeight: '700', color: colors.textSecondary }}>Status</th>
                <th style={{ padding: '12px 14px', fontWeight: '700', color: colors.textSecondary, textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loans.map((loan, idx) => {
                const isOverdue = loan.nextEmi?.isOverdue || loan.status === 'OVERDUE';
                const remainingPaise =
                  (loan.outstandingPrincipalPaise || 0) +
                  (loan.outstandingInterestPaise || 0) +
                  (loan.outstandingPenaltyPaise || 0);
                const paidPercent =
                  loan.totalPayablePaise > 0
                    ? Math.min(100, Math.round(((loan.totalPaidPaise || 0) / loan.totalPayablePaise) * 100))
                    : 0;

                return (
                  <tr
                    key={loan._id}
                    style={{
                      borderBottom: `1px solid ${colors.border}`,
                      backgroundColor: idx % 2 === 0 ? colors.surface : colors.bg,
                    }}
                  >
                    {/* Borrower */}
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontWeight: '700', color: colors.charcoal }}>
                        {loan.customerId?.fullName || 'Unknown Customer'}
                      </div>
                      <div style={{ fontSize: '11px', color: colors.textSecondary, marginTop: '2px' }}>
                        {loan.customerId?.customerCode} • {loan.customerId?.mobile}
                      </div>
                    </td>

                    {/* Loan Account */}
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>{getCategoryIcon(loan.loanType)}</span>
                        <span style={{ fontWeight: '700', color: colors.charcoal, fontVariantNumeric: 'tabular-nums' }}>
                          {loan.loanCode}
                        </span>
                      </div>
                      <div style={{ fontSize: '11px', color: colors.textSecondary, marginTop: '2px' }}>
                        {loan.loanType} • {loan.repaymentFrequency}
                      </div>
                    </td>

                    {/* Disbursal & Tenure */}
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontWeight: '700', color: colors.charcoal, fontVariantNumeric: 'tabular-nums' }}>
                        {formatPaiseToRupees(loan.principalPaise, false)}
                      </div>
                      <div style={{ fontSize: '11px', color: colors.textSecondary, marginTop: '2px' }}>
                        {loan.tenure} {loan.tenureUnit.toLowerCase()}
                      </div>
                    </td>

                    {/* Repayment Progress */}
                    <td style={{ padding: '12px 14px', minWidth: '160px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', marginBottom: '4px' }}>
                        <span style={{ fontWeight: '600', color: colors.charcoal }}>
                          {formatPaiseToRupees(loan.totalPaidPaise || 0, false)}
                        </span>
                        <span style={{ color: colors.textSecondary }}>
                          bal {formatPaiseToRupees(remainingPaise, false)}
                        </span>
                      </div>
                      <div
                        style={{
                          width: '100%',
                          height: '6px',
                          backgroundColor: colors.borderStrong,
                          borderRadius: '3px',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${paidPercent}%`,
                            height: '100%',
                            backgroundColor: isOverdue ? colors.error : colors.primary,
                          }}
                        />
                      </div>
                      <div style={{ fontSize: '10px', color: colors.textSecondary, marginTop: '2px', textAlign: 'right' }}>
                        {paidPercent}% paid
                      </div>
                    </td>

                    {/* Next EMI Due */}
                    <td style={{ padding: '12px 14px' }}>
                      {loan.status === 'CLOSED' ? (
                        <span style={{ fontSize: '12px', color: colors.textSecondary }}>Fully Settled</span>
                      ) : loan.nextEmi ? (
                        <div>
                          <div style={{ fontWeight: '700', color: isOverdue ? colors.errorText : colors.charcoal, fontVariantNumeric: 'tabular-nums' }}>
                            {formatPaiseToRupees(loan.nextEmi.remainingDuePaise, false)}
                          </div>
                          <div style={{ fontSize: '11px', color: isOverdue ? colors.errorText : colors.textSecondary, marginTop: '2px' }}>
                            {isOverdue
                              ? `⚠️ Overdue (${loan.nextEmi.daysOverdue} days)`
                              : loan.nextEmi.dueDate
                              ? new Date(loan.nextEmi.dueDate).toLocaleDateString('en-IN')
                              : '-'}
                          </div>
                        </div>
                      ) : (
                        '-'
                      )}
                    </td>

                    {/* Status */}
                    <td style={{ padding: '12px 14px' }}>
                      {getStatusBadge(loan.status, isOverdue)}
                    </td>

                    {/* Actions */}
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                        <button
                          onClick={() => onSelectLoan(loan._id)}
                          style={{
                            padding: '6px 10px',
                            backgroundColor: colors.surface,
                            border: `1px solid ${colors.borderStrong}`,
                            borderRadius: `${radii.sm}px`,
                            fontSize: '12px',
                            fontWeight: '600',
                            color: colors.charcoal,
                            cursor: 'pointer',
                          }}
                        >
                          Details
                        </button>

                        {['ACTIVE', 'DISBURSED', 'OVERDUE'].includes(loan.status) && (
                          <button
                            onClick={() => onCollectLoan(loan)}
                            style={{
                              padding: '6px 12px',
                              backgroundColor: colors.primary,
                              border: `1px solid ${colors.primaryHover}`,
                              borderRadius: `${radii.sm}px`,
                              fontSize: '12px',
                              fontWeight: '700',
                              color: colors.onPrimary,
                              cursor: 'pointer',
                            }}
                          >
                            Collect
                          </button>
                        )}

                        {loan.status === 'SUBMITTED' && onApproveLoan && currentRole !== 'SALESPERSON' && (
                          <button
                            onClick={() => onApproveLoan(loan._id)}
                            style={{
                              padding: '6px 10px',
                              backgroundColor: colors.warningBg,
                              border: `1px solid ${colors.warningBorder}`,
                              borderRadius: `${radii.sm}px`,
                              fontSize: '12px',
                              fontWeight: '700',
                              color: colors.warningText,
                              cursor: 'pointer',
                            }}
                          >
                            Approve
                          </button>
                        )}

                        {loan.status === 'APPROVED' && onDisburseLoan && currentRole !== 'SALESPERSON' && (
                          <button
                            onClick={() => onDisburseLoan(loan._id)}
                            style={{
                              padding: '6px 10px',
                              backgroundColor: colors.infoBg,
                              border: `1px solid ${colors.infoBorder}`,
                              borderRadius: `${radii.sm}px`,
                              fontSize: '12px',
                              fontWeight: '700',
                              color: colors.infoText,
                              cursor: 'pointer',
                            }}
                          >
                            Disburse
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px' }}>
          <div style={{ fontSize: '12px', color: colors.textSecondary }}>
            Page {currentPage} of {totalPages}
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              disabled={currentPage <= 1}
              onClick={() => onPageChange(currentPage - 1)}
              style={{
                padding: '6px 12px',
                borderRadius: `${radii.sm}px`,
                border: `1px solid ${colors.borderStrong}`,
                backgroundColor: colors.surface,
                cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
                opacity: currentPage <= 1 ? 0.5 : 1,
                fontSize: '12px',
                fontWeight: '600',
              }}
            >
              Previous
            </button>
            <button
              disabled={currentPage >= totalPages}
              onClick={() => onPageChange(currentPage + 1)}
              style={{
                padding: '6px 12px',
                borderRadius: `${radii.sm}px`,
                border: `1px solid ${colors.borderStrong}`,
                backgroundColor: colors.surface,
                cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
                opacity: currentPage >= totalPages ? 0.5 : 1,
                fontSize: '12px',
                fontWeight: '600',
              }}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
