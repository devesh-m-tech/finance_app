import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  Linking,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { useAuth } from '../../features/auth/AuthContext';
import { useTheme } from '../../features/theme/ThemeContext';
import { useLanguage } from '../../features/i18n/LanguageContext';
import { Header } from '../../components/Header';
import { Card } from '../../components/Card';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { spacing, radii } from '@shared/theme/spacing';
import { CustomerStore, Customer, DocumentHistoryEntry } from '../../features/customers/customerStore';
import { downloadPassbookPdf } from '../../features/passbook/passbookPdf';
import { EnachSetupModal, EnachScheduleConfig } from '../../components/EnachSetupModal';

export default function CustomersScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ viewHistoryId?: string }>();
  const { user, api } = useAuth();
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SUBMITTED' | 'VERIFIED'>('ALL');
  const [expandedCustomerId, setExpandedCustomerId] = useState<string | null>(null);

  // Document Management & Global History Modal State
  const [docModalCustomer, setDocModalCustomer] = useState<Customer | null>(null);
  const [docHistoryModalVisible, setDocHistoryModalVisible] = useState(false);
  const [docHistoryList, setDocHistoryList] = useState<DocumentHistoryEntry[]>([]);
  const [pendingVaultUpload, setPendingVaultUpload] = useState<{ title: string; docType: string; isReplace: boolean } | null>(null);

  // Passbook / Payment History Modal State
  const [historyModalCustomer, setHistoryModalCustomer] = useState<Customer | null>(null);
  const [downloadingPdfId, setDownloadingPdfId] = useState<string | null>(null);
  const [enachBusyId, setEnachBusyId] = useState<string | null>(null);
  const [enachByCust, setEnachByCust] = useState<
    Record<
      string,
      {
        subId: string;
        status: string;
        authUrl?: string;
        amountRupees?: number;
        firstChargeDate?: string;
        intervalType?: string;
      }
    >
  >({});
  const [enachModalCustomer, setEnachModalCustomer] = useState<Customer | null>(null);

  const handleCustomerEnach = async (cust: Customer) => {
    const existing =
      enachByCust[cust.id] ||
      (cust.loanMeta?.nachMandateRef?.startsWith('SUB_')
        ? {
            subId: cust.loanMeta.nachMandateRef,
            status: cust.loanMeta.nachStatus || 'INITIALIZED',
            amountRupees: cust.loanMeta.nachAmountRupees,
            firstChargeDate: cust.loanMeta.nachFirstChargeDate,
            intervalType: cust.loanMeta.nachIntervalType,
          }
        : undefined);

    if (!existing) {
      setEnachModalCustomer(cust);
      return;
    }

    setEnachBusyId(cust.id);
    try {
      const res = await api.get<any>(`/payments/cashfree/enach-status/${existing.subId}`);
      const payload = res?.data || res;
      const nextStatus = payload?.status || existing.status;
      const authUrl = payload?.authUrl || existing.authUrl;
      setEnachByCust((prev) => ({
        ...prev,
        [cust.id]: { ...existing, subId: existing.subId, status: nextStatus, authUrl },
      }));
      const updatedMeta = {
        ...(cust.loanMeta || {}),
        nachMandateRef: existing.subId,
        nachStatus: nextStatus,
      };
      const updatedCustomer: Customer = { ...cust, loanMeta: updatedMeta };
      await CustomerStore.updateCustomer(updatedCustomer);
      setCustomerList((prev) => prev.map((c) => (c.id === cust.id ? updatedCustomer : c)));

      const scheduleLine = existing.amountRupees
        ? `\nAuto-Debit: ₹${existing.amountRupees} (${existing.intervalType || 'MONTH'}) from ${existing.firstChargeDate || '-'}`
        : '';
      const buttons: any[] = [{ text: 'OK' }];
      if (authUrl) {
        buttons.push({
          text: 'Open Auth Page',
          onPress: () => Linking.openURL(authUrl),
        });
      }
      Alert.alert(
        'Cashfree eNACH Status',
        `Borrower: ${cust.name}\nSubscription: ${existing.subId}\nStatus: ${nextStatus}\nAuth: ${payload?.authorizationStatus || 'PENDING'}${scheduleLine}`,
        buttons
      );
    } catch (err: any) {
      Alert.alert('Cashfree eNACH Error', err?.message || 'Make sure backend is connected.');
    } finally {
      setEnachBusyId(null);
    }
  };

  const handleConfirmCustomerEnach = async (cfg: EnachScheduleConfig) => {
    if (!enachModalCustomer) return;
    const cust = enachModalCustomer;
    setEnachBusyId(cust.id);
    try {
      const res = await api.post<any>('/payments/cashfree/enach', {
        customerName: cust.name,
        customerPhone: cust.mobile,
        amountRupees: cfg.amountRupees,
        maxAmountRupees: cfg.amountRupees * 2,
        cycles: cfg.cycles,
        intervalType: cfg.intervalType,
        firstChargeDate: cfg.firstChargeDate,
        bankAccountNumber: cust.bankAccount?.accountNumber || undefined,
        bankIfsc: cust.bankAccount?.ifsc || undefined,
      });
      const payload = res?.data || res;
      if (payload?.subscriptionId) {
        const nextStatus = payload.status || 'INITIALIZED';
        const authUrl = payload.authUrl;
        setEnachByCust((prev) => ({
          ...prev,
          [cust.id]: {
            subId: payload.subscriptionId,
            status: nextStatus,
            authUrl,
            amountRupees: cfg.amountRupees,
            firstChargeDate: cfg.firstChargeDate,
            intervalType: cfg.intervalType,
          },
        }));

        const updatedCustomer: Customer = {
          ...cust,
          loanMeta: {
            ...(cust.loanMeta || {}),
            nachMandateRef: payload.subscriptionId,
            nachStatus: nextStatus,
            nachAmountRupees: cfg.amountRupees,
            nachFirstChargeDate: cfg.firstChargeDate,
            nachIntervalType: cfg.intervalType,
            nachCfId: payload.cfSubscriptionId ? String(payload.cfSubscriptionId) : undefined,
          },
        };
        await CustomerStore.updateCustomer(updatedCustomer);
        setCustomerList((prev) => prev.map((c) => (c.id === cust.id ? updatedCustomer : c)));

        setEnachModalCustomer(null);
        const buttons: any[] = [{ text: 'OK' }];
        if (authUrl) {
          buttons.push({
            text: 'Open Mandate Auth Page',
            onPress: () => Linking.openURL(authUrl),
          });
        }
        Alert.alert(
          'Cashfree eNACH Scheduled ✓',
          `Borrower: ${cust.name}\nAuto-Debit: ₹${cfg.amountRupees} (${cfg.intervalType})\nFirst Debit: ${cfg.firstChargeDate} (${cfg.cycles} cycles)\nSubscription: ${payload.subscriptionId}\nCF ID: ${payload.cfSubscriptionId || '-'}`,
          buttons
        );
      } else {
        Alert.alert('eNACH Notice', payload?.message || 'Unable to activate eNACH.');
      }
    } catch (err: any) {
      Alert.alert('Cashfree eNACH Error', err?.message || 'Could not reach Cashfree Subscriptions API.');
    } finally {
      setEnachBusyId(null);
    }
  };

  const loadDocHistory = useCallback(async () => {
    const history = await CustomerStore.getDocumentHistory();
    setDocHistoryList(history);
  }, []);

  const handleDownloadPassbookPdf = async (cust: Customer) => {
    if (downloadingPdfId) return;
    setDownloadingPdfId(cust.id);
    try {
      await downloadPassbookPdf(cust);
    } catch (err: any) {
      Alert.alert('PDF Export Error', err?.message || 'Could not generate Passbook PDF.');
    } finally {
      setDownloadingPdfId(null);
    }
  };

  const [customerList, setCustomerList] = useState<Customer[]>([]);

  const isSalesperson = user?.role === 'SALESPERSON';

  // Live reload customer directory directly from backend /customers API on screen focus
  const loadCustomers = useCallback(async () => {
    const list = await CustomerStore.getCustomers(api);
    setCustomerList(list);
  }, [api]);

  useFocusEffect(
    useCallback(() => {
      loadCustomers();
      loadDocHistory();
    }, [loadCustomers, loadDocHistory])
  );

  // Open passbook when navigated with viewHistoryId param (prevent re-opening loop)
  const lastOpenedHistoryIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (params.viewHistoryId && params.viewHistoryId !== '' && customerList.length > 0) {
      if (lastOpenedHistoryIdRef.current !== params.viewHistoryId) {
        lastOpenedHistoryIdRef.current = params.viewHistoryId;
        const match = customerList.find((c) => c.id === params.viewHistoryId);
        if (match) {
          setHistoryModalCustomer(match);
        }
      }
    }
  }, [params.viewHistoryId, customerList]);

  // Keep open modal synced if customerList updates
  useEffect(() => {
    if (historyModalCustomer && customerList.length > 0) {
      const fresh = customerList.find((c) => c.id === historyModalCustomer.id);
      if (
        fresh &&
        (fresh.outstandingPrincipalPaise !== historyModalCustomer.outstandingPrincipalPaise ||
          fresh.paymentHistory?.length !== historyModalCustomer.paymentHistory?.length)
      ) {
        setHistoryModalCustomer(fresh);
      }
    }
  }, [customerList]);

  // Reliable, clean modal close handler
  const handleClosePassbook = () => {
    setHistoryModalCustomer(null);
    if (params.viewHistoryId) {
      try {
        router.setParams({ viewHistoryId: '' });
      } catch (e) {
        // ignore
      }
    }
  };

  const filteredCustomers = customerList.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.mobile.includes(search) ||
      c.customerCode.toLowerCase().includes(search.toLowerCase()) ||
      c.voterId.toLowerCase().includes(search.toLowerCase()) ||
      c.loanType.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ACTIVE' && c.status === 'ACTIVE') ||
      (statusFilter === 'SUBMITTED' && c.status === 'SUBMITTED') ||
      (statusFilter === 'VERIFIED' && (c.status === 'VERIFIED' || c.status === 'ACTIVE'));

    return matchesSearch && matchesStatus;
  });

  const handleDeleteCustomer = (customerId: string, name: string) => {
    const confirmAction = async () => {
      await CustomerStore.deleteCustomer(customerId);
      setCustomerList((prev) => prev.filter((c) => c.id !== customerId));
      const msg = `Customer ${name} profile soft-deleted and archived from active directory.`;
      if (typeof window !== 'undefined' && window.alert) {
        window.alert(msg);
      } else {
        Alert.alert('Archived', msg);
      }
    };

    if (typeof window !== 'undefined' && window.confirm) {
      if (window.confirm(`Are you sure you want to soft-delete customer ${name}?`)) {
        confirmAction();
      }
    } else {
      Alert.alert(
        'Confirm Archive',
        `Are you sure you want to soft-delete customer ${name}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Archive / Delete', style: 'destructive', onPress: confirmAction },
        ]
      );
    }
  };

  const handleRemoveDoc = async (docType: string) => {
    if (!docModalCustomer) return;
    const removed = docModalCustomer.documents.find((d: any) => d.docType === docType);
    const updatedDocs = docModalCustomer.documents.filter((d: any) => d.docType !== docType);
    const updatedCustomer: Customer = { ...docModalCustomer, documents: updatedDocs };
    setDocModalCustomer(updatedCustomer);
    setCustomerList((prev) =>
      prev.map((c) => (c.id === docModalCustomer.id ? updatedCustomer : c))
    );
    await CustomerStore.updateCustomer(updatedCustomer);
    await CustomerStore.logDocumentHistory({
      customerId: docModalCustomer.id,
      customerName: docModalCustomer.name,
      customerCode: docModalCustomer.customerCode,
      docType,
      docTitle: removed?.title || docType,
      fileName: removed?.fileName || removed?.title || docType,
      action: 'REMOVED',
      actor: user?.fullName || user?.username || 'Staff',
    });
    await loadDocHistory();
  };

  const applyUploadedDocToVault = async (
    title: string,
    docType: string,
    fileName: string,
    fileUri: string,
    isReplace: boolean
  ) => {
    if (!docModalCustomer) return;
    const nowLabel = new Date().toLocaleDateString('en-IN');
    const existingIdx = docModalCustomer.documents.findIndex((d: any) => d.docType === docType);
    const nextDoc = {
      docType,
      title,
      status: 'VERIFIED' as const,
      fileName,
      fileUri,
      uploadedAt: nowLabel,
    };

    const updatedDocs =
      existingIdx >= 0
        ? docModalCustomer.documents.map((d: any, idx: number) => (idx === existingIdx ? nextDoc : d))
        : [...docModalCustomer.documents, nextDoc];

    const updatedCustomer: Customer = { ...docModalCustomer, documents: updatedDocs };
    setDocModalCustomer(updatedCustomer);
    setCustomerList((prev) =>
      prev.map((c) => (c.id === docModalCustomer.id ? updatedCustomer : c))
    );
    await CustomerStore.updateCustomer(updatedCustomer);
    await CustomerStore.logDocumentHistory({
      customerId: docModalCustomer.id,
      customerName: docModalCustomer.name,
      customerCode: docModalCustomer.customerCode,
      docType,
      docTitle: title,
      fileName,
      action: existingIdx >= 0 || isReplace ? 'REPLACED' : 'UPLOADED',
      actor: user?.fullName || user?.username || 'Staff',
    });
    await loadDocHistory();
    setPendingVaultUpload(null);
  };

  const handleVaultSourcePick = async (source: 'CAMERA' | 'GALLERY' | 'FILE') => {
    if (!pendingVaultUpload || !docModalCustomer) return;
    const { title, docType, isReplace } = pendingVaultUpload;
    try {
      if (source === 'CAMERA') {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission Required', 'Allow camera permission to capture documents.');
          return;
        }
        const res = await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.85 });
        if (!res.canceled && res.assets?.[0]) {
          const a = res.assets[0];
          await applyUploadedDocToVault(title, docType, a.fileName || `${docType.toLowerCase()}_${Date.now()}.jpg`, a.uri, isReplace);
        }
      } else if (source === 'GALLERY') {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission Required', 'Allow photo library access to pick documents.');
          return;
        }
        const res = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          quality: 0.85,
        });
        if (!res.canceled && res.assets?.[0]) {
          const a = res.assets[0];
          await applyUploadedDocToVault(title, docType, a.fileName || `${docType.toLowerCase()}_${Date.now()}.jpg`, a.uri, isReplace);
        }
      } else {
        const res = await DocumentPicker.getDocumentAsync({
          type: ['application/pdf', 'image/*'],
          copyToCacheDirectory: true,
        });
        if (!res.canceled && res.assets?.[0]) {
          const a = res.assets[0];
          await applyUploadedDocToVault(title, docType, a.name || `${docType.toLowerCase()}_${Date.now()}.pdf`, a.uri, isReplace);
        }
      }
    } catch (err: any) {
      Alert.alert('Upload Error', err?.message || 'Unable to attach file.');
    }
  };

  const navigateToCollect = (cust: Customer) => {
    router.push({
      pathname: '/(tabs)/collect',
      params: {
        customerId: cust.id,
        customerName: cust.name,
        loanCode: cust.loanCode,
      },
    });
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <Header
        title={isSalesperson ? t('clients.borrowersTitle') : t('clients.clientsTitle')}
        subtitle={isSalesperson ? t('clients.salesSub') : t('clients.mgrSub')}
        rightAction={
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <TouchableOpacity
              onPress={() => {
                loadDocHistory();
                setDocHistoryModalVisible(true);
              }}
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F1F5F9',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              accessibilityRole="button"
              accessibilityLabel="Open Document History"
            >
              <Ionicons name="time-outline" size={18} color={colors.primary} />
            </TouchableOpacity>
            <Button
              title={t('clients.addBtn')}
              size="sm"
              variant="primary"
              onPress={() => router.push('/new-customer')}
            />
          </View>
        }
      />

      {/* Apple-Style Search & Filtering Bar */}
      <View
        style={[
          styles.searchContainer,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.separator,
          },
        ]}
      >
        <View style={[styles.searchInputWrapper, { backgroundColor: isDark ? '#2C2C2E' : '#E5E5EA' }]}>
          <Ionicons name="search" size={17} color={colors.textSecondary} style={{ marginRight: 8 }} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('clients.searchPlaceholder')}
            placeholderTextColor={colors.textTertiary}
            style={[styles.searchInput, { color: colors.charcoal }]}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Apple Segmented Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={{ gap: 8 }}
        >
          {(['ALL', 'ACTIVE', 'SUBMITTED', 'VERIFIED'] as const).map((st) => {
            const active = statusFilter === st;
            return (
              <TouchableOpacity
                key={st}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? colors.primarySoft : isDark ? '#2C2C2E' : '#E5E5EA',
                    borderColor: active ? colors.primaryBorder : 'transparent',
                  },
                ]}
                onPress={() => setStatusFilter(st)}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    {
                      color: active ? colors.primary : colors.textSecondary,
                      fontWeight: active ? '600' : '400',
                    },
                  ]}
                >
                  {st === 'ALL'
                    ? t('clients.filterAll')
                    : st === 'ACTIVE'
                    ? t('clients.filterActive')
                    : st === 'SUBMITTED'
                    ? t('clients.filterPending')
                    : t('clients.filterVerified')}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: 110 }]}
        showsVerticalScrollIndicator={false}
      >
        {filteredCustomers.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={[styles.emptyIconCircle, { backgroundColor: colors.surfaceMuted }]}>
              <Ionicons name="search" size={28} color={colors.textSecondary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.charcoal }]}>{t('clients.emptyTitle')}</Text>
            <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
              {t('clients.emptySub')}
            </Text>
          </View>
        ) : (
          filteredCustomers.map((cust) => {
            const isExpanded = expandedCustomerId === cust.id;
            const historyCount = cust.paymentHistory?.length || 0;
            const totalLoan = cust.totalLoanPaise || 0;
            const remainingBalance = cust.outstandingPrincipalPaise || 0;
            const totalRepaid = Math.max(0, totalLoan - remainingBalance);
            const repaidPercent = totalLoan > 0 ? Math.min(100, Math.round((totalRepaid / totalLoan) * 100)) : 0;

            return (
              <Card key={cust.id} style={styles.customerCard}>
                {/* 1. Customer Top Header Row */}
                <View style={styles.cardHeaderRow}>
                  <View style={[styles.avatarCircle, { backgroundColor: colors.primarySoft }]}>
                    <Text style={[styles.avatarText, { color: colors.primary }]}>
                      {cust.name.slice(0, 2).toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.customerHeaderInfo}>
                    <View style={styles.nameRow}>
                      <Text style={[styles.custName, { color: colors.charcoal }]} numberOfLines={1}>
                        {cust.name}
                      </Text>
                      <Text style={[styles.custCode, { color: colors.textTertiary }]}>
                        {cust.customerCode}
                      </Text>
                    </View>
                    <View style={styles.headerMetaRow}>
                      <TouchableOpacity
                        onPress={() => Linking.openURL(`tel:${cust.mobile.replace(/[^0-9+]/g, '')}`)}
                        style={{ flexDirection: 'row', alignItems: 'center' }}
                      >
                        <Ionicons name="call" size={11} color={colors.primary} style={{ marginRight: 3 }} />
                        <Text style={[styles.custMeta, { color: colors.primary, fontWeight: '600' }]}>
                          {cust.mobile}
                        </Text>
                      </TouchableOpacity>
                      <Text style={[styles.custMetaDot, { color: colors.textTertiary }]}>•</Text>
                      <Text style={[styles.custMeta, { color: colors.textSecondary }]} numberOfLines={1}>
                        {cust.voterId}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.headerRightCol}>
                    <Badge
                      label={cust.status === 'ACTIVE' ? t('clients.statusActive') : cust.status === 'SUBMITTED' ? t('clients.statusPending') : t('clients.statusVerified')}
                      variant={cust.status === 'ACTIVE' ? 'success' : cust.status === 'SUBMITTED' ? 'warning' : 'primary'}
                    />
                    <View
                      style={[
                        styles.dueBadge,
                        {
                          backgroundColor:
                            cust.duePaise > 0
                              ? isDark
                                ? 'rgba(245, 197, 66, 0.15)'
                                : 'rgba(212, 175, 55, 0.15)'
                              : isDark
                              ? 'rgba(52, 199, 89, 0.15)'
                              : 'rgba(21, 128, 61, 0.10)',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.dueBadgeText,
                          {
                            color: cust.duePaise > 0 ? colors.primaryText : colors.success,
                          },
                        ]}
                      >
                        {cust.duePaise > 0
                          ? `${t('clients.duePrefix')}: ₹${(cust.duePaise / 100).toLocaleString('en-IN')}`
                          : t('clients.settled')}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* 2. Middle Loan Summary & Progress Track (Full Width, Zero Collision) */}
                <View
                  style={[
                    styles.loanSummaryStrip,
                    { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.04)' : colors.surfaceMuted },
                  ]}
                >
                  <View style={styles.loanStripHeader}>
                    <View style={styles.loanTypeBadge}>
                      <Ionicons name="receipt-outline" size={13} color={colors.primary} style={{ marginRight: 4 }} />
                      <Text style={[styles.loanTypeText, { color: colors.primary }]}>{cust.loanType}</Text>
                      {cust.loanCode ? (
                        <Text style={[styles.loanCodeText, { color: colors.textSecondary }]}> • {cust.loanCode}</Text>
                      ) : null}
                    </View>
                    <Text style={[styles.repaidPercentText, { color: colors.primary }]}>
                      {repaidPercent}% {t('clients.repaidSuffix')}
                    </Text>
                  </View>

                  <View style={styles.balanceDataRow}>
                    <View>
                      <Text style={[styles.balanceSubLabel, { color: colors.textSecondary }]}>{t('clients.outstandingBalance')}</Text>
                      <Text style={[styles.balanceValue, { color: colors.charcoal }]}>
                        ₹{(remainingBalance / 100).toLocaleString('en-IN')}.00
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.balanceSubLabel, { color: colors.textSecondary }]}>{t('clients.totalSanctioned')}</Text>
                      <Text style={[styles.sanctionedValue, { color: colors.textSecondary }]}>
                        ₹{(totalLoan / 100).toLocaleString('en-IN')}
                      </Text>
                    </View>
                  </View>

                  {/* Visual Repayment Progress Bar */}
                  <View
                    style={[
                      styles.progressBarTrack,
                      { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)' },
                    ]}
                  >
                    <View
                      style={[
                        styles.progressBarFill,
                        { width: `${repaidPercent}%`, backgroundColor: colors.primary },
                      ]}
                    />
                  </View>
                </View>

                {/* 3. Primary Action Footer: Passbook & Collect (Prominent & Spacious) */}
                <View style={styles.cardActionsRow}>
                  {/* Passbook Button - Directly opens the Passbook Ledger */}
                  <TouchableOpacity
                    style={[
                      styles.actionPassbookBtn,
                      {
                        backgroundColor: isDark ? colors.surfaceElevated : colors.surface,
                        borderColor: isDark ? 'rgba(212, 175, 55, 0.35)' : 'rgba(212, 175, 55, 0.40)',
                      },
                    ]}
                    onPress={() => setHistoryModalCustomer(cust)}
                    activeOpacity={0.8}
                    accessibilityRole="button"
                    accessibilityLabel={`Open passbook for ${cust.name}`}
                  >
                    <Ionicons name="book-outline" size={15} color={colors.primary} style={{ marginRight: 6 }} />
                    <Text style={[styles.actionPassbookText, { color: colors.charcoal }]}>
                      {t('clients.passbook')} {historyCount > 0 ? `(${historyCount})` : ''}
                    </Text>
                  </TouchableOpacity>

                  {/* Quick Passbook PDF Download Icon */}
                  <TouchableOpacity
                    style={[
                      styles.actionDetailsToggle,
                      {
                        backgroundColor: isDark ? 'rgba(212, 175, 55, 0.14)' : '#FEF3C7',
                        borderWidth: 1,
                        borderColor: isDark ? 'rgba(212, 175, 55, 0.35)' : 'rgba(217, 119, 6, 0.35)',
                      },
                    ]}
                    onPress={() => handleDownloadPassbookPdf(cust)}
                    disabled={downloadingPdfId === cust.id}
                    activeOpacity={0.75}
                    accessibilityRole="button"
                    accessibilityLabel={`Download Passbook PDF for ${cust.name}`}
                  >
                    {downloadingPdfId === cust.id ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <Ionicons name="download-outline" size={18} color={colors.primary} />
                    )}
                  </TouchableOpacity>

                  {/* Primary Loan / Collect CTA */}
                  <TouchableOpacity
                    style={[
                      styles.actionCollectBtn,
                      {
                        backgroundColor: colors.primary,
                        shadowColor: '#000000',
                      },
                    ]}
                    onPress={() =>
                      totalLoan > 0
                        ? navigateToCollect(cust)
                        : router.push({ pathname: '/loans', params: { customerId: cust.id } })
                    }
                    activeOpacity={0.88}
                    accessibilityRole="button"
                    accessibilityLabel={totalLoan > 0 ? `Collect cash for ${cust.name}` : `Apply loan for ${cust.name}`}
                  >
                    <Ionicons name={totalLoan > 0 ? 'wallet' : 'add-circle'} size={15} color="#080808" style={{ marginRight: 6 }} />
                    <Text style={styles.actionCollectText}>
                      {totalLoan <= 0
                        ? 'Apply Loan +'
                        : cust.duePaise > 0
                        ? `${t('clients.collect')} ₹${(cust.duePaise / 100).toLocaleString('en-IN')}`
                        : t('clients.collectCash')}
                    </Text>
                  </TouchableOpacity>

                  {/* Details Toggle Chevron */}
                  <TouchableOpacity
                    style={[
                      styles.actionDetailsToggle,
                      { backgroundColor: isDark ? 'rgba(255, 255, 255, 0.06)' : colors.surfaceMuted },
                    ]}
                    onPress={() => setExpandedCustomerId(isExpanded ? null : cust.id)}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel="Toggle more borrower details"
                  >
                    <Ionicons
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color={colors.primary}
                    />
                  </TouchableOpacity>
                </View>

                {/* Expanded Demographic, Loan Progress & Passbook Actions */}
                {isExpanded && (
                  <View style={[styles.expandedSection, { borderTopColor: colors.separator }]}>
                    {/* Loan Financial Status Box */}
                    <View style={[styles.loanSummaryBox, { backgroundColor: isDark ? colors.surfaceElevated : colors.surface2, borderColor: colors.border }]}>
                      <View style={styles.summaryRow}>
                        <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>{t('clients.totalSanctioned')}:</Text>
                        <Text style={[styles.summaryVal, { color: colors.charcoal, fontWeight: '600' }]}>
                          ₹{(totalLoan / 100).toLocaleString('en-IN')}.00
                        </Text>
                      </View>
                      <View style={styles.summaryRow}>
                        <Text style={[styles.summaryLabel, { color: colors.success, fontWeight: '600' }]}>
                          {t('clients.totalRepaid')}:
                        </Text>
                        <Text style={[styles.summaryVal, { color: colors.success, fontWeight: '700' }]}>
                          ₹{(totalRepaid / 100).toLocaleString('en-IN')}.00 ({repaidPercent}%)
                        </Text>
                      </View>
                      <View style={styles.summaryRow}>
                        <Text style={[styles.summaryLabel, { color: colors.primary, fontWeight: '600' }]}>
                          {t('clients.remainingBalance')}:
                        </Text>
                        <Text style={[styles.summaryVal, { color: colors.primary, fontWeight: '700', fontSize: 13.5 }]}>
                          ₹{(remainingBalance / 100).toLocaleString('en-IN')}.00
                        </Text>
                      </View>
                      <View style={[styles.summaryRow, { borderBottomWidth: 0 }]}>
                        <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>{t('clients.installmentRate')}:</Text>
                        <Text style={[styles.summaryVal, { color: colors.charcoal }]}>
                          ₹{((cust.installmentAmountPaise || 0) / 100).toLocaleString('en-IN')}.00{' '}
                          {totalLoan <= 0
                            ? '(No Active Loan)'
                            : cust.duePaise > 0
                            ? `(₹${(cust.duePaise / 100).toLocaleString('en-IN')} ${t('clients.dueToday')})`
                            : `(${t('clients.settledToday')})`}
                        </Text>
                      </View>
                    </View>

                    <View style={{ marginTop: 10, gap: 8 }}>
                      <View style={styles.metaRow}>
                        <Ionicons name="location-outline" size={15} color={colors.primary} />
                        <Text style={[styles.subValue, { color: colors.textSecondary, flex: 1 }]}>{cust.address}</Text>
                        <TouchableOpacity
                          onPress={() => Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cust.address)}`)}
                          style={{ paddingHorizontal: 8, paddingVertical: 3, backgroundColor: 'rgba(212, 175, 55, 0.12)', borderRadius: 6 }}
                        >
                          <Text style={{ fontSize: 11, color: colors.primary, fontWeight: '700' }}>{t('clients.maps')}</Text>
                        </TouchableOpacity>
                      </View>

                      <View style={styles.metaRow}>
                        <Ionicons name="card-outline" size={15} color={colors.primary} />
                        <Text style={[styles.subValue, { color: colors.textSecondary, flex: 1 }]}>
                          {cust.bankAccount.bankName} • A/C: {cust.bankAccount.accountNumber} ({cust.bankAccount.ifsc})
                        </Text>
                      </View>

                      <View style={styles.metaRow}>
                        <Ionicons name="people-outline" size={15} color={colors.primary} />
                        <Text style={[styles.subValue, { color: colors.textSecondary, flex: 1 }]}>
                          {t('clients.guarantor')}: {cust.guarantor.fullName} ({cust.guarantor.relationship}) • {cust.guarantor.mobile}
                        </Text>
                        <TouchableOpacity
                          onPress={() => Linking.openURL(`tel:${cust.guarantor.mobile.replace(/[^0-9+]/g, '')}`)}
                          style={{ paddingHorizontal: 8, paddingVertical: 3, backgroundColor: 'rgba(16, 185, 129, 0.12)', borderRadius: 6 }}
                        >
                          <Text style={{ fontSize: 11, color: '#10B981', fontWeight: '700' }}>{t('clients.call')}</Text>
                        </TouchableOpacity>
                      </View>

                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                        <TouchableOpacity
                          onPress={() => Linking.openURL(`tel:${cust.mobile.replace(/[^0-9+]/g, '')}`)}
                          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 7, backgroundColor: 'rgba(16, 185, 129, 0.12)', borderRadius: 8, borderWidth: 1, borderColor: '#10B981' }}
                        >
                          <Ionicons name="call" size={13} color="#10B981" style={{ marginRight: 4 }} />
                          <Text style={{ fontSize: 12, fontWeight: '700', color: '#10B981' }}>{t('clients.callBorrower')}</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => {
                            const raw = cust.mobile.replace(/[^0-9]/g, '');
                            const phone = raw.length === 10 ? `91${raw}` : raw;
                            Linking.openURL(`https://wa.me/${phone}?text=${encodeURIComponent(`Vanakkam ${cust.name}, this is Shri Amudha Finance regarding your loan ${cust.loanType} due payment.`)}`);
                          }}
                          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 7, backgroundColor: 'rgba(37, 211, 102, 0.12)', borderRadius: 8, borderWidth: 1, borderColor: '#25D366' }}
                        >
                          <Ionicons name="logo-whatsapp" size={13} color="#25D366" style={{ marginRight: 4 }} />
                          <Text style={{ fontSize: 12, fontWeight: '700', color: '#25D366' }}>{t('clients.whatsapp')}</Text>
                        </TouchableOpacity>
                      </View>

                      {cust.biometrics?.verified && (
                        <View style={styles.metaRow}>
                          <Ionicons name="finger-print" size={15} color="#10B981" />
                          <Text style={[styles.subValue, { color: '#10B981', flex: 1, fontWeight: '600' }]}>
                            {t('clients.borrowerThumb')} ({t('clients.quality')}: {cust.biometrics.qualityScore || 98}%)
                          </Text>
                        </View>
                      )}

                      {cust.guarantor?.biometrics?.verified && (
                        <View style={styles.metaRow}>
                          <Ionicons name="finger-print" size={15} color="#10B981" />
                          <Text style={[styles.subValue, { color: '#10B981', flex: 1, fontWeight: '600' }]}>
                            {t('clients.guarantorThumb')} ({t('clients.quality')}: {cust.guarantor.biometrics.qualityScore || 96}%)
                          </Text>
                        </View>
                      )}

                      {(enachByCust[cust.id] || cust.loanMeta?.nachMandateRef?.startsWith('SUB_')) && (
                        <View style={styles.metaRow}>
                          <Ionicons name="repeat" size={15} color="#2563EB" />
                          <Text style={[styles.subValue, { color: '#2563EB', flex: 1, fontWeight: '600' }]}>
                            eNACH: {(enachByCust[cust.id]?.subId || cust.loanMeta?.nachMandateRef)} • {(enachByCust[cust.id]?.status || cust.loanMeta?.nachStatus || 'INITIALIZED')}
                            {(enachByCust[cust.id]?.amountRupees || cust.loanMeta?.nachAmountRupees)
                              ? ` • ₹${enachByCust[cust.id]?.amountRupees || cust.loanMeta?.nachAmountRupees}/${enachByCust[cust.id]?.intervalType || cust.loanMeta?.nachIntervalType || 'MONTH'}`
                              : ''}
                          </Text>
                        </View>
                      )}
                    </View>

                    {/* Operational Action Buttons */}
                    <View style={styles.actionButtonsRow}>
                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: colors.primary }]}
                        onPress={() => navigateToCollect(cust)}
                      >
                        <Ionicons name="wallet" size={14} color="#FFFFFF" style={{ marginRight: 4 }} />
                        <Text style={[styles.actionBtnText, { color: '#FFFFFF' }]}>{t('clients.collectPayment')}</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }]}
                        onPress={() => setHistoryModalCustomer(cust)}
                      >
                        <Ionicons name="book-outline" size={14} color={colors.charcoal} style={{ marginRight: 4 }} />
                        <Text style={[styles.actionBtnText, { color: colors.charcoal }]}>
                          {t('clients.passbook')} ({historyCount})
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: isDark ? colors.surfaceElevated : colors.surface2, borderWidth: 1, borderColor: colors.border }]}
                        onPress={() => setDocModalCustomer(cust)}
                      >
                        <Ionicons name="document-text-outline" size={14} color={colors.charcoal} style={{ marginRight: 4 }} />
                        <Text style={[styles.actionBtnText, { color: colors.charcoal }]}>{t('clients.docs')}</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: isDark ? 'rgba(10,132,255,0.16)' : '#EFF6FF', borderWidth: 1, borderColor: '#3B82F6' }]}
                        onPress={() => handleCustomerEnach(cust)}
                        disabled={enachBusyId === cust.id}
                      >
                        {enachBusyId === cust.id ? (
                          <ActivityIndicator size="small" color="#2563EB" style={{ marginRight: 4 }} />
                        ) : (
                          <Ionicons name="repeat" size={14} color="#2563EB" style={{ marginRight: 4 }} />
                        )}
                        <Text style={[styles.actionBtnText, { color: '#2563EB' }]}>
                          {(enachByCust[cust.id] || cust.loanMeta?.nachMandateRef?.startsWith('SUB_')) ? 'eNACH Status' : 'eNACH'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: isDark ? colors.surfaceElevated : colors.surface2, borderWidth: 1, borderColor: colors.border }]}
                        onPress={() =>
                          router.push({
                            pathname: '/new-customer',
                            params: {
                              isEdit: 'true',
                              customerId: cust.id,
                              name: cust.name,
                              mobile: cust.mobile,
                            },
                          })
                        }
                      >
                        <Ionicons name="create-outline" size={14} color={colors.charcoal} style={{ marginRight: 4 }} />
                        <Text style={[styles.actionBtnText, { color: colors.charcoal }]}>{t('clients.edit')}</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[styles.actionBtn, { backgroundColor: colors.errorSoft, borderWidth: 1, borderColor: isDark ? 'rgba(255, 69, 58, 0.35)' : 'rgba(255, 69, 58, 0.25)' }]}
                        onPress={() => handleDeleteCustomer(cust.id, cust.name)}
                      >
                        <Ionicons name="trash-outline" size={14} color={colors.error} style={{ marginRight: 4 }} />
                        <Text style={[styles.actionBtnText, { color: colors.error }]}>{t('clients.archive')}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                )}
              </Card>
            );
          })
        )}
      </ScrollView>

      {/* 1. BORROWER PASSBOOK & PAYMENT HISTORY MODAL - Apple Sheet */}
      {historyModalCustomer && (
        <Modal
          visible={!!historyModalCustomer}
          animationType="slide"
          transparent
          onRequestClose={handleClosePassbook}
        >
          <View style={styles.modalOverlay}>
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={handleClosePassbook}
            />
            <View style={[styles.modalCard, { backgroundColor: colors.surface, maxHeight: '85%' }]}>
              {/* Apple Sheet Grabber Handle */}
              <View style={styles.grabberContainer}>
                <View style={[styles.grabber, { backgroundColor: colors.borderStrong }]} />
              </View>

              <View style={styles.modalHeader}>
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={[styles.modalTitle, { color: colors.charcoal }]}>{t('clients.passbookTitle')}</Text>
                  <Text style={[styles.modalSubtitle, { color: colors.primary }]}>
                    {historyModalCustomer.name} ({historyModalCustomer.customerCode}) • {historyModalCustomer.loanType}
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => handleDownloadPassbookPdf(historyModalCustomer)}
                  disabled={downloadingPdfId === historyModalCustomer.id}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    backgroundColor: isDark ? 'rgba(212, 175, 55, 0.18)' : '#FEF3C7',
                    borderColor: isDark ? 'rgba(212, 175, 55, 0.45)' : '#F59E0B',
                    borderWidth: 1,
                    paddingHorizontal: 10,
                    paddingVertical: 7,
                    borderRadius: radii.pill,
                    marginRight: 8,
                  }}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel="Download Passbook PDF"
                >
                  {downloadingPdfId === historyModalCustomer.id ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Ionicons name="download-outline" size={16} color={colors.primary} />
                  )}
                  <Text style={{ fontSize: 12, fontWeight: '800', color: colors.charcoal }}>
                    PDF
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleClosePassbook}
                  style={styles.closeBtn}
                  hitSlop={{ top: 15, bottom: 15, left: 15, right: 15 }}
                  accessibilityRole="button"
                  accessibilityLabel="Close Passbook"
                >
                  <Ionicons name="close" size={22} color={colors.charcoal} />
                </TouchableOpacity>
              </View>

              {/* Outstanding Balance Banner */}
              <View style={[styles.ledgerHeroBanner, { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.ledgerHeroLabel, { color: colors.primaryText }]}>{t('clients.remainingLabel')}</Text>
                  <Text style={[styles.ledgerHeroAmount, { color: colors.charcoal }]}>
                    ₹{((historyModalCustomer.outstandingPrincipalPaise || 0) / 100).toLocaleString('en-IN')}.00
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                    {t('clients.totalSanctioned')}: ₹{((historyModalCustomer.totalLoanPaise || 0) / 100).toLocaleString('en-IN')}
                  </Text>
                </View>
                <Button
                  title={t('clients.collect')}
                  size="sm"
                  variant="primary"
                  onPress={() => {
                    const c = historyModalCustomer;
                    handleClosePassbook();
                    navigateToCollect(c);
                  }}
                />
              </View>

              {/* Transactions Ledger List */}
              <Text style={[styles.sectionSubHead, { color: colors.textSecondary, marginTop: spacing[4] }]}>
                {t('clients.transactionsHeading')} ({historyModalCustomer.paymentHistory?.length || 0})
              </Text>

              <ScrollView style={{ marginTop: spacing[2], maxHeight: 320 }} showsVerticalScrollIndicator={false}>
                {!historyModalCustomer.paymentHistory || historyModalCustomer.paymentHistory.length === 0 ? (
                  <View style={{ padding: 24, alignItems: 'center' }}>
                    <Ionicons name="receipt-outline" size={32} color={colors.textSecondary} style={{ marginBottom: 8 }} />
                    <Text style={{ color: colors.charcoal, fontWeight: '600', fontSize: 15 }}>
                      {t('clients.noTxTitle')}
                    </Text>
                    <Text style={{ color: colors.textSecondary, fontSize: 13, marginTop: 4, textAlign: 'center' }}>
                      {t('clients.noTxSub')}
                    </Text>
                  </View>
                ) : (
                  historyModalCustomer.paymentHistory.map((tx, idx) => (
                    <View
                      key={tx.id || idx}
                      style={[
                        styles.txItemCard,
                        {
                          backgroundColor: isDark ? colors.surfaceElevated : colors.surface2,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View>
                          <Text style={[styles.txReceiptNo, { color: colors.primary }]}>
                            {tx.receiptNo}
                          </Text>
                          <Text style={[styles.txDate, { color: colors.textSecondary }]}>
                            {tx.collectedAt} • {tx.paymentMode} {tx.referenceNo ? `(${tx.referenceNo})` : ''}
                          </Text>
                        </View>
                        <View style={{ alignItems: 'flex-end' }}>
                          <Text style={[styles.txAmount, { color: colors.charcoal }]}>
                            -₹{((tx.amountPaise || 0) / 100).toLocaleString('en-IN')}.00
                          </Text>
                          <Badge label={tx.status || 'SETTLED'} variant="success" />
                        </View>
                      </View>

                      {/* Who Collected Field */}
                      <View style={[styles.txCollectorBox, { backgroundColor: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.03)' }]}>
                        <Text style={[styles.txCollectorText, { color: colors.charcoal }]}>
                          Collector: <Text style={{ fontWeight: '600' }}>{tx.collectedBy || 'Muthuvel (Sales1)'}</Text>
                        </Text>
                        <Text style={[styles.txCollectorBranch, { color: colors.textSecondary }]}>
                          Branch: {tx.branchName || 'Main Branch - Coimbatore'}
                        </Text>
                      </View>

                      {/* Previous Balance vs Balance After Payment */}
                      <View style={styles.txBalanceRow}>
                        <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                          Previous: ₹{((tx.previousBalancePaise || ((tx.balanceAfterPaise || 0) + (tx.amountPaise || 0))) / 100).toLocaleString('en-IN')}
                        </Text>
                        <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>
                          Remaining: ₹{((tx.balanceAfterPaise || 0) / 100).toLocaleString('en-IN')}
                        </Text>
                      </View>

                      {/* Allocation Split */}
                      <View style={[styles.txAllocationRow, { borderTopColor: colors.separator }]}>
                        <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                          Principal: <Text style={{ color: colors.success, fontWeight: '600' }}>₹{((tx.principalPaidPaise || 0) / 100).toFixed(2)}</Text>
                        </Text>
                        <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                          Interest: <Text style={{ color: colors.primary, fontWeight: '600' }}>₹{((tx.interestPaidPaise || 0) / 100).toFixed(2)}</Text>
                        </Text>
                      </View>
                    </View>
                  ))
                )}
              </ScrollView>

              <View style={{ flexDirection: 'row', gap: spacing[3], marginTop: spacing[4] }}>
                <Button
                  title={t('clients.downloadPdf')}
                  variant="primary"
                  icon={<Ionicons name="download-outline" size={16} color="#080808" />}
                  loading={downloadingPdfId === historyModalCustomer.id}
                  onPress={() => handleDownloadPassbookPdf(historyModalCustomer)}
                  style={{ flex: 1 }}
                />
                <Button
                  title={t('clients.closePassbook')}
                  variant="outline"
                  onPress={handleClosePassbook}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          </View>
        </Modal>
      )}

      {/* 2. CUSTOMER DOCUMENT MANAGEMENT MODAL - Apple Sheet */}
      {docModalCustomer && (
        <Modal
          visible={!!docModalCustomer}
          animationType="slide"
          transparent
          onRequestClose={() => setDocModalCustomer(null)}
        >
          <View style={styles.modalOverlay}>
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={() => setDocModalCustomer(null)}
            />
            <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
              <View style={styles.grabberContainer}>
                <View style={[styles.grabber, { backgroundColor: colors.borderStrong }]} />
              </View>

              <View style={styles.modalHeader}>
                <View>
                  <Text style={[styles.modalTitle, { color: colors.charcoal }]}>{t('clients.docVaultTitle')}</Text>
                  <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                    {docModalCustomer.name} ({docModalCustomer.customerCode})
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setDocModalCustomer(null)}>
                  <Ionicons name="close" size={24} color={colors.charcoal} />
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 380 }} showsVerticalScrollIndicator={false}>
                {docModalCustomer.documents.length === 0 ? (
                  <Text style={{ color: colors.textSecondary, padding: 16, textAlign: 'center' }}>
                    {t('clients.noDocs')}
                  </Text>
                ) : (
                  docModalCustomer.documents.map((doc: any, idx: number) => (
                    <View key={idx} style={[styles.modalDocRow, { borderBottomColor: colors.separator }]}>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={[styles.modalDocTitle, { color: colors.charcoal }]}>{doc.title}</Text>
                        <Text style={{ fontSize: 11, color: colors.success }}>
                          {doc.status} • {doc.fileName ? doc.fileName : t('clients.encryptedVault')}
                          {doc.uploadedAt ? ` (${doc.uploadedAt})` : ''}
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <TouchableOpacity
                          onPress={() =>
                            setPendingVaultUpload({
                              title: doc.title,
                              docType: doc.docType,
                              isReplace: true,
                            })
                          }
                          style={[
                            styles.removeDocBtn,
                            { backgroundColor: 'rgba(212,175,55,0.12)', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
                          ]}
                        >
                          <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '700' }}>Replace</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => handleRemoveDoc(doc.docType)}
                          style={styles.removeDocBtn}
                        >
                          <Text style={{ color: colors.error, fontSize: 12, fontWeight: '600' }}>{t('clients.remove')}</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </ScrollView>

              {pendingVaultUpload ? (
                <View style={{ marginTop: spacing[3], padding: spacing[3], borderRadius: radii.md, backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : '#F8FAFC', borderWidth: 1, borderColor: colors.border }}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.charcoal, marginBottom: 8 }}>
                    Select file source for: {pendingVaultUpload.title}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Button title="Camera" size="sm" variant="outline" onPress={() => handleVaultSourcePick('CAMERA')} style={{ flex: 1 }} />
                    <Button title="Gallery" size="sm" variant="outline" onPress={() => handleVaultSourcePick('GALLERY')} style={{ flex: 1 }} />
                    <Button title="PDF / File" size="sm" variant="primary" onPress={() => handleVaultSourcePick('FILE')} style={{ flex: 1 }} />
                  </View>
                  <TouchableOpacity onPress={() => setPendingVaultUpload(null)} style={{ alignSelf: 'center', marginTop: 8 }}>
                    <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>Cancel</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.modalActions}>
                  <Button
                    title="+ Bank Statement"
                    size="sm"
                    variant="outline"
                    onPress={() =>
                      setPendingVaultUpload({
                        title: 'Bank Statement (3-6 Months)',
                        docType: 'BANK_STATEMENT',
                        isReplace: false,
                      })
                    }
                    style={{ flex: 1 }}
                  />
                  <Button
                    title="+ Attach Photo / Bond"
                    size="sm"
                    variant="outline"
                    onPress={() =>
                      setPendingVaultUpload({
                        title: 'Customer / Bond Document',
                        docType: 'BOND_PAPERS',
                        isReplace: false,
                      })
                    }
                    style={{ flex: 1 }}
                  />
                </View>
              )}

              <Button
                title="Done"
                variant="primary"
                onPress={() => {
                  setPendingVaultUpload(null);
                  setDocModalCustomer(null);
                }}
                style={{ marginTop: spacing[4] }}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* 3. GLOBAL DOCUMENT HISTORY AUDIT MODAL */}
      <Modal
        visible={docHistoryModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setDocHistoryModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setDocHistoryModalVisible(false)}
          />
          <View style={[styles.modalCard, { backgroundColor: colors.surface, maxHeight: '85%' }]}>
            <View style={styles.grabberContainer}>
              <View style={[styles.grabber, { backgroundColor: colors.borderStrong }]} />
            </View>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: colors.charcoal }]}>Document History</Text>
                <Text style={[styles.modalSubtitle, { color: colors.textSecondary }]}>
                  Live audit log of all uploaded, replaced & removed files
                </Text>
              </View>
              <TouchableOpacity onPress={() => setDocHistoryModalVisible(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={22} color={colors.charcoal} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 400 }} showsVerticalScrollIndicator={false}>
              {docHistoryList.length === 0 ? (
                <View style={{ padding: 28, alignItems: 'center' }}>
                  <Ionicons name="folder-open-outline" size={32} color={colors.textSecondary} style={{ marginBottom: 8 }} />
                  <Text style={{ fontSize: 14, fontWeight: '600', color: colors.charcoal }}>
                    No document activity logged yet
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 4, textAlign: 'center' }}>
                    Uploading, replacing, or removing KYC & bond documents will automatically record here with timestamps.
                  </Text>
                </View>
              ) : (
                docHistoryList.map((item) => (
                  <View
                    key={item.id}
                    style={[
                      styles.modalDocRow,
                      { borderBottomColor: colors.separator, alignItems: 'flex-start' },
                    ]}
                  >
                    <View style={{ flex: 1, paddingRight: 8 }}>
                      <Text style={[styles.modalDocTitle, { color: colors.charcoal }]}>
                        {item.docTitle} • {item.customerName}
                      </Text>
                      <Text style={{ fontSize: 11.5, color: colors.textSecondary, marginTop: 2 }}>
                        File: {item.fileName} ({item.customerCode})
                      </Text>
                      <Text style={{ fontSize: 10.5, color: colors.textTertiary, marginTop: 2 }}>
                        {item.timestamp} • By {item.actor}
                      </Text>
                    </View>
                    <Badge
                      label={item.action}
                      variant={
                        item.action === 'UPLOADED'
                          ? 'success'
                          : item.action === 'REPLACED'
                          ? 'primary'
                          : 'warning'
                      }
                    />
                  </View>
                ))
              )}
            </ScrollView>

            <Button
              title="Close Document History"
              variant="outline"
              onPress={() => setDocHistoryModalVisible(false)}
              style={{ marginTop: spacing[4] }}
            />
          </View>
        </View>
      </Modal>

      {enachModalCustomer && (
        <EnachSetupModal
          visible={!!enachModalCustomer}
          borrowerName={enachModalCustomer.name}
          borrowerMobile={enachModalCustomer.mobile}
          bankSummary={
            enachModalCustomer.bankAccount?.accountNumber
              ? `${enachModalCustomer.bankAccount.bankName || 'Bank'} • A/C ${enachModalCustomer.bankAccount.accountNumber} (${enachModalCustomer.bankAccount.ifsc})`
              : undefined
          }
          defaultAmountRupees={Math.max(100, Math.round((enachModalCustomer.installmentAmountPaise || 50000) / 100))}
          defaultFrequency={
            (enachModalCustomer.loanType || '').toUpperCase().includes('DAILY')
              ? 'DAY'
              : (enachModalCustomer.loanType || '').toUpperCase().includes('WEEKLY')
              ? 'WEEK'
              : 'MONTH'
          }
          defaultCycles={12}
          loading={enachBusyId === enachModalCustomer.id}
          onClose={() => setEnachModalCustomer(null)}
          onConfirm={handleConfirmCustomerEnach}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  searchContainer: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[2],
    paddingBottom: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    borderRadius: 12,
    paddingHorizontal: spacing[3],
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  filterScroll: {
    marginTop: spacing[2],
    flexDirection: 'row',
  },
  filterPill: {
    paddingHorizontal: spacing[3] + 2,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  filterPillText: {
    fontSize: 12,
  },
  container: {
    padding: spacing[5],
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  emptySub: {
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
    maxWidth: 280,
  },
  customerCard: {
    marginVertical: 6,
    borderRadius: radii['2xl'],
    padding: spacing[4],
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 14, // Apple Squircle 14px
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '700',
  },
  customerHeaderInfo: {
    flex: 1,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    flexWrap: 'wrap',
  },
  custName: {
    fontSize: 15.5,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  custCode: {
    fontSize: 11,
    fontWeight: '500',
  },
  headerMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  custMeta: {
    fontSize: 11.5,
  },
  custMetaDot: {
    fontSize: 10,
    marginHorizontal: 1,
  },
  headerRightCol: {
    alignItems: 'flex-end',
    gap: 4,
  },
  dueBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.sm,
    alignItems: 'center',
  },
  dueBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  loanSummaryStrip: {
    borderRadius: radii.lg,
    padding: spacing[3],
    marginTop: spacing[3],
  },
  loanStripHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  loanTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 6,
  },
  loanTypeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  loanCodeText: {
    fontSize: 11,
  },
  repaidPercentText: {
    fontSize: 11.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  balanceDataRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 8,
  },
  balanceSubLabel: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  balanceValue: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginTop: 1,
    fontVariant: ['tabular-nums'],
  },
  sanctionedValue: {
    fontSize: 12.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  progressBarTrack: {
    height: 5,
    borderRadius: 2.5,
    overflow: 'hidden',
    width: '100%',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 2.5,
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: spacing[3],
    paddingTop: 2,
  },
  actionPassbookBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 38,
    borderRadius: radii.lg,
    borderWidth: 1,
    paddingHorizontal: 8,
  },
  actionPassbookText: {
    fontSize: 12,
    fontWeight: '700',
  },
  actionCollectBtn: {
    flex: 1.25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 38,
    borderRadius: radii.lg,
    paddingHorizontal: 10,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  actionCollectText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#080808',
  },
  actionDetailsToggle: {
    width: 38,
    height: 38,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expandedSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: spacing[3],
    paddingTop: spacing[3],
  },
  loanSummaryBox: {
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing[3],
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3.5,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(60,60,67,0.1)',
  },
  summaryLabel: {
    fontSize: 12,
  },
  summaryVal: {
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  subValue: {
    fontSize: 12,
    lineHeight: 16,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: spacing[3],
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radii.sm,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: radii.sheet, // 28px Apple Sheet
    borderTopRightRadius: radii.sheet,
    padding: spacing[5],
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
    borderBottomColor: 'rgba(60,60,67,0.15)',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  modalSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    marginTop: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ledgerHeroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[4],
    borderRadius: radii.xl,
    borderWidth: 1,
    marginTop: spacing[3],
  },
  ledgerHeroLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  ledgerHeroAmount: {
    fontSize: 24,
    fontWeight: '700',
    marginVertical: 2,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
  },
  sectionSubHead: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  txItemCard: {
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing[3],
    marginVertical: 4,
  },
  txReceiptNo: {
    fontSize: 13,
    fontWeight: '600',
  },
  txDate: {
    fontSize: 11,
    marginTop: 2,
  },
  txAmount: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.3,
  },
  txCollectorBox: {
    padding: 8,
    borderRadius: radii.sm,
    marginTop: 6,
  },
  txCollectorText: {
    fontSize: 11.5,
  },
  txCollectorBranch: {
    fontSize: 10.5,
    marginTop: 1,
  },
  txBalanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
    paddingTop: 4,
  },
  txAllocationRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingTop: 4,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  modalDocRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalDocTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  removeDocBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: spacing[3],
  },
});
