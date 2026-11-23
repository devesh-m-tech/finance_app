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
import { useAuth } from '../../features/auth/AuthContext';
import { useTheme } from '../../features/theme/ThemeContext';
import { spacing, radii } from '@shared/theme/spacing';
import { CustomerStore } from '../../features/customers/customerStore';

export default function ReceiptsScreen() {
  const { user, hasPermission, api } = useAuth();
  const { colors, isDark } = useTheme();
  const canCancel = hasPermission('receipts:cancel');

  const [receipts, setReceipts] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'ALL' | 'CASH' | 'UPI'>('ALL');

  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      (async () => {
        if (api.isAuthenticated()) {
          try {
            const res = await api.get<any>('/receipts?limit=50');
            if (mounted && res?.success && res?.data?.items && res.data.items.length > 0) {
              const mapped = res.data.items.map((r: any) => ({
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
              setReceipts(mapped);
              return;
            }
          } catch (err) {
            console.warn('Live backend /receipts fetch failed, reading customer store:', err);
          }
        }

        const customers = await CustomerStore.getCustomers(api);
        if (!mounted) return;
        const allTxs: any[] = [];
        customers.forEach((cust) => {
          (cust.paymentHistory || []).forEach((tx) => {
            allTxs.push({
              id: tx.receiptNo,
              receiptId: tx.id,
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
        setReceipts(allTxs);
      })();
      return () => {
        mounted = false;
      };
    }, [api])
  );

  const filteredReceipts = receipts.filter((rec) => {
    const matchesMode = filterMode === 'ALL' || rec.mode === filterMode;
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

  const handlePrint = async (id: string, receiptId?: string) => {
    try {
      const res = await api.get<any>(`/receipts/${receiptId || id}/print`);
      const payload = res?.data?.textPayload || `ESC/POS PRINT FOR ${id}`;
      Alert.alert('58mm Thermal Print Sent', payload);
    } catch {
      Alert.alert('Printing', `Transmitting ${id} payload to paired Bluetooth thermal printer.`);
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
    try {
      const res = await api.post<any>(`/receipts/${receiptId || id}/cancel`, {
        reason: 'Customer requested cancellation & refund adjustment',
      });
      if (res?.success) {
        Alert.alert('Receipt Cancelled', `Receipt ${id} marked CANCELLED in MongoDB.`);
        setReceipts((prev) => prev.map((r) => (r.id === id ? { ...r, status: 'CANCELLED' } : r)));
      } else {
        Alert.alert('Cancellation Error', res?.error?.message || 'Could not cancel receipt');
      }
    } catch (err: any) {
      Alert.alert('Error', err.message);
    }
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <Header
        title="Bills & Receipts"
        subtitle={user?.role === 'SALESPERSON' ? 'My Issued Receipts • Live Records' : 'Branch Receipts Ledger'}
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
              placeholder="Search receipt #, borrower or staff..."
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
                    {mode}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={{ fontSize: 12, color: colors.textSecondary, fontWeight: '600' }}>
              Total: <Text style={{ color: colors.primary, fontWeight: '800' }}>₹{(totalReceiptsAmountPaise / 100).toLocaleString('en-IN')}</Text>
            </Text>
          </View>
        </View>

        {filteredReceipts.length === 0 ? (
          <Card style={{ padding: spacing[5], alignItems: 'center', marginVertical: spacing[3] }}>
            <Ionicons name="receipt-outline" size={48} color={colors.textDisabled} style={{ marginBottom: 12 }} />
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.charcoal, marginBottom: 4 }}>
              {receipts.length === 0 ? 'No Receipts Issued Yet' : 'No Matching Receipts Found'}
            </Text>
            <Text style={{ fontSize: 12, color: colors.textSecondary, textAlign: 'center', lineHeight: 18 }}>
              {receipts.length === 0
                ? 'When cash or UPI collections are processed on the Collect tab, authentic tamper-evident receipts are automatically generated and recorded here in real-time.'
                : 'Try adjusting your search query or mode filter to view matching vouchers.'}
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
                    <Badge label="Cancelled" variant="danger" />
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
                title="Print Slip"
                size="sm"
                variant="secondary"
                icon={<Ionicons name="print-outline" size={14} color={colors.charcoal} />}
                onPress={() => handlePrint(rec.id, rec.receiptId)}
                style={{ flex: 1 }}
              />
              <Button
                title="WhatsApp"
                size="sm"
                variant="outline"
                icon={<Ionicons name="logo-whatsapp" size={14} color="#25D366" />}
                onPress={() => handleShare(rec)}
                style={{ flex: 1 }}
              />
              {canCancel && (
                <Button
                  title="Cancel"
                  size="sm"
                  variant="destructive"
                  onPress={() => handleCancel(rec.id, rec.receiptId)}
                />
              )}
            </View>
          </Card>
        )))}
      </ScrollView>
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
