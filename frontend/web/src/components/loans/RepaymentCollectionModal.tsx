import React, { useState, useMemo } from 'react';
import { colors } from '@shared/theme/colors';
import { typography, formatPaiseToRupees, parseRupeesToPaise } from '@shared/theme/typography';
import { spacing, radii, shadows } from '@shared/theme/spacing';
import { allocatePaymentWaterfall } from '@shared/finance/loan-engine';

interface Props {
  loan: any;
  onClose: () => void;
  onSubmit: (data: {
    loanId: string;
    amountPaise: number;
    paymentMode: 'CASH' | 'UPI' | 'BANK_TRANSFER';
    notes?: string;
  }) => void;
  isSubmitting?: boolean;
}

export const RepaymentCollectionModal: React.FC<Props> = ({
  loan,
  onClose,
  onSubmit,
  isSubmitting = false,
}) => {
  const nextDueAmountRupees = loan.nextEmi?.remainingDuePaise
    ? loan.nextEmi.remainingDuePaise / 100
    : loan.installmentAmountPaise
    ? loan.installmentAmountPaise / 100
    : 1000;

  const totalOutstandingRupees =
    ((loan.outstandingPrincipalPaise || 0) +
      (loan.outstandingInterestPaise || 0) +
      (loan.outstandingPenaltyPaise || 0)) /
    100;

  const [amountRupees, setAmountRupees] = useState(String(nextDueAmountRupees));
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'UPI' | 'BANK_TRANSFER'>('CASH');
  const [notes, setNotes] = useState('');

  const amountPaise = useMemo(() => parseRupeesToPaise(amountRupees), [amountRupees]);

  // Live waterfall preview
  const allocation = useMemo(() => {
    return allocatePaymentWaterfall(
      amountPaise,
      loan.outstandingPenaltyPaise || 0,
      loan.outstandingInterestPaise || 0,
      loan.outstandingPrincipalPaise || 0
    );
  }, [amountPaise, loan]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amountPaise <= 0) return;
    onSubmit({
      loanId: loan._id,
      amountPaise,
      paymentMode,
      notes,
    });
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(32, 41, 56, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 110,
        padding: '16px',
      }}
    >
      <div
        style={{
          backgroundColor: colors.surface,
          borderRadius: `${radii.md}px`,
          maxWidth: '480px',
          width: '100%',
          boxShadow: shadows.lg,
          border: `1px solid ${colors.borderStrong}`,
          overflow: 'hidden',
        }}
      >
        {/* Modal Header */}
        <div
          style={{
            backgroundColor: colors.primary,
            padding: '16px 20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            borderBottom: `1px solid ${colors.primaryHover}`,
          }}
        >
          <div>
            <div style={{ fontSize: '16px', fontWeight: '800', color: colors.onPrimary }}>
              Collect EMI Repayment
            </div>
            <div style={{ fontSize: '12px', color: colors.onPrimary, opacity: 0.9, marginTop: '2px' }}>
              {loan.loanCode} • {loan.customerId?.fullName || 'Borrower'}
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              border: 'none',
              background: 'transparent',
              fontSize: '20px',
              cursor: 'pointer',
              color: colors.onPrimary,
              fontWeight: '700',
            }}
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} style={{ padding: '20px' }}>
          {/* Quick Fill Pills */}
          <div style={{ marginBottom: '16px' }}>
            <div style={{ fontSize: '11px', fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', marginBottom: '6px' }}>
              Quick Selection:
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setAmountRupees(String(nextDueAmountRupees))}
                style={{
                  padding: '6px 12px',
                  borderRadius: `${radii.sm}px`,
                  border: `1px solid ${colors.primaryHover}`,
                  backgroundColor: colors.primarySoft,
                  color: colors.primaryText,
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                Next Due: ₹{nextDueAmountRupees.toLocaleString('en-IN')}
              </button>
              <button
                type="button"
                onClick={() => setAmountRupees(String(totalOutstandingRupees))}
                style={{
                  padding: '6px 12px',
                  borderRadius: `${radii.sm}px`,
                  border: `1px solid ${colors.borderStrong}`,
                  backgroundColor: colors.surface,
                  color: colors.charcoal,
                  fontSize: '12px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                Full Payoff: ₹{totalOutstandingRupees.toLocaleString('en-IN')}
              </button>
            </div>
          </div>

          {/* Amount Input */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: colors.charcoal, marginBottom: '6px' }}>
              Repayment Amount (₹) *
            </label>
            <input
              type="number"
              value={amountRupees}
              onChange={(e) => setAmountRupees(e.target.value)}
              min="1"
              required
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: `${radii.sm}px`,
                border: `1px solid ${colors.borderStrong}`,
                fontSize: '18px',
                fontWeight: '700',
                color: colors.charcoal,
                outline: 'none',
                fontVariantNumeric: 'tabular-nums',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Payment Mode Selector */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: colors.charcoal, marginBottom: '6px' }}>
              Payment Mode *
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {(['CASH', 'UPI', 'BANK_TRANSFER'] as const).map((mode) => (
                <button
                  type="button"
                  key={mode}
                  onClick={() => setPaymentMode(mode)}
                  style={{
                    padding: '8px',
                    borderRadius: `${radii.sm}px`,
                    border: `1px solid ${paymentMode === mode ? colors.primaryHover : colors.borderStrong}`,
                    backgroundColor: paymentMode === mode ? colors.primary : colors.surface,
                    color: paymentMode === mode ? colors.onPrimary : colors.charcoal,
                    fontSize: '12px',
                    fontWeight: '700',
                    cursor: 'pointer',
                  }}
                >
                  {mode === 'CASH' ? '💵 Cash' : mode === 'UPI' ? '📱 UPI' : '🏦 Bank Transfer'}
                </button>
              ))}
            </div>
          </div>

          {/* Live Waterfall Allocation Preview Box */}
          <div
            style={{
              backgroundColor: colors.bg,
              padding: '12px 14px',
              borderRadius: `${radii.sm}px`,
              border: `1px solid ${colors.borderStrong}`,
              marginBottom: '16px',
              fontSize: '12px',
            }}
          >
            <div style={{ fontWeight: '700', color: colors.charcoal, marginBottom: '6px' }}>
              Waterfall Settlement Preview:
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: colors.textSecondary }}>
              <span>Penalty Settled:</span>
              <strong style={{ color: colors.charcoal }}>{formatPaiseToRupees(allocation.penaltyPaidPaise, false)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: colors.textSecondary, marginTop: '2px' }}>
              <span>Interest Settled:</span>
              <strong style={{ color: colors.charcoal }}>{formatPaiseToRupees(allocation.interestPaidPaise, false)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', color: colors.textSecondary, marginTop: '2px' }}>
              <span>Principal Settled:</span>
              <strong style={{ color: colors.charcoal }}>{formatPaiseToRupees(allocation.principalPaidPaise, false)}</strong>
            </div>
            {allocation.advancePaidPaise > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: colors.successText, marginTop: '2px', fontWeight: '700' }}>
                <span>Advance / Excess Paid:</span>
                <span>{formatPaiseToRupees(allocation.advancePaidPaise, false)}</span>
              </div>
            )}
          </div>

          {/* Notes */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: '600', color: colors.textSecondary, marginBottom: '4px' }}>
              Collection Note / Transaction Ref (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. UPI Ref / Cash receipt notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px',
                borderRadius: `${radii.sm}px`,
                border: `1px solid ${colors.borderStrong}`,
                fontSize: '13px',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              style={{
                padding: '10px 18px',
                borderRadius: `${radii.sm}px`,
                border: `1px solid ${colors.borderStrong}`,
                backgroundColor: colors.surface,
                color: colors.charcoal,
                fontSize: '13px',
                fontWeight: '600',
                cursor: 'pointer',
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || amountPaise <= 0}
              style={{
                padding: '10px 22px',
                borderRadius: `${radii.sm}px`,
                border: `1px solid ${colors.primaryHover}`,
                backgroundColor: colors.primary,
                color: colors.onPrimary,
                fontSize: '13px',
                fontWeight: '700',
                cursor: isSubmitting || amountPaise <= 0 ? 'not-allowed' : 'pointer',
                opacity: isSubmitting || amountPaise <= 0 ? 0.6 : 1,
                boxShadow: shadows.sm,
              }}
            >
              {isSubmitting ? 'Recording Payment...' : `Record Payment of ₹${Number(amountRupees || 0).toLocaleString('en-IN')}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
