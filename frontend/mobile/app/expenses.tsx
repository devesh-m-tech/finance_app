import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  StyleSheet,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Badge } from '../components/Badge';
import { ThermalPrintModal, PrintJobData } from '../components/ThermalPrintModal';
import { OfflineSyncQueue } from '../db/sync-queue';
import { useTheme } from '../features/theme/ThemeContext';
import { useAuth } from '../features/auth/AuthContext';
import { spacing, radii } from '@shared/theme/spacing';
import { formatPaiseToRupees, parseRupeesToPaise } from '@shared/theme/typography';

export const EXPENSES_STORAGE_KEY = '@shri_amudha_expenses_v1';

export interface BranchExpenseItem {
  id: string;
  voucherCode: string;
  category: string;
  amountPaise: number;
  paymentMode: 'CASH' | 'UPI' | 'BANK_TRANSFER';
  notes?: string;
  expenseDate: string;
  synced: boolean;
  recordedBy?: string;
}

const EXPENSE_CATEGORIES = [
  { id: 'SALARIES', label: 'Staff Salaries', icon: 'people-outline' as const },
  { id: 'TRAVEL', label: 'Fuel & Travel', icon: 'bicycle-outline' as const },
  { id: 'RENT', label: 'Office Rent', icon: 'business-outline' as const },
  { id: 'STATIONERY', label: 'Print & Books', icon: 'document-text-outline' as const },
  { id: 'UTILITIES', label: 'Utilities & SMS', icon: 'flash-outline' as const },
  { id: 'MISC', label: 'Miscellaneous', icon: 'ellipsis-horizontal-circle-outline' as const },
];

