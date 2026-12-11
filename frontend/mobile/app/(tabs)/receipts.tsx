import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Linking,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../../components/Header';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { ThermalPrintModal, PrintJobData } from '../../components/ThermalPrintModal';
import { useAuth } from '../../features/auth/AuthContext';
import { useTheme } from '../../features/theme/ThemeContext';
import { useLanguage } from '../../features/i18n/LanguageContext';
import { spacing, radii } from '@shared/theme/spacing';
import { CustomerStore } from '../../features/customers/customerStore';

export default function ReceiptsScreen() {
  const { user, hasPermission, api } = useAuth();
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();
  const canCancel = hasPermission('receipts:cancel');

  const [receipts, setReceipts] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'ALL' | 'CASH' | 'UPI'>('ALL');
  const [printJob, setPrintJob] = useState<PrintJobData | null>(null);

  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      (async () => {
        let remoteReceipts: any[] = [];
        if (api.isAuthenticated()) {
          try {
            const res = await api.get<any>('/receipts?limit=50');
            if (res?.success && res?.data?.items && res.data.items.length > 0) {
              remoteReceipts = res.data.items.map((r: any) => ({
                id: r.receiptNo || r.id,
                receiptId: r._id || r.id,
                customer: r.customerId?.fullName
                  ? `${r.customerId.fullName} (${r.loanId?.loanType || 'Daily Micro'})`
                  : 'Borrower Account',
                customerMobile: r.customerId?.mobile || '',
                amountPaise: r.amountPaise,
                mode: r.paymentMode,
                date: new Date(r.createdAt || Date.now()).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                }),
                collectedBy: r.collectedBy?.fullName || 'Collector',
                status: r.status || 'ISSUED',
              }));
            }
          } catch (err) {
            console.warn('Live backend /receipts fetch failed, reading customer store:', err);
          }
        }

        const customers = await CustomerStore.getCustomers(api);
        if (!mounted) return;
        const localTxs: any[] = [];
        customers.forEach((cust) => {
          (cust.paymentHistory || []).forEach((tx) => {
            localTxs.push({
              id: tx.receiptNo,
              receiptId: tx.id,
              customerId: cust.id,
              customer: `${cust.name} (${cust.loanType})`,
              customerMobile: cust.mobile,
              amountPaise: tx.amountPaise,
              mode: tx.paymentMode,
              date: tx.collectedAt,
              collectedBy: tx.collectedBy,
              status: tx.status || 'ISSUED',
            });
          });
        });

        const mergedMap = new Map<string, any>();
        for (const r of [...remoteReceipts, ...localTxs]) {
          const key = r.id || r.receiptId;
          if (!mergedMap.has(key)) mergedMap.set(key, r);
        }
        setReceipts(Array.from(mergedMap.values()));
      })();
      return () => {
        mounted = false;
      };
    }, [api])
  );

  const filteredReceipts = receipts.filter((rec) => {
    const matchesMode =
      filterMode === 'ALL' ||
      (filterMode === 'UPI' ? ['UPI', 'GPAY', 'PHONEPE'].includes(rec.mode) : rec.mode === filterMode);
    const q = searchQuery.toLowerCase();
    const matchesQuery =
      !q ||
      rec.id?.toLowerCase().includes(q) ||
      rec.customer?.toLowerCase().includes(q) ||
      rec.collectedBy?.toLowerCase().includes(q);
    return matchesMode && matchesQuery;
  });

  const totalReceiptsAmountPaise = filteredReceipts
    .filter((r) => r.status !== 'CANCELLED')
    .reduce((sum, r) => sum + (r.amountPaise || 0), 0);

  const handlePrint = async (item: any) => {
    const initialJob: PrintJobData = {
      title: 'OFFICIAL PAYMENT RECEIPT',
      subtitle: '58mm Thermal Voucher',
      referenceNo: item.id,
      dateText: item.date,
      highlightLabel: 'AMOUNT PAID',
      highlightAmount: `₹${((item.amountPaise || 0) / 100).toLocaleString('en-IN')}.00`,
      printerType: 'THERMAL',
      rows: [
        { label: 'Borrower', value: item.customer || 'Borrower', bold: true },
        { label: 'Mode', value: item.mode || 'CASH' },
        { label: 'Collector', value: item.collectedBy || 'Staff' },
        { label: 'Status', value: item.status === 'CANCELLED' ? 'CANCELLED' : 'SYNCHRONIZED', bold: true },
      ],
    };
    setPrintJob(initialJob);

    if (api.isAuthenticated()) {
      try {
        const res = await api.get<any>(`/receipts/${item.receiptId || item.id}/print`);
        if (res?.data?.textPayload) {
          setPrintJob((prev) => (prev ? { ...prev, rawPayload: res.data.textPayload } : prev));
        }
      } catch {
        // Offline/local receipt fallback already displayed in animated printer
      }
    }
  };

  const handleShare = async (item: any) => {
    const rawMobile = (item.customerMobile || '').replace(/[^0-9]/g, '');
    const cleanPhone = rawMobile.length === 10 ? `91${rawMobile}` : rawMobile;
    const msg =
`*SHRI AMUDHA SMALL FINANCE*
*OFFICIAL PAYMENT RECEIPT*
━━━━━━━━━━━━━━━━━━━━
• Receipt No: *${item.id}*
• Customer: *${item.customer}*
• Amount: *₹${(item.amountPaise / 100).toLocaleString('en-IN')}.00*
• Mode: ${item.mode}
• Date: ${item.date}
• Collector: ${item.collectedBy}
━━━━━━━━━━━━━━━━━━━━
_Thank you for banking with Shri Amudha Small Finance._`;

    const encoded = encodeURIComponent(msg);
    const appUrl = cleanPhone ? `whatsapp://send?phone=${cleanPhone}&text=${encoded}` : `whatsapp://send?text=${encoded}`;
    const webFallbackUrl = cleanPhone ? `https://wa.me/${cleanPhone}?text=${encoded}` : `https://api.whatsapp.com/send?text=${encoded}`;

    try {
      const supported = await Linking.canOpenURL(appUrl);
      if (supported) {
        await Linking.openURL(appUrl);
      } else {
        await Linking.openURL(webFallbackUrl);
      }
    } catch {
      Linking.openURL(webFallbackUrl).catch(() => {
        Alert.alert('WhatsApp', 'Could not launch WhatsApp.');
      });
    }
  };

  const handleCancel = async (id: string, receiptId?: string) => {
    if (!canCancel) {
      Alert.alert('Permission Denied', 'Receipt cancellation requires Super Admin credit-note authorization.');
      return;
    }

    let remoteCancelled = false;
    const isRemoteId = !!(receiptId && /^[a-f0-9]{24}$/i.test(receiptId));
    if (isRemoteId && api.isAuthenticated()) {
      try {
        const res = await api.post<any>(`/receipts/${receiptId}/cancel`, {
          reason: 'Customer requested cancellation & refund adjustment',
        });
        if (res?.success) remoteCancelled = true;
      } catch (err: any) {
        console.warn('Remote receipt cancel fallback:', err?.message);
      }
    }

    // Update matching receipt inside local CustomerStore ledger as well
    try {
      const custList = await CustomerStore.getCustomers();
      for (const c of custList) {
        const hasMatch = (c.paymentHistory || []).some(
          (tx) => tx.receiptNo === id || tx.id === receiptId
        );
        if (hasMatch) {
          const cancelledAmt = (c.paymentHistory || [])
            .filter((tx) => (tx.receiptNo === id || tx.id === receiptId) && tx.status !== 'CANCELLED')
            .reduce((s, tx) => s + (tx.amountPaise || 0), 0);
          await CustomerStore.updateCustomer({
            ...c,
            outstandingPrincipalPaise: (c.outstandingPrincipalPaise || 0) + cancelledAmt,
            paymentHistory: (c.paymentHistory || []).map((tx) =>
              tx.receiptNo === id || tx.id === receiptId ? { ...tx, status: 'CANCELLED' } : tx
            ),
          });
        }
      }
    } catch (localErr) {
      console.warn('Local receipt cancel update warning:', localErr);
    }

    setReceipts((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'CANCELLED' } : r)));
    Alert.alert(
      'Receipt Cancelled',
      remoteCancelled
        ? `Receipt ${id} marked CANCELLED in MongoDB & local ledger.`
        : `Receipt ${id} marked CANCELLED in local ledger.`
    );
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <Header
        title={t('receipts.title')}
        subtitle={user?.role === 'SALESPERSON' ? t('receipts.salesSub') : t('receipts.mgrSub')}
      />
      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: 120 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Search & Filter Header */}
        <View style={{ marginBottom: spacing[3] }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: colors.surface,
              borderRadius: radii.md,
              borderWidth: 1,
              borderColor: colors.border,
              paddingHorizontal: spacing[3],
              height: 44,
              marginBottom: spacing[2],
            }}
          >
            <Ionicons name="search" size={18} color={colors.textSecondary} style={{ marginRight: 8 }} />
            <TextInput
              placeholder={t('receipts.searchPlaceholder')}
              placeholderTextColor={colors.textDisabled}
              value={searchQuery}
              onChangeText={setSearchQuery}
              style={{ flex: 1, color: colors.charcoal, fontSize: 13 }}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={16} color={colors.textSecondary} />
              </TouchableOpacity>
            )}
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {(['ALL', 'CASH', 'UPI'] as const).map((mode) => (
                <TouchableOpacity
                  key={mode}
                  onPress={() => setFilterMode(mode)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 5,
                    borderRadius: 14,
                    borderWidth: 1,
                    borderColor: filterMode === mode ? colors.primary : colors.border,
                    backgroundColor: filterMode === mode ? colors.primary : colors.surface,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      color: filterMode === mode ? colors.onPrimary : colors.textSecondary,
                    }}
                  >
                    {mode === 'ALL' ? t('receipts.all') : mode === 'CASH' ? t('receipts.cash') : t('receipts.upi')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={{ fontSize: 12, color: colors.textSecondary, fontWeight: '600' }}>
              {t('receipts.total')}: <Text style={{ color: colors.primary, fontWeight: '800' }}>₹{(totalReceiptsAmountPaise / 100).toLocaleString('en-IN')}</Text>
            </Text>
          </View>
        </View>

        {filteredReceipts.length === 0 ? (
          <Card style={{ padding: spacing[5], alignItems: 'center', marginVertical: spacing[3] }}>
            <Ionicons name="receipt-outline" size={48} color={colors.textDisabled} style={{ marginBottom: 12 }} />
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.charcoal, marginBottom: 4 }}>
              {receipts.length === 0 ? t('receipts.emptyNone') : t('receipts.emptyFilter')}
            </Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary, textAlign: 'center', lineHeight: 18 }}>
              {receipts.length === 0
                ? t('receipts.emptyNoneSub')
                : t('receipts.emptyFilterSub')}
            </Text>
          </Card>
        ) : (
          filteredReceipts.map((rec) => (
          <Card key={rec.id} style={styles.receiptCard}>
            <View style={styles.row}>
              <View style={[styles.merchantIconBox, { backgroundColor: colors.neutralSoft }]}>
                <Ionicons
                  name={rec.mode === 'CASH' ? 'cash-outline' : 'phone-portrait-outline'}
                  size={20}
                  color={colors.textSecondary}
                />
              </View>

              <View style={{ flex: 1, minWidth: 0, paddingHorizontal: spacing[3] }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={[styles.recId, { color: colors.primary }]}>
                    {rec.id}
                  </Text>
                  {rec.status === 'CANCELLED' && (
                    <Badge label={t('receipts.cancelled')} variant="danger" />
                  )}
                </View>
                <Text style={[styles.recCust, { color: colors.charcoal }]} numberOfLines={1}>
                  {rec.customer}
                </Text>
                <Text style={[styles.recMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                  {rec.date} • {rec.collectedBy}
                </Text>
              </View>

              <View style={{ flexShrink: 0, alignItems: 'flex-end' }}>
                <Text
                  style={[
                    styles.recAmount,
                    { color: rec.status === 'CANCELLED' ? colors.textSecondary : colors.success },
                  ]}
                >
                  +₹{(rec.amountPaise / 100).toLocaleString('en-IN')}.00
                </Text>
                <Badge label={rec.mode} variant={rec.mode === 'CASH' ? 'success' : 'primary'} />
              </View>
            </View>

            <View style={[styles.actionsRow, { borderTopColor: colors.separator }]}>
              <Button
                title={t('receipts.printSlip')}
                size="sm"
                variant="secondary"
                icon={<Ionicons name="print-outline" size={14} color={colors.charcoal} />}
                onPress={() => handlePrint(rec)}
                style={{ flex: 1 }}
              />
              <Button
                title={t('receipts.whatsapp')}
                size="sm"
                variant="outline"
                icon={<Ionicons name="logo-whatsapp" size={14} color="#25D366" />}
                onPress={() => handleShare(rec)}
                style={{ flex: 1 }}
              />
              {canCancel && (
                <Button
                  title={t('receipts.cancel')}
                  size="sm"
                  variant="destructive"
                  onPress={() => handleCancel(rec.id, rec.receiptId)}
                />
              )}
            </View>
          </Card>
        )))}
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
  container: {
    padding: spacing[5],
  },
  receiptCard: {
    marginVertical: 5,
    borderRadius: radii['2xl'],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  merchantIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recId: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  recCust: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 2,
    letterSpacing: -0.2,
  },
  recMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  recAmount: {
    fontSize: 17,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing[2],
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: spacing[3],
  },
});
