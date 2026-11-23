import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TextInput,
  Alert,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { useTheme } from '../features/theme/ThemeContext';
import { useAuth } from '../features/auth/AuthContext';
import { CustomerStore } from '../features/customers/customerStore';
import { spacing, radii } from '@shared/theme/spacing';

export default function CashHandoverScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { api } = useAuth();

  // Live today's collection summary from customer store / backend
  const [totalCollectedCashRupees, setTotalCollectedCashRupees] = useState(0);
  const [totalCollectedUpiRupees, setTotalCollectedUpiRupees] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      const fetchSummary = async () => {
        try {
          const stats = await CustomerStore.getLiveStats(api);
          if (mounted && stats) {
            setTotalCollectedCashRupees(Math.round(stats.collectedCashPaise / 100));
            setTotalCollectedUpiRupees(Math.round(stats.collectedUpiPaise / 100));
          }
        } catch (err) {
          console.warn('Live /handover summary fetch error:', err);
        }
      };
      fetchSummary();
      return () => {
        mounted = false;
      };
    }, [api])
  );

  // Denominations count initialized clean to 0
  const [counts, setCounts] = useState({
    note2000: '0',
    note500: '0',
    note200: '0',
    note100: '0',
    note50: '0',
    note20: '0',
    note10: '0',
    coins: '0',
  });

  const handleAutoReconcile = () => {
    let remaining = totalCollectedCashRupees;
    const note500 = Math.floor(remaining / 500);
    remaining %= 500;
    const note200 = Math.floor(remaining / 200);
    remaining %= 200;
    const note100 = Math.floor(remaining / 100);
    remaining %= 100;
    const note50 = Math.floor(remaining / 50);
    remaining %= 50;
    const note20 = Math.floor(remaining / 20);
    remaining %= 20;
    const note10 = Math.floor(remaining / 10);
    remaining %= 10;
    const coins = remaining;

    setCounts({
      note2000: '0',
      note500: note500.toString(),
      note200: note200.toString(),
      note100: note100.toString(),
      note50: note50.toString(),
      note20: note20.toString(),
      note10: note10.toString(),
      coins: coins.toString(),
    });
  };

  const handleResetCounts = () => {
    setCounts({
      note2000: '0',
      note500: '0',
      note200: '0',
      note100: '0',
      note50: '0',
      note20: '0',
      note10: '0',
      coins: '0',
    });
  };

  const [notes, setNotes] = useState('');

  const updateCount = (key: keyof typeof counts, value: string) => {
    setCounts((prev) => ({ ...prev, [key]: value.replace(/[^0-9]/g, '') }));
  };

  const totalSubmittedCashRupees = useMemo(() => {
    return (
      (parseInt(counts.note2000, 10) || 0) * 2000 +
      (parseInt(counts.note500, 10) || 0) * 500 +
      (parseInt(counts.note200, 10) || 0) * 200 +
      (parseInt(counts.note100, 10) || 0) * 100 +
      (parseInt(counts.note50, 10) || 0) * 50 +
      (parseInt(counts.note20, 10) || 0) * 20 +
      (parseInt(counts.note10, 10) || 0) * 10 +
      (parseInt(counts.coins, 10) || 0)
    );
  }, [counts]);

  const discrepancyRupees = totalSubmittedCashRupees - totalCollectedCashRupees;

  const handleSubmit = async () => {
    const summaryText = `Submitted Cash: ₹${totalSubmittedCashRupees.toLocaleString('en-IN')}\nExpected Cash: ₹${totalCollectedCashRupees.toLocaleString('en-IN')}\nDiscrepancy: ₹${discrepancyRupees}\n\nSubmit handover to Branch Manager?`;

    const executeSubmit = async () => {
      const denominations = {
        note2000: parseInt(counts.note2000, 10) || 0,
        note500: parseInt(counts.note500, 10) || 0,
        note200: parseInt(counts.note200, 10) || 0,
        note100: parseInt(counts.note100, 10) || 0,
        note50: parseInt(counts.note50, 10) || 0,
        note20: parseInt(counts.note20, 10) || 0,
        note10: parseInt(counts.note10, 10) || 0,
        coins: parseInt(counts.coins, 10) || 0,
      };

      setIsSubmitting(true);
      try {
        const res = await api.post<any>('/handover/submit', {
          denominations,
          notes: notes || undefined,
        });

        setIsSubmitting(false);
        const code = res?.data?.handoverCode || 'HND-' + Math.floor(10000 + Math.random() * 90000);
        const statusText =
          discrepancyRupees === 0 ? 'SUBMITTED (MATCHED)' : 'DISCREPANCY_FLAGGED';

        // Persist handover record to local storage
        try {
          const rawH = await AsyncStorage.getItem('@shri_amudha_handovers');
          const existingHandovers = rawH ? JSON.parse(rawH) : [];
          existingHandovers.unshift({
            id: code,
            submittedCashRupees: totalSubmittedCashRupees,
            expectedCashRupees: totalCollectedCashRupees,
            discrepancyRupees,
            denominations,
            notes,
            status: statusText,
            timestamp: new Date().toISOString(),
          });
          await AsyncStorage.setItem('@shri_amudha_handovers', JSON.stringify(existingHandovers));
        } catch (e) {
          console.warn('Failed to persist handover locally:', e);
        }

        const successMsg = `Reference: ${code}\nStatus: ${statusText}\nSubmitted: ₹${totalSubmittedCashRupees.toLocaleString('en-IN')}\nSaved to database. Please hand physical cash over to Branch Manager.`;

        if (typeof window !== 'undefined' && typeof window.alert === 'function' && typeof window.confirm === 'function') {
          window.alert(`Handover Submitted!\n\n${successMsg}`);
          router.back();
        } else {
          Alert.alert('Handover Submitted', successMsg, [
            { text: 'Done', onPress: () => router.back() },
          ]);
        }
      } catch (err: any) {
        setIsSubmitting(false);
        const errText = err?.message || 'Handover submission failed';
        if (typeof window !== 'undefined' && typeof window.alert === 'function') {
          window.alert(`Error: ${errText}`);
        } else {
          Alert.alert('Error', errText);
        }
      }
    };

    if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
      if (window.confirm(summaryText)) {
        await executeSubmit();
      }
    } else {
      Alert.alert('Confirm Cash Handover', summaryText, [
        { text: 'Review', style: 'cancel' },
        { text: 'Submit Handover', onPress: executeSubmit },
      ]);
    }
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <Header
        title="Daily Cash Handover"
        subtitle="End-of-day branch denomination balancing"
        onBack={() => router.back()}
      />

      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: 125 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* System Summary Card - Graphite Metal Card */}
        <Card variant="hero" style={styles.summaryCard}>
          <Text style={[styles.summaryCaption, { color: '#A1A1A6' }]}>
            SYSTEM EXPECTED CASH (TODAY'S COLLECTIONS)
          </Text>
          <Text style={[styles.summaryHeroAmount, { color: '#FFFFFF' }]}>
            ₹{totalCollectedCashRupees.toLocaleString('en-IN')}.00
          </Text>
          <Text style={[styles.summarySubText, { color: '#A1A1A6' }]}>
            Online / UPI: ₹{totalCollectedUpiRupees.toLocaleString('en-IN')}.00 (Settled directly to bank)
          </Text>
        </Card>

        {/* Currency Denominations Counter Header with Auto-Split */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing[2], marginTop: spacing[3] }}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary, marginBottom: 0 }]}>
            ENTER NOTE COUNTS
          </Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TouchableOpacity
              onPress={handleAutoReconcile}
              activeOpacity={0.7}
              style={{
                backgroundColor: colors.primarySoft,
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 6,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                borderWidth: 1,
                borderColor: colors.primary,
              }}
            >
              <Ionicons name="flash" size={13} color={colors.primary} />
              <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>
                Auto-Split ₹{totalCollectedCashRupees.toLocaleString('en-IN')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleResetCounts}
              activeOpacity={0.7}
              style={{
                backgroundColor: colors.surfaceMuted,
                paddingHorizontal: 8,
                paddingVertical: 5,
                borderRadius: 6,
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '600', color: colors.textSecondary }}>
                Reset
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {[
          { key: 'note500', label: '₹500 Notes', mult: 500 },
          { key: 'note200', label: '₹200 Notes', mult: 200 },
          { key: 'note100', label: '₹100 Notes', mult: 100 },
          { key: 'note50', label: '₹50 Notes', mult: 50 },
          { key: 'note20', label: '₹20 Notes', mult: 20 },
          { key: 'note10', label: '₹10 Notes', mult: 10 },
          { key: 'coins', label: 'Coins & Small Change', mult: 1 },
        ].map((item) => {
          const val = counts[item.key as keyof typeof counts];
          const subtotal = (parseInt(val, 10) || 0) * item.mult;

          return (
            <View
              key={item.key}
              style={[
                styles.denomRow,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.denomLabel, { color: colors.charcoal }]}>{item.label}</Text>
              <TextInput
                style={[
                  styles.denomInput,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                    color: colors.charcoal,
                  },
                ]}
                value={val}
                onChangeText={(text) => updateCount(item.key as keyof typeof counts, text)}
                keyboardType="number-pad"
                placeholder="0"
                placeholderTextColor={colors.textDisabled}
              />
              <Text style={[styles.denomSubtotal, { color: colors.charcoal }]}>
                ₹{subtotal.toLocaleString('en-IN')}
              </Text>
            </View>
          );
        })}

        {/* Reconciliation Status Card */}
        <View
          style={[
            styles.reconcileCard,
            {
              backgroundColor: colors.surface,
              borderColor:
                discrepancyRupees === 0
                  ? colors.success
                  : discrepancyRupees < 0
                  ? colors.error
                  : colors.warning,
            },
          ]}
        >
          <View style={styles.reconcileRow}>
            <Text style={[styles.reconcileLabel, { color: colors.charcoal }]}>Physical Cash Total:</Text>
            <Text style={[styles.reconcileAmount, { color: colors.charcoal }]}>
              ₹{totalSubmittedCashRupees.toLocaleString('en-IN')}.00
            </Text>
          </View>
          <View style={[styles.reconcileDivider, { backgroundColor: colors.border }]} />
          <View style={styles.reconcileRow}>
            <Text style={[styles.reconcileSubLabel, { color: colors.textSecondary }]}>Reconciliation Result:</Text>
            <Text
              style={[
                styles.reconcileStatusText,
                {
                  color:
                    discrepancyRupees === 0
                      ? colors.success
                      : discrepancyRupees < 0
                      ? colors.error
                      : colors.warning,
                },
              ]}
            >
              {discrepancyRupees === 0
                ? 'Exact Match (₹0)'
                : discrepancyRupees < 0
                ? `Shortage: -₹${Math.abs(discrepancyRupees)}`
                : `Excess: +₹${discrepancyRupees}`}
            </Text>
          </View>
        </View>

        <Input
          label="Notes / Remarks (Optional)"
          value={notes}
          onChangeText={setNotes}
          placeholder="e.g. Verified and counted in presence of cashier"
        />

        <Button
          title={isSubmitting ? 'Submitting Handover...' : 'Submit Cash Handover to Manager'}
          variant="primary"
          size="lg"
          loading={isSubmitting}
          onPress={handleSubmit}
          style={{ marginTop: spacing[4] }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    padding: spacing[4],
    paddingBottom: 110,
  },
  summaryCard: {
    paddingVertical: spacing[5],
    paddingHorizontal: spacing[5],
    borderRadius: radii['2xl'],
    marginBottom: spacing[4],
  },
  summaryCaption: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  summaryHeroAmount: {
    fontSize: 34,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.8,
    marginVertical: spacing[2],
  },
  summarySubText: {
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: spacing[2],
    paddingHorizontal: spacing[1],
  },
  denomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.lg,
    paddingHorizontal: spacing[4],
    paddingVertical: 10,
    marginBottom: 8,
  },
  denomLabel: {
    flex: 2,
    fontSize: 14,
    fontWeight: '500',
  },
  denomInput: {
    flex: 1,
    height: 38,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radii.sm,
    paddingHorizontal: spacing[2],
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  denomSubtotal: {
    flex: 2,
    textAlign: 'right',
    fontSize: 14.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  reconcileCard: {
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: spacing[4],
    marginTop: spacing[3],
    marginBottom: spacing[3],
  },
  reconcileRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reconcileLabel: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  reconcileAmount: {
    fontSize: 20,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.4,
  },
  reconcileDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing[3],
  },
  reconcileSubLabel: {
    fontSize: 13,
    fontWeight: '400',
  },
  reconcileStatusText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
