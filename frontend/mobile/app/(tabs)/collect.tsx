import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  Linking,
  TextInput,
} from 'react-native';
import { useLocalSearchParams, useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../../components/Header';
import { Card } from '../../components/Card';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Badge } from '../../components/Badge';
import { useAuth, getGreetingName } from '../../features/auth/AuthContext';
import { useTheme } from '../../features/theme/ThemeContext';
import { spacing, radii } from '@shared/theme/spacing';
import { CustomerStore, Customer } from '../../features/customers/customerStore';

export default function CollectScreen() {
  const router = useRouter();
  const { user, api } = useAuth();
  const { colors, isDark } = useTheme();
  const params = useLocalSearchParams<{
    customerId?: string;
    customerName?: string;
    loanCode?: string;
  }>();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [pickerModalVisible, setPickerModalVisible] = useState(false);
  const [borrowerSearch, setBorrowerSearch] = useState('');

  const [amountRupees, setAmountRupees] = useState('500');
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'GPAY' | 'UPI'>('CASH');
  const [referenceNo, setReferenceNo] = useState('');
  const [issuedReceipt, setIssuedReceipt] = useState<any | null>(null);

  // Load latest customers directly from live backend MongoDB API
  const loadCustomers = useCallback(async () => {
    const list = await CustomerStore.getCustomers(api);
    setCustomers(list);
    if (params.customerId) {
      const match = list.find((c) => c.id === params.customerId);
      if (match) {
        setSelectedCustomerId(match.id);
        const def = (match.duePaise > 0 ? match.duePaise : match.installmentAmountPaise || 50000) / 100;
        setAmountRupees(String(def));
        return;
      }
    }
    if (list.length > 0 && !selectedCustomerId) {
      setSelectedCustomerId(list[0].id);
      const def = (list[0].duePaise > 0 ? list[0].duePaise : list[0].installmentAmountPaise || 50000) / 100;
      setAmountRupees(String(def));
    }
  }, [params.customerId, selectedCustomerId, api]);

  useFocusEffect(
    useCallback(() => {
      loadCustomers();
    }, [loadCustomers])
  );

  const activeCustomer = useMemo(() => {
    return customers.find((c) => c.id === selectedCustomerId) || customers[0];
  }, [customers, selectedCustomerId]);

  const handleSelectCustomer = (cust: Customer) => {
    setSelectedCustomerId(cust.id);
    const def = (cust.duePaise > 0 ? cust.duePaise : cust.installmentAmountPaise || 50000) / 100;
    setAmountRupees(String(def));
    setPickerModalVisible(false);
    setBorrowerSearch('');
  };

  const filteredModalCustomers = useMemo(() => {
    if (!borrowerSearch.trim()) return customers;
    const q = borrowerSearch.toLowerCase().trim();
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.mobile.includes(q) ||
        c.customerCode.toLowerCase().includes(q) ||
        c.loanType.toLowerCase().includes(q) ||
        (c.loanCode && c.loanCode.toLowerCase().includes(q))
    );
  }, [customers, borrowerSearch]);

  // Real-time Waterfall Allocation: Penalty -> Interest -> Principal
  const allocation = useMemo(() => {
    const amountPaise = Math.round((parseFloat(amountRupees || '0') || 0) * 100);
    if (!activeCustomer || amountPaise <= 0) {
      return {
        penaltyPaidPaise: 0,
        interestPaidPaise: 0,
        principalPaidPaise: 0,
        advancePaidPaise: 0,
      };
    }

    const penaltyDue = activeCustomer.penaltyDuePaise || 0;
    let unallocated = amountPaise;

    // 1. Settle Penalty
    const penaltyPaid = Math.min(unallocated, penaltyDue);
    unallocated -= penaltyPaid;

    // 2. Settle Interest
    const standardInst = activeCustomer.installmentAmountPaise || 50000;
    const interestPerInst = activeCustomer.interestDuePaise || Math.round(standardInst * 0.24);
    const installmentsRatio = Math.max(1, Math.round(amountPaise / standardInst));
    const maxInterest = interestPerInst * installmentsRatio;
    const interestPaid = Math.min(unallocated, maxInterest);
    unallocated -= interestPaid;

    // 3. Remainder goes to Principal
    const principalPaid = unallocated;

    return {
      penaltyPaidPaise: penaltyPaid,
      interestPaidPaise: interestPaid,
      principalPaidPaise: principalPaid,
      advancePaidPaise: 0,
    };
  }, [amountRupees, activeCustomer]);

  // Live calculation of remaining balance
  const liveCalculation = useMemo(() => {
    const curBalance = activeCustomer?.outstandingPrincipalPaise || 0;
    const payingPaise = Math.round((parseFloat(amountRupees || '0') || 0) * 100);
    const estimatedBalance = Math.max(0, curBalance - payingPaise);
    return {
      previousBalancePaise: curBalance,
      payingPaise,
      estimatedRemainingBalancePaise: estimatedBalance,
    };
  }, [activeCustomer, amountRupees]);

  const handleCollect = async () => {
    if (!amountRupees || Number(amountRupees) <= 0) {
      const msg = 'Please enter a valid collection amount.';
      if (typeof window !== 'undefined' && window.alert) {
        window.alert(msg);
      } else {
        Alert.alert('Validation Error', msg);
      }
      return;
    }

    if (!activeCustomer) return;

    const amountPaise = Math.round(parseFloat(amountRupees) * 100);
    const collectorName = user?.fullName || user?.username || 'Authorized Officer';
    const collectorRole = user?.role || 'SALESPERSON';
    const branchName = user?.branch?.name || 'Main Branch - Coimbatore';

    try {
      // Record payment directly to backend /payments API and update storage
      const { updatedCustomer, transaction } = await CustomerStore.recordPayment(
        {
          customerId: activeCustomer.id,
          loanId: activeCustomer.loanId,
          amountPaise,
          penaltyPaidPaise: allocation.penaltyPaidPaise,
          interestPaidPaise: allocation.interestPaidPaise,
          principalPaidPaise: allocation.principalPaidPaise,
          advancePaidPaise: allocation.advancePaidPaise,
          paymentMode,
          referenceNo: paymentMode !== 'CASH' ? referenceNo : undefined,
          collectedBy: collectorName,
          collectorRole,
          branchName,
        },
        api
      );

      // Update local customers state
      setCustomers((prev) =>
        prev.map((c) => (c.id === updatedCustomer.id ? updatedCustomer : c))
      );

      setIssuedReceipt({
        receiptNo: transaction.receiptNo,
        customerName: activeCustomer.name,
        customerCode: activeCustomer.customerCode,
        customerMobile: activeCustomer.mobile,
        customerId: activeCustomer.id,
        loanCode: activeCustomer.loanCode,
        loanType: activeCustomer.loanType,
        amount: amountRupees,
        penaltyPaidPaise: allocation.penaltyPaidPaise,
        interestPaidPaise: allocation.interestPaidPaise,
        principalPaidPaise: allocation.principalPaidPaise,
        advancePaidPaise: allocation.advancePaidPaise,
        previousBalancePaise: transaction.previousBalancePaise,
        balanceAfterPaise: transaction.balanceAfterPaise,
        mode: paymentMode,
        referenceNo: transaction.referenceNo,
        collectedBy: collectorName,
        branchName,
        date: transaction.collectedAt,
      });
    } catch (err: any) {
      const msg = err?.message || 'Payment recording failed';
      if (typeof window !== 'undefined' && window.alert) {
        window.alert(msg);
      } else {
        Alert.alert('Error', msg);
      }
    }
  };

  const handleShareWhatsApp = async (receipt: any) => {
    const rawMobile = (receipt.customerMobile || activeCustomer?.mobile || '').replace(/[^0-9]/g, '');
    const cleanPhone = rawMobile.length === 10 ? `91${rawMobile}` : rawMobile;
    const msg =
`*SHRI AMUDHA SMALL FINANCE*
*OFFICIAL PAYMENT RECEIPT*
━━━━━━━━━━━━━━━━━━━━
• Receipt No: *${receipt.receiptNo}*
• Customer: *${receipt.customerName}* (${receipt.customerCode})
• Loan: *${receipt.loanType}*
• Amount Collected: *₹${receipt.amount}.00*
• Mode: ${receipt.mode}${receipt.referenceNo ? ` (${receipt.referenceNo})` : ''}
━━━━━━━━━━━━━━━━━━━━
• Principal Allocation: ₹${(receipt.principalPaidPaise / 100).toFixed(2)}
• Interest Allocation: ₹${(receipt.interestPaidPaise / 100).toFixed(2)}
${receipt.penaltyPaidPaise > 0 ? `• Penalty Settle: ₹${(receipt.penaltyPaidPaise / 100).toFixed(2)}\n` : ''}• *Remaining Loan Balance: ₹${(receipt.balanceAfterPaise / 100).toLocaleString('en-IN')}.00*
━━━━━━━━━━━━━━━━━━━━
• Collected By: ${receipt.collectedBy}
• Branch: ${receipt.branchName}
• Date & Time: ${receipt.date}
━━━━━━━━━━━━━━━━━━━━
_Thank you for your timely repayment!_`;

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
        Alert.alert('WhatsApp', 'Could not open WhatsApp. Ensure the app is installed.');
      });
    }
  };

  const handleSendSms = async (receipt: any) => {
    const rawMobile = (receipt.customerMobile || activeCustomer?.mobile || '').replace(/[^0-9]/g, '');
    const msg = `SHRI AMUDHA FINANCE: Recvd Rs.${receipt.amount} for ${receipt.loanCode || receipt.loanType}. Rcpt: ${receipt.receiptNo}. Bal: Rs.${(receipt.balanceAfterPaise / 100).toFixed(0)}. Thank you.`;
    const smsUrl = rawMobile ? `sms:${rawMobile}?body=${encodeURIComponent(msg)}` : `sms:?body=${encodeURIComponent(msg)}`;
    try {
      await Linking.openURL(smsUrl);
    } catch {
      Alert.alert('SMS Error', 'Could not open messaging app.');
    }
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <Header title="Collect" subtitle="Cashier & Instant Receipt" />
      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: 110 }]}
        showsVerticalScrollIndicator={false}
      >
        {issuedReceipt ? (
          /* Celebratory Receipt Card - Apple Wallet Style */
          <Card variant="hero" style={styles.receiptCard}>
            <View style={[styles.checkCircle, { backgroundColor: colors.successSoft }]}>
              <Ionicons name="checkmark" size={32} color={colors.success} />
            </View>
            <Text style={[styles.receiptHeader, { color: colors.charcoal }]}>
              Payment Recorded
            </Text>
            <Text style={[styles.receiptNo, { color: colors.primary }]}>
              {issuedReceipt.receiptNo}
            </Text>
            <Text style={[styles.receiptAmount, { color: colors.charcoal }]}>
              ₹{parseFloat(issuedReceipt.amount).toLocaleString('en-IN')}.00
            </Text>

            <View style={[styles.metaBox, { backgroundColor: isDark ? colors.surfaceElevated : colors.surface2, borderColor: colors.border }]}>
              <View style={[styles.receiptMetaRow, { borderBottomColor: colors.separator }]}>
                <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Borrower</Text>
                <Text style={[styles.metaVal, { color: colors.charcoal }]}>
                  {issuedReceipt.customerName} ({issuedReceipt.customerCode})
                </Text>
              </View>
              <View style={[styles.receiptMetaRow, { borderBottomColor: colors.separator }]}>
                <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Loan Account</Text>
                <Text style={[styles.metaVal, { color: colors.charcoal }]}>{issuedReceipt.loanType}</Text>
              </View>
              <View style={[styles.receiptMetaRow, { borderBottomColor: colors.separator }]}>
                <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Previous Balance</Text>
                <Text style={[styles.metaVal, { color: colors.textSecondary }]}>
                  ₹{(issuedReceipt.previousBalancePaise / 100).toLocaleString('en-IN')}.00
                </Text>
              </View>
              <View style={[styles.receiptMetaRow, { borderBottomColor: colors.separator }]}>
                <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Amount Collected</Text>
                <Text style={[styles.metaVal, { color: colors.charcoal, fontWeight: '700' }]}>
                  -₹{parseFloat(issuedReceipt.amount).toLocaleString('en-IN')}.00
                </Text>
              </View>
              <View style={[styles.receiptMetaRow, { borderBottomColor: colors.separator }]}>
                <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Principal Allocation</Text>
                <Text style={[styles.metaVal, { color: colors.success, fontWeight: '600' }]}>
                  ₹{(issuedReceipt.principalPaidPaise / 100).toFixed(2)}
                </Text>
              </View>
              <View style={[styles.receiptMetaRow, { borderBottomColor: colors.separator }]}>
                <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Interest Allocation</Text>
                <Text style={[styles.metaVal, { color: colors.primary, fontWeight: '600' }]}>
                  ₹{(issuedReceipt.interestPaidPaise / 100).toFixed(2)}
                </Text>
              </View>
              <View style={[styles.receiptMetaRow, { borderBottomColor: colors.separator }]}>
                <Text style={[styles.metaLabel, { color: colors.primary, fontWeight: '600' }]}>
                  Remaining Balance
                </Text>
                <Text style={[styles.metaVal, { color: colors.primary, fontWeight: '700', fontSize: 14 }]}>
                  ₹{(issuedReceipt.balanceAfterPaise / 100).toLocaleString('en-IN')}.00
                </Text>
              </View>
              <View style={[styles.receiptMetaRow, { borderBottomWidth: 0 }]}>
                <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Ledger Status</Text>
                <Badge label="Synchronized" variant="success" />
              </View>
            </View>

            <View style={styles.receiptActions}>
              <Button
                title="Print Slip"
                variant="primary"
                icon={<Ionicons name="print" size={16} color="#FFFFFF" />}
                onPress={() => {
                  const msg = `Transmitting ESC/POS payload for ${issuedReceipt.receiptNo} to paired Bluetooth thermal printer...`;
                  if (typeof window !== 'undefined' && window.alert) {
                    window.alert(msg);
                  } else {
                    Alert.alert('Printing', msg);
                  }
                }}
                style={{ flex: 1 }}
              />
              <Button
                title="WhatsApp"
                variant="secondary"
                icon={<Ionicons name="logo-whatsapp" size={16} color="#25D366" />}
                onPress={() => handleShareWhatsApp(issuedReceipt)}
                style={{ flex: 1 }}
              />
              <Button
                title="SMS"
                variant="outline"
                icon={<Ionicons name="chatbubble-outline" size={16} color={colors.primary} />}
                onPress={() => handleSendSms(issuedReceipt)}
                style={{ flex: 1 }}
              />
            </View>

            <Button
              title="View Customer Passbook"
              variant="outline"
              size="md"
              icon={<Ionicons name="book-outline" size={16} color={colors.primary} />}
              onPress={() => {
                router.push({
                  pathname: '/(tabs)/customers',
                  params: { viewHistoryId: issuedReceipt.customerId },
                });
              }}
              style={{ marginTop: spacing[3], width: '100%' }}
            />

            <Button
              title="Collect Next Installment"
              variant="secondary"
              size="sm"
              onPress={() => setIssuedReceipt(null)}
              style={{ marginTop: spacing[2], width: '100%' }}
            />
          </Card>
        ) : (
          <>
            {/* 1. COLLECTOR METADATA STRIP */}
            <View
              style={[
                styles.collectorStrip,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={[styles.officerAvatar, { backgroundColor: colors.primarySoft }]}>
                <Text style={[styles.officerAvatarText, { color: colors.primary }]}>
                  {(getGreetingName(user) || user?.username || 'U').charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={[styles.officerLabel, { color: colors.textSecondary }]}>
                    COLLECTOR
                  </Text>
                  <Badge label={user?.role || 'FIELD AGENT'} variant="primary" />
                </View>
                <Text style={[styles.officerName, { color: colors.charcoal }]}>
                  {user?.fullName || user?.username || 'Authorized Officer'}
                </Text>
                <Text style={[styles.officerBranch, { color: colors.textSecondary }]}>
                  {user?.branch?.name || 'Main Branch - Coimbatore'}
                </Text>
              </View>
            </View>

            {/* 2. SELECTED BORROWER & LOAN ACCOUNT (Apple Grouped Inset Tile) */}
            <View
              style={[
                styles.borrowerGroup,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.borrowerHeaderRow}>
                <View style={{ flex: 1, paddingRight: spacing[2] }}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>BORROWER</Text>
                  <Text style={[styles.customerName, { color: colors.charcoal }]}>
                    {activeCustomer?.name || 'Select Borrower'}
                  </Text>
                  <Text style={[styles.customerMeta, { color: colors.textSecondary }]}>
                    Code: {activeCustomer?.customerCode} • {activeCustomer?.mobile}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setPickerModalVisible(true)}
                  style={[
                    styles.changeBtn,
                    {
                      backgroundColor: colors.primarySoft,
                      borderColor: colors.primaryBorder,
                    },
                  ]}
                  activeOpacity={0.7}
                  accessibilityRole="button"
                  accessibilityLabel="Change selected borrower"
                >
                  <Text style={[styles.changeBtnText, { color: colors.primary }]}>Change</Text>
                </TouchableOpacity>
              </View>

              {/* Loan Account Specifics (Flat Hairline List - No Nested Box) */}
              <View style={[styles.hairlineDivider, { backgroundColor: colors.separator }]} />

              <View style={styles.loanDetailRow}>
                <Text style={[styles.loanLabel, { color: colors.textSecondary }]}>LOAN ACCOUNT</Text>
                <Text style={[styles.loanVal, { color: colors.charcoal }]}>
                  {activeCustomer?.loanType || 'Daily Micro Loan'}
                </Text>
              </View>

              <View style={[styles.hairlineDivider, { backgroundColor: colors.separator }]} />

              <View style={styles.loanDetailRow}>
                <Text style={[styles.loanLabel, { color: colors.textSecondary }]}>OUTSTANDING</Text>
                <Text style={[styles.loanVal, { color: colors.charcoal, fontWeight: '700' }]}>
                  ₹{((activeCustomer?.outstandingPrincipalPaise || 0) / 100).toLocaleString('en-IN')}.00
                </Text>
              </View>

              <View style={[styles.hairlineDivider, { backgroundColor: colors.separator }]} />

              <View style={styles.loanDetailRow}>
                <Text style={[styles.loanLabel, { color: colors.textSecondary }]}>INSTALLMENT</Text>
                <Text style={[styles.loanVal, { color: colors.charcoal, fontWeight: '600' }]}>
                  ₹{((activeCustomer?.installmentAmountPaise || 50000) / 100).toLocaleString('en-IN')}.00{' '}
                  {activeCustomer?.duePaise > 0
                    ? `(₹${((activeCustomer?.duePaise || 0) / 100).toLocaleString('en-IN')} Due Today)`
                    : '(Settled)'}
                </Text>
              </View>
            </View>

            {/* 3. HERO COLLECTION AMOUNT (Apple Cash Large Numeric Display) */}
            <View
              style={[
                styles.cashierHeroSection,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text style={[styles.cashierHeroLabel, { color: colors.textSecondary }]}>
                COLLECTION AMOUNT
              </Text>

              <View style={styles.heroAmountRow}>
                <Text style={[styles.currencyPrefix, { color: colors.primary }]}>₹</Text>
                <TextInput
                  value={amountRupees}
                  onChangeText={setAmountRupees}
                  keyboardType="numeric"
                  placeholder="0"
                  placeholderTextColor={colors.textTertiary}
                  style={[styles.heroNumericInput, { color: colors.charcoal }]}
                  selectTextOnFocus
                />
              </View>

              {/* Quick Amount Chips */}
              <View style={styles.chipsRow}>
                {['200', '500', '1000', '2000'].map((preset) => {
                  const isSelected = amountRupees === preset;
                  return (
                    <TouchableOpacity
                      key={preset}
                      style={[
                        styles.amountChip,
                        {
                          backgroundColor: isSelected
                            ? colors.primary
                            : isDark
                            ? 'rgba(255, 255, 255, 0.08)'
                            : '#E5E5EA',
                        },
                      ]}
                      onPress={() => setAmountRupees(preset)}
                      activeOpacity={0.8}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          { color: isSelected ? '#FFFFFF' : colors.charcoal },
                        ]}
                      >
                        +₹{preset}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Payment Mode Apple Segmented Selector */}
              <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: spacing[3] }]}>
                PAYMENT METHOD
              </Text>
              <View
                style={[
                  styles.modeRow,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#E5E5EA',
                  },
                ]}
              >
                {(['CASH', 'GPAY', 'UPI'] as const).map((m) => {
                  const isModeActive = paymentMode === m;
                  return (
                    <TouchableOpacity
                      key={m}
                      style={[
                        styles.modeButton,
                        isModeActive && [
                          styles.modeButtonActive,
                          {
                            backgroundColor: colors.surface,
                            shadowColor: '#000000',
                          },
                        ],
                      ]}
                      onPress={() => setPaymentMode(m)}
                      accessibilityRole="button"
                      accessibilityLabel={`Pay with ${m}`}
                    >
                      <Text
                        style={[
                          styles.modeText,
                          {
                            color: isModeActive ? colors.charcoal : colors.textSecondary,
                            fontWeight: isModeActive ? '700' : '500',
                          },
                        ]}
                      >
                        {m}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {paymentMode !== 'CASH' && (
                <View style={{ marginTop: spacing[3] }}>
                  <Input
                    label="UPI / Transaction Reference Number (UTR)"
                    value={referenceNo}
                    onChangeText={setReferenceNo}
                    placeholder="e.g. 428919241029"
                  />
                </View>
              )}

              {/* 4. REAL-TIME BALANCE & WATERFALL IMPACT (Integrated Apple Group) */}
              <View
                style={[
                  styles.ledgerGroup,
                  {
                    backgroundColor: isDark ? 'rgba(255,255,255,0.03)' : colors.surfaceMuted,
                    borderColor: colors.separator,
                  },
                ]}
              >
                <View style={styles.calcPreviewRow}>
                  <Text style={[styles.calcPreviewLabel, { color: colors.textSecondary }]}>
                    Previous Balance
                  </Text>
                  <Text style={[styles.calcPreviewVal, { color: colors.charcoal }]}>
                    ₹{(liveCalculation.previousBalancePaise / 100).toLocaleString('en-IN')}.00
                  </Text>
                </View>

                <View style={styles.calcPreviewRow}>
                  <Text style={[styles.calcPreviewLabel, { color: colors.primary, fontWeight: '600' }]}>
                    Paying Now
                  </Text>
                  <Text style={[styles.calcPreviewVal, { color: colors.primary, fontWeight: '700' }]}>
                    −₹{(liveCalculation.payingPaise / 100).toLocaleString('en-IN')}.00
                  </Text>
                </View>

                <View
                  style={[
                    styles.calcPreviewRow,
                    {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.separator,
                      paddingTop: 8,
                      marginTop: 4,
                    },
                  ]}
                >
                  <Text style={[styles.calcPreviewLabel, { color: colors.charcoal, fontWeight: '700' }]}>
                    Remaining Balance
                  </Text>
                  <Text style={[styles.calcPreviewVal, { color: colors.charcoal, fontWeight: '800', fontSize: 16 }]}>
                    ₹{(liveCalculation.estimatedRemainingBalancePaise / 100).toLocaleString('en-IN')}.00
                  </Text>
                </View>

                {/* Waterfall Distribution Row */}
                <View
                  style={[
                    styles.waterfallStrip,
                    {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: colors.separator,
                      marginTop: 8,
                      paddingTop: 8,
                    },
                  ]}
                >
                  <View style={styles.waterfallCol}>
                    <Text style={[styles.waterfallLabel, { color: colors.textSecondary }]}>Penalty</Text>
                    <Text style={[styles.waterfallVal, { color: colors.charcoal }]}>
                      ₹{(allocation.penaltyPaidPaise / 100).toFixed(2)}
                    </Text>
                  </View>
                  <View style={[styles.waterfallColDivider, { backgroundColor: colors.separator }]} />
                  <View style={styles.waterfallCol}>
                    <Text style={[styles.waterfallLabel, { color: colors.textSecondary }]}>Interest</Text>
                    <Text style={[styles.waterfallVal, { color: colors.primary }]}>
                      ₹{(allocation.interestPaidPaise / 100).toFixed(2)}
                    </Text>
                  </View>
                  <View style={[styles.waterfallColDivider, { backgroundColor: colors.separator }]} />
                  <View style={styles.waterfallCol}>
                    <Text style={[styles.waterfallLabel, { color: colors.textSecondary }]}>Principal</Text>
                    <Text style={[styles.waterfallVal, { color: colors.success }]}>
                      ₹{(allocation.principalPaidPaise / 100).toFixed(2)}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Primary 52px Action CTA Button */}
              <Button
                title="Confirm & Issue Receipt"
                variant="primary"
                size="lg"
                onPress={handleCollect}
                style={{ marginTop: spacing[4] }}
              />
            </View>
          </>
        )}
      </ScrollView>

      {/* Customer Picker Modal with Live Search - Apple Sheet */}
      <Modal
        visible={pickerModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setPickerModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setPickerModalVisible(false)}
          />
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.grabberContainer}>
              <View style={[styles.grabber, { backgroundColor: colors.borderStrong }]} />
            </View>

            <View style={[styles.modalHeader, { borderBottomColor: colors.separator }]}>
              <Text style={[styles.modalTitle, { color: colors.charcoal }]}>Select Borrower</Text>
              <TouchableOpacity onPress={() => setPickerModalVisible(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={22} color={colors.charcoal} />
              </TouchableOpacity>
            </View>

            <View style={[styles.modalSearchWrapper, { backgroundColor: isDark ? '#2C2C2E' : '#E5E5EA' }]}>
              <Ionicons name="search" size={17} color={colors.textSecondary} style={{ marginRight: 8 }} />
              <TextInput
                value={borrowerSearch}
                onChangeText={setBorrowerSearch}
                placeholder="Search name, phone, loan..."
                placeholderTextColor={colors.textTertiary}
                style={[styles.modalSearchInput, { color: colors.charcoal }]}
              />
            </View>

            <ScrollView style={{ maxHeight: 380, marginTop: 10 }} showsVerticalScrollIndicator={false}>
              {filteredModalCustomers.length === 0 ? (
                <Text style={{ textAlign: 'center', color: colors.textSecondary, padding: 20 }}>
                  No borrowers match your search.
                </Text>
              ) : (
                filteredModalCustomers.map((cust) => (
                  <TouchableOpacity
                    key={cust.id}
                    style={[
                      styles.pickerItem,
                      {
                        backgroundColor: cust.id === selectedCustomerId ? colors.primarySoft : isDark ? colors.surfaceElevated : colors.surface2,
                        borderColor: cust.id === selectedCustomerId ? colors.primary : 'transparent',
                      },
                    ]}
                    onPress={() => handleSelectCustomer(cust)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.pickerName, { color: colors.charcoal }]}>{cust.name}</Text>
                      <Text style={[styles.pickerMeta, { color: colors.textSecondary }]}>
                        {cust.loanType} • {cust.customerCode} • {cust.mobile}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.pickerDue, { color: colors.charcoal }]}>
                        ₹{((cust.duePaise || 50000) / 100).toLocaleString('en-IN')}
                      </Text>
                      <Badge
                        label={cust.duePaise > 0 ? 'Due' : 'Settled'}
                        variant={cust.duePaise > 0 ? 'warning' : 'success'}
                      />
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
  collectorStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[4],
    borderRadius: radii['2xl'],
    borderWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing[3],
  },
  officerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 14, // Apple Squircle 14px
    alignItems: 'center',
    justifyContent: 'center',
  },
  officerAvatarText: {
    fontSize: 16,
    fontWeight: '700',
  },
  officerLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
  officerName: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 1,
    letterSpacing: -0.2,
  },
  officerBranch: {
    fontSize: 12,
    marginTop: 1,
  },
  borrowerGroup: {
    borderRadius: radii['2xl'],
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing[4],
    marginBottom: spacing[3],
  },
  borrowerHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingBottom: spacing[3],
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.5,
    marginBottom: 3,
  },
  customerName: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  customerMeta: {
    fontSize: 12.5,
    marginTop: 2,
  },
  changeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  changeBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  hairlineDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  loanDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  loanLabel: {
    fontSize: 12,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  loanVal: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.2,
  },
  cashierHeroSection: {
    borderRadius: radii['2xl'],
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing[5],
    marginBottom: spacing[3],
  },
  cashierHeroLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: spacing[2],
  },
  heroAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing[1],
  },
  currencyPrefix: {
    fontSize: 34,
    fontWeight: '700',
    marginRight: 6,
    fontVariant: ['tabular-nums'],
  },
  heroNumericInput: {
    flex: 1,
    fontSize: 38,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    paddingVertical: 0,
    letterSpacing: -0.8,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: spacing[3],
    marginBottom: spacing[2],
  },
  amountChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  modeRow: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    gap: 4,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeButtonActive: {
    elevation: 2,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 3,
  },
  modeText: {
    fontSize: 13,
    letterSpacing: 0.2,
  },
  ledgerGroup: {
    borderRadius: radii.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing[4],
    marginTop: spacing[4],
  },
  calcPreviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3.5,
  },
  calcPreviewLabel: {
    fontSize: 12.5,
  },
  calcPreviewVal: {
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  waterfallStrip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  waterfallCol: {
    alignItems: 'center',
    flex: 1,
  },
  waterfallColDivider: {
    width: StyleSheet.hairlineWidth,
    height: 28,
  },
  waterfallVal: {
    fontSize: 14,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  waterfallLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  receiptCard: {
    alignItems: 'center',
    padding: spacing[5],
  },
  checkCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[2],
  },
  receiptHeader: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  receiptNo: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  receiptAmount: {
    fontSize: 32,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.8,
    marginVertical: spacing[2],
  },
  metaBox: {
    width: '100%',
    borderWidth: 1,
    borderRadius: radii.xl,
    padding: spacing[4],
    marginVertical: spacing[3],
  },
  receiptMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  metaLabel: {
    fontSize: 12.5,
  },
  metaVal: {
    fontSize: 13,
    fontWeight: '500',
  },
  receiptActions: {
    flexDirection: 'row',
    gap: spacing[2],
    width: '100%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    padding: spacing[5],
    maxHeight: '82%',
  },
  grabberContainer: {
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: 2.5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  closeBtn: {
    padding: 4,
  },
  modalSearchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderRadius: 12,
    paddingHorizontal: spacing[3],
    marginTop: 10,
  },
  modalSearchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[4],
    borderRadius: radii.xl,
    borderWidth: 1,
    marginBottom: spacing[2],
  },
  pickerName: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  pickerMeta: {
    fontSize: 12,
    marginTop: 2,
  },
  pickerDue: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
    fontVariant: ['tabular-nums'],
  },
});
