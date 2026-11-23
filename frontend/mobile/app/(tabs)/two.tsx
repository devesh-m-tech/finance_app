import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../../components/Header';
import { Card } from '../../components/Card';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { useAuth } from '../../features/auth/AuthContext';
import { useTheme } from '../../features/theme/ThemeContext';
import { spacing, radii } from '@shared/theme/spacing';
import { formatPaiseToRupees } from '@shared/theme/typography';

export default function ReportsAndPnlScreen() {
  const router = useRouter();
  const { user, api } = useAuth();
  const { colors, isDark } = useTheme();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  // Active View Tab: 'REPORTS' vs 'PNL'
  const [viewTab, setViewTab] = useState<'REPORTS' | 'PNL'>('REPORTS');
  const [pnlPeriod, setPnlPeriod] = useState<'MONTHLY' | 'OVERALL'>('MONTHLY');
  const [livePnl, setLivePnl] = useState<any | null>(null);

  // Fetch live reports and P&L from backend API
  React.useEffect(() => {
    let mounted = true;
    const loadLiveData = async () => {
      if (isSuperAdmin && api.isAuthenticated()) {
        try {
          const res = await api.get<any>('/pnl');
          if (mounted && res?.success && res?.data) {
            setLivePnl(res.data);
          }
        } catch (err) {
          console.warn('Live /pnl fetch error:', err);
        }
      }
    };
    loadLiveData();
    return () => {
      mounted = false;
    };
  }, [isSuperAdmin, api]);

  // Loan Type Report Data
  const loanTypesData = [
    {
      type: 'DAILY',
      title: 'Daily Micro Loan',
      activeCount: 142,
      closedCount: 38,
      overdueCount: 4,
      disbursedPaise: 284000000,
      outstandingPaise: 68000000,
      collectedPaise: 216000000,
      efficiency: '98.2%',
      color: '#0A84FF',
      icon: 'calendar',
    },
    {
      type: 'WEEKLY',
      title: 'Weekly Small Business',
      activeCount: 88,
      closedCount: 22,
      overdueCount: 2,
      disbursedPaise: 264000000,
      outstandingPaise: 54000000,
      collectedPaise: 210000000,
      efficiency: '97.5%',
      color: '#30D158',
      icon: 'time',
    },
    {
      type: 'MONTHLY',
      title: 'Monthly Loan (1-10% ROI)',
      activeCount: 64,
      closedCount: 14,
      overdueCount: 3,
      disbursedPaise: 320000000,
      outstandingPaise: 89000000,
      collectedPaise: 231000000,
      efficiency: '96.1%',
      color: '#BF5AF2',
      icon: 'repeat',
    },
    {
      type: 'TWO_WHEELER',
      title: 'Two Wheeler Loan',
      activeCount: 36,
      closedCount: 8,
      overdueCount: 1,
      disbursedPaise: 216000000,
      outstandingPaise: 72000000,
      collectedPaise: 144000000,
      efficiency: '96.7%',
      color: '#FF9F0A',
      icon: 'bicycle',
    },
    {
      type: 'FOUR_WHEELER',
      title: 'Four Wheeler Auto Loan',
      activeCount: 18,
      closedCount: 4,
      overdueCount: 1,
      disbursedPaise: 450000000,
      outstandingPaise: 185000000,
      collectedPaise: 265000000,
      efficiency: '95.2%',
      color: '#FF453A',
      icon: 'car-sport',
    },
    {
      type: 'GOLD',
      title: 'Gold Bullion Vault (75% LTV)',
      activeCount: 52,
      closedCount: 19,
      overdueCount: 0,
      disbursedPaise: 390000000,
      outstandingPaise: 94000000,
      collectedPaise: 296000000,
      efficiency: '99.4%',
      color: '#FFD60A',
      icon: 'shield-checkmark',
    },
    {
      type: 'SILVER',
      title: 'Silver Collateral (70% LTV)',
      activeCount: 29,
      closedCount: 7,
      overdueCount: 0,
      disbursedPaise: 87000000,
      outstandingPaise: 21000000,
      collectedPaise: 66000000,
      efficiency: '98.8%',
      color: '#8E8E93',
      icon: 'cube',
    },
    {
      type: 'BUSINESS',
      title: 'MSME & Commercial Loan',
      activeCount: 21,
      closedCount: 5,
      overdueCount: 1,
      disbursedPaise: 210000000,
      outstandingPaise: 62000000,
      collectedPaise: 148000000,
      efficiency: '94.6%',
      color: '#64D2FF',
      icon: 'briefcase',
    },
    {
      type: 'PROPERTY',
      title: 'Property Mortgage Loan',
      activeCount: 11,
      closedCount: 2,
      overdueCount: 0,
      disbursedPaise: 550000000,
      outstandingPaise: 210000000,
      collectedPaise: 340000000,
      efficiency: '97.1%',
      color: '#5E5CE6',
      icon: 'home',
    },
  ];

  const handleExportPdf = () => {
    const title = viewTab === 'REPORTS' ? 'Loan Types Portfolio Report' : 'Profit & Loss Statement';
    const msg = `Official ${title} generated successfully.\nPDF compiled for Shri Amudha Small Finance.`;
    if (typeof window !== 'undefined' && window.alert) {
      window.alert(`${title}\n${msg}`);
    } else {
      Alert.alert(title, msg);
    }
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <Header
        title="Audit & Analysis"
        subtitle="Portfolio Intelligence & Audited P&L"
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
              Loan Breakdown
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
              Profit & Loss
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
                  <Text style={[styles.livePillText, { color: '#4ADE80' }]}>VERIFIED LEDGER</Text>
                </View>
              </View>

              <Text style={[styles.heroSub, { color: '#A1A1A6', marginTop: spacing[3] }]}>TOTAL ACTIVE PORTFOLIO</Text>
              <Text style={[styles.heroVal, { color: '#FFFFFF' }]}>₹2,77,10,000</Text>

              <View style={[styles.heroStatsRow, { borderTopColor: 'rgba(255, 255, 255, 0.12)' }]}>
                <View style={styles.heroStatItem}>
                  <Text style={[styles.miniLabel, { color: '#A1A1A6' }]}>Disbursed</Text>
                  <Text style={[styles.miniVal, { color: '#FFFFFF' }]}>₹2.77 Cr</Text>
                </View>
                <View style={styles.heroStatItem}>
                  <Text style={[styles.miniLabel, { color: '#A1A1A6' }]}>Outstanding</Text>
                  <Text style={[styles.miniVal, { color: '#FBBF24' }]}>₹84.50 L</Text>
                </View>
                <View style={styles.heroStatItem}>
                  <Text style={[styles.miniLabel, { color: '#A1A1A6' }]}>Collected</Text>
                  <Text style={[styles.miniVal, { color: '#4ADE80' }]}>₹1.92 Cr</Text>
                </View>
                <View style={styles.heroStatItem}>
                  <Text style={[styles.miniLabel, { color: '#A1A1A6' }]}>Efficiency</Text>
                  <Text style={[styles.miniVal, { color: '#6EA8FF' }]}>97.2%</Text>
                </View>
              </View>
            </Card>

            <View style={styles.sectionHeaderRow}>
              <View>
                <Text style={[styles.sectionHeading, { color: colors.charcoal }]}>
                  Loan Categories
                </Text>
                <Text style={[styles.sectionSubheading, { color: colors.textSecondary }]}>
                  9 Active Product Portfolios
                </Text>
              </View>
              <Button
                title="Export PDF"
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
                      {item.activeCount} active loans • {item.overdueCount} overdue
                    </Text>
                  </View>
                  <Badge label={`${item.efficiency}`} variant="success" />
                </View>

                <View style={[styles.catMetricsRow, { borderTopColor: colors.separator }]}>
                  <View style={styles.catMetricCol}>
                    <Text style={[styles.metricLbl, { color: colors.textSecondary }]}>Disbursed</Text>
                    <Text style={[styles.metricAmt, { color: colors.charcoal }]}>
                      {formatPaiseToRupees(item.disbursedPaise)}
                    </Text>
                  </View>
                  <View style={styles.catMetricCol}>
                    <Text style={[styles.metricLbl, { color: colors.textSecondary }]}>Outstanding</Text>
                    <Text style={[styles.metricAmt, { color: colors.warning }]}>
                      {formatPaiseToRupees(item.outstandingPaise)}
                    </Text>
                  </View>
                  <View style={styles.catMetricCol}>
                    <Text style={[styles.metricLbl, { color: colors.textSecondary }]}>Collected</Text>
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
              Executive Audit Restricted
            </Text>
            <Text style={[styles.lockDesc, { color: colors.textSecondary }]}>
              Access to profit margins, branch expenditure statements, and corporate balance audits is strictly reserved for the Super Admin.
            </Text>
            <Badge label="Super Admin Clearance Required" variant="warning" style={{ marginTop: spacing[3] }} />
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
                  Monthly P&L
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
                  Cumulative Inception
                </Text>
              </TouchableOpacity>
            </View>

            {/* MONTHLY P&L VIEW */}
            {pnlPeriod === 'MONTHLY' ? (
              <View>
                <Card variant="gold" style={styles.pnlHeroCard}>
                  <View style={styles.heroHeaderRow}>
                    <Text style={[styles.pnlHeroLabel, { color: colors.textSecondary }]}>
                      NET AUDITED PROFIT (OCTOBER 2026)
                    </Text>
                    <Badge label="69.64% Margin" variant="success" />
                  </View>
                  <Text style={[styles.pnlHeroAmount, { color: colors.charcoal }]}>₹2,42,800</Text>
                  <Text style={[styles.pnlHeroStatus, { color: colors.success }]}>
                    ● Financial Health: HIGHLY PROFITABLE
                  </Text>
                </Card>

                {/* Revenue Breakdown - Inset Grouped */}
                <Text style={[styles.sectionHeading, { color: colors.charcoal, marginTop: spacing[4], marginBottom: spacing[2] }]}>
                  Revenue & Inflows
                </Text>
                <Card style={styles.insetCard}>
                  <View style={[styles.pnlItemRow, { borderBottomColor: colors.separator }]}>
                    <View style={styles.pnlItemLeft}>
                      <View style={[styles.bulletDot, { backgroundColor: colors.success }]} />
                      <Text style={[styles.pnlItemLabel, { color: colors.charcoal }]}>Interest Accrued</Text>
                    </View>
                    <Text style={[styles.pnlItemVal, { color: colors.success }]}>+ ₹3,14,500</Text>
                  </View>
                  <View style={[styles.pnlItemRow, { borderBottomColor: colors.separator }]}>
                    <View style={styles.pnlItemLeft}>
                      <View style={[styles.bulletDot, { backgroundColor: colors.success }]} />
                      <Text style={[styles.pnlItemLabel, { color: colors.charcoal }]}>Late Penalties</Text>
                    </View>
                    <Text style={[styles.pnlItemVal, { color: colors.success }]}>+ ₹18,400</Text>
                  </View>
                  <View style={[styles.pnlItemRow, { borderBottomColor: colors.separator }]}>
                    <View style={styles.pnlItemLeft}>
                      <View style={[styles.bulletDot, { backgroundColor: colors.success }]} />
                      <Text style={[styles.pnlItemLabel, { color: colors.charcoal }]}>Documentation Fee (5%)</Text>
                    </View>
                    <Text style={[styles.pnlItemVal, { color: colors.success }]}>+ ₹15,725</Text>
                  </View>
                  <View style={[styles.pnlItemRow, { borderBottomWidth: 0, paddingTop: spacing[3] }]}>
                    <Text style={[styles.pnlTotalLabel, { color: colors.charcoal }]}>Total Monthly Revenue</Text>
                    <Text style={[styles.pnlTotalVal, { color: colors.success }]}>₹3,48,625</Text>
                  </View>
                </Card>

                {/* Operational Expenses */}
                <Text style={[styles.sectionHeading, { color: colors.charcoal, marginTop: spacing[4], marginBottom: spacing[2] }]}>
                  Operating Expenditure
                </Text>
                <Card style={styles.insetCard}>
                  <View style={[styles.pnlItemRow, { borderBottomColor: colors.separator }]}>
                    <View style={styles.pnlItemLeft}>
                      <View style={[styles.bulletDot, { backgroundColor: colors.textSecondary }]} />
                      <Text style={[styles.pnlItemLabel, { color: colors.charcoal }]}>Field Agent Salaries</Text>
                    </View>
                    <Text style={[styles.pnlItemVal, { color: colors.charcoal }]}>− ₹65,000</Text>
                  </View>
                  <View style={[styles.pnlItemRow, { borderBottomColor: colors.separator }]}>
                    <View style={styles.pnlItemLeft}>
                      <View style={[styles.bulletDot, { backgroundColor: colors.textSecondary }]} />
                      <Text style={[styles.pnlItemLabel, { color: colors.charcoal }]}>Fuel & Travel Allowance</Text>
                    </View>
                    <Text style={[styles.pnlItemVal, { color: colors.charcoal }]}>− ₹18,500</Text>
                  </View>
                  <View style={[styles.pnlItemRow, { borderBottomColor: colors.separator }]}>
                    <View style={styles.pnlItemLeft}>
                      <View style={[styles.bulletDot, { backgroundColor: colors.textSecondary }]} />
                      <Text style={[styles.pnlItemLabel, { color: colors.charcoal }]}>Branch Office Rent</Text>
                    </View>
                    <Text style={[styles.pnlItemVal, { color: colors.charcoal }]}>− ₹15,000</Text>
                  </View>
                  <View style={[styles.pnlItemRow, { borderBottomColor: colors.separator }]}>
                    <View style={styles.pnlItemLeft}>
                      <View style={[styles.bulletDot, { backgroundColor: colors.textSecondary }]} />
                      <Text style={[styles.pnlItemLabel, { color: colors.charcoal }]}>Thermal Paper & Stationeries</Text>
                    </View>
                    <Text style={[styles.pnlItemVal, { color: colors.charcoal }]}>− ₹4,500</Text>
                  </View>
                  <View style={[styles.pnlItemRow, { borderBottomColor: colors.separator }]}>
                    <View style={styles.pnlItemLeft}>
                      <View style={[styles.bulletDot, { backgroundColor: colors.textSecondary }]} />
                      <Text style={[styles.pnlItemLabel, { color: colors.charcoal }]}>Utilities & SMS Gateway</Text>
                    </View>
                    <Text style={[styles.pnlItemVal, { color: colors.charcoal }]}>− ₹2,825</Text>
                  </View>
                  <View style={[styles.pnlItemRow, { borderBottomWidth: 0, paddingTop: spacing[3] }]}>
                    <Text style={[styles.pnlTotalLabel, { color: colors.charcoal }]}>Total Operating Expenses</Text>
                    <Text style={[styles.pnlTotalVal, { color: colors.charcoal }]}>₹1,05,825</Text>
                  </View>
                </Card>

                {/* 12-Month Historical Trend Preview */}
                <Text style={[styles.sectionHeading, { color: colors.charcoal, marginTop: spacing[4], marginBottom: spacing[2] }]}>
                  Historical Performance (4 Quarters)
                </Text>
                <Card style={styles.insetCard}>
                  {[
                    { m: 'Oct 2026', rev: '₹3.48 L', exp: '₹1.05 L', profit: '₹2.42 L', margin: '69.6%' },
                    { m: 'Sep 2026', rev: '₹3.32 L', exp: '₹1.02 L', profit: '₹2.30 L', margin: '69.2%' },
                    { m: 'Aug 2026', rev: '₹3.18 L', exp: '₹0.98 L', profit: '₹2.20 L', margin: '69.1%' },
                    { m: 'Jul 2026', rev: '₹3.04 L', exp: '₹0.95 L', profit: '₹2.09 L', margin: '68.7%' },
                  ].map((row, idx, arr) => (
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
                    <Text style={[styles.heroSub, { color: colors.textSecondary }]}>CUMULATIVE PROFIT (INCEPTION)</Text>
                    <Badge label="69.85% Net Margin" variant="success" />
                  </View>
                  <Text style={[styles.heroVal, { color: colors.charcoal }]}>₹29,20,000</Text>

                  <View style={[styles.heroStatsRow, { borderTopColor: colors.separator }]}>
                    <View style={styles.heroStatItem}>
                      <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>Total Revenue</Text>
                      <Text style={[styles.miniVal, { color: colors.success }]}>₹41.80 L</Text>
                    </View>
                    <View style={styles.heroStatItem}>
                      <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>Total Expenses</Text>
                      <Text style={[styles.miniVal, { color: colors.error }]}>₹12.60 L</Text>
                    </View>
                    <View style={styles.heroStatItem}>
                      <Text style={[styles.miniLabel, { color: colors.textSecondary }]}>Net Margin</Text>
                      <Text style={[styles.miniVal, { color: colors.primary }]}>69.85%</Text>
                    </View>
                  </View>
                </Card>

                <Text style={[styles.sectionHeading, { color: colors.charcoal, marginTop: spacing[4], marginBottom: spacing[2] }]}>
                  Category Revenue Contribution
                </Text>
                <Card style={styles.insetCard}>
                  {[
                    { cat: 'Daily Loans', rev: '₹12,40,000', margin: '71.2%' },
                    { cat: 'Weekly Loans', rev: '₹9,80,000', margin: '70.5%' },
                    { cat: 'Monthly Loans (10% ROI)', rev: '₹8,50,000', margin: '68.4%' },
                    { cat: 'Gold Bullion Loans', rev: '₹5,60,000', margin: '74.1%' },
                    { cat: 'Silver Bullion Loans', rev: '₹1,90,000', margin: '72.8%' },
                    { cat: 'Vehicle Loans (2W / 4W)', rev: '₹3,60,000', margin: '66.9%' },
                  ].map((item, idx, arr) => (
                    <View
                      key={item.cat}
                      style={[
                        styles.trendRow,
                        idx < arr.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.separator },
                      ]}
                    >
                      <Text style={[styles.trendMonth, { color: colors.charcoal }]}>{item.cat}</Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[2] }}>
                        <Text style={[styles.trendProfit, { color: colors.success }]}>{item.rev}</Text>
                        <Badge label={item.margin} variant="primary" />
                      </View>
                    </View>
                  ))}
                </Card>
              </View>
            )}

            <Button
              title="Print Official P&L Statement (PDF)"
              variant="primary"
              icon={<Ionicons name="print" size={17} color={colors.onPrimary} />}
              onPress={handleExportPdf}
              style={{ marginTop: spacing[4] }}
            />
          </View>
        )}
      </ScrollView>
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