export default function BranchExpensesScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { user, api } = useAuth();

  const [expenses, setExpenses] = useState<BranchExpenseItem[]>([]);
  const [category, setCategory] = useState<string>('TRAVEL');
  const [amountRupees, setAmountRupees] = useState<string>('');
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'UPI' | 'BANK_TRANSFER'>('CASH');
  const [notes, setNotes] = useState<string>('');
  const [filterCat, setFilterCat] = useState<string>('ALL');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [printJob, setPrintJob] = useState<PrintJobData | null>(null);

  const loadExpenses = useCallback(async () => {
    let localItems: BranchExpenseItem[] = [];
    try {
      const raw = await AsyncStorage.getItem(EXPENSES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) localItems = parsed;
      }
    } catch {
      // ignore storage read issue
    }

    let remoteItems: BranchExpenseItem[] = [];
    if (api.isAuthenticated()) {
      try {
        const res = await api.get<any>('/expenses?limit=50');
        const list = res?.data?.items || res?.data || [];
        if (Array.isArray(list)) {
          remoteItems = list.map((e: any) => ({
            id: e._id || e.id || e.expenseCode,
            voucherCode: e.expenseCode || e.voucherNo || `EXP-${String(e._id || '').slice(-5)}`,
            category: e.category || 'MISC',
            amountPaise: e.amountPaise || 0,
            paymentMode: e.paymentMode || 'CASH',
            notes: e.notes || '',
            expenseDate: e.expenseDate || e.createdAt || new Date().toISOString(),
            synced: true,
            recordedBy: e.recordedBy?.fullName || 'Staff',
          }));
        }
      } catch (err) {
        console.warn('Live /expenses fetch failed, reading local cache:', err);
      }
    }

    const mergedMap = new Map<string, BranchExpenseItem>();
    for (const item of [...remoteItems, ...localItems]) {
      const key = item.voucherCode || item.id;
      if (!mergedMap.has(key)) mergedMap.set(key, item);
    }
    const sorted = Array.from(mergedMap.values()).sort(
      (a, b) => new Date(b.expenseDate).getTime() - new Date(a.expenseDate).getTime()
    );
    setExpenses(sorted);
  }, [api]);

  useFocusEffect(
    useCallback(() => {
      loadExpenses();
    }, [loadExpenses])
  );

  const currentMonthPrefix = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  }, []);

  const monthlyTotalPaise = useMemo(() => {
    return expenses
      .filter((e) => (e.expenseDate || '').startsWith(currentMonthPrefix))
      .reduce((sum, e) => sum + (e.amountPaise || 0), 0);
  }, [expenses, currentMonthPrefix]);

  const filteredExpenses = useMemo(() => {
    if (filterCat === 'ALL') return expenses;
    return expenses.filter((e) => e.category === filterCat);
  }, [expenses, filterCat]);

  const handleSaveExpense = async () => {
    const paise = parseRupeesToPaise(amountRupees);
    if (!paise || paise < 100) {
      Alert.alert('Valid Amount Required', 'Please enter an expense amount of at least ₹1.');
      return;
    }

    const payload = {
      category,
      amountPaise: paise,
      paymentMode,
      notes: notes.trim() || undefined,
      expenseDate: new Date().toISOString(),
    };

    setIsSaving(true);
    let synced = false;
    let voucherCode = `EXP-${Date.now().toString().slice(-6)}`;
    let createdId = voucherCode;

    if (api.isAuthenticated()) {
      try {
        const res = await api.post<any>('/expenses', payload);
        if (res?.success || res?.data) {
          synced = true;
          createdId = res?.data?._id || res?.data?.id || createdId;
          voucherCode = res?.data?.expenseCode || voucherCode;
        }
      } catch {
        synced = false;
      }
    }

    if (!synced) {
      await OfflineSyncQueue.enqueue('EXPENSE', payload);
    }

    const newItem: BranchExpenseItem = {
      id: createdId,
      voucherCode,
      category,
      amountPaise: paise,
      paymentMode,
      notes: notes.trim() || undefined,
      expenseDate: payload.expenseDate,
      synced,
      recordedBy: user?.fullName || 'Branch Staff',
    };

    try {
      const raw = await AsyncStorage.getItem(EXPENSES_STORAGE_KEY);
      const prev: BranchExpenseItem[] = raw ? JSON.parse(raw) : [];
      const updated = [newItem, ...prev.filter((i) => i.voucherCode !== voucherCode)];
      await AsyncStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage write error
    }

    setExpenses((prev) => [newItem, ...prev]);
    setAmountRupees('');
    setNotes('');
    setIsSaving(false);

    Alert.alert(
      synced ? 'Expense Recorded ✓' : 'Expense Queued Offline ✓',
      `Voucher: ${voucherCode}\nCategory: ${category}\nAmount: ${formatPaiseToRupees(paise, false)}\nMode: ${paymentMode}${!synced ? '\nSaved locally & queued for auto-sync when online.' : ''}`
    );
  };

  const openPrintVoucher = (item: BranchExpenseItem) => {
    setPrintJob({
      title: 'BRANCH EXPENSE VOUCHER',
      subtitle: 'Authorized Petty Cash / OpEx Debit',
      referenceNo: item.voucherCode,
      dateText: new Date(item.expenseDate).toLocaleDateString('en-IN'),
      highlightLabel: 'EXPENSE AMOUNT',
      highlightAmount: formatPaiseToRupees(item.amountPaise, false),
      printerType: 'THERMAL',
      rows: [
        { label: 'Category', value: item.category, bold: true },
        { label: 'Payment Mode', value: item.paymentMode },
        { label: 'Recorded By', value: item.recordedBy || user?.fullName || 'Staff' },
        { label: 'Sync Status', value: item.synced ? 'POSTED TO LEDGER' : 'QUEUED OFFLINE', bold: true },
        ...(item.notes ? [{ label: 'Remarks', value: item.notes }] : []),
      ],
      footerNote: 'EXPENSE VOUCHER APPROVED',
    });
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <Header
        title="Branch Expenses"
        subtitle="Record OpEx & Audit Vouchers"
        onBack={() => router.back()}
      />

      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <Card variant="gold" style={styles.summaryCard}>
          <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textSecondary, letterSpacing: 0.7 }}>
            THIS MONTH OPERATING EXPENSES ({expenses.length} VOUCHERS)
          </Text>
          <Text style={{ fontSize: 28, fontWeight: '800', color: colors.charcoal, marginTop: 4 }}>
            {formatPaiseToRupees(monthlyTotalPaise, false)}
          </Text>
          <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
            Automatically feeds into Audit P&L Operating Expenses
          </Text>
        </Card>

        {/* Add Expense Form */}
        <Card style={{ marginTop: spacing[3], padding: spacing[4] }}>
          <Text style={{ fontSize: 15, fontWeight: '700', color: colors.charcoal, marginBottom: spacing[3] }}>
            Record New Expense
          </Text>

          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginBottom: 8 }}>
            Expense Category
          </Text>
          <View style={styles.catGrid}>
            {EXPENSE_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => setCategory(cat.id)}
                  style={[
                    styles.catChip,
                    {
                      backgroundColor: active ? colors.primarySoft : colors.surfaceMuted,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={cat.icon}
                    size={15}
                    color={active ? colors.primary : colors.textSecondary}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: active ? '700' : '600',
                      color: active ? colors.primary : colors.charcoal,
                    }}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Input
            label="Amount (₹)"
            value={amountRupees}
            onChangeText={setAmountRupees}
            keyboardType="numeric"
            placeholder="e.g. 1500"
          />

          <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textSecondary, marginBottom: 8, marginTop: 4 }}>
            Payment Mode
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: spacing[3] }}>
            {(['CASH', 'UPI', 'BANK_TRANSFER'] as const).map((m) => {
              const active = paymentMode === m;
              return (
                <TouchableOpacity
                  key={m}
                  onPress={() => setPaymentMode(m)}
                  style={[
                    styles.modeBtn,
                    {
                      backgroundColor: active ? colors.primary : colors.surfaceMuted,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: '700',
                      color: active ? colors.onPrimary : colors.charcoal,
                    }}
                  >
                    {m.replace('_', ' ')}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Input
            label="Voucher / Remarks (Optional)"
            value={notes}
            onChangeText={setNotes}
            placeholder="e.g. Petrol for field route, printer roll..."
          />

          <Button
            title={isSaving ? 'Saving Voucher...' : 'Save Expense Voucher'}
            variant="primary"
            size="lg"
            loading={isSaving}
            onPress={handleSaveExpense}
            style={{ marginTop: spacing[2] }}
          />
        </Card>

        {/* Filter Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: spacing[4], marginBottom: spacing[2] }}>
          {[{ id: 'ALL', label: 'All' }, ...EXPENSE_CATEGORIES].map((c) => {
            const active = filterCat === c.id;
            return (
              <TouchableOpacity
                key={c.id}
                onPress={() => setFilterCat(c.id)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: active ? colors.onPrimary : colors.charcoal }}>
                  {c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Expenses List */}
        {filteredExpenses.length === 0 ? (
          <Card style={{ padding: spacing[5], alignItems: 'center' }}>
            <Ionicons name="wallet-outline" size={40} color={colors.textDisabled} style={{ marginBottom: 8 }} />
            <Text style={{ fontSize: 14, fontWeight: '700', color: colors.charcoal }}>
              No Expense Vouchers Yet
            </Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary, textAlign: 'center', marginTop: 4 }}>
              Record fuel, salary, stationery, or rent expenses above to reflect live in Audit P&L.
            </Text>
          </Card>
        ) : (
          filteredExpenses.map((item) => (
            <Card key={item.id + item.voucherCode} style={{ marginBottom: spacing[2], padding: spacing[3] }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.charcoal }}>
                    {item.category} • {formatPaiseToRupees(item.amountPaise, false)}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: colors.textSecondary, marginTop: 2 }}>
                    {item.voucherCode} • {item.paymentMode.replace('_', ' ')} • {new Date(item.expenseDate).toLocaleDateString('en-IN')}
                  </Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 6 }}>
                  <Badge
                    label={item.synced ? 'SYNCED' : 'QUEUED'}
                    variant={item.synced ? 'success' : 'warning'}
                  />
                  <TouchableOpacity onPress={() => openPrintVoucher(item)}>
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.primary }}>
                      Print Voucher
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
              {!!item.notes && (
                <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 6 }}>
                  {item.notes}
                </Text>
              )}
            </Card>
          ))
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
  safeArea: { flex: 1 },
  container: { padding: spacing[4], paddingBottom: 110 },
  summaryCard: { padding: spacing[4] },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: spacing[3] },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: 'center',
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    marginRight: 8,
  },
});

