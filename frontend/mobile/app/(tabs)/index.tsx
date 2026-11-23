import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  StatusBar as RNStatusBar,
  Image,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth, getGreetingName } from '../../features/auth/AuthContext';
import { useTheme } from '../../features/theme/ThemeContext';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { CountUp } from '../../components/CountUp';
import { ThemeToggle } from '../../components/ThemeToggle';
import { spacing, radii } from '@shared/theme/spacing';
import { CustomerStore } from '../../features/customers/customerStore';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, isModuleBlocked, api } = useAuth();
  const { colors, isDark } = useTheme();

  const role = user?.role || 'SALESPERSON';
  const displayName = getGreetingName(user);

  // Live figures in paise
  const [collectedTodayPaise, setCollectedTodayPaise] = useState(4850000);
  const [targetPaise, setTargetPaise] = useState(6000000);
  const [portfolioTotalPaise, setPortfolioTotalPaise] = useState(1485000000);
  const [activeBorrowersCount, setActiveBorrowersCount] = useState(418);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(3);
  const [assignedRouteSheet, setAssignedRouteSheet] = useState<any[]>([]);

  // Fetch live dashboard & route sheet from backend API & reactive storage
  const loadDashboardData = useCallback(async () => {
    try {
      const stats = await CustomerStore.getLiveStats(api);
      const customers = await CustomerStore.getCustomers(api);

      setCollectedTodayPaise(stats.collectedTodayPaise);
      setPortfolioTotalPaise(stats.totalPortfolioPaise);
      setActiveBorrowersCount(stats.activeBorrowersCount);
      setPendingApprovalsCount(stats.pendingApprovalsCount);

      // Build real-time route sheet directly from customer ledger
      const sheet = customers.map((c) => ({
        customerId: c.id,
        customerName: c.name,
        customerCode: c.customerCode,
        loanType: c.loanType,
        duePaise: c.duePaise,
        status: c.duePaise === 0 ? 'PAID' : 'DUE',
      }));
      setAssignedRouteSheet(sheet);

      if (api.isAuthenticated()) {
        if (role === 'SALESPERSON') {
          const res = await api.get<any>('/dashboard/own');
          if (res?.success && res?.data) {
            if (res.data.dailyTargetPaise !== undefined) setTargetPaise(res.data.dailyTargetPaise);
          }
        } else {
          const res = await api.get<any>('/dashboard/portfolio');
          if (res?.success && res?.data) {
            if (res.data.totalPortfolioPaise !== undefined) setPortfolioTotalPaise(res.data.totalPortfolioPaise);
          }
        }
      }
    } catch (err) {
      console.warn('Dashboard live data fetch error:', err);
    }
  }, [role, api]);

  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [loadDashboardData])
  );

  const statusBarHeight = RNStatusBar.currentHeight || 0;
  const topInset = Platform.OS === 'web'
    ? 14
    : Math.max(insets.top, statusBarHeight, 38) + (Platform.OS === 'android' ? 14 : 8);

  // Apple Large Title Header with safe area cutout protection
  const renderHeader = (badgeLabel: string, subtitle: string) => (
    <View
      style={[
        styles.heroHeader,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.separator,
          paddingTop: topInset,
        },
      ]}
    >
      <View style={styles.brandRow}>
        <TouchableOpacity
          style={styles.brandTag}
          onPress={() => router.push('/profile')}
          activeOpacity={0.7}
          accessibilityRole="button"
          accessibilityLabel="Staff Profile & Settings"
        >
          <Image
            source={require('../../assets/images/app-logo.png')}
            style={styles.headerLogoThumb}
            resizeMode="contain"
          />
          <View>
            <Text style={[styles.brandTitle, { color: colors.primary }]}>SHRI AMUDHA FINANCE</Text>
            <Text style={[styles.dateText, { color: colors.textSecondary }]}>
              {subtitle}
            </Text>
          </View>
        </TouchableOpacity>
        <View style={styles.headerRight}>
          <Badge label={badgeLabel} variant="primary" />
          <TouchableOpacity
            onPress={() => router.push('/profile')}
            style={[
              styles.topProfileBtn,
              {
                backgroundColor: colors.primarySoft,
                borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Staff Profile & Settings"
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <Ionicons name="person" size={16} color={colors.primary} />
          </TouchableOpacity>
          <ThemeToggle compact />
        </View>
      </View>

      <View style={styles.greetingRow}>
        <Text style={[styles.greetingTitle, { color: colors.charcoal }]} numberOfLines={1}>
          {displayName ? `Vanakkam, ${displayName}` : 'Vanakkam!'}
        </Text>
      </View>
    </View>
  );

  // 1. SALESPERSON HERO VIEW
  if (role === 'SALESPERSON') {
    const progressPercent = Math.min(
      Math.round((collectedTodayPaise / targetPaise) * 100),
      100
    );

    return (
      <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        {renderHeader(
          'FIELD AGENT',
          `${new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} • Route Active`
        )}

        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          {/* Collection Summary Hero Card - Graphite Metal Look */}
          <Card variant="hero" style={styles.salesHeroCard}>
            <View style={styles.cardTopRow}>
              <View style={styles.cardChipContainer}>
                <View style={styles.goldChip} />
                <Text style={styles.maskedCardNumber}>•••• 4921</Text>
              </View>
              <View style={[styles.statusPill, { backgroundColor: 'rgba(21, 128, 61, 0.20)' }]}>
                <View style={[styles.liveDot, { backgroundColor: '#4ADE80' }]} />
                <Text style={[styles.liveText, { color: '#4ADE80' }]}>ROUTE LIVE</Text>
              </View>
            </View>

            <Text style={[styles.kpiLabel, { color: '#A1A1A6', marginTop: spacing[3] }]}>COLLECTED TODAY</Text>
            <CountUp endPaise={collectedTodayPaise} style={[styles.bigAmount, { color: '#FFFFFF' }]} />

            <View style={[styles.progressTrack, { backgroundColor: 'rgba(255, 255, 255, 0.12)' }]}>
              <View
                style={[
                  styles.progressBar,
                  { width: `${progressPercent}%`, backgroundColor: colors.primary },
                ]}
              />
            </View>
            <View style={styles.progressLabels}>
              <Text style={[styles.progressSub, { color: '#A1A1A6' }]}>
                Daily Target: ₹{(targetPaise / 100).toLocaleString('en-IN')}
              </Text>
              <Text style={[styles.progressPercent, { color: colors.primary }]}>
                {progressPercent}% Achieved
              </Text>
            </View>
          </Card>

          {/* Open Borderless Stat Blocks (Quiet Luxury Section 7) */}
          <View style={[styles.openStatsCard, { backgroundColor: colors.surface, borderColor: colors.separator }]}>
            <View style={styles.openStatBlock}>
              <Text style={[styles.openStatLabel, { color: colors.textSecondary }]}>INFLOW TODAY</Text>
              <Text style={[styles.openStatAmount, { color: colors.success }]}>
                + ₹{(collectedTodayPaise / 100).toLocaleString('en-IN')}.00
              </Text>
            </View>
            <View style={[styles.openStatDivider, { backgroundColor: colors.separator }]} />
            <View style={styles.openStatBlock}>
              <Text style={[styles.openStatLabel, { color: colors.textSecondary }]}>REMAINING TARGET</Text>
              <Text style={[styles.openStatAmount, { color: colors.charcoal }]}>
                − ₹{Math.max(0, (targetPaise - collectedTodayPaise) / 100).toLocaleString('en-IN')}.00
              </Text>
            </View>
          </View>

          {/* Quick Field Actions (Monochrome Soft Tiles) */}
          <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
            QUICK FIELD ACTIONS
          </Text>
          <View style={styles.quickActionsGrid}>
            <TouchableOpacity
              style={[
                styles.actionTile,
                {
                  backgroundColor: colors.primary,
                  borderColor: 'transparent',
                },
              ]}
              onPress={() => router.push('/new-customer')}
              activeOpacity={0.88}
              accessibilityRole="button"
              accessibilityLabel="Add Customer"
            >
              <View style={[styles.actionIconCircle, { backgroundColor: 'rgba(255, 255, 255, 0.2)' }]}>
                <Ionicons name="person-add" size={22} color="#FFFFFF" />
              </View>
              <Text style={[styles.actionTileTitle, { color: '#FFFFFF' }]}>
                NEW CLIENT
              </Text>
              <Text style={[styles.actionTileSubPrimary, { color: 'rgba(255, 255, 255, 0.85)' }]}>
                KYC & Biometric
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionTile,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.separator,
                },
              ]}
              onPress={() => router.push('/(tabs)/collect')}
              activeOpacity={0.88}
              accessibilityRole="button"
              accessibilityLabel="Collect Cash"
            >
              <View style={[styles.actionIconCircle, { backgroundColor: colors.neutralSoft }]}>
                <Ionicons name="wallet-outline" size={22} color={colors.textSecondary} />
              </View>
              <Text style={[styles.actionTileTitleSecondary, { color: colors.charcoal }]}>
                COLLECT CASH
              </Text>
              <Text style={[styles.actionTileSub, { color: colors.textSecondary }]}>
                Instant Receipt
              </Text>
            </TouchableOpacity>
          </View>

          {/* End-of-Day Handover Quick Action */}
          <TouchableOpacity
            onPress={() => router.push('/handover')}
            activeOpacity={0.88}
            style={[
              styles.handoverRowCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Daily Cash Handover"
          >
            <View style={styles.handoverLeft}>
              <View style={[styles.merchantIconBox, { backgroundColor: colors.warningSoft }]}>
                <Ionicons name="calculator-outline" size={20} color={colors.warning} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.handoverTitle, { color: colors.charcoal }]}>
                  Daily Cash Handover
                </Text>
                <Text style={[styles.handoverSub, { color: colors.textSecondary }]}>
                  Reconcile counted denominations with branch manager
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
          </TouchableOpacity>

          {/* Quick Loan Calculator & Products Action */}
          <TouchableOpacity
            onPress={() => router.push('/loans')}
            activeOpacity={0.88}
            style={[
              styles.handoverRowCard,
              {
                borderColor: colors.border,
                backgroundColor: colors.surface,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Loan Calculator and Products"
          >
            <View style={styles.handoverLeft}>
              <View style={[styles.merchantIconBox, { backgroundColor: colors.infoSoft }]}>
                <Ionicons name="cube-outline" size={20} color={colors.info} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.handoverTitle, { color: colors.charcoal }]}>
                  Loan Calculator & Products
                </Text>
                <Text style={[styles.handoverSub, { color: colors.textSecondary }]}>
                  Daily, Weekly, Gold (75%), Silver (70%), MSME
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
          </TouchableOpacity>

          {/* Reports & P&L Statement Quick Action */}
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/two')}
            activeOpacity={0.88}
            style={[
              styles.handoverRowCard,
              {
                borderColor: colors.border,
                backgroundColor: colors.surface,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Reports and Profit & Loss"
          >
            <View style={styles.handoverLeft}>
              <View style={[styles.merchantIconBox, { backgroundColor: colors.premiumSoft }]}>
                <Ionicons name="pie-chart-outline" size={20} color={colors.premium} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.handoverTitle, { color: colors.charcoal }]}>
                  Loan Portfolio & Reports
                </Text>
                <Text style={[styles.handoverSub, { color: colors.textSecondary }]}>
                  Portfolio recovery breakdown & performance
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textTertiary} />
          </TouchableOpacity>

          {/* Today's Assigned Collection Sheet (Apple Inset Grouped List) */}
          <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
            TODAY'S ROUTE SHEET
          </Text>
          <View
            style={[
              styles.routeSheetGroup,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            {assignedRouteSheet.length > 0 ? (
              assignedRouteSheet.map((item, idx) => (
                <React.Fragment key={item.loanId || item.customerId || idx}>
                  {idx > 0 && <View style={[styles.hairlineDivider, { backgroundColor: colors.separator }]} />}
                  <TouchableOpacity
                    style={styles.customerRow}
                    activeOpacity={0.8}
                    onPress={() =>
                      router.push({
                        pathname: '/(tabs)/collect',
                        params: { customerId: item.customerId },
                      })
                    }
                  >
                    <View style={[styles.merchantIconBox, { backgroundColor: colors.primarySoft }]}>
                      <Ionicons name="person" size={18} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1, paddingRight: spacing[2] }}>
                      <Text style={[styles.custName, { color: colors.charcoal }]} numberOfLines={1}>
                        {item.customerName}
                      </Text>
                      <Text style={[styles.custLoc, { color: colors.textSecondary }]} numberOfLines={1}>
                        {item.loanType} • Code: {item.customerCode}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.dueAmt, { color: colors.charcoal }]}>
                        ₹{(item.duePaise / 100).toLocaleString('en-IN')}
                      </Text>
                      <Badge
                        label={item.status === 'PAID' ? 'Paid' : 'Due Today'}
                        variant={item.status === 'PAID' ? 'success' : 'warning'}
                      />
                    </View>
                  </TouchableOpacity>
                </React.Fragment>
              ))
            ) : (
              <View style={{ padding: 20, alignItems: 'center' }}>
                <Ionicons name="checkmark-done-circle-outline" size={32} color={colors.primary} />
                <Text style={{ marginTop: 6, fontSize: 13, color: colors.charcoal, fontWeight: '600' }}>
                  All Field Collections Settled for Today
                </Text>
                <Text style={{ fontSize: 11.5, color: colors.textSecondary, marginTop: 2 }}>
                  Tap + New Client or Loans to onboard borrowers
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      </View>
    );
  }

  // 2. MANAGER HERO VIEW
  if (role === 'MANAGER') {
    const isPnlBlocked = isModuleBlocked('pnl');

    return (
      <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        {renderHeader(
          'BRANCH OPS',
          user?.branch?.name || 'Main Branch - Coimbatore'
        )}

        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          {/* Pending Approvals Queue Pulse */}
          <Card variant="hero" style={styles.pulseCard}>
            <View style={styles.pulseRow}>
              <View style={[styles.pulseDot, { backgroundColor: colors.warning }]} />
              <Text style={[styles.pulseTitle, { color: colors.warning }]}>
                APPROVALS QUEUE ({pendingApprovalsCount} PENDING)
              </Text>
            </View>
            <Text style={[styles.pulseSub, { color: colors.text }]}>
              {pendingApprovalsCount} borrower applications awaiting verification & KYC clearance.
            </Text>
            <View style={{ flexDirection: 'row', gap: spacing[2], marginTop: spacing[3] }}>
              <Button
                title="Review Queue →"
                size="sm"
                variant="primary"
                onPress={() => router.push('/(tabs)/customers')}
                style={{ flex: 1 }}
              />
              <Button
                title="New Loan +"
                size="sm"
                variant="secondary"
                onPress={() => router.push('/loans')}
                style={{ flex: 1 }}
              />
            </View>
          </Card>

          {/* Branch Portfolio KPI */}
          <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
            BRANCH PERFORMANCE
          </Text>
          <View style={styles.kpiGrid}>
            <Card style={styles.kpiCard}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>TODAY'S COLLECTION</Text>
              <Text style={[styles.kpiValue, { color: colors.charcoal }]}>
                ₹{(collectedTodayPaise / 100).toLocaleString('en-IN')}
              </Text>
              <Badge label="Active Field Cash" variant="neutral" />
            </Card>

            <Card style={styles.kpiCard}>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>ACTIVE BORROWERS</Text>
              <Text style={[styles.kpiValue, { color: colors.charcoal }]}>{activeBorrowersCount}</Text>
              <Badge label="100% Verified" variant="success" />
            </Card>
          </View>

          {/* Conditional P&L preview or Restricted badge */}
          {isPnlBlocked ? (
            <Card
              style={[
                styles.restrictedCard,
                { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <Ionicons name="lock-closed" size={16} color={colors.charcoal} />
                <Text style={[styles.restrictedTitle, { color: colors.charcoal }]}>
                  Financial P&L Blocked
                </Text>
              </View>
              <Text style={[styles.restrictedSub, { color: colors.textSecondary }]}>
                Branch net profit margins have been restricted for your manager account by the Super Admin.
              </Text>
            </Card>
          ) : (
            <Card>
              <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
                BRANCH NET PROFIT (THIS MONTH)
              </Text>
              <Text style={[styles.kpiValue, { color: colors.charcoal }]}>₹2,42,800</Text>
              <Badge label="P&L Permitted" variant="success" />
              <Button
                title="View Full P&L & Reports →"
                size="sm"
                variant="outline"
                onPress={() => router.push('/(tabs)/two')}
                style={{ marginTop: spacing[3] }}
              />
            </Card>
          )}
        </ScrollView>
      </View>
    );
  }

  // 3. SUPER ADMIN HERO VIEW
  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {renderHeader(
        'SUPER ADMIN',
        'Owner & Super Admin Overview'
      )}

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Executive Asset Portfolio Card - Graphite Metal Card */}
        <Card variant="hero" style={styles.salesHeroCard}>
          <View style={styles.cardTopRow}>
            <View style={styles.cardChipContainer}>
              <View style={styles.goldChip} />
              <Text style={styles.maskedCardNumber}>•••• 4921</Text>
            </View>
            <View style={[styles.statusPill, { backgroundColor: 'rgba(21, 128, 61, 0.20)' }]}>
              <View style={[styles.liveDot, { backgroundColor: '#4ADE80' }]} />
              <Text style={[styles.liveText, { color: '#4ADE80' }]}>LIVE LEDGER</Text>
            </View>
          </View>
          <Text style={[styles.kpiLabel, { color: '#A1A1A6', marginTop: spacing[3] }]}>TOTAL ACTIVE PORTFOLIO</Text>
          <CountUp endPaise={portfolioTotalPaise} style={[styles.bigAmount, { color: '#FFFFFF' }]} />
          <View style={[styles.portfolioMetaRow, { borderTopColor: 'rgba(255, 255, 255, 0.12)' }]}>
            <Text style={[styles.kpiSub, { color: '#A1A1A6' }]}>
              Across 7 Product Lines in 4 Branches
            </Text>
            <Text style={[styles.accountsCount, { color: '#FFFFFF' }]}>
              {activeBorrowersCount} Active Accounts
            </Text>
          </View>
        </Card>

        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
          SYSTEM ADMINISTRATION
        </Text>

        {/* Manager Restrictions & Security */}
        <Card style={styles.adminActionCard}>
          <View style={styles.adminCardHeaderRow}>
            <View style={[styles.merchantIconBox, { backgroundColor: colors.neutralSoft }]}>
              <Ionicons name="shield-checkmark-outline" size={20} color={colors.textSecondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.adminCardTitle, { color: colors.charcoal }]}>
                Manager Restrictions & Security
              </Text>
              <Text style={[styles.adminCardDesc, { color: colors.textSecondary }]}>
                Configure fine-grained module locks, approval ceilings, or loan-type blocks for branch managers.
              </Text>
            </View>
          </View>
          <Button
            title="Manage Branch Restrictions →"
            variant="secondary"
            onPress={() => router.push('/profile')}
            style={{ marginTop: spacing[3] }}
          />
        </Card>

        {/* Gold & Silver Collateral Vault */}
        <Card style={styles.adminActionCard}>
          <View style={styles.adminCardHeaderRow}>
            <View style={[styles.merchantIconBox, { backgroundColor: colors.neutralSoft }]}>
              <Ionicons name="cube-outline" size={20} color={colors.textSecondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.adminCardTitle, { color: colors.charcoal }]}>
                Gold & Silver Collateral Vault
              </Text>
              <Text style={[styles.adminCardDesc, { color: colors.textSecondary }]}>
                Current gold reserve: 1,840.50 grams • Market Valuation: ₹1,24,50,000
              </Text>
            </View>
          </View>
          <View style={styles.vaultPillRow}>
            <View style={[styles.vaultPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.surfaceMuted }]}>
              <Text style={[styles.vaultPillLabel, { color: colors.textSecondary }]}>Gold LTV Ceiling</Text>
              <Text style={[styles.vaultPillValue, { color: colors.charcoal }]}>75% Max</Text>
            </View>
            <View style={[styles.vaultPill, { backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : colors.surfaceMuted }]}>
              <Text style={[styles.vaultPillLabel, { color: colors.textSecondary }]}>Silver LTV Ceiling</Text>
              <Text style={[styles.vaultPillValue, { color: colors.charcoal }]}>70% Max</Text>
            </View>
          </View>
        </Card>

        {/* Reports & Profit/Loss Audit */}
        <Card style={styles.adminActionCard}>
          <View style={styles.adminCardHeaderRow}>
            <View style={[styles.merchantIconBox, { backgroundColor: colors.neutralSoft }]}>
              <Ionicons name="pie-chart-outline" size={20} color={colors.textSecondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.adminCardTitle, { color: colors.charcoal }]}>
                Reports & Profit/Loss Audit
              </Text>
              <Text style={[styles.adminCardDesc, { color: colors.textSecondary }]}>
                Multi-loan type recovery metrics, PAR classification, and 12-month historical net profit trends.
              </Text>
            </View>
          </View>
          <Button
            title="Open Reports & P&L Statement →"
            variant="primary"
            onPress={() => router.push('/(tabs)/two')}
            style={{ marginTop: spacing[3] }}
          />
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  heroHeader: {
    paddingHorizontal: spacing[5],
    paddingBottom: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  brandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[2],
  },
  brandTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerLogoThumb: {
    width: 36,
    height: 36,
    borderRadius: 9,
  },
  avatarInitial: {
    fontSize: 16,
    fontWeight: '700',
  },
  brandTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  topProfileBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  greetingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  greetingTitle: {
    fontSize: 26,
    fontWeight: '700',
    letterSpacing: -0.5,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '400',
  },
  container: {
    padding: spacing[5],
    paddingBottom: 125,
  },
  salesHeroCard: {
    paddingVertical: spacing[5],
    paddingHorizontal: spacing[5],
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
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
    borderColor: '#D4AF37',
    backgroundColor: 'rgba(212, 175, 55, 0.25)',
  },
  maskedCardNumber: {
    fontSize: 12,
    fontWeight: '600',
    color: '#A1A1A6',
    letterSpacing: 1.5,
    fontVariant: ['tabular-nums'],
  },
  openStatsCard: {
    flexDirection: 'row',
    borderRadius: radii.xl,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[3],
    marginVertical: spacing[3],
  },
  openStatBlock: {
    flex: 1,
    alignItems: 'center',
  },
  openStatDivider: {
    width: StyleSheet.hairlineWidth,
    height: '100%',
  },
  openStatLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  openStatAmount: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  statusPill: {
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
  liveText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  kpiSub: {
    fontSize: 13,
    fontWeight: '400',
    marginTop: 2,
  },
  bigAmount: {
    fontSize: 36,
    fontWeight: '700',
    letterSpacing: -1.0,
    marginVertical: 4,
    fontVariant: ['tabular-nums'],
  },
  portfolioMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(60, 60, 67, 0.12)',
  },
  accountsCount: {
    fontSize: 13,
    fontWeight: '600',
  },
  progressTrack: {
    height: 7,
    borderRadius: radii.pill,
    marginVertical: spacing[3],
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: radii.pill,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressSub: {
    fontSize: 13,
    fontWeight: '400',
  },
  progressPercent: {
    fontSize: 13,
    fontWeight: '600',
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginTop: spacing[5],
    marginBottom: spacing[2],
    paddingHorizontal: 2,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  actionTile: {
    flex: 1,
    borderRadius: radii['2xl'], // 24px Apple Squircle
    borderWidth: 1,
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[3],
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 110,
  },
  actionIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  actionTileTitle: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  actionTileTitleSecondary: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  actionTileSubPrimary: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  actionTileSub: {
    fontSize: 11,
    marginTop: 2,
  },
  handoverRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: radii['2xl'],
    padding: spacing[4],
    marginTop: spacing[2],
  },
  handoverLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: spacing[2],
    gap: spacing[3],
  },
  merchantIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12, // Apple Wallet 12px rounded square
    alignItems: 'center',
    justifyContent: 'center',
  },
  handoverTitle: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  handoverSub: {
    fontSize: 12,
    marginTop: 2,
  },
  routeSheetGroup: {
    borderRadius: radii['2xl'],
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    marginTop: spacing[2],
  },
  hairlineDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  listCard: {
    marginVertical: 4,
    borderRadius: radii['2xl'],
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[4],
    gap: spacing[3],
  },
  custName: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  custLoc: {
    fontSize: 12,
    marginTop: 2,
  },
  dueAmt: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  pulseCard: {
    borderWidth: 1,
  },
  pulseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: radii.full,
  },
  pulseTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  pulseSub: {
    fontSize: 14,
    marginTop: spacing[2],
    lineHeight: 19,
  },
  kpiGrid: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  kpiCard: {
    flex: 1,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    marginVertical: 4,
    letterSpacing: -0.4,
  },
  restrictedCard: {
    borderWidth: 1,
    padding: spacing[4],
  },
  restrictedTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  restrictedSub: {
    fontSize: 12,
    marginTop: spacing[1],
    lineHeight: 16,
  },
  adminActionCard: {
    marginTop: spacing[2],
  },
  adminCardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[3],
  },
  adminCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  adminCardDesc: {
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  vaultPillRow: {
    flexDirection: 'row',
    gap: spacing[2],
    marginTop: spacing[3],
  },
  vaultPill: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(60,60,67,0.1)',
  },
  vaultPillLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  vaultPillValue: {
    fontSize: 14,
    fontWeight: '700',
    marginTop: 2,
  },
});
