import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  StyleSheet,
  Switch,
  Image,
  Linking,
} from 'react-native';
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Badge } from '../components/Badge';
import { ThermalPrintModal, PrintJobData } from '../components/ThermalPrintModal';
import { EnachSetupModal, EnachScheduleConfig } from '../components/EnachSetupModal';
import { OfflineSyncQueue } from '../db/sync-queue';
import { useTheme } from '../features/theme/ThemeContext';
import { useAuth } from '../features/auth/AuthContext';
import { useLanguage } from '../features/i18n/LanguageContext';
import { CustomerStore } from '../features/customers/customerStore';
import { spacing, radii } from '@shared/theme/spacing';
import { formatPaiseToRupees, parseRupeesToPaise } from '@shared/theme/typography';
import {
  calculateSchedule,
  calculateBullionValuation,
  LoanCategory,
  CalculationMethod,
  RepaymentFrequency,
} from '@shared/finance/loan-engine';

export default function LoansScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ customerId?: string }>();
  const { colors, isDark } = useTheme();
  const { api } = useAuth();
  const { t } = useLanguage();

  // Screen View Mode: 'APPLY' vs 'ACTIVE_DIRECTORY'
  const [activeTab, setActiveTab] = useState<'CALCULATOR' | 'ACTIVE_LOANS'>('CALCULATOR');

  // Form Parameters
  const [loanType, setLoanType] = useState<LoanCategory>('DAILY');
  const [principalRupees, setPrincipalRupees] = useState('20000');
  const [printJob, setPrintJob] = useState<PrintJobData | null>(null);
  const [interestPercent, setInterestPercent] = useState('12');
  const [tenure, setTenure] = useState('100');
  const [tenureUnit, setTenureUnit] = useState<'DAYS' | 'WEEKS' | 'MONTHS'>('DAYS');
  const [calculationType, setCalculationType] = useState<CalculationMethod>('FLAT');
  const [repaymentFrequency, setRepaymentFrequency] = useState<RepaymentFrequency>('DAILY');

  // Penalty & GST Configuration
  const [penaltyType, setPenaltyType] = useState<'FIXED_DAILY' | 'PERCENTAGE_MONTHLY'>('FIXED_DAILY');
  const [penaltyValue, setPenaltyValue] = useState('10');
  const [gracePeriodDays, setGracePeriodDays] = useState('3');
  const [noGst, setNoGst] = useState(true);

  // Gold Appraisal State - Clean real-time inputs
  const [goldItemType, setGoldItemType] = useState('');
  const [goldGrams, setGoldGrams] = useState('');
  const [goldGrossWeight, setGoldGrossWeight] = useState('');
  const [goldStoneWeight, setGoldStoneWeight] = useState('');
  const [goldRatePerGram, setGoldRatePerGram] = useState('6850');
  const [goldKarat, setGoldKarat] = useState('22K');
  const [goldItemCount, setGoldItemCount] = useState('');
  const [goldVaultPacket, setGoldVaultPacket] = useState('');
  const [goldPhotosAttached, setGoldPhotosAttached] = useState(false);
  const [goldPhotoUri, setGoldPhotoUri] = useState<string | null>(null);
  const [extraMetalPhotoUris, setExtraMetalPhotoUris] = useState<string[]>([]);

  // Silver Appraisal State - Clean real-time inputs
  const [silverItemType, setSilverItemType] = useState('');
  const [silverGrams, setSilverGrams] = useState('');
  const [silverGrossWeight, setSilverGrossWeight] = useState('');
  const [silverStoneWeight, setSilverStoneWeight] = useState('');
  const [silverRatePerGram, setSilverRatePerGram] = useState('95');
  const [silverPurity, setSilverPurity] = useState('925');
  const [silverItemCount, setSilverItemCount] = useState('');
  const [silverVaultPacket, setSilverVaultPacket] = useState('');
  const [silverPhotosAttached, setSilverPhotosAttached] = useState(false);
  const [silverPhotoUri, setSilverPhotoUri] = useState<string | null>(null);

  // Vehicle State - Clean real-time inputs (Two Wheeler & Four Wheeler)
  const [vehicleReg, setVehicleReg] = useState('');
  const [vehicleMake, setVehicleMake] = useState('');
  const [vehicleModel, setVehicleModel] = useState('');
  const [vehicleYear, setVehicleYear] = useState('');
  const [vehicleRcNo, setVehicleRcNo] = useState('');
  const [vehicleInsuranceNo, setVehicleInsuranceNo] = useState('');
  const [vehicleQuotationRupees, setVehicleQuotationRupees] = useState('');
  const [downPaymentRupees, setDownPaymentRupees] = useState('');
  const [nachMandateRef, setNachMandateRef] = useState('');
  const [rcVerifying, setRcVerifying] = useState(false);
  const [enachLoading, setEnachLoading] = useState(false);
  const [enachStatusMsg, setEnachStatusMsg] = useState<string | null>(null);
  const [enachRefsByLoan, setEnachRefsByLoan] = useState<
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
  const [activeEnachLoanCode, setActiveEnachLoanCode] = useState<string | null>(null);
  const [enachModalTarget, setEnachModalTarget] = useState<{
    mode: 'CALCULATOR' | 'EXISTING';
    customerId?: string;
    loanCode?: string;
    borrowerName: string;
    borrowerMobile: string;
    bankSummary?: string;
    bankAccountNumber?: string;
    bankIfsc?: string;
    defaultAmountRupees: number;
    defaultFrequency: 'DAY' | 'WEEK' | 'MONTH';
    defaultCycles: number;
  } | null>(null);

  const handleActivateEnachForExistingLoan = async (loanItem: any) => {
    const existing = enachRefsByLoan[loanItem.loanCode];
    const b =
      customers.find((c) => c.id === loanItem.customerId || c.name === loanItem.customerName) ||
      customers[0];

    if (!existing?.subId) {
      setEnachModalTarget({
        mode: 'EXISTING',
        customerId: b?.id,
        loanCode: loanItem.loanCode,
        borrowerName: b?.name || loanItem.customerName || 'Borrower',
        borrowerMobile: b?.mobile || '9876543210',
        bankSummary: b?.bankAccount?.accountNumber
          ? `${b.bankAccount.bankName || 'Bank'} • A/C ${b.bankAccount.accountNumber} (${b.bankAccount.ifsc})`
          : undefined,
        bankAccountNumber: b?.bankAccount?.accountNumber,
        bankIfsc: b?.bankAccount?.ifsc,
        defaultAmountRupees: Math.max(100, Math.round((loanItem.dueTodayPaise || 50000) / 100)),
        defaultFrequency: loanItem.type === 'DAILY' ? 'DAY' : loanItem.type === 'WEEKLY' ? 'WEEK' : 'MONTH',
        defaultCycles: 12,
      });
      return;
    }

    setActiveEnachLoanCode(loanItem.loanCode);
    try {
      const res = await api.get<any>(`/payments/cashfree/enach-status/${existing.subId}`);
      const payload = res?.data || res;
      const nextStatus = payload?.status || existing.status;
      const authUrl = payload?.authUrl || existing.authUrl;
      setEnachRefsByLoan((prev) => ({
        ...prev,
        [loanItem.loanCode]: {
          ...existing,
          subId: existing.subId,
          status: nextStatus,
          authUrl,
        },
      }));
      if (b) {
        const updatedCustomer = {
          ...b,
          loanMeta: {
            ...(b.loanMeta || {}),
            nachMandateRef: existing.subId,
            nachStatus: nextStatus,
          },
        };
        await CustomerStore.updateCustomer(updatedCustomer);
        setCustomers((prev) => prev.map((c) => (c.id === b.id ? updatedCustomer : c)));
      }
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
        `Loan: ${loanItem.loanCode}\nSubscription ID: ${existing.subId}\nStatus: ${nextStatus}\nAuth: ${payload?.authorizationStatus || 'PENDING'}${scheduleLine}`,
        buttons
      );
    } catch (err: any) {
      Alert.alert('Cashfree eNACH Error', err?.message || 'Could not reach Cashfree Subscriptions API.');
    } finally {
      setActiveEnachLoanCode(null);
    }
  };

  const handleActivateEnach = async () => {
    const b = selectedCustomer || customers[0];
    if (!b) {
      Alert.alert('Borrower Required', 'Please select a borrower account first.');
      return;
    }
    setEnachModalTarget({
      mode: 'CALCULATOR',
      customerId: b.id,
      borrowerName: b.name,
      borrowerMobile: b.mobile,
      bankSummary: b.bankAccount?.accountNumber
        ? `${b.bankAccount.bankName || 'Bank'} • A/C ${b.bankAccount.accountNumber} (${b.bankAccount.ifsc})`
        : undefined,
      bankAccountNumber: b.bankAccount?.accountNumber,
      bankIfsc: b.bankAccount?.ifsc,
      defaultAmountRupees: Math.max(100, Math.round((preview.installmentAmountPaise || 50000) / 100)),
      defaultFrequency: repaymentFrequency === 'DAILY' ? 'DAY' : repaymentFrequency === 'WEEKLY' ? 'WEEK' : 'MONTH',
      defaultCycles: Math.max(1, parseInt(tenure || '12', 10) || 12),
    });
  };

  const handleConfirmLoanEnach = async (cfg: EnachScheduleConfig) => {
    if (!enachModalTarget) return;
    setEnachLoading(true);
    try {
      const res = await api.post<any>('/payments/cashfree/enach', {
        customerName: enachModalTarget.borrowerName,
        customerPhone: enachModalTarget.borrowerMobile,
        amountRupees: cfg.amountRupees,
        maxAmountRupees: cfg.amountRupees * 2,
        cycles: cfg.cycles,
        intervalType: cfg.intervalType,
        firstChargeDate: cfg.firstChargeDate,
        bankAccountNumber: enachModalTarget.bankAccountNumber || undefined,
        bankIfsc: enachModalTarget.bankIfsc || undefined,
      });
      const payload = res?.data || res;
      if (payload?.subscriptionId) {
        const nextStatus = payload.status || 'INITIALIZED';
        const authUrl = payload.authUrl;
        setNachMandateRef(payload.subscriptionId);

        const targetCust = customers.find(
          (c) => c.id === enachModalTarget.customerId || c.name === enachModalTarget.borrowerName
        );
        if (targetCust) {
          const updatedCustomer = {
            ...targetCust,
            loanMeta: {
              ...(targetCust.loanMeta || {}),
              nachMandateRef: payload.subscriptionId,
              nachStatus: nextStatus,
              nachAmountRupees: cfg.amountRupees,
              nachFirstChargeDate: cfg.firstChargeDate,
              nachIntervalType: cfg.intervalType,
              nachCfId: payload.cfSubscriptionId ? String(payload.cfSubscriptionId) : undefined,
            },
          };
          await CustomerStore.updateCustomer(updatedCustomer);
          setCustomers((prev) => prev.map((c) => (c.id === targetCust.id ? updatedCustomer : c)));
        }

        if (enachModalTarget.mode === 'EXISTING' && enachModalTarget.loanCode) {
          setEnachRefsByLoan((prev) => ({
            ...prev,
            [enachModalTarget.loanCode!]: {
              subId: payload.subscriptionId,
              status: nextStatus,
              authUrl,
              amountRupees: cfg.amountRupees,
              firstChargeDate: cfg.firstChargeDate,
              intervalType: cfg.intervalType,
            },
          }));
        } else {
          setEnachStatusMsg(
            `eNACH: ₹${cfg.amountRupees} (${cfg.intervalType}) starting ${cfg.firstChargeDate} • ${payload.subscriptionId}`
          );
        }
        setEnachModalTarget(null);
        const buttons: any[] = [{ text: 'OK' }];
        if (authUrl) {
          buttons.push({
            text: 'Open Mandate Auth Page',
            onPress: () => Linking.openURL(authUrl),
          });
        }
        Alert.alert(
          'Cashfree eNACH Scheduled ✓',
          `Auto-Debit: ₹${cfg.amountRupees} (${cfg.intervalType})\nFirst Debit: ${cfg.firstChargeDate} (${cfg.cycles} cycles)\nSubscription: ${payload.subscriptionId}\nCF ID: ${payload.cfSubscriptionId || '-'}`,
          buttons
        );
      } else {
        Alert.alert('eNACH Notice', payload?.message || 'Unable to initialize eNACH mandate.');
      }
    } catch (err: any) {
      Alert.alert('Cashfree eNACH Error', err?.message || 'Could not reach Cashfree Subscriptions API.');
    } finally {
      setEnachLoading(false);
    }
  };

  const handleVerifyVehicleRc = async () => {
    if (!vehicleReg.trim()) {
      Alert.alert('Reg Number Required', 'Please enter vehicle registration number (e.g. TN38AB1234) first.');
      return;
    }
    setRcVerifying(true);
    try {
      const res = await api.post<any>('/kyc/verify-rc', {
        vehicleNumber: vehicleReg.trim().toUpperCase(),
      });
      const payload = res?.data || res;
      if (payload?.makerModel && !vehicleModel) setVehicleModel(payload.makerModel);
      if (payload?.insurancePolicyNo && !vehicleInsuranceNo) setVehicleInsuranceNo(payload.insurancePolicyNo);
      Alert.alert(
        'Vehicle RC Verification',
        payload?.valid
          ? `Owner: ${payload.ownerName}\nClass: ${payload.vehicleClass}\nStatus: ${payload.rcStatus}`
          : payload?.message || 'RC lookup completed.'
      );
    } catch (err: any) {
      Alert.alert('RC Lookup Notice', err?.message || 'Could not reach Cashfree RC service.');
    } finally {
      setRcVerifying(false);
    }
  };

  // Finance Charges & Schedule Dates
  const [processingChargesRupees, setProcessingChargesRupees] = useState('0');
  const [loanStartDate, setLoanStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [loanMaturityDate, setLoanMaturityDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 100);
    return d.toISOString().slice(0, 10);
  });

  // Business State - Clean real-time inputs
  const [businessName, setBusinessName] = useState('');
  const [businessType, setBusinessType] = useState('');

  // Property State - Clean real-time inputs
  const [propertySurvey, setPropertySurvey] = useState('');
  const [propertyAddress, setPropertyAddress] = useState('');

  // Photo Capture Handlers for Collateral
  const handlePickGoldPhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Camera Permission Required', 'Please allow camera permission to capture gold pledge photos.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.85,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setGoldPhotoUri(result.assets[0].uri);
        setGoldPhotosAttached(true);
      }
    } catch {
      // Fallback to gallery
      try {
        const libResult = await ImagePicker.launchImageLibraryAsync({ quality: 0.85 });
        if (!libResult.canceled && libResult.assets && libResult.assets.length > 0) {
          setGoldPhotoUri(libResult.assets[0].uri);
          setGoldPhotosAttached(true);
        }
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Unable to open camera/gallery.');
      }
    }
  };

  const handlePickSilverPhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Camera Permission Required', 'Please allow camera permission to capture silver pledge photos.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.85,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        setSilverPhotoUri(result.assets[0].uri);
        setSilverPhotosAttached(true);
      }
    } catch {
      try {
        const libResult = await ImagePicker.launchImageLibraryAsync({ quality: 0.85 });
        if (!libResult.canceled && libResult.assets && libResult.assets.length > 0) {
          setSilverPhotoUri(libResult.assets[0].uri);
          setSilverPhotosAttached(true);
        }
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Unable to open camera/gallery.');
      }
    }
  };

  const handlePickExtraMetalPhoto = async () => {
    try {
      const libResult = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 0.8,
      });
      if (!libResult.canceled && libResult.assets && libResult.assets.length > 0) {
        setExtraMetalPhotoUris((prev) => [...prev, libResult.assets[0].uri]);
      }
    } catch (err: any) {
      Alert.alert('Photo Error', err?.message || 'Unable to select additional photo.');
    }
  };

  // Submission State
  const [submittedLoan, setSubmittedLoan] = useState<any | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Legal PDF Forms Viewer Modal State
  const [legalDocModalVisible, setLegalDocModalVisible] = useState(false);
  const [selectedLegalDoc, setSelectedLegalDoc] = useState<string>('AGREEMENT');
  const [loanSearch, setLoanSearch] = useState('');

  // Borrower Selection State for Loan Application
  const [customers, setCustomers] = useState<any[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [customerModalVisible, setCustomerModalVisible] = useState(false);
  const [borrowerSearch, setBorrowerSearch] = useState('');

  const loadBorrowers = useCallback(async () => {
    const list = await CustomerStore.getCustomers(api);
    setCustomers(list);
    const hydratedRefs: Record<
      string,
      {
        subId: string;
        status: string;
        amountRupees?: number;
        firstChargeDate?: string;
        intervalType?: string;
      }
    > = {};
    list.forEach((c) => {
      if (c.loanMeta?.nachMandateRef?.startsWith('SUB_')) {
        const key = c.loanCode || 'LN-001';
        hydratedRefs[key] = {
          subId: c.loanMeta.nachMandateRef,
          status: c.loanMeta.nachStatus || 'INITIALIZED',
          amountRupees: c.loanMeta.nachAmountRupees,
          firstChargeDate: c.loanMeta.nachFirstChargeDate,
          intervalType: c.loanMeta.nachIntervalType,
        };
      }
    });
    if (Object.keys(hydratedRefs).length > 0) {
      setEnachRefsByLoan((prev) => ({ ...hydratedRefs, ...prev }));
    }
    if (params.customerId && list.some((c) => c.id === params.customerId)) {
      setSelectedCustomerId(params.customerId);
    } else if (list.length > 0 && !selectedCustomerId) {
      setSelectedCustomerId(list[0].id);
    }
  }, [api, selectedCustomerId, params.customerId]);

  useFocusEffect(
    useCallback(() => {
      loadBorrowers();
    }, [loadBorrowers])
  );

  const selectedCustomer = useMemo(() => {
    return customers.find((c) => c.id === selectedCustomerId) || customers[0] || null;
  }, [customers, selectedCustomerId]);

  const filteredBorrowers = useMemo(() => {
    if (!borrowerSearch.trim()) return customers;
    const q = borrowerSearch.toLowerCase().trim();
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.mobile.includes(q) ||
        c.customerCode.toLowerCase().includes(q)
    );
  }, [customers, borrowerSearch]);

  // Compute live preview using shared financial calculation engine
  const preview = useMemo(() => {
    const pPaise = parseRupeesToPaise(principalRupees);
    const rate = parseFloat(interestPercent) || 0;
    const t = parseInt(tenure, 10) || 1;

    try {
      const result = calculateSchedule({
        principalPaise: pPaise,
        annualRatePercent: rate,
        tenure: t,
        tenureUnit,
        calculationMethod: calculationType,
        repaymentFrequency,
      });

      return {
        principalPaise: pPaise,
        totalInterestPaise: result.totalInterestPaise,
        totalPayablePaise: result.totalPayablePaise,
        installmentAmountPaise: result.installmentAmountPaise,
        schedule: result.schedule,
      };
    } catch {
      return {
        principalPaise: pPaise,
        totalInterestPaise: 0,
        totalPayablePaise: pPaise,
        installmentAmountPaise: 0,
        schedule: [],
      };
    }
  }, [principalRupees, interestPercent, tenure, tenureUnit, calculationType, repaymentFrequency]);

  // Gold Bullion Valuation (Statutory max 75% LTV)
  const goldValuation = useMemo(() => {
    const grams = parseFloat(goldGrams) || 0;
    const ratePaise = (parseFloat(goldRatePerGram) || 0) * 100;
    return calculateBullionValuation([{ netWeightGrams: grams, ratePerGramPaise: ratePaise }], 75, 'GOLD');
  }, [goldGrams, goldRatePerGram]);

  // Silver Bullion Valuation (Statutory max 70% LTV)
  const silverValuation = useMemo(() => {
    const grams = parseFloat(silverGrams) || 0;
    const ratePaise = (parseFloat(silverRatePerGram) || 0) * 100;
    return calculateBullionValuation([{ netWeightGrams: grams, ratePerGramPaise: ratePaise }], 70, 'SILVER');
  }, [silverGrams, silverRatePerGram]);

  const selectCategory = (id: LoanCategory) => {
    setLoanType(id);
    setErrorMessage(null);

    if (id === 'DAILY') {
      setTenure('100');
      setTenureUnit('DAYS');
      setRepaymentFrequency('DAILY');
      setCalculationType('FLAT');
      setInterestPercent('12');
      setPrincipalRupees('20000');
    } else if (id === 'WEEKLY') {
      setTenure('25');
      setTenureUnit('WEEKS');
      setRepaymentFrequency('WEEKLY');
      setCalculationType('FLAT');
      setInterestPercent('14');
      setPrincipalRupees('30000');
    } else if (id === 'MONTHLY') {
      setTenure('12');
      setTenureUnit('MONTHS');
      setRepaymentFrequency('MONTHLY');
      setCalculationType('REDUCING');
      setInterestPercent('15');
      setPrincipalRupees('50000');
    } else if (id === 'METAL') {
      setTenure('12');
      setTenureUnit('MONTHS');
      setRepaymentFrequency('MONTHLY');
      setCalculationType('FLAT');
      setInterestPercent('11');
      setPrincipalRupees('50000');
    } else if (id === 'SILVER') {
      setTenure('12');
      setTenureUnit('MONTHS');
      setRepaymentFrequency('MONTHLY');
      setCalculationType('FLAT');
      setInterestPercent('12');
      setPrincipalRupees('10000');
    } else if (id === 'TWO_WHEELER') {
      setTenure('24');
      setTenureUnit('MONTHS');
      setRepaymentFrequency('MONTHLY');
      setCalculationType('REDUCING');
      setInterestPercent('13.5');
      setPrincipalRupees('60000');
    } else if (id === 'FOUR_WHEELER') {
      setTenure('36');
      setTenureUnit('MONTHS');
      setRepaymentFrequency('MONTHLY');
      setCalculationType('REDUCING');
      setInterestPercent('12.5');
      setPrincipalRupees('250000');
    } else if (id === 'BUSINESS') {
      setTenure('12');
      setTenureUnit('MONTHS');
      setRepaymentFrequency('MONTHLY');
      setCalculationType('REDUCING');
      setInterestPercent('15');
      setPrincipalRupees('100000');
    } else if (id === 'PROPERTY') {
      setTenure('60');
      setTenureUnit('MONTHS');
      setRepaymentFrequency('MONTHLY');
      setCalculationType('REDUCING');
      setInterestPercent('11.5');
      setPrincipalRupees('500000');
    } else {
      setTenure('18');
      setTenureUnit('MONTHS');
      setRepaymentFrequency('MONTHLY');
      setCalculationType('REDUCING');
      setInterestPercent('16');
      setPrincipalRupees('40000');
    }
  };

  const handleApply = async () => {
    setErrorMessage(null);
    const pPaise = parseRupeesToPaise(principalRupees);

    if (!pPaise || pPaise <= 0) {
      setErrorMessage('Please enter a valid loan principal amount (₹).');
      return;
    }

    // Gold 75% LTV check
    if (loanType === 'METAL') {
      if (pPaise > goldValuation.maxSanctionLoanPaise) {
        setErrorMessage(
          `75% Gold LTV Ceiling Exceeded: Principal ${formatPaiseToRupees(pPaise)} exceeds statutory 75% ceiling of ${formatPaiseToRupees(goldValuation.maxSanctionLoanPaise)}.`
        );
        return;
      }
    }

    // Silver 70% LTV check
    if (loanType === 'SILVER') {
      if (pPaise > silverValuation.maxSanctionLoanPaise) {
        setErrorMessage(
          `70% Silver LTV Ceiling Exceeded: Principal ${formatPaiseToRupees(pPaise)} exceeds statutory 70% ceiling of ${formatPaiseToRupees(silverValuation.maxSanctionLoanPaise)}.`
        );
        return;
      }
    }

    let loanCode = `LN-${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}-${Math.floor(10000 + Math.random() * 90000)}`;

    const applicationPayload = {
      type: 'LOAN_APPLICATION',
      loanCode,
      customerId: selectedCustomer?.id || 'cust-1',
      loanType,
      principalPaise: pPaise,
      interestRatePercent: parseFloat(interestPercent) || 0,
      tenure: parseInt(tenure, 10) || 1,
      tenureUnit,
      calculationType,
      repaymentFrequency,
      totalInterestPaise: preview.totalInterestPaise,
      totalPayablePaise: preview.totalPayablePaise,
      installmentAmountPaise: preview.installmentAmountPaise,
      penaltyType,
      penaltyValue: penaltyType === 'FIXED_DAILY' ? (parseFloat(penaltyValue) || 10) * 100 : parseFloat(penaltyValue) || 2,
      gracePeriodDays: parseInt(gracePeriodDays, 10) || 0,
      noGst,
      processingChargesPaise: parseRupeesToPaise(processingChargesRupees || '0'),
      loanStartDate,
      loanMaturityDate,
      collateral:
        loanType === 'METAL'
          ? { metalType: 'GOLD', itemType: goldItemType, karat: goldKarat, grossGrams: goldGrossWeight, stoneGrams: goldStoneWeight, netGrams: goldGrams, valuationPaise: goldValuation.totalValuationPaise, vaultPacket: goldVaultPacket, extraPhotoCount: extraMetalPhotoUris.length }
          : loanType === 'SILVER'
          ? { metalType: 'SILVER', itemType: silverItemType, purity: silverPurity, grossGrams: silverGrossWeight, stoneGrams: silverStoneWeight, netGrams: silverGrams, valuationPaise: silverValuation.totalValuationPaise, vaultPacket: silverVaultPacket, extraPhotoCount: extraMetalPhotoUris.length }
          : loanType === 'TWO_WHEELER' || loanType === 'FOUR_WHEELER'
          ? { registrationNumber: vehicleReg, make: vehicleMake, model: vehicleModel, year: vehicleYear, rcBookNo: vehicleRcNo, insuranceNo: vehicleInsuranceNo, quotationPaise: parseRupeesToPaise(vehicleQuotationRupees || '0'), downPaymentPaise: parseRupeesToPaise(downPaymentRupees || '0'), nachMandateRef }
          : loanType === 'BUSINESS'
          ? { businessName, businessType }
          : loanType === 'PROPERTY'
          ? { surveyNumber: propertySurvey, address: propertyAddress }
          : null,
      appliedAt: new Date().toISOString(),
    };

    try {
      const res = await api.post<any>('/loans', {
        customerId: applicationPayload.customerId,
        loanType: applicationPayload.loanType,
        principalPaise: pPaise,
        interestRatePercent: parseFloat(interestPercent) || 12,
        tenure: parseInt(tenure, 10) || 100,
        tenureUnit,
        calculationType,
        repaymentFrequency,
      });
      if (res?.success && res?.data?.loanCode) {
        loanCode = res.data.loanCode;
      }
    } catch {
      await OfflineSyncQueue.enqueue('LOAN', applicationPayload);
    }

    // Link loan directly to selected customer's reactive ledger in CustomerStore
    if (selectedCustomer) {
      await CustomerStore.addLoanToCustomer(selectedCustomer.id, {
        loanCode,
        loanType: `${loanType} Loan #${loanCode.slice(-4)}`,
        principalPaise: pPaise,
        totalPayablePaise: preview.totalPayablePaise,
        installmentAmountPaise: preview.installmentAmountPaise,
        frequency: repaymentFrequency,
        loanMeta: {
          interestRatePercent: parseFloat(interestPercent) || 0,
          tenure: parseInt(tenure, 10) || 1,
          tenureUnit,
          startDate: loanStartDate,
          maturityDate: loanMaturityDate,
          processingChargesPaise: parseRupeesToPaise(processingChargesRupees || '0'),
          vehicleReg: vehicleReg || undefined,
          vehicleRcNo: vehicleRcNo || undefined,
          vehicleInsuranceNo: vehicleInsuranceNo || undefined,
          vehicleQuotationPaise: parseRupeesToPaise(vehicleQuotationRupees || '0') || undefined,
          downPaymentPaise: parseRupeesToPaise(downPaymentRupees || '0') || undefined,
          nachMandateRef: nachMandateRef || undefined,
          metalType: loanType === 'METAL' ? 'GOLD' : loanType === 'SILVER' ? 'SILVER' : undefined,
          netGrams: loanType === 'METAL' ? goldGrams : loanType === 'SILVER' ? silverGrams : undefined,
          karat: loanType === 'METAL' ? goldKarat : loanType === 'SILVER' ? silverPurity : undefined,
          valuationPaise: loanType === 'METAL' ? goldValuation.totalValuationPaise : loanType === 'SILVER' ? silverValuation.totalValuationPaise : undefined,
          vaultPacket: loanType === 'METAL' ? goldVaultPacket : loanType === 'SILVER' ? silverVaultPacket : undefined,
        },
      });
    }

    setSubmittedLoan({
      loanCode,
      customerId: selectedCustomer?.id,
      customerName: selectedCustomer?.name || 'Borrower Account',
      loanType,
      principalPaise: pPaise,
      installmentAmountPaise: preview.installmentAmountPaise,
      totalPayablePaise: preview.totalPayablePaise,
      totalInterestPaise: preview.totalInterestPaise,
      tenure,
      tenureUnit,
      frequency: repaymentFrequency === 'DAILY' ? 'day' : repaymentFrequency === 'WEEKLY' ? 'week' : 'month',
      time: new Date().toLocaleTimeString(),
    });
  };

  const [liveLoans, setLiveLoans] = useState<any[]>([]);
  const [activeLegalLoan, setActiveLegalLoan] = useState<{
    loanId?: string;
    loanCode: string;
    customerId?: string;
    customerName: string;
  } | null>(null);
  const [noticeIssuing, setNoticeIssuing] = useState(false);
  const [issuedNoticeCode, setIssuedNoticeCode] = useState<string | null>(null);

  const handleDispatchNotice = async (docHeading: string, docBody: string, borrowerMobile?: string) => {
    setNoticeIssuing(true);
    let noticeCode = `NOT-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;
    const backendLoanId = activeLegalLoan?.loanId;
    const noticeTypeMap: Record<string, string> = {
      OVERDUE_NOTICE: 'LEGAL_DEMAND_138',
      PAWN_TICKET: 'REMINDER_7_DAYS',
      PLEDGE_FORM: 'REMINDER_15_DAYS',
      RELEASE_FORM: 'REMINDER_15_DAYS',
      NOC: 'REMINDER_7_DAYS',
      LOAN_CLOSURE: 'REMINDER_7_DAYS',
    };
    const mappedType = noticeTypeMap[selectedLegalDoc] || 'LEGAL_DEMAND_138';

    if (backendLoanId && /^[a-f0-9]{24}$/i.test(backendLoanId) && api.isAuthenticated()) {
      try {
        const res = await api.post<any>('/notices/generate', {
          loanId: backendLoanId,
          noticeType: mappedType,
          sentVia: 'WHATSAPP',
        });
        const code = (res as any)?.data?.noticeCode || (res as any)?.noticeCode;
        if (code) noticeCode = code;
      } catch (err) {
        console.warn('Notice API save fallback:', err);
      }
    }

    setIssuedNoticeCode(noticeCode);
    setNoticeIssuing(false);

    const rawPhone = (borrowerMobile || '').replace(/[^0-9]/g, '');
    const cleanPhone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone;
    const waText = `*SHRI AMUDHA SMALL FINANCE*\n*${docHeading}*\nRef: ${noticeCode}\n\n${docBody}\n\n_Issued officially by Shri Amudha Small Finance._`;
    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(waText)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(waText)}`;

    Alert.alert(
      'Notice / Certificate Logged ✓',
      `Reference: ${noticeCode}\nType: ${docHeading}\nRecorded in notice register.`,
      [
        { text: 'OK' },
        {
          text: 'Send via WhatsApp',
          onPress: () => Linking.openURL(waUrl).catch(() => Alert.alert('WhatsApp', 'Could not launch WhatsApp.')),
        },
      ]
    );
  };

  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      (async () => {
        if (api.isAuthenticated()) {
          try {
            const res = await api.get<any>('/loans?limit=50');
            if (mounted && res?.success && res?.data?.items && res.data.items.length > 0) {
              const mappedFromApi = res.data.items.map((l: any) => ({
                loanId: l._id || l.id,
                loanCode: l.loanCode,
                customerName: l.customerId?.fullName || 'Borrower Account',
                customerId: l.customerId?._id || l.customerId,
                type: l.loanType,
                principalPaise: l.principalPaise,
                totalPayablePaise: l.totalPayablePaise,
                paidPaise: Math.max(
                  0,
                  l.totalPayablePaise - (l.outstandingPrincipalPaise + l.outstandingInterestPaise)
                ),
                outstandingPaise: l.outstandingPrincipalPaise + l.outstandingInterestPaise,
                dueTodayPaise: l.installmentAmountPaise,
                status: l.status,
                nextDueDate: 'Due Active',
                penaltyPaise: 0,
              }));
              setLiveLoans(mappedFromApi);
              return;
            }
          } catch (err) {
            console.warn('Live backend /loans fetch error, using local store:', err);
          }
        }

        const custs = await CustomerStore.getCustomers(api);
        if (!mounted) return;
        const mapped = custs.map((c) => {
          const totalPayable = c.totalLoanPaise || 0;
          const outstanding = c.outstandingPrincipalPaise || 0;
          const paid = Math.max(0, totalPayable - outstanding);
          return {
            loanCode: c.loanCode || 'LN-001',
            customerName: c.name,
            customerId: c.id,
            type: c.loanType.toUpperCase().includes('DAILY')
              ? 'DAILY'
              : c.loanType.toUpperCase().includes('WEEKLY')
              ? 'WEEKLY'
              : c.loanType.toUpperCase().includes('GOLD')
              ? 'METAL'
              : 'FOUR_WHEELER',
            principalPaise: c.disbursedPrincipalPaise || c.totalLoanPaise,
            totalPayablePaise: totalPayable,
            paidPaise: paid,
            outstandingPaise: outstanding,
            dueTodayPaise: c.duePaise,
            status: c.duePaise > 0 ? 'ACTIVE' : 'ACTIVE',
            nextDueDate: c.duePaise > 0 ? 'Due Today' : 'Paid Today',
            penaltyPaise: 0,
          };
        });
        setLiveLoans(mapped);
      })();
      return () => {
        mounted = false;
      };
    }, [api])
  );

  const filteredActiveLoans = useMemo(() => {
    const source = liveLoans;
    if (!loanSearch.trim()) return source;
    const q = loanSearch.toLowerCase().trim();
    return source.filter(
      (l) =>
        l.customerName.toLowerCase().includes(q) ||
        l.loanCode.toLowerCase().includes(q) ||
        l.type.toLowerCase().includes(q) ||
        l.status.toLowerCase().includes(q)
    );
  }, [liveLoans, loanSearch]);

  const categoryIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
    DAILY: 'calendar-outline',
    WEEKLY: 'today-outline',
    MONTHLY: 'wallet-outline',
    TWO_WHEELER: 'bicycle-outline',
    FOUR_WHEELER: 'car-sport-outline',
    METAL: 'cube-outline',
    SILVER: 'shield-outline',
    PERSONAL: 'person-outline',
    BUSINESS: 'briefcase-outline',
    PROPERTY: 'home-outline',
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <Header
        title={t('loans.title')}
        subtitle={t('loans.subtitle')}
        onBack={() => router.back()}
        rightAction={
          <Button
            title={t('loans.legalForms')}
            size="sm"
            variant="outline"
            icon={<Ionicons name="document-text-outline" size={14} color={colors.primary} />}
            onPress={() => setLegalDocModalVisible(true)}
          />
        }
      />

      {/* Primary Navigation Segmented Control */}
      <View style={[styles.topTabsBar, { backgroundColor: colors.surface, borderBottomColor: colors.separator }]}>
        <View style={[styles.segmentedControl, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#E5E5EA' }]}>
          <TouchableOpacity
            onPress={() => setActiveTab('CALCULATOR')}
            style={[
              styles.segmentBtn,
              activeTab === 'CALCULATOR' && [
                styles.segmentBtnActive,
                { backgroundColor: isDark ? '#2C2C2E' : '#FFFFFF' },
              ],
            ]}
            activeOpacity={0.8}
          >
            <Ionicons
              name="calculator"
              size={15}
              color={activeTab === 'CALCULATOR' ? colors.primary : colors.textSecondary}
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.segmentBtnText,
                {
                  color: activeTab === 'CALCULATOR' ? colors.charcoal : colors.textSecondary,
                  fontWeight: activeTab === 'CALCULATOR' ? '600' : '500',
                },
              ]}
            >
              {t('loans.calcTab')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('ACTIVE_LOANS')}
            style={[
              styles.segmentBtn,
              activeTab === 'ACTIVE_LOANS' && [
                styles.segmentBtnActive,
                { backgroundColor: isDark ? '#2C2C2E' : '#FFFFFF' },
              ],
            ]}
            activeOpacity={0.8}
          >
            <Ionicons
              name="layers"
              size={15}
              color={activeTab === 'ACTIVE_LOANS' ? colors.primary : colors.textSecondary}
              style={{ marginRight: 6 }}
            />
            <Text
              style={[
                styles.segmentBtnText,
                {
                  color: activeTab === 'ACTIVE_LOANS' ? colors.charcoal : colors.textSecondary,
                  fontWeight: activeTab === 'ACTIVE_LOANS' ? '600' : '500',
                },
              ]}
            >
              {t('loans.activeTab')} ({filteredActiveLoans.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: 110 }]}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'ACTIVE_LOANS' ? (
          /* Active Loans Portfolio View */
          <View>
            <View style={[styles.searchWrapper, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
              <Ionicons name="search-outline" size={18} color={colors.textSecondary} style={{ marginRight: 8 }} />
              <Input
                label=""
                value={loanSearch}
                onChangeText={setLoanSearch}
                placeholder={t('loans.searchPlaceholder')}
                containerStyle={{ flex: 1, marginVertical: 0 }}
              />
            </View>

            {filteredActiveLoans.length === 0 ? (
              <Card style={{ alignItems: 'center', padding: 24 }}>
                <Text style={{ color: colors.charcoal, fontWeight: '700', fontSize: 15 }}>{t('loans.noLoans')}</Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12, marginTop: 4, textAlign: 'center' }}>
                  No matching loans yet. Switch to New Loan Sanction to issue a new loan.
                </Text>
              </Card>
            ) : (
              filteredActiveLoans.map((l) => (
                <Card key={l.loanCode} style={styles.activeLoanCard}>
                  <View style={styles.loanRowHeader}>
                    <View>
                      <Text style={[styles.loanCodeBadge, { color: colors.primary }]}>{l.loanCode}</Text>
                      <Text style={[styles.custNameHead, { color: colors.charcoal }]}>{l.customerName}</Text>
                      <Text style={{ fontSize: 11.5, color: colors.textSecondary, marginTop: 2 }}>
                        Category: {l.type.replace('_', ' ')} • Schedule: {l.nextDueDate}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Badge
                        label={l.status === 'OVERDUE' ? 'OVERDUE' : 'ACTIVE'}
                        variant={l.status === 'OVERDUE' ? 'danger' : 'success'}
                      />
                      <Text style={[styles.dueAmountText, { color: l.status === 'OVERDUE' ? colors.error : colors.charcoal }]}>
                        Due: {formatPaiseToRupees(l.dueTodayPaise, false)}
                      </Text>
                    </View>
                  </View>

                  {/* Progress Bar */}
                  <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}>
                    <View
                      style={[
                        styles.progressBar,
                        {
                          width: `${l.totalPayablePaise > 0 ? Math.min(100, Math.round((l.paidPaise / l.totalPayablePaise) * 100)) : 0}%`,
                          backgroundColor: colors.success,
                        },
                      ]}
                    />
                  </View>
                  <View style={styles.loanMetaRow}>
                    <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
                      Disbursed: {formatPaiseToRupees(l.principalPaise, false)}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: colors.success, fontWeight: '700' }}>
                      Repaid: {l.totalPayablePaise > 0 ? Math.round((l.paidPaise / l.totalPayablePaise) * 100) : 0}%
                    </Text>
                    <Text style={{ fontSize: 11.5, color: colors.primary, fontWeight: '800' }}>
                      Remaining: {formatPaiseToRupees(l.totalPayablePaise - l.paidPaise, false)}
                    </Text>
                  </View>

                  {enachRefsByLoan[l.loanCode] && (
                    <Text style={{ fontSize: 11, color: colors.primary, fontWeight: '600', marginBottom: 6 }}>
                      eNACH Mandate: {enachRefsByLoan[l.loanCode].subId} ({enachRefsByLoan[l.loanCode].status})
                      {enachRefsByLoan[l.loanCode].amountRupees
                        ? ` • ₹${enachRefsByLoan[l.loanCode].amountRupees}/${enachRefsByLoan[l.loanCode].intervalType || 'MONTH'}`
                        : ''}
                    </Text>
                  )}

                  {/* Quick Actions */}
                  <View style={styles.activeLoanActions}>
                    <Button
                      title={t('loans.collectPayment')}
                      size="sm"
                      variant="primary"
                      onPress={() =>
                        router.push({
                          pathname: '/(tabs)/collect',
                          params: {
                            customerName: l.customerName,
                            loanCode: l.loanCode,
                          },
                        })
                      }
                      style={{ flex: 1 }}
                    />
                    <Button
                      title={
                        enachRefsByLoan[l.loanCode] ? 'eNACH Status' : 'eNACH AutoPay'
                      }
                      size="sm"
                      variant="secondary"
                      loading={activeEnachLoanCode === l.loanCode}
                      onPress={() => handleActivateEnachForExistingLoan(l)}
                      style={{ flex: 1 }}
                    />
                    <Button
                      title={t('loans.noticeNoc')}
                      size="sm"
                      variant="outline"
                      onPress={() => {
                        setIssuedNoticeCode(null);
                        setActiveLegalLoan({
                          loanId: l.loanId,
                          loanCode: l.loanCode,
                          customerId: l.customerId,
                          customerName: l.customerName,
                        });
                        if (l.customerId) setSelectedCustomerId(l.customerId);
                        if (l.type === 'FOUR_WHEELER') {
                          setSelectedLegalDoc('OVERDUE_NOTICE');
                        } else if (l.type === 'METAL' || l.type === 'SILVER') {
                          setSelectedLegalDoc('PAWN_TICKET');
                        } else {
                          setSelectedLegalDoc('AGREEMENT');
                        }
                        setLegalDocModalVisible(true);
                      }}
                      style={{ flex: 1 }}
                    />
                  </View>
                </Card>
              ))
            )}
          </View>
        ) : submittedLoan ? (
          /* Celebratory Loan Submitted Card */
          <Card variant="hero" style={styles.receiptCard}>
            <View style={[styles.checkCircle, { backgroundColor: colors.successSoft }]}>
              <Ionicons name="checkmark-circle" size={48} color={colors.success} />
            </View>
            <Text style={[styles.receiptHeader, { color: colors.charcoal }]}>{t('loans.applicationFiled')}</Text>
            <Text style={[styles.receiptNo, { color: colors.primary }]}>
              Account Ref: {submittedLoan.loanCode}
            </Text>

            <Text style={[styles.receiptAmount, { color: colors.charcoal }]}>
              {formatPaiseToRupees(submittedLoan.installmentAmountPaise, false)}
              <Text style={{ fontSize: 16, fontWeight: '400', color: colors.textSecondary }}>
                /{submittedLoan.frequency}
              </Text>
            </Text>

            <View style={[styles.metaBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={[styles.receiptMetaRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Product Category:</Text>
                <Text style={[styles.metaVal, { color: colors.charcoal }]}>{submittedLoan.loanType}</Text>
              </View>

              <View style={[styles.receiptMetaRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Principal Sanctioned:</Text>
                <Text style={[styles.metaVal, { color: colors.charcoal }]}>
                  {formatPaiseToRupees(submittedLoan.principalPaise, false)}
                </Text>
              </View>

              <View style={[styles.receiptMetaRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Tenure:</Text>
                <Text style={[styles.metaVal, { color: colors.charcoal }]}>
                  {submittedLoan.tenure} {submittedLoan.tenureUnit}
                </Text>
              </View>

              <View style={[styles.receiptMetaRow, { borderBottomColor: colors.border }]}>
                <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Total Payable:</Text>
                <Text style={[styles.metaVal, { color: colors.charcoal }]}>
                  {formatPaiseToRupees(submittedLoan.totalPayablePaise, false)}
                </Text>
              </View>

              <View style={[styles.receiptMetaRow, { borderBottomWidth: 0 }]}>
                <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>GST & Penalty Rule:</Text>
                <Text style={[styles.metaVal, { color: colors.charcoal }]}>
                  {noGst ? 'No GST • ' : 'GST Active • '}
                  {penaltyType === 'FIXED_DAILY' ? `Fixed ₹${penaltyValue}/day` : `${penaltyValue}%/month`}
                </Text>
              </View>
            </View>

            <View style={[styles.receiptActions, { flexDirection: 'column', gap: 10 }]}>
              <Button
                title={t('loans.collectFirst')}
                variant="primary"
                icon={<Ionicons name="cash-outline" size={17} color={colors.onPrimary} />}
                onPress={() => {
                  router.push({
                    pathname: '/(tabs)/collect',
                    params: { customerId: selectedCustomerId || 'cust-1' },
                  } as any);
                }}
              />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button
                  title={t('loans.viewPassbook')}
                  variant="outline"
                  icon={<Ionicons name="book-outline" size={16} color={colors.primary} />}
                  onPress={() => {
                    router.push({
                      pathname: '/(tabs)/customers',
                      params: { viewHistoryId: selectedCustomerId || 'cust-1' },
                    } as any);
                  }}
                  style={{ flex: 1 }}
                />
                <Button
                  title={t('loans.legalForms')}
                  variant="outline"
                  icon={<Ionicons name="document-text-outline" size={16} color={colors.primary} />}
                  onPress={() => setLegalDocModalVisible(true)}
                  style={{ flex: 1 }}
                />
              </View>
              <Button
                title={t('loans.applyAnother')}
                variant="secondary"
                onPress={() => setSubmittedLoan(null)}
              />
            </View>
          </Card>
        ) : (
          /* Main Loan Calculator & Application Flow */
          <>
            {/* Borrower Selection Header Card */}
            <View style={{ marginBottom: spacing[3] }}>
              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{t('loans.borrowerAccount')}</Text>
              <TouchableOpacity
                onPress={() => setCustomerModalVisible(true)}
                activeOpacity={0.8}
                style={{
                  backgroundColor: colors.surface,
                  borderWidth: 1.5,
                  borderColor: selectedCustomer ? colors.primary : colors.border,
                  borderRadius: 14,
                  padding: spacing[3],
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginTop: spacing[1],
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                  <View
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: 21,
                      backgroundColor: colors.primarySoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="person" size={20} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 15, fontWeight: '700', color: colors.charcoal }}>
                      {selectedCustomer ? selectedCustomer.name : t('loans.chooseBorrower')}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }} numberOfLines={1}>
                      {selectedCustomer
                        ? `${selectedCustomer.id} • ${selectedCustomer.phone} • ${selectedCustomer.address}`
                        : t('loans.chooseBorrowerSub')}
                    </Text>
                  </View>
                </View>
                <View
                  style={{
                    backgroundColor: colors.primarySoft,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 8,
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: colors.primary }}>
                    {selectedCustomer ? `${t('collect.changeBtn')} ▾` : 'Select ▾'}
                  </Text>
                </View>
              </TouchableOpacity>
            </View>

            {/* Product Category Selector Tabs */}
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>{t('loans.selectCategory')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productTabsRow}>
              {[
                { id: 'DAILY', label: 'Daily Micro' },
                { id: 'WEEKLY', label: 'Weekly' },
                { id: 'MONTHLY', label: 'Monthly EMI' },
                { id: 'TWO_WHEELER', label: 'Two Wheeler' },
                { id: 'FOUR_WHEELER', label: 'Four Wheeler' },
                { id: 'METAL', label: 'Gold Loan (75% LTV)' },
                { id: 'SILVER', label: 'Silver Loan (70% LTV)' },
                { id: 'PERSONAL', label: 'Personal' },
                { id: 'BUSINESS', label: 'Business MSME' },
                { id: 'PROPERTY', label: 'Property Loan' },
              ].map((p) => {
                const active = loanType === p.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => selectCategory(p.id as LoanCategory)}
                    style={[
                      styles.productPill,
                      { backgroundColor: colors.surface, borderColor: colors.border },
                      active && [styles.productPillActive, { backgroundColor: colors.primary, borderColor: colors.primary }],
                    ]}
                  >
                    <Ionicons
                      name={categoryIcons[p.id] || 'wallet-outline'}
                      size={15}
                      color={active ? colors.onPrimary : colors.textSecondary}
                      style={{ marginRight: 5 }}
                    />
                    <Text
                      style={[
                        styles.productLabel,
                        { color: active ? colors.onPrimary : colors.charcoal },
                      ]}
                    >
                      {p.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Live Calculation Preview Hero Card - Graphite Metal Card */}
            <Card variant="hero" style={styles.previewCard}>
              <View style={styles.cardChipContainer}>
                <View style={styles.goldChip} />
                <Text style={styles.maskedCardNumber}>{t('loans.calcEngine')}</Text>
              </View>

              <Text style={[styles.previewCaption, { color: '#A1A1A6', marginTop: spacing[3] }]}>
                {t('loans.estimated')} {repaymentFrequency} {t('loans.installment')}
              </Text>
              <Text style={[styles.previewHeroFigure, { color: '#FFFFFF' }]}>
                {formatPaiseToRupees(preview.installmentAmountPaise, false)}
                <Text style={[styles.previewUnitText, { color: '#A1A1A6' }]}>
                  /{repaymentFrequency === 'DAILY' ? 'day' : repaymentFrequency === 'WEEKLY' ? 'week' : 'month'}
                </Text>
              </Text>

              <View style={[styles.breakdownRow, { borderTopColor: 'rgba(255, 255, 255, 0.12)' }]}>
                <View>
                  <Text style={[styles.breakdownLabel, { color: '#A1A1A6' }]}>{t('loans.principal')}</Text>
                  <Text style={[styles.breakdownVal, { color: '#FFFFFF' }]}>
                    {formatPaiseToRupees(preview.principalPaise, false)}
                  </Text>
                </View>
                <View>
                  <Text style={[styles.breakdownLabel, { color: '#A1A1A6' }]}>{t('loans.totalInterest')}</Text>
                  <Text style={[styles.breakdownVal, { color: '#6EA8FF' }]}>
                    {formatPaiseToRupees(preview.totalInterestPaise, false)}
                  </Text>
                </View>
                <View>
                  <Text style={[styles.breakdownLabel, { color: '#A1A1A6' }]}>{t('loans.totalPayable')}</Text>
                  <Text style={[styles.breakdownVal, { color: '#FFFFFF' }]}>
                    {formatPaiseToRupees(preview.totalPayablePaise, false)}
                  </Text>
                </View>
              </View>
            </Card>

            {/* Core Financial Inputs */}
            <Input
              label={t('loans.principalInput')}
              value={principalRupees}
              onChangeText={setPrincipalRupees}
              keyboardType="number-pad"
            />

            <View style={{ flexDirection: 'row', gap: spacing[3] }}>
              <View style={{ flex: 1 }}>
                <Input
                  label={`${t('loans.tenureLabel')} (${tenureUnit})`}
                  value={tenure}
                  onChangeText={setTenure}
                  keyboardType="number-pad"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Input
                  label={t('loans.interestRateLabel')}
                  value={interestPercent}
                  onChangeText={setInterestPercent}
                  keyboardType="numeric"
                />
              </View>
            </View>

            {/* Monthly Loan Rate of Interest (Dropdown Selection upto 10%) */}
            {loanType === 'MONTHLY' && (
              <View style={{ marginVertical: spacing[2] }}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: colors.charcoal, marginBottom: 6 }}>
                  Rate of Interest (Selection upto 10% ROI)
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexDirection: 'row' }}>
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map((r) => {
                    const isSel = interestPercent === r;
                    return (
                      <TouchableOpacity
                        key={r}
                        onPress={() => setInterestPercent(r)}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 7,
                          borderRadius: radii.pill,
                          backgroundColor: isSel ? colors.primary : colors.surfaceMuted,
                          borderWidth: 1,
                          borderColor: isSel ? colors.primary : colors.border,
                          marginRight: 6,
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: isSel ? colors.onPrimary : colors.charcoal }}>
                          {r}% ROI
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {/* Vehicle Collateral & Finance Docs for Two Wheeler & Four Wheeler */}
            {(loanType === 'TWO_WHEELER' || loanType === 'FOUR_WHEELER') && (
              <Card style={{ marginVertical: spacing[2] }}>
                <Text style={[styles.collateralTitle, { color: colors.charcoal }]}>
                  {loanType === 'FOUR_WHEELER' ? 'Four Wheeler Hypothecation & Docs' : 'Two Wheeler Hypothecation & Docs'}
                </Text>
                <Input
                  label="Registration Number *"
                  value={vehicleReg}
                  onChangeText={setVehicleReg}
                  autoCapitalize="characters"
                  placeholder="e.g. TN 38 AB 1234"
                />
                <Button
                  title={rcVerifying ? 'Checking Vehicle RC...' : 'Verify Vehicle RC (Cashfree Secure ID)'}
                  size="sm"
                  variant="outline"
                  loading={rcVerifying}
                  onPress={handleVerifyVehicleRc}
                  style={{ marginBottom: spacing[2] }}
                />
                <View style={{ flexDirection: 'row', gap: spacing[3] }}>
                  <View style={{ flex: 1 }}>
                    <Input label="Make" value={vehicleMake} onChangeText={setVehicleMake} placeholder="e.g. Honda" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Input label="Model" value={vehicleModel} onChangeText={setVehicleModel} placeholder="e.g. Activa 6G" />
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: spacing[3], marginTop: spacing[2] }}>
                  <View style={{ flex: 1 }}>
                    <Input label="Manufacturing Year" value={vehicleYear} onChangeText={setVehicleYear} keyboardType="number-pad" placeholder="e.g. 2024" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Input label="RC Book Number" value={vehicleRcNo} onChangeText={setVehicleRcNo} autoCapitalize="characters" placeholder="e.g. RC-TN38-9921" />
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: spacing[3], marginTop: spacing[2] }}>
                  <View style={{ flex: 1 }}>
                    <Input label="Quotation / Invoice (₹)" value={vehicleQuotationRupees} onChangeText={setVehicleQuotationRupees} keyboardType="numeric" placeholder="e.g. 95000" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Input label="Down Payment Receipt (₹)" value={downPaymentRupees} onChangeText={setDownPaymentRupees} keyboardType="numeric" placeholder="e.g. 20000" />
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: spacing[3], marginTop: spacing[2] }}>
                  <View style={{ flex: 1 }}>
                    <Input label="Vehicle Insurance Policy No" value={vehicleInsuranceNo} onChangeText={setVehicleInsuranceNo} autoCapitalize="characters" placeholder="e.g. POL-2026-881" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Input label="NACH / ECS Mandate Ref" value={nachMandateRef} onChangeText={setNachMandateRef} autoCapitalize="characters" placeholder="e.g. UMRN-99201" />
                  </View>
                </View>
                <Button
                  title={enachLoading ? 'Activating eNACH Mandate...' : 'Activate Cashfree eNACH AutoPay'}
                  size="sm"
                  variant="outline"
                  loading={enachLoading}
                  onPress={handleActivateEnach}
                  style={{ marginTop: spacing[2] }}
                />
                {enachStatusMsg && (
                  <Text style={{ fontSize: 11.5, color: colors.primary, marginTop: 6 }}>
                    {enachStatusMsg}
                  </Text>
                )}
              </Card>
            )}

            {/* Gold Collateral */}
            {loanType === 'METAL' && (
              <Card variant="gold" style={{ marginVertical: spacing[2] }}>
                <Text style={[styles.collateralTitle, { color: colors.charcoal }]}>
                  Gold Bullion Collateral (Statutory Max 75% LTV)
                </Text>
                <Input
                  label="Gold Item Type (Chain, Ring, Bangle, Necklace, etc.)"
                  value={goldItemType}
                  onChangeText={setGoldItemType}
                  placeholder="e.g. 1 Gold Chain, 2 Bangles"
                />
                <View style={{ flexDirection: 'row', gap: spacing[3] }}>
                  <View style={{ flex: 1 }}>
                    <Input label="Purity (22K / 20K / 18K)" value={goldKarat} onChangeText={setGoldKarat} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Input label="Item Count" value={goldItemCount} onChangeText={setGoldItemCount} keyboardType="number-pad" />
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: spacing[3] }}>
                  <View style={{ flex: 1 }}>
                    <Input label="Gross Weight (g)" value={goldGrossWeight} onChangeText={setGoldGrossWeight} keyboardType="numeric" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Input label="Stone Weight (g)" value={goldStoneWeight} onChangeText={setGoldStoneWeight} keyboardType="numeric" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Input label="Net Weight (g) *" value={goldGrams} onChangeText={setGoldGrams} keyboardType="numeric" />
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: spacing[3] }}>
                  <View style={{ flex: 1 }}>
                    <Input label="Rate / Gram (₹)" value={goldRatePerGram} onChangeText={setGoldRatePerGram} keyboardType="numeric" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Input label="Vault Packet No" value={goldVaultPacket} onChangeText={setGoldVaultPacket} />
                  </View>
                </View>
                <View style={{ backgroundColor: 'rgba(212, 175, 55, 0.12)', padding: 12, borderRadius: radii.md, marginTop: 4 }}>
                  <Text style={{ fontSize: 12, color: colors.primaryDeep, fontWeight: '700' }}>
                    Gold Valuation: {formatPaiseToRupees(goldValuation.totalValuationPaise, false)} • Max 75% LTV: {formatPaiseToRupees(goldValuation.maxSanctionLoanPaise, false)}
                  </Text>
                  
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                      {goldPhotoUri ? (
                        <Image source={{ uri: goldPhotoUri }} style={{ width: 36, height: 36, borderRadius: 6, borderWidth: 1, borderColor: colors.primary }} />
                      ) : (
                        <Ionicons name="camera-outline" size={20} color={colors.primary} />
                      )}
                      <Text style={{ fontSize: 12, color: goldPhotosAttached ? '#10B981' : colors.textSecondary, flex: 1 }}>
                        {goldPhotosAttached ? '✓ Ornaments Photo Attached' : 'Scale & Ornaments Photo: Pending'}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={handlePickGoldPhoto}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        backgroundColor: colors.primary,
                        borderRadius: radii.pill,
                      }}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.onPrimary }}>
                        {goldPhotosAttached ? 'Replace Photo' : 'Capture Photo'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Additional Gold Photos (Optional) */}
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }}>
                    <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
                      Additional Gold Photos ({extraMetalPhotoUris.length} optional)
                    </Text>
                    <TouchableOpacity onPress={handlePickExtraMetalPhoto} style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.primary }}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>+ Add Photo</Text>
                    </TouchableOpacity>
                  </View>
                  {extraMetalPhotoUris.length > 0 && (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>
                      {extraMetalPhotoUris.map((uri, idx) => (
                        <Image key={`${uri}-${idx}`} source={{ uri }} style={{ width: 40, height: 40, borderRadius: 6, marginRight: 6, borderWidth: 1, borderColor: colors.primary }} />
                      ))}
                    </ScrollView>
                  )}
                </View>
              </Card>
            )}

            {/* Silver Collateral */}
            {loanType === 'SILVER' && (
              <Card style={{ marginVertical: spacing[2] }}>
                <Text style={[styles.collateralTitle, { color: colors.charcoal }]}>
                  Silver Bullion Collateral (Statutory Max 70% LTV)
                </Text>
                <Input
                  label="Silver Item Type (Anklets, Utensils, Idol, Coins)"
                  value={silverItemType}
                  onChangeText={setSilverItemType}
                  placeholder="e.g. Silver Anklets pair"
                />
                <View style={{ flexDirection: 'row', gap: spacing[3] }}>
                  <View style={{ flex: 1 }}>
                    <Input label="Purity (999 / 925)" value={silverPurity} onChangeText={setSilverPurity} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Input label="Item Count" value={silverItemCount} onChangeText={setSilverItemCount} keyboardType="number-pad" />
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: spacing[3] }}>
                  <View style={{ flex: 1 }}>
                    <Input label="Gross Wt (g)" value={silverGrossWeight} onChangeText={setSilverGrossWeight} keyboardType="numeric" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Input label="Stone Wt (g)" value={silverStoneWeight} onChangeText={setSilverStoneWeight} keyboardType="numeric" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Input label="Net Wt (g) *" value={silverGrams} onChangeText={setSilverGrams} keyboardType="numeric" />
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: spacing[3] }}>
                  <View style={{ flex: 1 }}>
                    <Input label="Silver Rate / g (₹)" value={silverRatePerGram} onChangeText={setSilverRatePerGram} keyboardType="numeric" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Input label="Vault Packet No" value={silverVaultPacket} onChangeText={setSilverVaultPacket} />
                  </View>
                </View>
                <View style={{ backgroundColor: colors.surfaceMuted, padding: 12, borderRadius: radii.md, marginTop: 4 }}>
                  <Text style={{ fontSize: 12, color: colors.charcoal, fontWeight: '700' }}>
                    Silver Valuation: {formatPaiseToRupees(silverValuation.totalValuationPaise, false)} • Max 70% LTV: {formatPaiseToRupees(silverValuation.maxSanctionLoanPaise, false)}
                  </Text>
                  
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                      {silverPhotoUri ? (
                        <Image source={{ uri: silverPhotoUri }} style={{ width: 36, height: 36, borderRadius: 6, borderWidth: 1, borderColor: colors.primary }} />
                      ) : (
                        <Ionicons name="camera-outline" size={20} color={colors.primary} />
                      )}
                      <Text style={{ fontSize: 12, color: silverPhotosAttached ? '#10B981' : colors.textSecondary, flex: 1 }}>
                        {silverPhotosAttached ? '✓ Silver Photo Attached' : 'Silver Scale Photo: Pending'}
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={handlePickSilverPhoto}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        backgroundColor: colors.primary,
                        borderRadius: radii.pill,
                      }}
                    >
                      <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.onPrimary }}>
                        {silverPhotosAttached ? 'Replace Photo' : 'Capture Photo'}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  {/* Additional Silver Photos (Optional) */}
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10, paddingTop: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }}>
                    <Text style={{ fontSize: 11.5, color: colors.textSecondary }}>
                      Additional Silver Photos ({extraMetalPhotoUris.length} optional)
                    </Text>
                    <TouchableOpacity onPress={handlePickExtraMetalPhoto} style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: radii.pill, borderWidth: 1, borderColor: colors.primary }}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: colors.primary }}>+ Add Photo</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </Card>
            )}

            {/* Finance Charges & Schedule Dates */}
            <Card style={{ marginVertical: spacing[2] }}>
              <Text style={[styles.collateralTitle, { color: colors.charcoal }]}>
                Finance Dates & Processing Charges
              </Text>
              <Input
                label="Processing / Other Charges (₹)"
                value={processingChargesRupees}
                onChangeText={setProcessingChargesRupees}
                keyboardType="numeric"
                placeholder="e.g. 500"
              />
              <View style={{ flexDirection: 'row', gap: spacing[3] }}>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Loan Start Date"
                    value={loanStartDate}
                    onChangeText={setLoanStartDate}
                    placeholder="YYYY-MM-DD"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Input
                    label="Maturity / Due Date"
                    value={loanMaturityDate}
                    onChangeText={setLoanMaturityDate}
                    placeholder="YYYY-MM-DD"
                  />
                </View>
              </View>
            </Card>

            {/* Customized Penalty Box & No GST Box */}
            <Card style={{ marginVertical: spacing[2] }}>
              <Text style={[styles.collateralTitle, { color: colors.charcoal }]}>
                {t('loans.penaltyBox')}
              </Text>
              
              <View style={{ flexDirection: 'row', gap: 6, marginVertical: 6 }}>
                <TouchableOpacity
                  style={{
                    flex: 1,
                    paddingVertical: 7,
                    borderRadius: radii.sm,
                    backgroundColor: penaltyType === 'FIXED_DAILY' ? colors.primary : colors.surfaceMuted,
                    alignItems: 'center',
                  }}
                  onPress={() => setPenaltyType('FIXED_DAILY')}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: penaltyType === 'FIXED_DAILY' ? colors.onPrimary : colors.charcoal }}>
                    {t('loans.fixedDailyPenalty')}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    flex: 1,
                    paddingVertical: 7,
                    borderRadius: radii.sm,
                    backgroundColor: penaltyType === 'PERCENTAGE_MONTHLY' ? colors.primary : colors.surfaceMuted,
                    alignItems: 'center',
                  }}
                  onPress={() => setPenaltyType('PERCENTAGE_MONTHLY')}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: penaltyType === 'PERCENTAGE_MONTHLY' ? colors.onPrimary : colors.charcoal }}>
                    {t('loans.monthlyPctPenalty')}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={{ flexDirection: 'row', gap: spacing[3] }}>
                <View style={{ flex: 1 }}>
                  <Input
                    label={penaltyType === 'FIXED_DAILY' ? 'Penalty Amount (₹/day)' : 'Penalty Rate (%/month)'}
                    value={penaltyValue}
                    onChangeText={setPenaltyValue}
                    keyboardType="numeric"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Input
                    label={t('loans.gracePeriod')}
                    value={gracePeriodDays}
                    onChangeText={setGracePeriodDays}
                    keyboardType="number-pad"
                  />
                </View>
              </View>

              {/* No GST Box Switch */}
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing[2], paddingTop: spacing[2], borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border }}>
                <View>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: colors.charcoal }}>{t('loans.noGstExempt')}</Text>
                  <Text style={{ fontSize: 11.5, color: colors.textSecondary, marginTop: 1 }}>
                    {noGst ? 'Zero GST applied on micro finance credit facility' : 'Standard GST applicable'}
                  </Text>
                </View>
                <Switch
                  value={noGst}
                  onValueChange={setNoGst}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  thumbColor={colors.surface}
                />
              </View>
            </Card>

            {errorMessage && (
              <View style={[styles.errorBox, { backgroundColor: colors.errorSoft, borderColor: colors.error }]}>
                <Ionicons name="alert-circle" size={16} color={colors.error} style={{ marginRight: 6 }} />
                <Text style={[styles.errorText, { color: colors.error, flex: 1 }]}>{errorMessage}</Text>
              </View>
            )}

            <Button
              title={t('loans.applySanction')}
              variant="primary"
              size="lg"
              onPress={handleApply}
              style={{ marginTop: spacing[4] }}
            />
          </>
        )}
      </ScrollView>

      {/* Legal Documents Modal */}
      <Modal
        visible={legalDocModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setLegalDocModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.charcoal }]}>{t('loans.legalSuite')}</Text>
              <TouchableOpacity onPress={() => setLegalDocModalVisible(false)}>
                <Ionicons name="close" size={24} color={colors.charcoal} />
              </TouchableOpacity>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginVertical: 12 }}>
              {[
                { id: 'AGREEMENT', label: '1. Loan Agreement' },
                { id: 'PAWN_TICKET', label: '2. Pawn Ticket (Gold/Silver)' },
                { id: 'PLEDGE_FORM', label: '3. Gold Pledge Form' },
                { id: 'RELEASE_FORM', label: '4. Gold Release / Closure Form' },
                { id: 'NOC', label: '5. NOC Release Certificate' },
                { id: 'OVERDUE_NOTICE', label: '6. Overdue Notice Form' },
                { id: 'NACH_MANDATE', label: '7. NACH / ECS Mandate' },
                { id: 'LOAN_CLOSURE', label: '8. Loan Closure Document' },
              ].map((doc) => (
                <TouchableOpacity
                  key={doc.id}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: selectedLegalDoc === doc.id ? colors.primary : colors.surfaceMuted,
                      borderColor: selectedLegalDoc === doc.id ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setSelectedLegalDoc(doc.id)}
                >
                  <Text
                    style={[
                      styles.filterPillText,
                      { color: selectedLegalDoc === doc.id ? colors.onPrimary : colors.charcoal },
                    ]}
                  >
                    {doc.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {(() => {
              const b = selectedCustomer || customers[0];
              const borrowerLabel = b ? `${b.name} (${b.customerCode}, ${b.mobile})` : 'Registered Borrower';
              const principalStr = `₹${(parseFloat(principalRupees || '20000') || 0).toLocaleString('en-IN')}`;
              const emiStr = formatPaiseToRupees(preview.installmentAmountPaise, false);

              const legalContentMap: Record<string, { heading: string; body: string; rows: Array<{ label: string; value: string; bold?: boolean }> }> = {
                AGREEMENT: {
                  heading: 'SANCTIONED LOAN AGREEMENT',
                  body: `This Loan Agreement executed on ${loanStartDate} binds ${borrowerLabel} to repay ${principalStr} (${loanType} facility @ ${interestPercent}% p.a., ${tenure} ${tenureUnit}) with processing charges ₹${processingChargesRupees || '0'} maturing on ${loanMaturityDate}.`,
                  rows: [
                    { label: 'Borrower', value: b?.name || 'Registered Client', bold: true },
                    { label: 'Sanction Principal', value: principalStr },
                    { label: 'Interest & Tenure', value: `${interestPercent}% p.a. • ${tenure} ${tenureUnit}` },
                    { label: 'Installment', value: `${emiStr} (${repaymentFrequency})`, bold: true },
                    { label: 'Start / Maturity', value: `${loanStartDate} to ${loanMaturityDate}` },
                  ],
                },
                PAWN_TICKET: {
                  heading: 'GOLD / SILVER PAWN TICKET',
                  body: `Issued to ${borrowerLabel} against pledged bullion: ${loanType === 'SILVER' ? (silverItemType || 'Silver Ornaments') : (goldItemType || 'Gold Ornaments')}, Purity: ${loanType === 'SILVER' ? silverPurity : goldKarat}, Net Weight: ${loanType === 'SILVER' ? (silverGrams || '0') : (goldGrams || '0')}g, Valuation: ${formatPaiseToRupees(loanType === 'SILVER' ? silverValuation.totalValuationPaise : goldValuation.totalValuationPaise, false)}.`,
                  rows: [
                    { label: 'Pledger', value: b?.name || 'Borrower', bold: true },
                    { label: 'Ornaments', value: loanType === 'SILVER' ? (silverItemType || 'Silver Items') : (goldItemType || 'Gold Ornaments') },
                    { label: 'Net Wt & Purity', value: `${loanType === 'SILVER' ? (silverGrams || '0') : (goldGrams || '0')}g • ${loanType === 'SILVER' ? silverPurity : goldKarat}` },
                    { label: 'Vault Packet', value: (loanType === 'SILVER' ? silverVaultPacket : goldVaultPacket) || 'VAULT-01', bold: true },
                  ],
                },
                PLEDGE_FORM: {
                  heading: 'BULLION PLEDGE UNDERTAKING',
                  body: `Borrower confirms sole ownership of pledged jewellery (${loanType === 'SILVER' ? (silverItemType || 'Silver Ornaments') : (goldItemType || 'Gold Ornaments')}) stored in sealed packet ${(loanType === 'SILVER' ? silverVaultPacket : goldVaultPacket) || 'VAULT-01'} under statutory LTV ceiling.`,
                  rows: [
                    { label: 'Pledger Name', value: b?.name || 'Borrower', bold: true },
                    { label: 'Gross / Stone / Net', value: `${loanType === 'SILVER' ? (silverGrossWeight || '0') : (goldGrossWeight || '0')}g / ${loanType === 'SILVER' ? (silverStoneWeight || '0') : (goldStoneWeight || '0')}g / ${loanType === 'SILVER' ? (silverGrams || '0') : (goldGrams || '0')}g` },
                    { label: 'Loan Sanctioned', value: principalStr, bold: true },
                  ],
                },
                RELEASE_FORM: {
                  heading: 'GOLD / SILVER RELEASE RECEIPT',
                  body: `Certifies full settlement of loan dues for ${borrowerLabel} and safe release of vault packet ${(loanType === 'SILVER' ? silverVaultPacket : goldVaultPacket) || 'VAULT-01'} upon borrower thumbprint verification.`,
                  rows: [
                    { label: 'Borrower', value: b?.name || 'Borrower', bold: true },
                    { label: 'Vault Packet Released', value: (loanType === 'SILVER' ? silverVaultPacket : goldVaultPacket) || 'VAULT-01' },
                    { label: 'Release Status', value: 'CLEARED & RELEASED', bold: true },
                  ],
                },
                NOC: {
                  heading: 'NO OBJECTION CERTIFICATE (NOC)',
                  body: `Shri Amudha Small Finance certifies zero pending liability on ${loanType} account for ${borrowerLabel}. Hypothecation/pledge lien on ${vehicleReg || (loanType === 'METAL' ? 'Gold Collateral' : 'Loan Account')} stands released.`,
                  rows: [
                    { label: 'Borrower', value: b?.name || 'Borrower', bold: true },
                    { label: 'Account / Reg', value: vehicleReg || b?.loanCode || 'N/A' },
                    { label: 'Clearance Status', value: 'FULL & FINAL NOC', bold: true },
                  ],
                },
                OVERDUE_NOTICE: {
                  heading: `${loanType.replace('_', ' ')} — OVERDUE DEMAND NOTICE`,
                  body: `STATUTORY DEMAND NOTICE to ${borrowerLabel} (Guarantor: ${b?.guarantor?.fullName || 'N/A'}): Installment overdue beyond ${gracePeriodDays} grace days. Daily/Monthly penalty (${penaltyValue}${penaltyType === 'FIXED_DAILY' ? '/day' : '%/mo'}) applies. Settle immediately to prevent legal action.`,
                  rows: [
                    { label: 'Defaulter', value: b?.name || 'Borrower', bold: true },
                    { label: 'Guarantor Liable', value: b?.guarantor?.fullName || 'Co-Signer' },
                    { label: 'Outstanding / Due', value: formatPaiseToRupees(b?.outstandingPrincipalPaise || preview.totalPayablePaise, false), bold: true },
                    { label: 'Grace & Penalty', value: `${gracePeriodDays}d • ${penaltyType === 'FIXED_DAILY' ? `₹${penaltyValue}/day` : `${penaltyValue}%/mo`}` },
                  ],
                },
                NACH_MANDATE: {
                  heading: 'NACH / ECS AUTO-DEBIT MANDATE',
                  body: `Authorizes NACH/ECS debit up to ${emiStr} per ${repaymentFrequency.toLowerCase()} cycle from ${b?.bankAccount?.bankName || 'Borrower Bank'} (A/C: ${b?.bankAccount?.accountNumber || 'XXXX'}, IFSC: ${b?.bankAccount?.ifsc || '-'}) • Ref: ${nachMandateRef || 'UMRN-PENDING'}.`,
                  rows: [
                    { label: 'Account Holder', value: b?.name || 'Borrower', bold: true },
                    { label: 'Bank & IFSC', value: `${b?.bankAccount?.bankName || 'Bank'} • ${b?.bankAccount?.ifsc || '-'}` },
                    { label: 'UMRN / Mandate Ref', value: nachMandateRef || 'UMRN-PENDING', bold: true },
                    { label: 'Max Debit Amt', value: emiStr },
                  ],
                },
                LOAN_CLOSURE: {
                  heading: 'FINAL LOAN CLOSURE CERTIFICATE',
                  body: `Confirms full repayment of principal, interest, and charges by ${borrowerLabel} for ${loanType} facility (${vehicleReg ? `Vehicle ${vehicleReg}, RC ${vehicleRcNo || '-'}` : `Code ${b?.loanCode || 'N/A'}`}). Original bond/RC papers returned.`,
                  rows: [
                    { label: 'Borrower', value: b?.name || 'Borrower', bold: true },
                    { label: 'Loan Category', value: loanType },
                    { label: 'Closure Status', value: 'CLOSED — ZERO BALANCE', bold: true },
                  ],
                },
              };

              const activeDoc = legalContentMap[selectedLegalDoc] || legalContentMap.AGREEMENT;

              return (
                <>
                  <View style={[styles.docPreviewPaper, { borderColor: colors.border, backgroundColor: colors.surfaceMuted }]}>
                    <Text style={[styles.docInnerTitle, { color: colors.charcoal }]}>
                      SHRI AMUDHA SMALL FINANCE — {activeDoc.heading}
                    </Text>
                    <Text style={[styles.docInnerBody, { color: colors.textSecondary }]}>
                      {activeDoc.body}
                    </Text>
                  </View>

                  <View style={{ flexDirection: 'row', gap: 8, marginTop: spacing[3] }}>
                    <Button
                      title={noticeIssuing ? 'Logging...' : 'Log & Send Notice'}
                      variant="secondary"
                      loading={noticeIssuing}
                      icon={<Ionicons name="logo-whatsapp" size={16} color={colors.charcoal} />}
                      onPress={() => handleDispatchNotice(activeDoc.heading, activeDoc.body, b?.mobile)}
                      style={{ flex: 1 }}
                    />
                    <Button
                      title="Download & Print PDF"
                      variant="primary"
                      icon={<Ionicons name="print-outline" size={16} color={colors.onPrimary} />}
                      onPress={() => {
                        setLegalDocModalVisible(false);
                        setPrintJob({
                          title: activeDoc.heading,
                          subtitle: 'Official Legal Instrument',
                          referenceNo: issuedNoticeCode || `DOC-${Date.now().toString().slice(-6)}`,
                          dateText: new Date().toLocaleDateString('en-IN'),
                          highlightLabel: 'SANCTION PRINCIPAL',
                          highlightAmount: principalStr,
                          printerType: 'PDF',
                          rows: activeDoc.rows,
                          footerNote: 'LEGAL PDF PRINTED',
                        });
                      }}
                      style={{ flex: 1 }}
                    />
                  </View>
                </>
              );
            })()}
          </View>
        </View>
      </Modal>

      {/* Borrower Selection Modal */}
      <Modal
        visible={customerModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setCustomerModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, maxHeight: '80%' }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { color: colors.charcoal }]}>Select Borrower</Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                  Link this loan to an active borrower account
                </Text>
              </View>
              <TouchableOpacity onPress={() => setCustomerModalVisible(false)}>
                <Ionicons name="close-circle" size={24} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ marginTop: spacing[3] }} showsVerticalScrollIndicator={false}>
              {customers.map((c) => {
                const isSelected = c.id === selectedCustomerId;
                return (
                  <TouchableOpacity
                    key={c.id}
                    onPress={() => {
                      setSelectedCustomerId(c.id);
                      setCustomerModalVisible(false);
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: 12,
                      paddingHorizontal: 12,
                      borderRadius: 10,
                      borderWidth: 1,
                      borderColor: isSelected ? colors.primary : colors.border,
                      backgroundColor: isSelected ? colors.primarySoft : colors.surfaceMuted,
                      marginBottom: 8,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={{ fontSize: 14, fontWeight: '700', color: colors.charcoal }}>
                          {c.name}
                        </Text>
                        <Text style={{ fontSize: 11, color: colors.primary, fontWeight: '600' }}>
                          ({c.id})
                        </Text>
                      </View>
                      <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                        📞 {c.phone} • {c.address}
                      </Text>
                      <Text style={{ fontSize: 11, color: colors.textTertiary, marginTop: 1 }}>
                        Existing: {c.loanType} (Bal: ₹{(c.balancePaise / 100).toLocaleString('en-IN')})
                      </Text>
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <ThermalPrintModal
        visible={!!printJob}
        job={printJob}
        onClose={() => setPrintJob(null)}
      />

      {enachModalTarget && (
        <EnachSetupModal
          visible={!!enachModalTarget}
          borrowerName={enachModalTarget.borrowerName}
          borrowerMobile={enachModalTarget.borrowerMobile}
          bankSummary={enachModalTarget.bankSummary}
          defaultAmountRupees={enachModalTarget.defaultAmountRupees}
          defaultFrequency={enachModalTarget.defaultFrequency}
          defaultCycles={enachModalTarget.defaultCycles}
          loading={enachLoading}
          onClose={() => setEnachModalTarget(null)}
          onConfirm={handleConfirmLoanEnach}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topTabsBar: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  segmentedControl: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  segmentBtnActive: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  segmentBtnText: {
    fontSize: 13,
    letterSpacing: -0.2,
  },
  container: {
    padding: spacing[4],
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radii.sm,
    borderWidth: 1,
    paddingHorizontal: spacing[3],
    marginBottom: spacing[3],
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: spacing[2],
  },
  productTabsRow: {
    gap: 8,
    marginBottom: spacing[3],
  },
  productPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  productPillActive: {},
  productLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  previewCard: {
    padding: spacing[4],
    marginBottom: spacing[3],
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
  previewCaption: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  previewHeroFigure: {
    fontSize: 28,
    fontWeight: '800',
    marginVertical: 4,
    fontVariant: ['tabular-nums'],
  },
  previewUnitText: {
    fontSize: 14,
    fontWeight: '500',
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing[3],
    marginTop: spacing[2],
    borderTopWidth: 1,
  },
  breakdownLabel: {
    fontSize: 11,
  },
  breakdownVal: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  collateralTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radii.sm,
    padding: spacing[3],
    marginTop: spacing[3],
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  activeLoanCard: {
    marginBottom: spacing[3],
  },
  loanRowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  loanCodeBadge: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  custNameHead: {
    fontSize: 15,
    fontWeight: '700',
    marginTop: 2,
  },
  dueAmountText: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    marginTop: spacing[3],
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
  },
  loanMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  activeLoanActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: spacing[3],
  },
  receiptCard: {
    alignItems: 'center',
    padding: spacing[4],
  },
  checkCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[2],
  },
  receiptHeader: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  receiptNo: {
    fontSize: 12.5,
    fontWeight: '700',
    marginTop: 2,
  },
  receiptAmount: {
    fontSize: 28,
    fontWeight: '800',
    marginVertical: spacing[2],
    fontVariant: ['tabular-nums'],
  },
  metaBox: {
    width: '100%',
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing[3],
    marginVertical: spacing[3],
  },
  receiptMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
  },
  metaLabel: {
    fontSize: 12,
  },
  metaVal: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  receiptActions: {
    flexDirection: 'row',
    gap: spacing[2],
    width: '100%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing[4],
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    borderRadius: radii.lg,
    padding: spacing[4],
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  filterPill: {
    paddingHorizontal: spacing[3],
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    marginRight: spacing[2],
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  docPreviewPaper: {
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing[3],
    marginVertical: spacing[3],
  },
  docInnerTitle: {
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: spacing[2],
  },
  docInnerBody: {
    fontSize: 12,
    lineHeight: 18,
  },
});
