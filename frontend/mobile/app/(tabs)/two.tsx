import React, { useState, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../../components/Header';
import { Card } from '../../components/Card';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { ThermalPrintModal, PrintJobData } from '../../components/ThermalPrintModal';
import { useAuth } from '../../features/auth/AuthContext';
import { useTheme } from '../../features/theme/ThemeContext';
import { useLanguage } from '../../features/i18n/LanguageContext';
import { CustomerStore, Customer } from '../../features/customers/customerStore';
import { spacing, radii } from '@shared/theme/spacing';
import { formatPaiseToRupees } from '@shared/theme/typography';

export default function ReportsAndPnlScreen() {
  const router = useRouter();
  const { user, api } = useAuth();
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  // Active View Tab: 'REPORTS' vs 'PNL'
  const [viewTab, setViewTab] = useState<'REPORTS' | 'PNL'>('REPORTS');
  const [pnlPeriod, setPnlPeriod] = useState<'MONTHLY' | 'OVERALL'>('MONTHLY');
  const [livePnl, setLivePnl] = useState<any | null>(null);
  const [overallPnl, setOverallPnl] = useState<any | null>(null);
  const [monthlyTrend, setMonthlyTrend] = useState<any[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [localExpenses, setLocalExpenses] = useState<any[]>([]);
  const [printJob, setPrintJob] = useState<PrintJobData | null>(null);

  // Fetch live customer ledger + local expenses + P&L from CustomerStore & backend API
  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      (async () => {
        const list = await CustomerStore.getCustomers(api);
        if (mounted) setCustomers(list);

        try {
          const rawExp = await AsyncStorage.getItem('@shri_amudha_expenses_v1');
          const parsedExp = rawExp ? JSON.parse(rawExp) : [];
          if (mounted && Array.isArray(parsedExp)) setLocalExpenses(parsedExp);
        } catch {
          // ignore local expense read issue
        }

        if (isSuperAdmin && api.isAuthenticated()) {
          try {
            const [monthlyRes, overallRes, trendRes] = await Promise.allSettled([
              api.get<any>('/pnl'),
              api.get<any>('/pnl?startDate=2020-01-01'),
              api.get<any>('/pnl/monthly-trend?months=4'),
            ]);
            if (mounted && monthlyRes.status === 'fulfilled' && monthlyRes.value?.data) {
              setLivePnl(monthlyRes.value.data);
            }
            if (mounted && overallRes.status === 'fulfilled' && overallRes.value?.data) {
              setOverallPnl(overallRes.value.data);
            }
            if (mounted && trendRes.status === 'fulfilled' && Array.isArray(trendRes.value?.data)) {
              setMonthlyTrend(trendRes.value.data);
            }
          } catch (err) {
            console.warn('Live /pnl fetch error:', err);
          }
        }
      })();
      return () => {
        mounted = false;
      };
    }, [isSuperAdmin, api])
  );

  // Dynamically aggregated portfolio report across all active loan categories
  const { loanTypesData, portfolioTotals } = useMemo(() => {
    const categoryMeta = [
      { type: 'DAILY', match: ['DAILY'], title: 'Daily Micro Loan', color: '#0A84FF', icon: 'calendar' },
      { type: 'WEEKLY', match: ['WEEKLY'], title: 'Weekly Small Business', color: '#30D158', icon: 'time' },
      { type: 'MONTHLY', match: ['MONTHLY'], title: 'Monthly Loan (1-10% ROI)', color: '#BF5AF2', icon: 'repeat' },
      { type: 'TWO_WHEELER', match: ['TWO_WHEELER', 'TWO WHEELER', '2W'], title: 'Two Wheeler Loan', color: '#FF9F0A', icon: 'bicycle' },
      { type: 'FOUR_WHEELER', match: ['FOUR_WHEELER', 'FOUR WHEELER', '4W'], title: 'Four Wheeler Auto Loan', color: '#FF453A', icon: 'car-sport' },
      { type: 'GOLD', match: ['GOLD', 'METAL'], title: 'Gold Bullion Vault (75% LTV)', color: '#FFD60A', icon: 'shield-checkmark' },
      { type: 'SILVER', match: ['SILVER'], title: 'Silver Collateral (70% LTV)', color: '#8E8E93', icon: 'cube' },
      { type: 'BUSINESS', match: ['BUSINESS', 'MSME'], title: 'MSME & Commercial Loan', color: '#64D2FF', icon: 'briefcase' },
      { type: 'PROPERTY', match: ['PROPERTY', 'MORTGAGE'], title: 'Property Mortgage Loan', color: '#5E5CE6', icon: 'home' },
    ];

    const buckets = categoryMeta.map((cat) => {
      const matched = customers.filter((c) => {
        const upper = (c.loanType || '').toUpperCase();
        return cat.match.some((k) => upper.includes(k));
      });
      const disbursedPaise = matched.reduce((s, c) => s + (c.totalLoanPaise || 0), 0);
      const outstandingPaise = matched.reduce((s, c) => s + (c.outstandingPrincipalPaise || 0), 0);
      const collectedPaise = Math.max(0, disbursedPaise - outstandingPaise);
      const overdueCount = matched.filter((c) => (c.duePaise || 0) > 0 && (c.penaltyDuePaise || 0) > 0).length;
      const effNum = disbursedPaise > 0 ? Math.min(100, (collectedPaise / disbursedPaise) * 100) : 0;

      return {
        ...cat,
        activeCount: matched.length,
        closedCount: matched.filter((c) => (c.outstandingPrincipalPaise || 0) === 0).length,
        overdueCount,
        disbursedPaise,
        outstandingPaise,
        collectedPaise,
        efficiency: disbursedPaise > 0 ? `${effNum.toFixed(1)}%` : '0.0%',
      };
    });

    const totalDisbursed = buckets.reduce((s, b) => s + b.disbursedPaise, 0);
    const totalOutstanding = buckets.reduce((s, b) => s + b.outstandingPaise, 0);
    const totalCollected = buckets.reduce((s, b) => s + b.collectedPaise, 0);
    const overallEff =
      totalDisbursed > 0 ? `${Math.min(100, (totalCollected / totalDisbursed) * 100).toFixed(1)}%` : '0.0%';

    return {
      loanTypesData: buckets,
      portfolioTotals: {
        totalDisbursedPaise: totalDisbursed,
        totalOutstandingPaise: totalOutstanding,
        totalCollectedPaise: totalCollected,
        efficiency: overallEff,
      },
    };
  }, [customers]);

  const formatCompactRupees = (paise: number) => {
    const abs = Math.abs(paise);
    if (abs >= 10000000) {
      return `₹${(paise / 10000000).toFixed(2)} L`;
    }
    return formatPaiseToRupees(paise, false);
  };

  // Compute live Monthly & Overall P&L metrics from backend /pnl + CustomerStore
  const pnlMetrics = useMemo(() => {
    const now = new Date();
    const currentMonthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const currentMonthLabel = now
      .toLocaleString('en-US', { month: 'long', year: 'numeric' })
      .toUpperCase();

    // Local ledger fallback computation (returns 0 on empty/fresh ledgers)
    let localMonthlyInterestPaise = 0;
    let localMonthlyPenaltyPaise = 0;
    let localOverallInterestPaise = 0;
    let localOverallPenaltyPaise = 0;
    let localDocFeePaise = 0;

    customers.forEach((c) => {
      const principal = c.disbursedPrincipalPaise || c.totalLoanPaise || 0;
      const totalLoan = c.totalLoanPaise || 0;
      const interestPortionRatio = totalLoan > 0 ? Math.max(0, totalLoan - principal) / totalLoan : 0;
      const procFee = c.loanMeta?.processingChargesPaise || 0;
      localDocFeePaise += procFee;

      (c.paymentHistory || []).forEach((p) => {
        const amt = p.amountPaise || 0;
        const intShare = p.interestPaidPaise > 0 ? p.interestPaidPaise : Math.round(amt * interestPortionRatio);
        const penShare = p.penaltyPaidPaise || 0;
        localOverallInterestPaise += intShare;
        localOverallPenaltyPaise += penShare;
        if ((p.collectedAt || '').startsWith(currentMonthPrefix)) {
          localMonthlyInterestPaise += intShare;
          localMonthlyPenaltyPaise += penShare;
        }
      });
    });

    // Aggregate local expenses (unsynced offline vouchers always, or full cache when backend livePnl absent)
    const localExpByCat: Record<string, number> = {};
    let localMonthlyExpTotal = 0;
    let localOverallExpTotal = 0;

    localExpenses.forEach((exp) => {
      const amt = exp?.amountPaise || 0;
      const isCurMonth = (exp?.expenseDate || '').startsWith(currentMonthPrefix);
      const shouldInclude = !livePnl || !exp?.synced;
      if (shouldInclude) {
        localOverallExpTotal += amt;
        if (isCurMonth) {
          localMonthlyExpTotal += amt;
          const catKey = (exp?.category || 'MISC').toUpperCase();
          localExpByCat[catKey] = (localExpByCat[catKey] || 0) + amt;
        }
      }
    });

    // Monthly P&L values (prefer backend livePnl when available + add unsynced local expenses)
    const mInterest = livePnl?.revenue?.interestRevenuePaise ?? localMonthlyInterestPaise;
    const mPenalty = livePnl?.revenue?.penaltyRevenuePaise ?? localMonthlyPenaltyPaise;
    const mDocFee = livePnl?.revenue?.processingFeesPaise ?? localDocFeePaise;
    const mTotalRev = livePnl?.revenue?.totalRevenuePaise ?? (mInterest + mPenalty + mDocFee);
    const mTotalExp = (livePnl?.expenses?.totalExpensesPaise ?? 0) + localMonthlyExpTotal;
    const mNetProfit = mTotalRev - mTotalExp;
    const mMarginPct = mTotalRev > 0 ? ((mNetProfit / mTotalRev) * 100).toFixed(2) : '0.00';

    const byCat = livePnl?.expenses?.byCategory || {};
    const expRows: Array<{ label: string; amountPaise: number }> = [
      {
        label: t('audit.agentSalaries'),
        amountPaise: (byCat.SALARIES || byCat.SALARY || 0) + (localExpByCat.SALARIES || 0),
      },
      {
        label: t('audit.fuelTravel'),
        amountPaise: (byCat.TRAVEL || byCat.FUEL || 0) + (localExpByCat.TRAVEL || 0),
      },
      {
        label: t('audit.officeRent'),
        amountPaise: (byCat.RENT || 0) + (localExpByCat.RENT || 0),
      },
      {
        label: t('audit.stationeries'),
        amountPaise:
          (byCat.STATIONERY || byCat.MARKETING || 0) +
          (localExpByCat.STATIONERY || 0) +
          (localExpByCat.MARKETING || 0),
      },
      {
        label: t('audit.utilitiesSms'),
        amountPaise:
          (byCat.UTILITIES || 0) +
          (byCat.SMS || 0) +
          (byCat.TECH || 0) +
          (byCat.MISC || 0) +
          (byCat.OTHER || 0) +
          (localExpByCat.UTILITIES || 0) +
          (localExpByCat.TECH || 0) +
          (localExpByCat.MISC || 0),
      },
    ];
    const listedExpSum = expRows.reduce((s, r) => s + r.amountPaise, 0);
    if (mTotalExp > listedExpSum) {
      expRows[4].amountPaise += mTotalExp - listedExpSum;
    }

    // Overall P&L values
    const oTotalRev =
      overallPnl?.revenue?.totalRevenuePaise ??
      (localOverallInterestPaise + localOverallPenaltyPaise + localDocFeePaise);
    const oTotalExp = (overallPnl?.expenses?.totalExpensesPaise ?? 0) + (overallPnl ? 0 : localOverallExpTotal);
    const oNetProfit = oTotalRev - oTotalExp;
    const oMarginPct = oTotalRev > 0 ? ((oNetProfit / oTotalRev) * 100).toFixed(2) : '0.00';

    // 4-Month Historical Trend
    const trendRows =
      monthlyTrend.length > 0
        ? monthlyTrend.slice(0, 4).map((item: any, i: number) => {
            const rev = item?.revenue?.totalRevenuePaise ?? item?.totalRevenuePaise ?? 0;
            const exp = item?.expenses?.totalExpensesPaise ?? item?.totalExpensesPaise ?? 0;
            const prof = item?.profitability?.netProfitPaise ?? (rev - exp);
            const marg =
              item?.profitability?.profitMarginPercent !== undefined
                ? `${Number(item.profitability.profitMarginPercent).toFixed(1)}%`
                : rev > 0
                ? `${((prof / rev) * 100).toFixed(1)}%`
                : '0.0%';
            const mLabel =
              item?.label ||
              item?.monthLabel ||
              item?.month ||
              new Date(now.getFullYear(), now.getMonth() - i, 1).toLocaleString('en-US', {
                month: 'short',
                year: 'numeric',
              });
            return {
              m: mLabel,
              rev: formatCompactRupees(rev),
              exp: formatCompactRupees(exp),
              profit: formatCompactRupees(prof),
              margin: marg,
            };
          })
        : [0, 1, 2, 3].map((offset) => {
            const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
            const prefix = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            let rev = offset === 0 ? mTotalRev : 0;
            let exp = offset === 0 ? mTotalExp : 0;
            if (offset > 0) {
              customers.forEach((c) => {
                const principal = c.disbursedPrincipalPaise || c.totalLoanPaise || 0;
                const totalLoan = c.totalLoanPaise || 0;
                const ratio = totalLoan > 0 ? Math.max(0, totalLoan - principal) / totalLoan : 0;
                (c.paymentHistory || []).forEach((p) => {
                  if ((p.collectedAt || '').startsWith(prefix)) {
                    const pen = p.penaltyPaidPaise || 0;
                    const intPart = p.interestPaidPaise > 0 ? p.interestPaidPaise : Math.round((p.amountPaise || 0) * ratio);
                    rev += intPart + pen;
                  }
                });
              });
              localExpenses.forEach((le) => {
                if ((le?.expenseDate || '').startsWith(prefix)) {
                  exp += le?.amountPaise || 0;
                }
              });
            }
            const prof = rev - exp;
            return {
              m: d.toLocaleString('en-US', { month: 'short', year: 'numeric' }),
              rev: formatCompactRupees(rev),
              exp: formatCompactRupees(exp),
              profit: formatCompactRupees(prof),
              margin: rev > 0 ? `${((prof / rev) * 100).toFixed(1)}%` : '0.0%',
            };
          });

    return {
      currentMonthLabel,
      monthly: {
        interestPaise: mInterest,
        penaltyPaise: mPenalty,
        docFeePaise: mDocFee,
        totalRevPaise: mTotalRev,
        totalExpPaise: mTotalExp,
        netProfitPaise: mNetProfit,
        marginPct: mMarginPct,
        expRows,
      },
      overall: {
        totalRevPaise: oTotalRev,
        totalExpPaise: oTotalExp,
        netProfitPaise: oNetProfit,
        marginPct: oMarginPct,
      },
      trendRows,
    };
  }, [customers, livePnl, overallPnl, monthlyTrend, localExpenses, t]);

  const handleExportPdf = () => {
    const isReports = viewTab === 'REPORTS';
    const docTitle = isReports ? 'Loan Types Portfolio Report' : `Profit & Loss (${pnlPeriod})`;
    const now = new Date();
    const activePnl = pnlPeriod === 'MONTHLY' ? pnlMetrics.monthly : pnlMetrics.overall;
    setPrintJob({
      title: docTitle,
      subtitle: 'Audited Executive Statement',
      referenceNo: `SA-RPT-${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`,
      dateText: now.toLocaleDateString('en-IN'),
      highlightLabel: isReports ? 'TOTAL ACTIVE PORTFOLIO' : 'NET AUDITED PROFIT',
      highlightAmount: isReports
        ? formatPaiseToRupees(portfolioTotals.totalDisbursedPaise, false)
        : formatPaiseToRupees(activePnl.netProfitPaise, false),
      printerType: 'PDF',
      rows: isReports
        ? [
            { label: 'Active Borrowers', value: String(customers.length), bold: true },
            { label: 'Disbursed Portfolio', value: formatPaiseToRupees(portfolioTotals.totalDisbursedPaise, false) },
            { label: 'Outstanding Balance', value: formatPaiseToRupees(portfolioTotals.totalOutstandingPaise, false) },
            { label: 'Total Collected', value: formatPaiseToRupees(portfolioTotals.totalCollectedPaise, false) },
            { label: 'Recovery Efficiency', value: portfolioTotals.efficiency, bold: true },
          ]
        : [
            { label: 'Period Scope', value: pnlPeriod === 'MONTHLY' ? pnlMetrics.currentMonthLabel : 'OVERALL INCEPTION', bold: true },
            { label: 'Interest + Fees', value: formatPaiseToRupees(activePnl.totalRevPaise, false) },
            { label: 'Operating Expenses', value: formatPaiseToRupees(activePnl.totalExpPaise, false) },
            { label: 'Net Margin', value: `${activePnl.marginPct}%`, bold: true },
            { label: 'Authorized By', value: user?.fullName || 'Super Admin' },
          ],
      footerNote: 'AUDITED & PRINTED',
    });
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <Header
        title={t('audit.title')}
        subtitle={t('audit.subtitle')}
        onBack={() => router.back()}
      />

      {/* Apple Inset Segmented Control */}
      <View style={[styles.segmentedWrapper, { backgroundColor: colors.surface, borderBottomColor: colors.separator }]}>
        <View style={[styles.segmentedControl, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#E5E5EA' }]}>
          <TouchableOpacity
            style={[
              styles.segmentItem,
              viewTab === 'REPORTS' && [
                styles.segmentItemActive,
                { backgroundColor: isDark ? '#2C2C2E' : '#FFFFFF' },
              ],
            ]}
            onPress={() => setViewTab('REPORTS')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="pie-chart"
              size={15}
              color={viewTab === 'REPORTS' ? colors.primary : colors.textSecondary}
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.segmentText,
                {
                  color: viewTab === 'REPORTS' ? colors.charcoal : colors.textSecondary,
                  fontWeight: viewTab === 'REPORTS' ? '600' : '500',
                },
              ]}
            >
              {t('audit.loanBreakdown')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentItem,
              viewTab === 'PNL' && [
                styles.segmentItemActive,
                { backgroundColor: isDark ? '#2C2C2E' : '#FFFFFF' },
              ],
            ]}
            onPress={() => setViewTab('PNL')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="stats-chart"
              size={15}
              color={viewTab === 'PNL' ? colors.primary : colors.textSecondary}
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.segmentText,
                {
                  color: viewTab === 'PNL' ? colors.charcoal : colors.textSecondary,
                  fontWeight: viewTab === 'PNL' ? '600' : '500',
                },
              ]}
            >
              {t('audit.profitLoss')}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: 120 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* VIEW 1: ALL LOAN TYPES REPORT */}
        {viewTab === 'REPORTS' && (
          <View>
            {/* Grand Portfolio Hero Card - Graphite Metal Card */}
            <Card variant="hero" style={styles.heroCard}>
              <View style={styles.heroHeaderRow}>
                <View style={styles.cardChipContainer}>
                  <View style={styles.goldChip} />
                  <Text style={styles.maskedCardNumber}>•••• 4921</Text>
                </View>
                <View style={[styles.livePill, { backgroundColor: 'rgba(21, 128, 61, 0.20)' }]}>
                  <View style={[styles.liveDot, { backgroundColor: '#4ADE80' }]} />
                  <Text style={[styles.livePillText, { color: '#4ADE80' }]}>{t('audit.verifiedLedger')}</Text>
                </View>
              </View>

              <Text style={[styles.heroSub, { color: '#A1A1A6', marginTop: spacing[3] }]}>{t('audit.totalPortfolio')}</Text>
              <Text style={[styles.heroVal, { color: '#FFFFFF' }]}>
                {formatPaiseToRupees(portfolioTotals.totalDisbursedPaise, false)}
              </Text>

              <View style={[styles.heroStatsRow, { borderTopColor: 'rgba(255, 255, 255, 0.12)' }]}>
                <View style={styles.heroStatItem}>
                  <Text style={[styles.miniLabel, { color: '#A1A1A6' }]}>{t('audit.disbursed')}</Text>
                  <Text style={[styles.miniVal, { color: '#FFFFFF' }]}>
                    {formatPaiseToRupees(portfolioTotals.totalDisbursedPaise, false)}
                  </Text>
                </View>
                <View style={styles.heroStatItem}>
                  <Text style={[styles.miniLabel, { color: '#A1A1A6' }]}>{t('audit.outstanding')}</Text>
                  <Text style={[styles.miniVal, { color: '#FBBF24' }]}>
                    {formatPaiseToRupees(portfolioTotals.totalOutstandingPaise, false)}
                  </Text>
                </View>
                <View style={styles.heroStatItem}>
                  <Text style={[styles.miniLabel, { color: '#A1A1A6' }]}>{t('audit.collected')}</Text>
                  <Text style={[styles.miniVal, { color: '#4ADE80' }]}>
                    {formatPaiseToRupees(portfolioTotals.totalCollectedPaise, false)}
                  </Text>
                </View>
                <View style={styles.heroStatItem}>
                  <Text style={[styles.miniLabel, { color: '#A1A1A6' }]}>{t('audit.efficiency')}</Text>
                  <Text style={[styles.miniVal, { color: '#6EA8FF' }]}>{portfolioTotals.efficiency}</Text>
                </View>
              </View>
            </Card>

            <View style={styles.sectionHeaderRow}>
              <View>
                <Text style={[styles.sectionHeading, { color: colors.charcoal }]}>
                  {t('audit.loanCategories')}
                </Text>
                <Text style={[styles.sectionSubheading, { color: colors.textSecondary }]}>
                  {t('audit.activePortfoliosSub')}
                </Text>
              </View>
              <Button
                title={t('audit.exportPdf')}
                size="sm"
                variant="outline"
                icon={<Ionicons name="document-text-outline" size={15} color={colors.primary} />}
                onPress={handleExportPdf}
              />
            </View>

            {/* List of All 9 Loan Categories - Monochrome Soft Tile Layout */}
            {loanTypesData.map((item, idx) => (
              <Card key={item.type} style={styles.categoryCard}>
                <View style={styles.catHeaderRow}>
                  <View
                    style={[
                      styles.merchantIconBox,
                      { backgroundColor: colors.neutralSoft },
                    ]}
                  >
                    <Ionicons name={item.icon as any} size={20} color={colors.textSecondary} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.catTitle, { color: colors.charcoal }]} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={[styles.catSub, { color: colors.textSecondary }]} numberOfLines={1}>
                      {item.activeCount} {t('audit.activeLoans')} • {item.overdueCount} {t('audit.overdue')}
                    </Text>
                  </View>
                  <Badge label={`${item.efficiency}`} variant="success" />
                </View>

                <View style={[styles.catMetricsRow, { borderTopColor: colors.separator }]}>
                  <View style={styles.catMetricCol}>
                    <Text style={[styles.metricLbl, { color: colors.textSecondary }]}>{t('audit.disbursed')}</Text>
                    <Text style={[styles.metricAmt, { color: colors.charcoal }]}>
                      {formatPaiseToRupees(item.disbursedPaise)}
                    </Text>
                  </View>
                  <View style={styles.catMetricCol}>
                    <Text style={[styles.metricLbl, { color: colors.textSecondary }]}>{t('audit.outstanding')}</Text>
                    <Text style={[styles.metricAmt, { color: colors.warning }]}>
                      {formatPaiseToRupees(item.outstandingPaise)}
                    </Text>
                  </View>
                  <View style={styles.catMetricCol}>
                    <Text style={[styles.metricLbl, { color: colors.textSecondary }]}>{t('audit.collected')}</Text>
                    <Text style={[styles.metricAmt, { color: colors.success }]}>
                      {formatPaiseToRupees(item.collectedPaise)}
                    </Text>
                  </View>
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* VIEW 2: PROFIT & LOSS STATEMENT (Guarded for Super Admin Only) */}
        {viewTab === 'PNL' && !isSuperAdmin && (
          <Card style={[styles.lockCard, { backgroundColor: colors.surface }]}>
            <View style={[styles.lockIconCircle, { backgroundColor: colors.warningSoft }]}>
              <Ionicons name="lock-closed" size={32} color={colors.warning} />
            </View>
            <Text style={[styles.lockTitle, { color: colors.charcoal }]}>
              {t('audit.restrictedTitle')}
            </Text>
            <Text style={[styles.lockDesc, { color: colors.textSecondary }]}>
              {t('audit.restrictedDesc')}
            </Text>
            <Badge label={t('audit.superAdminRequired')} variant="warning" style={{ marginTop: spacing[3] }} />
          </Card>
        )}

        {viewTab === 'PNL' && isSuperAdmin && (
          <View>
            {/* Period Switcher (Monthly vs Overall) */}
            <View style={[styles.periodSwitcher, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#E5E5EA' }]}>
              <TouchableOpacity
                style={[
                  styles.periodBtn,
                  pnlPeriod === 'MONTHLY' && [
                    styles.periodBtnActive,
                    { backgroundColor: isDark ? '#2C2C2E' : '#FFFFFF' },
                  ],
                ]}
                onPress={() => setPnlPeriod('MONTHLY')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.periodBtnText,
                    {
                      color: pnlPeriod === 'MONTHLY' ? colors.charcoal : colors.textSecondary,
                      fontWeight: pnlPeriod === 'MONTHLY' ? '600' : '500',
                    },
                  ]}
                >
                  {t('audit.monthlyPnl')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.periodBtn,
                  pnlPeriod === 'OVERALL' && [
                    styles.periodBtnActive,
                    { backgroundColor: isDark ? '#2C2C2E' : '#FFFFFF' },
                  ],
                ]}
                onPress={() => setPnlPeriod('OVERALL')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.periodBtnText,
                    {
                      color: pnlPeriod === 'OVERALL' ? colors.charcoal : colors.textSecondary,
                      fontWeight: pnlPeriod === 'OVERALL' ? '600' : '500',
                    },
                  ]}
                >
                  {t('audit.cumulativeInception')}
                </Text>
              </TouchableOpacity>
            </View>

            {/* MONTHLY P&L VIEW */}
            {pnlPeriod === 'MONTHLY' ? (
              <View>
                <Card variant="gold" style={styles.pnlHeroCard}>
                  <View style={styles.heroHeaderRow}>
                    <Text style={[styles.pnlHeroLabel, { color: colors.textSecondary }]}>
                      {t('audit.netAuditedProfit')} ({pnlMetrics.currentMonthLabel})
                    </Text>
                    <Badge
                      label={`${pnlMetrics.monthly.marginPct}% ${t('audit.marginSuffix')}`}
                      variant={pnlMetrics.monthly.netProfitPaise >= 0 ? 'success' : 'danger'}
                    />
                  </View>
                  <Text style={[styles.pnlHeroAmount, { color: colors.charcoal }]}>
                    {formatPaiseToRupees(pnlMetrics.monthly.netProfitPaise, false)}
                  </Text>
                  <Text
                    style={[
                      styles.pnlHeroStatus,
                      {
                        color:
                          pnlMetrics.monthly.netProfitPaise > 0
                            ? colors.success
                            : pnlMetrics.monthly.netProfitPaise === 0
                            ? colors.textSecondary
                            : colors.error,
                      },
                    ]}
                  >
                    {pnlMetrics.monthly.netProfitPaise > 0
                      ? t('audit.highlyProfitable')
                      : pnlMetrics.monthly.netProfitPaise === 0
                      ? 'Break-Even / No Receipts Logged Yet'
                      : 'Net Operating Deficit'}
                  </Text>
                </Card>

                {/* Revenue Breakdown - Inset Grouped */}
                <Text style={[styles.sectionHeading, { color: colors.charcoal, marginTop: spacing[4], marginBottom: spacing[2] }]}>
                  {t('audit.revenueInflows')}
                </Text>
                <Card style={styles.insetCard}>
                  <View style={[styles.pnlItemRow, { borderBottomColor: colors.separator }]}>
                    <View style={styles.pnlItemLeft}>
                      <View style={[styles.bulletDot, { backgroundColor: colors.success }]} />
                      <Text style={[styles.pnlItemLabel, { color: colors.charcoal }]}>{t('audit.interestAccrued')}</Text>
                    </View>
                    <Text style={[styles.pnlItemVal, { color: colors.success }]}>
                      + {formatPaiseToRupees(pnlMetrics.monthly.interestPaise, false)}
                    </Text>
                  </View>
                  <View style={[styles.pnlItemRow, { borderBottomColor: colors.separator }]}>
                    <View style={styles.pnlItemLeft}>
                      <View style={[styles.bulletDot, { backgroundColor: colors.success }]} />
                      <Text style={[styles.pnlItemLabel, { color: colors.charcoal }]}>{t('audit.latePenalties')}</Text>
                    </View>
                    <Text style={[styles.pnlItemVal, { color: colors.success }]}>
                      + {formatPaiseToRupees(pnlMetrics.monthly.penaltyPaise, false)}
                    </Text>
                  </View>
                  <View style={[styles.pnlItemRow, { borderBottomColor: colors.separator }]}>
                    <View style={styles.pnlItemLeft}>
                      <View style={[styles.bulletDot, { backgroundColor: colors.success }]} />
                      <Text style={[styles.pnlItemLabel, { color: colors.charcoal }]}>{t('audit.docFee')}</Text>
                    </View>
                    <Text style={[styles.pnlItemVal, { color: colors.success }]}>
                      + {formatPaiseToRupees(pnlMetrics.monthly.docFeePaise, false)}
                    </Text>
                  </View>
                  <View style={[styles.pnlItemRow, { borderBottomWidth: 0, paddingTop: spacing[3] }]}>
                    <Text style={[styles.pnlTotalLabel, { color: colors.charcoal }]}>{t('audit.totalMonthlyRev')}</Text>
                    <Text style={[styles.pnlTotalVal, { color: colors.success }]}>
                      {formatPaiseToRupees(pnlMetrics.monthly.totalRevPaise, false)}
                    </Text>
                  </View>
                </Card>

                {/* Operational Expenses */}
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing[4], marginBottom: spacing[2] }}>
                  <Text style={[styles.sectionHeading, { color: colors.charcoal }]}>
                    {t('audit.operatingExp')}
                  </Text>
                  <TouchableOpacity
                    onPress={() => router.push('/expenses')}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 12, backgroundColor: colors.primarySoft }}
                  >
                    <Ionicons name="add-circle-outline" size={14} color={colors.primary} />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
                      Manage Expenses
                    </Text>
                  </TouchableOpacity>
                </View>
                <Card style={styles.insetCard}>
                  {pnlMetrics.monthly.expRows.map((expRow) => (
                    <View key={expRow.label} style={[styles.pnlItemRow, { borderBottomColor: colors.separator }]}>
                      <View style={styles.pnlItemLeft}>
                        <View style={[styles.bulletDot, { backgroundColor: colors.textSecondary }]} />
                        <Text style={[styles.pnlItemLabel, { color: colors.charcoal }]}>{expRow.label}</Text>
                      </View>
                      <Text style={[styles.pnlItemVal, { color: colors.charcoal }]}>
                        − {formatPaiseToRupees(expRow.amountPaise, false)}
                      </Text>
                    </View>
                  ))}
                  <View style={[styles.pnlItemRow, { borderBottomWidth: 0, paddingTop: spacing[3] }]}>
                    <Text style={[styles.pnlTotalLabel, { color: colors.charcoal }]}>{t('audit.totalOpExp')}</Text>
                    <Text style={[styles.pnlTotalVal, { color: colors.charcoal }]}>
                      {formatPaiseToRupees(pnlMetrics.monthly.totalExpPaise, false)}
                    </Text>
                  </View>
                </Card>

                {/* 4-Month Historical Trend */}
                <Text style={[styles.sectionHeading, { color: colors.charcoal, marginTop: spacing[4], marginBottom: spacing[2] }]}>
                  {t('audit.historicalPerf')}
                </Text>
                <Card style={styles.insetCard}>
                  {pnlMetrics.trendRows.map((row, idx, arr) => (
                    <View
                      key={row.m}
                      style={[
                        styles.trendRow,
                        idx < arr.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.separator },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.trendMonth, { color: colors.charcoal }]}>{row.m}</Text>
                        <Text style={[styles.trendSub, { color: colors.textSecondary }]}>
                          Rev: {row.rev} • Exp: {row.exp}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={[styles.trendProfit, { color: colors.success }]}>{row.profit}</Text>
                        <Text style={[styles.trendMargin, { color: colors.primary }]}>{row.margin} margin</Text>
                      </View>
                    </View>
                  ))}
                </Card>
              </View>
            ) : (
              /* OVERALL INCEPTION P&L VIEW */
              <View>
                <Card variant="hero" style={styles.heroCard}>
                  <View style={styles.heroHeaderRow}>
                    <Text style={[styles.heroSub, { color: colors.textSecondary }]}>{t('audit.cumulativeProfit')}</Text>
                    <Badge
                      label={`${pnlMetrics.overall.marginPct}% ${t('audit.netMargin')}`}
                      variant={pnlMetrics.overall.netProfitPaise >= 0 ? 'success' : 'danger'}
                    />
                  </View>
                  <Text style={[styles.heroVal, { color: colors.charcoal }]}>
                    {formatPaiseToRupees(pnlMetrics.overall.netProfitPaise, false)}
                  </Text>

                  <View style={[styles.heroStatsRow, { borderTopColor: colors.separator }]}>
                    <View style={styles.heroStatItem}>
                      <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>{t('audit.totalRevenue')}</Text>
                      <Text style={[styles.miniVal, { color: colors.success }]}>
                        {formatCompactRupees(pnlMetrics.overall.totalRevPaise)}
                      </Text>
                    </View>
                    <View style={styles.heroStatItem}>
                      <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>{t('audit.totalExpenses')}</Text>
                      <Text style={[styles.miniVal, { color: colors.error }]}>
                        {formatCompactRupees(pnlMetrics.overall.totalExpPaise)}
                      </Text>
                    </View>
                    <View style={styles.heroStatItem}>
                      <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>{t('audit.netMargin')}</Text>
                      <Text style={[styles.miniVal, { color: colors.primary }]}>
                        {pnlMetrics.overall.marginPct}%
                      </Text>
                    </View>
                  </View>
                </Card>

                <Text style={[styles.sectionHeading, { color: colors.charcoal, marginTop: spacing[4], marginBottom: spacing[2] }]}>
                  {t('audit.catContribution')}
                </Text>
                <Card style={styles.insetCard}>
                  {loanTypesData.slice(0, 7).map((item, idx, arr) => (
                    <View
                      key={item.type}
                      style={[
                        styles.trendRow,
                        idx < arr.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.separator },
                      ]}
                    >
                      <Text style={[styles.trendMonth, { color: colors.charcoal }]}>{item.title}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
                        <Text style={[styles.trendProfit, { color: colors.success }]}>
                          {formatPaiseToRupees(item.collectedPaise, false)}
                        </Text>
                        <Badge label={item.efficiency} variant="primary" />
                      </View>
                    </View>
                  ))}
                </Card>
              </View>
            )}

            <Button
              title={t('audit.printPnlPdf')}
              variant="primary"
              icon={<Ionicons name="print" size={17} color={colors.onPrimary} />}
              onPress={handleExportPdf}
              style={{ marginTop: spacing[4] }}
            />
          </View>
        )}
      </ScrollView>

      <ThermalPrintModal
        visible={!!printJob}
        job={printJob}
        onClose={() => setPrintJob(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  segmentedWrapper: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  segmentedControl: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  segmentItemActive: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  segmentText: {
    fontSize: 13,
    letterSpacing: -0.2,
  },
  container: {
    padding: spacing[4],
  },
  heroCard: {
    padding: spacing[5],
    borderRadius: radii['2xl'],
    marginBottom: spacing[4],
  },
  heroHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardChipContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  goldChip: {
    width: 24,
    height: 17,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#C8A96A',
    backgroundColor: 'rgba(200, 169, 106, 0.20)',
  },
  maskedCardNumber: {
    fontSize: 12,
    fontWeight: '600',
    color: '#A1A1A6',
    letterSpacing: 1.5,
    fontVariant: ['tabular-nums'],
  },
  heroSub: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
    gap: 5,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  livePillText: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  heroVal: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: -0.8,
    marginVertical: spacing[2],
    fontVariant: ['tabular-nums'],
  },
  heroStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  heroStatItem: {
    flex: 1,
  },
  miniLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  miniVal: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  sectionHeading: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  sectionSubheading: {
    fontSize: 12.5,
    fontWeight: '400',
    marginTop: 1,
  },
  categoryCard: {
    marginBottom: spacing[3],
    padding: spacing[4],
    borderRadius: radii.xl,
  },
  catHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    marginBottom: spacing[3],
  },
  merchantIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catTitle: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  catSub: {
    fontSize: 12,
    fontWeight: '400',
    marginTop: 2,
  },
  catMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  catMetricCol: {
    flex: 1,
  },
  metricLbl: {
    fontSize: 11,
    fontWeight: '500',
  },
  metricAmt: {
    fontSize: 13,
    fontWeight: '700',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  lockCard: {
    alignItems: 'center',
    paddingVertical: spacing[8],
    paddingHorizontal: spacing[5],
    borderRadius: radii['2xl'],
    marginTop: spacing[4],
  },
  lockIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[2],
  },
  lockTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginTop: spacing[2],
    textAlign: 'center',
  },
  lockDesc: {
    fontSize: 13.5,
    textAlign: 'center',
    marginTop: spacing[2],
    maxWidth: 300,
    lineHeight: 19,
  },
  periodSwitcher: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    marginBottom: spacing[4],
  },
  periodBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodBtnActive: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  periodBtnText: {
    fontSize: 13,
    letterSpacing: -0.2,
  },
  pnlHeroCard: {
    padding: spacing[5],
    borderRadius: radii['2xl'],
    marginBottom: spacing[3],
  },
  pnlHeroLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  pnlHeroAmount: {
    fontSize: 34,
    fontWeight: '700',
    marginVertical: spacing[2],
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
  pnlHeroStatus: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.2,
    marginTop: 2,
  },
  insetCard: {
    borderRadius: radii.xl,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    marginBottom: spacing[3],
  },
  pnlItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pnlItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pnlItemLabel: {
    fontSize: 14,
    fontWeight: '400',
  },
  pnlItemVal: {
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  pnlTotalLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  pnlTotalVal: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  trendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  trendMonth: {
    fontSize: 14,
    fontWeight: '600',
  },
  trendSub: {
    fontSize: 12,
    fontWeight: '400',
    marginTop: 2,
  },
  trendProfit: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  trendMargin: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 1,
  },
});
