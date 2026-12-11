import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Pressable,
  Platform,
  StatusBar as RNStatusBar,
  Image,
  Animated,
  Easing,
  ViewStyle,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth, getGreetingName } from '../../features/auth/AuthContext';
import { useTheme } from '../../features/theme/ThemeContext';
import { useLanguage } from '../../features/i18n/LanguageContext';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { ThemeToggle } from '../../components/ThemeToggle';
import { RealisticFinanceCard } from '../../components/RealisticFinanceCard';
import { spacing, radii } from '@shared/theme/spacing';
import { CustomerStore } from '../../features/customers/customerStore';

interface AnimatedCardWrapProps {
  children: React.ReactNode;
  delayMs?: number;
  onPress?: () => void;
  style?: ViewStyle | ViewStyle[];
  accessibilityLabel?: string;
}

const AnimatedInteractiveCard: React.FC<AnimatedCardWrapProps> = ({
  children,
  delayMs = 0,
  onPress,
  style,
  accessibilityLabel,
}) => {
  const entrance = useRef(new Animated.Value(0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;
  const useNative = Platform.OS !== 'web';

  useEffect(() => {
    const anim = Animated.timing(entrance, {
      toValue: 1,
      duration: 420,
      delay: delayMs,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: useNative,
    });
    anim.start();
    return () => anim.stop();
  }, [entrance, delayMs, useNative]);

  const translateY = entrance.interpolate({
    inputRange: [0, 1],
    outputRange: [14, 0],
  });

  const handlePressIn = () => {
    if (!onPress) return;
    Animated.spring(pressScale, {
      toValue: 0.975,
      friction: 7,
      tension: 180,
      useNativeDriver: useNative,
    }).start();
  };

  const handlePressOut = () => {
    if (!onPress) return;
    Animated.spring(pressScale, {
      toValue: 1,
      friction: 5,
      tension: 120,
      useNativeDriver: useNative,
    }).start();
  };

  if (onPress) {
    return (
      <Animated.View
        style={[
          { opacity: entrance, transform: [{ translateY }, { scale: pressScale }] },
          style,
        ]}
      >
        <Pressable
          onPress={onPress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
        >
          {children}
        </Pressable>
      </Animated.View>
    );
  }

  return (
    <Animated.View
      style={[{ opacity: entrance, transform: [{ translateY }] }, style]}
    >
      {children}
    </Animated.View>
  );
};

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, isModuleBlocked, api } = useAuth();
  const { colors, isDark } = useTheme();
  const { t, language } = useLanguage();

  const role = user?.role || 'SALESPERSON';
  const displayName = getGreetingName(user);
  const isPnlBlocked = isModuleBlocked('pnl');

  // Live figures in paise (initialized clean to 0 to prevent stale flash)
  const [collectedTodayPaise, setCollectedTodayPaise] = useState(0);
  const [targetPaise, setTargetPaise] = useState(0);
  const [portfolioTotalPaise, setPortfolioTotalPaise] = useState(0);
  const [activeBorrowersCount, setActiveBorrowersCount] = useState(0);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);
  const [branchNetProfitPaise, setBranchNetProfitPaise] = useState(0);
  const [assignedRouteSheet, setAssignedRouteSheet] = useState<any[]>([]);

  // Pulsing dot for alert banners
  const alertPulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(alertPulse, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: Platform.OS !== 'web',
        }),
        Animated.timing(alertPulse, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: Platform.OS !== 'web',
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [alertPulse]);

  // Fetch live dashboard & route sheet from backend API & reactive storage
  const loadDashboardData = useCallback(async () => {
    try {
      const stats = await CustomerStore.getLiveStats(api);
      const customers = await CustomerStore.getCustomers(api);

      setCollectedTodayPaise(stats.collectedTodayPaise);
      setPortfolioTotalPaise(stats.totalPortfolioPaise);
      setActiveBorrowersCount(stats.activeBorrowersCount);
      setPendingApprovalsCount(stats.pendingApprovalsCount);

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
          if (!isPnlBlocked) {
            try {
              const pnlRes = await api.get<any>('/pnl');
              if (pnlRes?.data?.profitability?.netProfitPaise !== undefined) {
                setBranchNetProfitPaise(pnlRes.data.profitability.netProfitPaise);
              }
            } catch {
              // fallback handled below
            }
          }
        }
      }
      if (role !== 'SALESPERSON' && !isPnlBlocked) {
        const localInt = customers.reduce((sum, c) => {
          const txInt = (c.paymentHistory || []).reduce((s, p) => s + (p.interestPaidPaise || 0) + (p.penaltyPaidPaise || 0), 0);
          return sum + txInt + (c.loanMeta?.processingChargesPaise || 0);
        }, 0);
        setBranchNetProfitPaise((prev) => (prev !== 0 ? prev : localInt));
      }
    } catch (err) {
      console.warn('Dashboard live data fetch error:', err);
    }
  }, [role, api, isPnlBlocked]);

  useFocusEffect(
    useCallback(() => {
      loadDashboardData();
    }, [loadDashboardData])
  );

  const statusBarHeight = RNStatusBar.currentHeight || 0;
  const topInset = Platform.OS === 'web'
    ? 14
    : Math.max(insets.top, statusBarHeight, 38) + (Platform.OS === 'android' ? 14 : 8);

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
            <Text style={[styles.brandTitle, { color: colors.primary }]}>{t('app.name')}</Text>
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
          {displayName ? `${t('home.greeting')}, ${displayName}` : `${t('home.greeting')}!`}
        </Text>
      </View>
    </View>
  );

  // 1. SALESPERSON HERO VIEW
  if (role === 'SALESPERSON') {
    const progressPercent = targetPaise > 0
      ? Math.min(Math.round((collectedTodayPaise / targetPaise) * 100), 100)
      : 0;

    return (
      <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        {renderHeader(
          t('home.fieldAgentBadge'),
          `${new Date().toLocaleDateString(language === 'ta' ? 'ta-IN' : 'en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} • ${t('home.routeActive')}`
        )}

        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          {/* Realistic Animated Metallic Hero Card */}
          <RealisticFinanceCard
            cardTierLabel={t('home.fieldCardTier')}
            liveStatusLabel={t('home.routeLive')}
            accentColor="#D4AF37"
            themeVariant="emerald-obsidian"
            metricLabel={t('home.collectedToday')}
            amountPaise={collectedTodayPaise}
            holderName={displayName || user?.username || 'Field Officer'}
            cardSerial="4921  ••••  ••••  2026"
            progressPercent={progressPercent}
            progressLeftText={`${t('home.targetPrefix')}: ₹${(targetPaise / 100).toLocaleString('en-IN')}`}
            progressRightText={`${progressPercent}% ${t('home.achievedSuffix')}`}
            footerRightLabel={t('home.statusLabel')}
            footerRightValue={t('home.statusRouteActive')}
            onPress={() => router.push('/(tabs)/collect')}
          />

          {/* Stylish Dual Inflow Glass Stats Strip */}
          <AnimatedInteractiveCard delayMs={90}>
            <View
              style={[
                styles.openStatsCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: isDark ? 'rgba(212, 175, 55, 0.25)' : 'rgba(0, 0, 0, 0.06)',
                },
              ]}
            >
              <View style={styles.openStatBlock}>
                <View style={styles.statMiniTitleRow}>
                  <View style={[styles.miniTrendPill, { backgroundColor: colors.successSoft }]}>
                    <Ionicons name="arrow-up" size={11} color={colors.success} />
                  </View>
                  <Text style={[styles.openStatLabel, { color: colors.textSecondary }]}>{t('home.inflowToday')}</Text>
                </View>
                <Text style={[styles.openStatAmount, { color: colors.success }]}>
                  + ₹{(collectedTodayPaise / 100).toLocaleString('en-IN')}.00
                </Text>
              </View>

              <View style={[styles.openStatDivider, { backgroundColor: colors.separator }]} />

              <View style={styles.openStatBlock}>
                <View style={styles.statMiniTitleRow}>
                  <View style={[styles.miniTrendPill, { backgroundColor: colors.warningSoft }]}>
                    <Ionicons name="flag-outline" size={11} color={colors.warning} />
                  </View>
                  <Text style={[styles.openStatLabel, { color: colors.textSecondary }]}>{t('home.remainingTarget')}</Text>
                </View>
                <Text style={[styles.openStatAmount, { color: colors.charcoal }]}>
                  − ₹{Math.max(0, (targetPaise - collectedTodayPaise) / 100).toLocaleString('en-IN')}.00
                </Text>
              </View>
            </View>
          </AnimatedInteractiveCard>

          {/* Quick Field Actions */}
          <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
            {t('home.quickActions')}
          </Text>
          <View style={styles.quickActionsGrid}>
            <AnimatedInteractiveCard
              delayMs={150}
              style={{ flex: 1 }}
              onPress={() => router.push('/new-customer')}
              accessibilityLabel="Add Customer"
            >
              <View
                style={[
                  styles.actionTile,
                  styles.actionTileElevated,
                  {
                    backgroundColor: colors.primary,
                    borderColor: 'rgba(255, 255, 255, 0.28)',
                  },
                ]}
              >
                <View style={styles.actionTileGlow} />
                <View style={[styles.actionIconCircle, { backgroundColor: 'rgba(255, 255, 255, 0.22)' }]}>
                  <Ionicons name="person-add" size={22} color="#FFFFFF" />
                </View>
                <Text style={[styles.actionTileTitle, { color: '#FFFFFF' }]}>
                  {t('home.newClient')}
                </Text>
                <Text style={[styles.actionTileSubPrimary, { color: 'rgba(255, 255, 255, 0.88)' }]}>
                  {t('home.kycBiometric')}
                </Text>
              </View>
            </AnimatedInteractiveCard>

            <AnimatedInteractiveCard
              delayMs={210}
              style={{ flex: 1 }}
              onPress={() => router.push('/(tabs)/collect')}
              accessibilityLabel="Collect Cash"
            >
              <View
                style={[
                  styles.actionTile,
                  styles.actionTileElevated,
                  {
                    backgroundColor: colors.surface,
                    borderColor: isDark ? 'rgba(212, 175, 55, 0.25)' : colors.border,
                  },
                ]}
              >
                <View style={[styles.actionIconCircle, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name="wallet" size={22} color={colors.primary} />
                </View>
                <Text style={[styles.actionTileTitleSecondary, { color: colors.charcoal }]}>
                  {t('home.collectCash')}
                </Text>
                <Text style={[styles.actionTileSub, { color: colors.textSecondary }]}>
                  {t('home.instantReceipt')}
                </Text>
              </View>
            </AnimatedInteractiveCard>
          </View>

          {/* Animated Action Cards */}
          <AnimatedInteractiveCard
            delayMs={260}
            onPress={() => router.push('/handover')}
            accessibilityLabel="Daily Cash Handover"
          >
            <View
              style={[
                styles.handoverRowCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border,
                },
              ]}
            >
              <View style={styles.handoverLeft}>
                <View style={[styles.merchantIconBox, { backgroundColor: colors.warningSoft }]}>
                  <Ionicons name="calculator" size={20} color={colors.warning} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.handoverTitle, { color: colors.charcoal }]}>
                    {t('home.dailyHandover')}
                  </Text>
                  <Text style={[styles.handoverSub, { color: colors.textSecondary }]}>
                    {t('home.dailyHandoverSub')}
                  </Text>
                </View>
              </View>
              <View style={[styles.chevronCircle, { backgroundColor: colors.surfaceMuted }]}>
                <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
              </View>
            </View>
          </AnimatedInteractiveCard>

          <AnimatedInteractiveCard
            delayMs={310}
            onPress={() => router.push('/loans')}
            accessibilityLabel="Loan Calculator and Products"
          >
            <View
              style={[
                styles.handoverRowCard,
                {
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border,
                  backgroundColor: colors.surface,
                },
              ]}
            >
              <View style={styles.handoverLeft}>
                <View style={[styles.merchantIconBox, { backgroundColor: colors.infoSoft }]}>
                  <Ionicons name="cube" size={20} color={colors.info} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.handoverTitle, { color: colors.charcoal }]}>
                    {t('home.loanCalcTitle')}
                  </Text>
                  <Text style={[styles.handoverSub, { color: colors.textSecondary }]}>
                    {t('home.loanCalcSub')}
                  </Text>
                </View>
              </View>
              <View style={[styles.chevronCircle, { backgroundColor: colors.surfaceMuted }]}>
                <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
              </View>
            </View>
          </AnimatedInteractiveCard>

          <AnimatedInteractiveCard
            delayMs={360}
            onPress={() => router.push('/(tabs)/two')}
            accessibilityLabel="Reports and Profit & Loss"
          >
            <View
              style={[
                styles.handoverRowCard,
                {
                  borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : colors.border,
                  backgroundColor: colors.surface,
                },
              ]}
            >
              <View style={styles.handoverLeft}>
                <View style={[styles.merchantIconBox, { backgroundColor: colors.premiumSoft }]}>
                  <Ionicons name="pie-chart" size={20} color={colors.premium} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.handoverTitle, { color: colors.charcoal }]}>
                    {t('home.portfolioReports')}
                  </Text>
                  <Text style={[styles.handoverSub, { color: colors.textSecondary }]}>
                    {t('home.portfolioReportsSub')}
                  </Text>
                </View>
              </View>
              <View style={[styles.chevronCircle, { backgroundColor: colors.surfaceMuted }]}>
                <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
              </View>
            </View>
          </AnimatedInteractiveCard>

          {/* Today's Assigned Collection Sheet */}
          <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
            {t('home.todayRouteSheet')}
          </Text>
          <AnimatedInteractiveCard delayMs={420}>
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
                      activeOpacity={0.78}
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
                          {item.loanType} • {t('home.code')}: {item.customerCode}
                        </Text>
                      </View>
                      <View style={{ alignItems: 'flex-end' }}>
                        <Text style={[styles.dueAmt, { color: colors.charcoal }]}>
                          ₹{(item.duePaise / 100).toLocaleString('en-IN')}
                        </Text>
                        <Badge
                          label={item.status === 'PAID' ? t('home.paid') : t('home.dueToday')}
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
                    {t('home.allSettled')}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: colors.textSecondary, marginTop: 2 }}>
                    {t('home.allSettledSub')}
                  </Text>
                </View>
              )}
            </View>
          </AnimatedInteractiveCard>
        </ScrollView>
      </View>
    );
  }

  // 2. MANAGER HERO VIEW
  if (role === 'MANAGER') {
    const pulseScale = alertPulse.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 1.8],
    });
    const pulseOpacity = alertPulse.interpolate({
      inputRange: [0, 1],
      outputRange: [0.75, 0],
    });

    return (
      <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        {renderHeader(
          t('home.branchOpsBadge'),
          user?.branch?.name || t('profile.mainBranch')
        )}

        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          {/* Realistic Sapphire Metallic Treasury Card */}
          <RealisticFinanceCard
            cardTierLabel={t('home.branchCardTier')}
            liveStatusLabel={t('home.branchOpsBadge')}
            accentColor="#38BDF8"
            themeVariant="sapphire-metal"
            metricLabel={t('home.todayBranchColl')}
            amountPaise={collectedTodayPaise}
            holderName={displayName || user?.username || 'Branch Manager'}
            cardSerial="5540  ••••  ••••  1092"
            footerRightLabel={t('home.activeBorrowers')}
            footerRightValue={`${activeBorrowersCount} ${t('home.verifiedSuffix')}`}
            onPress={() => router.push('/(tabs)/customers')}
          />

          {/* Animated Pending Approvals Queue Card */}
          <AnimatedInteractiveCard delayMs={110}>
            <Card
              variant="gold"
              style={[
                styles.pulseCard,
                {
                  backgroundColor: isDark ? '#1A1710' : '#FFFDF7',
                  borderColor: 'rgba(212, 175, 55, 0.45)',
                },
              ]}
            >
              <View style={styles.pulseRow}>
                <View style={styles.alertPulseWrap}>
                  <Animated.View
                    style={[
                      styles.alertPulseRing,
                      {
                        backgroundColor: colors.warning,
                        transform: [{ scale: pulseScale }],
                        opacity: pulseOpacity,
                      },
                    ]}
                  />
                  <View style={[styles.pulseDot, { backgroundColor: colors.warning }]} />
                </View>
                <Text style={[styles.pulseTitle, { color: colors.warning }]}>
                  {t('home.approvalsQueue')} ({pendingApprovalsCount} {t('home.pendingSuffix')})
                </Text>
              </View>
              <Text style={[styles.pulseSub, { color: colors.text }]}>
                {pendingApprovalsCount} {t('home.approvalsDesc')}
              </Text>
              <View style={{ flexDirection: 'row', gap: spacing[2], marginTop: spacing[3] }}>
                <Button
                  title={t('home.reviewQueue')}
                  size="sm"
                  variant="primary"
                  onPress={() => router.push('/(tabs)/customers')}
                  style={{ flex: 1 }}
                />
                <Button
                  title={t('home.newLoanBtn')}
                  size="sm"
                  variant="secondary"
                  onPress={() => router.push('/loans')}
                  style={{ flex: 1 }}
                />
              </View>
            </Card>
          </AnimatedInteractiveCard>

          {/* Branch Portfolio KPI */}
          <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
            {t('home.branchPerf')}
          </Text>
          <View style={styles.kpiGrid}>
            <AnimatedInteractiveCard
              delayMs={180}
              style={{ flex: 1 }}
              onPress={() => router.push('/(tabs)/receipts')}
            >
              <Card style={[styles.kpiCard, styles.realisticMiniCard]}>
                <View style={[styles.miniIconHeader, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name="cash-outline" size={18} color={colors.primary} />
                </View>
                <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>{t('home.collection')}</Text>
                <Text style={[styles.kpiValue, { color: colors.charcoal }]}>
                  ₹{(collectedTodayPaise / 100).toLocaleString('en-IN')}
                </Text>
                <Badge label={t('home.activeFieldCash')} variant="neutral" />
              </Card>
            </AnimatedInteractiveCard>

            <AnimatedInteractiveCard
              delayMs={240}
              style={{ flex: 1 }}
              onPress={() => router.push('/(tabs)/customers')}
            >
              <Card style={[styles.kpiCard, styles.realisticMiniCard]}>
                <View style={[styles.miniIconHeader, { backgroundColor: colors.successSoft }]}>
                  <Ionicons name="people-outline" size={18} color={colors.success} />
                </View>
                <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>{t('home.borrowers')}</Text>
                <Text style={[styles.kpiValue, { color: colors.charcoal }]}>{activeBorrowersCount}</Text>
                <Badge label={t('home.fullVerified')} variant="success" />
              </Card>
            </AnimatedInteractiveCard>
          </View>

          {/* Conditional P&L preview or Restricted badge */}
          <AnimatedInteractiveCard delayMs={300}>
            {isPnlBlocked ? (
              <Card
                style={[
                  styles.restrictedCard,
                  { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <View style={[styles.miniIconHeader, { backgroundColor: 'rgba(239,68,68,0.12)', marginBottom: 0 }]}>
                    <Ionicons name="lock-closed" size={16} color={colors.error} />
                  </View>
                  <Text style={[styles.restrictedTitle, { color: colors.charcoal }]}>
                    {t('home.pnlBlockedTitle')}
                  </Text>
                </View>
                <Text style={[styles.restrictedSub, { color: colors.textSecondary }]}>
                  {t('home.pnlBlockedDesc')}
                </Text>
              </Card>
            ) : (
              <Card variant="gold">
                <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>
                  {t('home.branchNetProfit')}
                </Text>
                <Text style={[styles.kpiValue, { color: colors.charcoal, fontSize: 28 }]}>
                  ₹{Math.round(branchNetProfitPaise / 100).toLocaleString('en-IN')}
                </Text>
                <Badge label={t('home.pnlPermitted')} variant="success" />
                <Button
                  title={t('home.viewFullPnl')}
                  size="sm"
                  variant="outline"
                  onPress={() => router.push('/(tabs)/two')}
                  style={{ marginTop: spacing[3] }}
                />
              </Card>
            )}
          </AnimatedInteractiveCard>

          {/* Quick Branch Shortcuts */}
          <AnimatedInteractiveCard
            delayMs={350}
            onPress={() => router.push('/handover')}
            accessibilityLabel="Cash Handover Acceptance"
          >
            <View
              style={[
                styles.handoverRowCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.handoverLeft}>
                <View style={[styles.merchantIconBox, { backgroundColor: colors.warningSoft }]}>
                  <Ionicons name="shield-checkmark-outline" size={20} color={colors.warning} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.handoverTitle, { color: colors.charcoal }]}>
                    {t('home.verifyHandovers')}
                  </Text>
                  <Text style={[styles.handoverSub, { color: colors.textSecondary }]}>
                    {t('home.verifyHandoversSub')}
                  </Text>
                </View>
              </View>
              <View style={[styles.chevronCircle, { backgroundColor: colors.surfaceMuted }]}>
                <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
              </View>
            </View>
          </AnimatedInteractiveCard>

          <AnimatedInteractiveCard
            delayMs={400}
            onPress={() => router.push('/expenses')}
            accessibilityLabel="Branch Expenses"
          >
            <View
              style={[
                styles.handoverRowCard,
                { backgroundColor: colors.surface, borderColor: colors.border, marginTop: spacing[3] },
              ]}
            >
              <View style={styles.handoverLeft}>
                <View style={[styles.merchantIconBox, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name="receipt-outline" size={20} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.handoverTitle, { color: colors.charcoal }]}>
                    Branch Expenses
                  </Text>
                  <Text style={[styles.handoverSub, { color: colors.textSecondary }]}>
                    Record fuel, salary, rent & OpEx vouchers
                  </Text>
                </View>
              </View>
              <View style={[styles.chevronCircle, { backgroundColor: colors.surfaceMuted }]}>
                <Ionicons name="chevron-forward" size={16} color={colors.textSecondary} />
              </View>
            </View>
          </AnimatedInteractiveCard>
        </ScrollView>
      </View>
    );
  }

  // 3. SUPER ADMIN HERO VIEW
  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {renderHeader(
        t('home.superAdminBadge'),
        t('home.ownerSubtitle')
      )}

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Executive Obsidian & Gold Vault Card */}
        <RealisticFinanceCard
          cardTierLabel={t('home.execCardTier')}
          liveStatusLabel={t('home.liveLedger')}
          accentColor="#D4AF37"
          themeVariant="obsidian-gold"
          metricLabel={t('home.totalActivePortfolio')}
          amountPaise={portfolioTotalPaise}
          holderName={displayName || 'Devesh • Owner'}
          cardSerial="9901  ••••  ••••  0001"
          footerRightLabel={t('home.activeAccountsLabel')}
          footerRightValue={`${activeBorrowersCount} • ${t('home.branchesSuffix')}`}
          onPress={() => router.push('/(tabs)/two')}
        />

        {/* Quick Executive KPI Strip */}
        <AnimatedInteractiveCard delayMs={100}>
          <View
            style={[
              styles.openStatsCard,
              {
                backgroundColor: colors.surface,
                borderColor: isDark ? 'rgba(212, 175, 55, 0.25)' : 'rgba(0, 0, 0, 0.06)',
              },
            ]}
          >
            <View style={styles.openStatBlock}>
              <View style={styles.statMiniTitleRow}>
                <View style={[styles.miniTrendPill, { backgroundColor: colors.successSoft }]}>
                  <Ionicons name="trending-up" size={11} color={colors.success} />
                </View>
                <Text style={[styles.openStatLabel, { color: colors.textSecondary }]}>{t('home.todayInflow')}</Text>
              </View>
              <Text style={[styles.openStatAmount, { color: colors.success }]}>
                + ₹{(collectedTodayPaise / 100).toLocaleString('en-IN')}
              </Text>
            </View>

            <View style={[styles.openStatDivider, { backgroundColor: colors.separator }]} />

            <View style={styles.openStatBlock}>
              <View style={styles.statMiniTitleRow}>
                <View style={[styles.miniTrendPill, { backgroundColor: colors.warningSoft }]}>
                  <Ionicons name="time-outline" size={11} color={colors.warning} />
                </View>
                <Text style={[styles.openStatLabel, { color: colors.textSecondary }]}>{t('home.pendingApprovals')}</Text>
              </View>
              <Text style={[styles.openStatAmount, { color: colors.charcoal }]}>
                {pendingApprovalsCount} {t('home.filesSuffix')}
              </Text>
            </View>
          </View>
        </AnimatedInteractiveCard>

        <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}>
          {t('home.sysAdmin')}
        </Text>

        {/* Manager Restrictions & Security */}
        <AnimatedInteractiveCard delayMs={170}>
          <Card variant="gold" style={styles.adminActionCard}>
            <View style={styles.adminCardHeaderRow}>
              <View style={[styles.merchantIconBox, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.adminCardTitle, { color: colors.charcoal }]}>
                  {t('home.mgrRestrictions')}
                </Text>
                <Text style={[styles.adminCardDesc, { color: colors.textSecondary }]}>
                  {t('home.mgrRestrictionsDesc')}
                </Text>
              </View>
            </View>
            <Button
              title={t('home.manageRestrictionsBtn')}
              variant="secondary"
              onPress={() => router.push('/profile')}
              style={{ marginTop: spacing[3] }}
            />
          </Card>
        </AnimatedInteractiveCard>

        {/* Gold & Silver Collateral Vault */}
        <AnimatedInteractiveCard delayMs={240} onPress={() => router.push('/loans')}>
          <Card style={styles.adminActionCard}>
            <View style={styles.adminCardHeaderRow}>
              <View style={[styles.merchantIconBox, { backgroundColor: 'rgba(212, 175, 55, 0.16)' }]}>
                <Ionicons name="cube" size={20} color="#D4AF37" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.adminCardTitle, { color: colors.charcoal }]}>
                  {t('home.metalVaultTitle')}
                </Text>
                <Text style={[styles.adminCardDesc, { color: colors.textSecondary }]}>
                  {t('home.metalVaultDesc')}
                </Text>
              </View>
            </View>
            <View style={styles.vaultPillRow}>
              <View
                style={[
                  styles.vaultPill,
                  {
                    backgroundColor: isDark ? 'rgba(212, 175, 55, 0.10)' : '#FFFBEB',
                    borderColor: 'rgba(212, 175, 55, 0.35)',
                  },
                ]}
              >
                <Text style={[styles.vaultPillLabel, { color: colors.textSecondary }]}>{t('home.goldLtv')}</Text>
                <Text style={[styles.vaultPillValue, { color: '#B45309' }]}>75% Max</Text>
              </View>
              <View
                style={[
                  styles.vaultPill,
                  {
                    backgroundColor: isDark ? 'rgba(148, 163, 184, 0.12)' : '#F8FAFC',
                    borderColor: 'rgba(148, 163, 184, 0.35)',
                  },
                ]}
              >
                <Text style={[styles.vaultPillLabel, { color: colors.textSecondary }]}>{t('home.silverLtv')}</Text>
                <Text style={[styles.vaultPillValue, { color: colors.charcoal }]}>70% Max</Text>
              </View>
            </View>
          </Card>
        </AnimatedInteractiveCard>

        {/* Reports & Profit/Loss Audit */}
        <AnimatedInteractiveCard delayMs={310}>
          <Card style={styles.adminActionCard}>
            <View style={styles.adminCardHeaderRow}>
              <View style={[styles.merchantIconBox, { backgroundColor: colors.premiumSoft }]}>
                <Ionicons name="pie-chart" size={20} color={colors.premium} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.adminCardTitle, { color: colors.charcoal }]}>
                  {t('home.reportsPnlTitle')}
                </Text>
                <Text style={[styles.adminCardDesc, { color: colors.textSecondary }]}>
                  {t('home.reportsPnlDesc')}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, marginTop: spacing[3] }}>
              <Button
                title={t('home.openReportsBtn')}
                variant="primary"
                onPress={() => router.push('/(tabs)/two')}
                style={{ flex: 1 }}
              />
              <Button
                title="Expenses"
                variant="outline"
                onPress={() => router.push('/expenses')}
                style={{ flex: 1 }}
              />
            </View>
          </Card>
        </AnimatedInteractiveCard>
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
  openStatsCard: {
    flexDirection: 'row',
    borderRadius: radii['2xl'],
    borderWidth: 1,
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[3],
    marginVertical: spacing[2],
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  openStatBlock: {
    flex: 1,
    alignItems: 'center',
  },
  statMiniTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  miniTrendPill: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  openStatDivider: {
    width: StyleSheet.hairlineWidth,
    height: '100%',
  },
  openStatLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  openStatAmount: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginTop: 5,
    fontVariant: ['tabular-nums'],
  },
  kpiLabel: {
    fontSize: 11.5,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    marginTop: spacing[4],
    marginBottom: spacing[2],
    paddingHorizontal: 2,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    gap: spacing[3],
    marginBottom: spacing[1],
  },
  actionTile: {
    borderRadius: radii['2xl'],
    borderWidth: 1,
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[3],
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 116,
    position: 'relative',
    overflow: 'hidden',
  },
  actionTileElevated: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  actionTileGlow: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
  },
  actionIconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionTileTitle: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  actionTileTitleSecondary: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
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
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  handoverLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: spacing[2],
    gap: spacing[3],
  },
  merchantIconBox: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handoverTitle: {
    fontSize: 15,
    fontWeight: '700',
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
    marginTop: spacing[1],
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  hairlineDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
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
  alertPulseWrap: {
    width: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertPulseRing: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: radii.full,
  },
  pulseTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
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
  realisticMiniCard: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  miniIconHeader: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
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
    fontWeight: '700',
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
    fontWeight: '700',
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
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  vaultPillLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  vaultPillValue: {
    fontSize: 14.5,
    fontWeight: '800',
    marginTop: 2,
  },
});
