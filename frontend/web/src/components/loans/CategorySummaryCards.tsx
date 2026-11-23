import React from 'react';
import { colors } from '@shared/theme/colors';
import { typography, formatPaiseToRupees } from '@shared/theme/typography';
import { spacing, radii, shadows } from '@shared/theme/spacing';

export interface CategoryMetric {
  category: string;
  label: string;
  icon: string;
  totalLoansCount: number;
  activeLoansCount: number;
  totalDisbursedPaise: number;
  totalOutstandingPaise: number;
  overdueCount: number;
  totalOverduePaise: number;
  parPercent: number;
}

export interface PortfolioSummary {
  totalLoansCount: number;
  activeLoansCount: number;
  totalDisbursedPaise: number;
  totalOutstandingPaise: number;
  overdueLoansCount: number;
  totalOverduePaise: number;
  parPercent: number;
}

interface Props {
  portfolio: PortfolioSummary;
  categories: CategoryMetric[];
  selectedCategory: string | null;
  onSelectCategory: (category: string | null) => void;
  isMobile?: boolean;
}

export const CategorySummaryCards: React.FC<Props> = ({
  portfolio,
  categories,
  selectedCategory,
  onSelectCategory,
  isMobile = false,
}) => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '24px' }}>
      {/* Portfolio Overview Hero Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: isMobile ? '1fr 1fr' : 'repeat(4, 1fr)',
          gap: '12px',
        }}
      >
        <div
          style={{
            backgroundColor: colors.surface,
            padding: '16px',
            borderRadius: `${radii.md}px`,
            border: `1px solid ${colors.borderStrong}`,
            boxShadow: shadows.sm,
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Active Portfolio
          </div>
          <div style={{ fontSize: isMobile ? '20px' : '26px', fontWeight: '800', color: colors.charcoal, fontVariantNumeric: 'tabular-nums', marginTop: '4px' }}>
            {formatPaiseToRupees(portfolio.totalOutstandingPaise, false)}
          </div>
          <div style={{ fontSize: '12px', color: colors.textSecondary, marginTop: '4px' }}>
            {portfolio.activeLoansCount} active borrowers
          </div>
        </div>

        <div
          style={{
            backgroundColor: colors.surface,
            padding: '16px',
            borderRadius: `${radii.md}px`,
            border: `1px solid ${colors.borderStrong}`,
            boxShadow: shadows.sm,
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Total Disbursed
          </div>
          <div style={{ fontSize: isMobile ? '20px' : '26px', fontWeight: '800', color: colors.charcoal, fontVariantNumeric: 'tabular-nums', marginTop: '4px' }}>
            {formatPaiseToRupees(portfolio.totalDisbursedPaise, false)}
          </div>
          <div style={{ fontSize: '12px', color: colors.textSecondary, marginTop: '4px' }}>
            Across {portfolio.totalLoansCount} sanctioned loans
          </div>
        </div>

        <div
          style={{
            backgroundColor: colors.surface,
            padding: '16px',
            borderRadius: `${radii.md}px`,
            border: `1px solid ${portfolio.overdueLoansCount > 0 ? colors.errorBorder : colors.borderStrong}`,
            boxShadow: shadows.sm,
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            Overdue Portfolio
          </div>
          <div style={{ fontSize: isMobile ? '20px' : '26px', fontWeight: '800', color: portfolio.overdueLoansCount > 0 ? colors.errorText : colors.charcoal, fontVariantNumeric: 'tabular-nums', marginTop: '4px' }}>
            {formatPaiseToRupees(portfolio.totalOverduePaise, false)}
          </div>
          <div style={{ fontSize: '12px', color: colors.textSecondary, marginTop: '4px' }}>
            {portfolio.overdueLoansCount} overdue accounts
          </div>
        </div>

        <div
          style={{
            backgroundColor: colors.surface,
            padding: '16px',
            borderRadius: `${radii.md}px`,
            border: `1px solid ${colors.borderStrong}`,
            boxShadow: shadows.sm,
          }}
        >
          <div style={{ fontSize: '12px', fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            PAR (Portfolio at Risk)
          </div>
          <div style={{ fontSize: isMobile ? '20px' : '26px', fontWeight: '800', color: portfolio.parPercent > 5 ? colors.errorText : colors.successText, fontVariantNumeric: 'tabular-nums', marginTop: '4px' }}>
            {portfolio.parPercent}%
          </div>
          <div style={{ fontSize: '12px', color: colors.textSecondary, marginTop: '4px' }}>
            Statutory Target &lt; 4.0%
          </div>
        </div>
      </div>

      {/* Category Filter Pills / Cards Bar */}
      <div>
        <div style={{ fontSize: '12px', fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: '8px' }}>
          Loan Categories & Products
        </div>
        <div
          style={{
            display: 'flex',
            gap: '8px',
            overflowX: 'auto',
            paddingBottom: '8px',
            scrollbarWidth: 'thin',
          }}
        >
          <button
            onClick={() => onSelectCategory(null)}
            style={{
              padding: '8px 16px',
              borderRadius: `${radii.pill}px`,
              border: `1px solid ${selectedCategory === null ? colors.primaryHover : colors.borderStrong}`,
              backgroundColor: selectedCategory === null ? colors.primary : colors.surface,
              color: selectedCategory === null ? colors.onPrimary : colors.charcoal,
              fontSize: '13px',
              fontWeight: '700',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>📁</span> All Categories ({portfolio.totalLoansCount})
          </button>

          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.category;
            return (
              <button
                key={cat.category}
                onClick={() => onSelectCategory(cat.category)}
                style={{
                  padding: '8px 16px',
                  borderRadius: `${radii.pill}px`,
                  border: `1px solid ${isSelected ? colors.primaryHover : colors.borderStrong}`,
                  backgroundColor: isSelected ? colors.primary : colors.surface,
                  color: isSelected ? colors.onPrimary : colors.charcoal,
                  fontSize: '13px',
                  fontWeight: isSelected ? '700' : '600',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
                <span
                  style={{
                    backgroundColor: isSelected ? 'rgba(32, 41, 56, 0.15)' : colors.bg,
                    padding: '2px 6px',
                    borderRadius: '10px',
                    fontSize: '11px',
                    fontWeight: '700',
                  }}
                >
                  {cat.totalLoansCount}
                </span>
                {cat.overdueCount > 0 && (
                  <span
                    style={{
                      backgroundColor: colors.errorBg,
                      color: colors.errorText,
                      padding: '2px 6px',
                      borderRadius: '10px',
                      fontSize: '11px',
                      fontWeight: '700',
                    }}
                  >
                    {cat.overdueCount} OD
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
