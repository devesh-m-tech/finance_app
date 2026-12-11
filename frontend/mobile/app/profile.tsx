import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  Switch,
  Linking,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import { useAuth } from '../features/auth/AuthContext';
import { useTheme, ThemeMode } from '../features/theme/ThemeContext';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Badge } from '../components/Badge';
import { spacing, radii } from '@shared/theme/spacing';
import { SupportedLanguage } from '@shared/i18n';
import { useLanguage } from '../features/i18n/LanguageContext';

export default function ProfileScreen() {
  const router = useRouter();
  const {
    user,
    permissions,
    restrictions,
    logout,
    api,
    isBiometricEnabled,
    setBiometricEnabled,
    registerLocalSalesperson,
    listLocalSalespersons,
    updateLocalSalespersonStatus,
    updateLocalSalespersonPassword,
  } = useAuth();
  const { mode, setThemeMode, colors, isDark } = useTheme();
  const { language: lang, setAppLanguage, t } = useLanguage();

  const handleToggleBiometric = async (value: boolean) => {
    if (value) {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = hasHardware ? await LocalAuthentication.isEnrolledAsync() : false;
        if (hasHardware && isEnrolled) {
          const auth = await LocalAuthentication.authenticateAsync({
            promptMessage: 'Verify Fingerprint to Enable Biometric Login',
          });
          if (!auth.success) {
            Alert.alert('Authentication Failed', 'Fingerprint was not recognized.');
            return;
          }
        }
      } catch (e) {}
    }
    await setBiometricEnabled(value);
    Alert.alert(
      value ? 'Biometrics Activated' : 'Biometrics Deactivated',
      value
        ? 'You can now sign in instantly with Fingerprint / FaceID from the login screen.'
        : 'Biometric quick login has been turned off. Password or PIN will be required.'
    );
  };

  // Salesperson Management State (Super Admin)
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  interface SalespersonRow {
    id: string;
    username: string;
    name: string;
    email: string;
    mobile: string;
    isActive: boolean;
    password?: string;
    pin?: string;
  }

  const [salespersons, setSalespersons] = useState<SalespersonRow[]>([]);

  const buildSalespersonSms = (name: string, username: string, password: string, pin?: string) =>
    `SHRI AMUDHA FINANCE: Vanakkam ${name}! Your Staff Login is ready.\nLogin ID: ${username}\nPassword: ${password}${pin ? `\nPIN: ${pin}` : ''}\nOpen app -> Enter ID & Password to start fresh.`;

  const launchNormalSms = async (mobile: string, smsBody: string) => {
    const digits = mobile.replace(/\D/g, '').slice(-10);
    if (digits.length < 10) {
      Alert.alert('Invalid Mobile', 'Valid 10-digit mobile number is required to send SMS.');
      return false;
    }
    const sep = Platform.OS === 'ios' ? '&' : '?';
    const primaryUrl = `sms:+91${digits}${sep}body=${encodeURIComponent(smsBody)}`;
    const fallbackUrl = `sms:${digits}${sep}body=${encodeURIComponent(smsBody)}`;
    try {
      const canPrimary = await Linking.canOpenURL(primaryUrl);
      await Linking.openURL(canPrimary ? primaryUrl : fallbackUrl);
      return true;
    } catch (err) {
      console.warn('Native SMS app launch failed:', err);
      return false;
    }
  };

  // Load local created staff + sync live salespersons from backend API for Super Admin
  React.useEffect(() => {
    let mounted = true;
    const fetchSalespersons = async () => {
      const localList = await listLocalSalespersons();
      const mappedLocal: SalespersonRow[] = localList.map((l) => ({
        id: l.id,
        username: l.username,
        name: l.fullName,
        email: l.email,
        mobile: l.mobile,
        isActive: l.isActive,
        password: l.password,
        pin: l.pin,
      }));

      let remoteRows: SalespersonRow[] = [];
      if (isSuperAdmin && api.isAuthenticated()) {
        try {
          const res = await api.get<any>('/users/salespersons');
          const apiList = res?.data?.salespersons || res?.data?.items || [];
          if (res?.success && Array.isArray(apiList) && apiList.length > 0) {
            remoteRows = apiList.map((u: any) => {
              const uname = u.username || u.email?.split('@')[0] || 'staff';
              const matchingLocal = mappedLocal.find(
                (l) => l.id === (u._id || u.id) || l.username === uname
              );
              return {
                id: u._id || u.id,
                username: uname,
                name: u.fullName || uname,
                email: u.email || '',
                mobile: u.mobile || '',
                isActive: u.isActive !== false,
                password: matchingLocal?.password,
                pin: matchingLocal?.pin,
              };
            });
          }
        } catch (err) {
          console.warn('Live /users/salespersons fetch error:', err);
        }
      }

      if (!mounted) return;
      const mergedMap = new Map<string, SalespersonRow>();
      for (const item of [...mappedLocal, ...remoteRows]) {
        const key = (item.username || item.id).toLowerCase();
        if (!mergedMap.has(key)) {
          mergedMap.set(key, item);
        }
      }
      if (mergedMap.size > 0) {
        setSalespersons(Array.from(mergedMap.values()));
      }
    };

    fetchSalespersons();
    return () => {
      mounted = false;
    };
  }, [isSuperAdmin, api]);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newSpName, setNewSpName] = useState('');
  const [newSpEmail, setNewSpEmail] = useState('');
  const [newSpMobile, setNewSpMobile] = useState('');
  const [newSpPassword, setNewSpPassword] = useState('');
  const [isCreatingSp, setIsCreatingSp] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{
    name: string;
    mobile: string;
    username: string;
    password: string;
    pin: string;
    smsMessage: string;
  } | null>(null);

  const handleAddSalesperson = async () => {
    const cleanName = newSpName.trim();
    const cleanEmail = newSpEmail.trim().toLowerCase();
    const mobileDigits = newSpMobile.replace(/\D/g, '').slice(-10);

    if (!cleanName || mobileDigits.length < 10) {
      Alert.alert(
        'Required Fields',
        'Please enter Full Name and a valid 10-digit Mobile Number to send Login ID & Password via SMS.'
      );
      return;
    }

    const baseSlug = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 8) || 'agent';
    let generatedUsername = `${baseSlug}${mobileDigits.slice(-4)}`;
    let generatedPassword =
      newSpPassword.trim().length >= 4
        ? newSpPassword.trim()
        : `Shri@${mobileDigits.slice(-4)}`;
    let generatedPin = `${Math.floor(1000 + Math.random() * 9000)}`;
    let createdId = `sp_${Date.now()}`;
    let smsMessage = buildSalespersonSms(
      cleanName,
      generatedUsername,
      generatedPassword,
      generatedPin
    );

    setIsCreatingSp(true);
    try {
      if (api.isAuthenticated()) {
        try {
          const res = await api.post<any>('/users/salespersons', {
            fullName: cleanName,
            email: cleanEmail || undefined,
            mobile: mobileDigits,
            password: newSpPassword.trim() || undefined,
          });
          if (res?.success && res?.data) {
            createdId = res.data.user?.id || createdId;
            generatedUsername = res.data.credentials?.username || res.data.user?.username || generatedUsername;
            generatedPassword = res.data.credentials?.password || generatedPassword;
            generatedPin = res.data.credentials?.pin || generatedPin;
            smsMessage = res.data.smsMessage || buildSalespersonSms(cleanName, generatedUsername, generatedPassword, generatedPin);
          }
        } catch (apiErr: any) {
          const msg = String(apiErr?.message || '').toLowerCase();
          // Surface genuine conflict errors from server, otherwise save locally for standalone mode
          if (msg.includes('already exists') || msg.includes('duplicate')) {
            Alert.alert('Duplicate Account', apiErr.message);
            setIsCreatingSp(false);
            return;
          }
          console.warn('Offline/local salesperson fallback:', apiErr?.message);
        }
      }

      // Ensure unique username if duplicated locally
      if (salespersons.some((s) => s.username.toLowerCase() === generatedUsername.toLowerCase())) {
        generatedUsername = `${baseSlug}${Math.floor(100 + Math.random() * 900)}`;
        smsMessage = buildSalespersonSms(cleanName, generatedUsername, generatedPassword, generatedPin);
      }

      await registerLocalSalesperson({
        id: createdId,
        username: generatedUsername,
        password: generatedPassword,
        pin: generatedPin,
        fullName: cleanName,
        email: cleanEmail,
        mobile: mobileDigits,
        isActive: true,
        createdAt: new Date().toISOString(),
      });

      const newSp: SalespersonRow = {
        id: createdId,
        username: generatedUsername,
        name: cleanName,
        email: cleanEmail,
        mobile: mobileDigits,
        isActive: true,
        password: generatedPassword,
        pin: generatedPin,
      };

      setSalespersons((prev) => [newSp, ...prev]);
      setShowAddModal(false);
      setNewSpName('');
      setNewSpEmail('');
      setNewSpMobile('');
      setNewSpPassword('');

      setCreatedCredentials({
        name: cleanName,
        mobile: mobileDigits,
        username: generatedUsername,
        password: generatedPassword,
        pin: generatedPin,
        smsMessage,
      });

      // Immediately open native Normal SMS app pre-filled with ID & Password
      await launchNormalSms(mobileDigits, smsMessage);
    } finally {
      setIsCreatingSp(false);
    }
  };

  const handleToggleSalesperson = async (id: string) => {
    const target = salespersons.find((s) => s.id === id);
    if (!target) return;
    const nextActive = !target.isActive;

    try {
      if (api.isAuthenticated() && !id.startsWith('sp_') && id.length > 5) {
        await api.patch(`/users/salespersons/${id}/status`, { isActive: nextActive }).catch(() => null);
      }
      await updateLocalSalespersonStatus(id, nextActive);

      setSalespersons((prev) =>
        prev.map((s) => (s.id === id ? { ...s, isActive: nextActive } : s))
      );
      Alert.alert(
        nextActive ? 'Account Activated' : 'Account Deactivated',
        `Salesperson ${target.name} (${target.username}) is now ${nextActive ? 'ACTIVE. They can log in.' : 'DEACTIVATED. Login access revoked.'}`
      );
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not update salesperson status');
    }
  };

  const handleResetPassword = async (sp: SalespersonRow) => {
    let newPassword = `Shri@${Math.floor(1000 + Math.random() * 9000)}`;
    let newPin = `${Math.floor(1000 + Math.random() * 9000)}`;
    let smsMessage = buildSalespersonSms(sp.name, sp.username, newPassword, newPin);

    if (api.isAuthenticated() && !sp.id.startsWith('sp_') && sp.id.length > 5) {
      try {
        const res = await api.post<any>(`/users/salespersons/${sp.id}/reset-password`, {});
        if (res?.success && res?.data?.credentials) {
          newPassword = res.data.credentials.password || newPassword;
          newPin = res.data.credentials.pin || newPin;
          smsMessage = res.data.smsMessage || buildSalespersonSms(sp.name, sp.username, newPassword, newPin);
        }
      } catch (err) {
        console.warn('Reset password fallback to local:', err);
      }
    }

    await updateLocalSalespersonPassword(sp.id, newPassword, newPin);
    setSalespersons((prev) =>
      prev.map((item) =>
        item.id === sp.id ? { ...item, password: newPassword, pin: newPin } : item
      )
    );

    setCreatedCredentials({
      name: sp.name,
      mobile: sp.mobile,
      username: sp.username,
      password: newPassword,
      pin: newPin,
      smsMessage,
    });
    await launchNormalSms(sp.mobile, smsMessage);
  };

  const handleSendExistingSms = async (sp: SalespersonRow) => {
    if (sp.password) {
      const msg = buildSalespersonSms(sp.name, sp.username, sp.password, sp.pin);
      const opened = await launchNormalSms(sp.mobile, msg);
      if (!opened) {
        setCreatedCredentials({
          name: sp.name,
          mobile: sp.mobile,
          username: sp.username,
          password: sp.password,
          pin: sp.pin || '----',
          smsMessage: msg,
        });
      }
    } else {
      Alert.alert(
        'Reset & Send SMS?',
        `Password for ${sp.name} (${sp.username}) is encrypted. Generate a fresh password & PIN and send via Normal SMS?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Reset & Send SMS', onPress: () => handleResetPassword(sp) },
        ]
      );
    }
  };

  const handleLanguageChange = async (newLang: SupportedLanguage) => {
    await setAppLanguage(newLang);
    Alert.alert(
      t('profile.langUpdatedTitle'),
      newLang === 'ta' ? t('profile.langUpdatedTa') : t('profile.langUpdatedEn')
    );
  };

  const handleLogout = () => {
    logout();
    router.replace('/(auth)/login');
  };

  const themeOptions: Array<{ key: ThemeMode; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
    { key: 'system', label: t('profile.themeSystem'), icon: 'phone-portrait-outline' },
    { key: 'light', label: t('profile.themeLight'), icon: 'sunny-outline' },
    { key: 'dark', label: t('profile.themeDark'), icon: 'moon-outline' },
  ];

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <Header
        title={t('profile.title')}
        subtitle={t('profile.subtitle')}
        onBack={() => {
          if (router.canGoBack()) {
            router.back();
          } else {
            router.replace('/(tabs)');
          }
        }}
        showProfileButton={false}
      />
      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: 120 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* User Profile Card - Apple ID Style */}
        <Card variant="hero" style={styles.userCard}>
          <View
            style={[
              styles.avatarCircle,
              {
                backgroundColor: colors.primary,
                borderColor: colors.surface,
              },
            ]}
          >
            <Text style={[styles.avatarText, { color: colors.onPrimary }]}>
              {user?.fullName?.charAt(0) || user?.username?.charAt(0) || 'U'}
            </Text>
          </View>
          <Text style={[styles.userName, { color: colors.charcoal }]}>
            {user?.fullName || user?.username || 'Executive Account'}
          </Text>
          <Text style={[styles.userRole, { color: colors.textSecondary }]}>
            {user?.role ? t(`roles.${user.role}`) : t('roles.SALESPERSON')} • {t('app.name')}
          </Text>
          <Badge
            label={user?.branch?.name || t('profile.mainBranch')}
            variant="primary"
            style={{ marginTop: spacing[3] }}
          />
        </Card>

        {/* Theme & Appearance Selector */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          {t('profile.appearanceSection')}
        </Text>
        <Card style={styles.insetCard}>
          <View style={[styles.segmentedControl, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#E5E5EA' }]}>
            {themeOptions.map((opt) => {
              const active = mode === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.segmentBtn,
                    active && [
                      styles.segmentBtnActive,
                      { backgroundColor: isDark ? '#2C2C2E' : '#FFFFFF' },
                    ],
                  ]}
                  onPress={() => setThemeMode(opt.key)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={`Switch to ${opt.label} theme`}
                >
                  <Ionicons
                    name={opt.icon}
                    size={16}
                    color={active ? colors.primary : colors.textSecondary}
                    style={{ marginRight: 6 }}
                  />
                  <Text
                    style={[
                      styles.segmentText,
                      {
                        color: active ? colors.charcoal : colors.textSecondary,
                        fontWeight: active ? '600' : '500',
                      },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={[styles.themeHelper, { color: colors.textSecondary }]}>
            {mode === 'system'
              ? `${t('profile.themeSyncHelper')} (${isDark ? t('profile.darkActive') : t('profile.lightActive')})`
              : `${t('profile.activeTheme')}: ${mode.toUpperCase()}`}
          </Text>
        </Card>

        {/* Security & Permissions Status - iOS Inset Grouped */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          {t('profile.securitySection')}
        </Text>
        <Card style={styles.insetCard}>
          <View style={[styles.infoRow, { borderBottomColor: colors.separator }]}>
            <View style={styles.infoRowLeft}>
              <View style={[styles.settingIconBox, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="key" size={17} color={colors.primary} />
              </View>
              <Text style={[styles.infoLabel, { color: colors.charcoal }]}>{t('profile.activePermissions')}</Text>
            </View>
            <Text style={[styles.infoValue, { color: colors.charcoal }]}>{permissions.length} {t('profile.actionsGranted')}</Text>
          </View>

          <View style={[styles.infoRow, { borderBottomColor: colors.separator }]}>
            <View style={styles.infoRowLeft}>
              <View style={[styles.settingIconBox, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="shield-checkmark" size={17} color={colors.primary} />
              </View>
              <Text style={[styles.infoLabel, { color: colors.charcoal }]}>{t('profile.securityVersion')}</Text>
            </View>
            <Text style={[styles.infoValue, { color: colors.charcoal }]}>v{user?.permissionsVersion || 1}.0</Text>
          </View>

          {restrictions?.presetName ? (
            <View style={[styles.infoRow, { borderBottomColor: colors.separator }]}>
              <View style={styles.infoRowLeft}>
                <View style={[styles.settingIconBox, { backgroundColor: colors.warningSoft }]}>
                  <Ionicons name="lock-closed" size={17} color={colors.warning} />
                </View>
                <Text style={[styles.infoLabel, { color: colors.charcoal }]}>{t('profile.restrictionPreset')}</Text>
              </View>
              <Badge label={restrictions.presetName} variant="danger" />
            </View>
          ) : (
            <View style={[styles.infoRow, { borderBottomColor: colors.separator }]}>
              <View style={styles.infoRowLeft}>
                <View style={[styles.settingIconBox, { backgroundColor: colors.successSoft }]}>
                  <Ionicons name="checkmark-circle" size={17} color={colors.success} />
                </View>
                <Text style={[styles.infoLabel, { color: colors.charcoal }]}>{t('profile.accessStatus')}</Text>
              </View>
              <Badge label={t('profile.fullUnrestricted')} variant="success" />
            </View>
          )}

          <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
            <View style={styles.infoRowLeft}>
              <View style={[styles.settingIconBox, { backgroundColor: 'rgba(212, 175, 55, 0.15)' }]}>
                <Ionicons name="finger-print" size={17} color="#D4AF37" />
              </View>
              <View>
                <Text style={[styles.infoLabel, { color: colors.charcoal }]}>{t('profile.biometricSignIn')}</Text>
                <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 1 }}>
                  {t('profile.biometricSignInSub')}
                </Text>
              </View>
            </View>
            <Switch
              value={isBiometricEnabled}
              onValueChange={handleToggleBiometric}
              trackColor={{ false: colors.separator, true: 'rgba(212, 175, 55, 0.5)' }}
              thumbColor={isBiometricEnabled ? '#D4AF37' : '#9CA3AF'}
            />
          </View>
        </Card>

        {/* Language Selector */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          {t('profile.languageSection')}
        </Text>
        <Card style={styles.insetCard}>
          <View style={[styles.segmentedControl, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#E5E5EA' }]}>
            <TouchableOpacity
              style={[
                styles.segmentBtn,
                lang === 'en' && [
                  styles.segmentBtnActive,
                  { backgroundColor: isDark ? '#2C2C2E' : '#FFFFFF' },
                ],
              ]}
              onPress={() => handleLanguageChange('en')}
              accessibilityRole="button"
              accessibilityLabel="Select English"
            >
              <Text
                style={[
                  styles.segmentText,
                  {
                    color: lang === 'en' ? colors.charcoal : colors.textSecondary,
                    fontWeight: lang === 'en' ? '600' : '500',
                  },
                ]}
              >
                English (US)
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.segmentBtn,
                lang === 'ta' && [
                  styles.segmentBtnActive,
                  { backgroundColor: isDark ? '#2C2C2E' : '#FFFFFF' },
                ],
              ]}
              onPress={() => handleLanguageChange('ta')}
              accessibilityRole="button"
              accessibilityLabel="Select Tamil"
            >
              <Text
                style={[
                  styles.segmentText,
                  {
                    color: lang === 'ta' ? colors.charcoal : colors.textSecondary,
                    fontWeight: lang === 'ta' ? '600' : '500',
                  },
                ]}
              >
                தமிழ் (Tamil)
              </Text>
            </TouchableOpacity>
          </View>
        </Card>

        {/* Super Admin: Salesperson Configuration & Invites Module */}
        {isSuperAdmin && (
          <View>
            <View style={styles.adminTitleRow}>
              <Text style={[styles.sectionTitle, { color: colors.textSecondary, marginTop: 0, marginBottom: 0 }]}>
                {t('profile.salespersonSection')}
              </Text>
              <Badge label={t('profile.superAdminOnly')} variant="primary" />
            </View>

            <Card style={styles.insetCard}>
              <View style={styles.capacityHeaderRow}>
                <View>
                  <Text style={[styles.capacityTitle, { color: colors.charcoal }]}>
                    {t('profile.fieldAgentCapacity')}
                  </Text>
                  <Text style={[styles.capacitySub, { color: colors.textSecondary }]}>
                    {t('profile.fieldAgentCapacitySub')}
                  </Text>
                </View>
                <Badge
                  label={`${salespersons.filter(s => s.isActive).length} ${t('profile.activeCount')}`}
                  variant="success"
                />
              </View>

              {salespersons.map((sp, idx) => (
                <View
                  key={sp.id}
                  style={[
                    styles.spItemRow,
                    { borderTopColor: colors.separator },
                    idx === 0 && { borderTopWidth: 0 },
                  ]}
                >
                  <View style={styles.spInfoRow}>
                    <View
                      style={[
                        styles.spAvatarCircle,
                        { backgroundColor: sp.isActive ? colors.primarySoft : isDark ? '#2C2C2E' : '#F2F2F7' },
                      ]}
                    >
                      <Ionicons
                        name="person"
                        size={17}
                        color={sp.isActive ? colors.primary : colors.textSecondary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.spName, { color: colors.charcoal }]}>
                        {sp.name}
                      </Text>
                      <Text style={[styles.spEmail, { color: colors.textSecondary }]}>
                        ID: {sp.username} • {sp.mobile}{sp.email ? ` • ${sp.email}` : ''}
                      </Text>
                    </View>
                    <Badge
                      label={sp.isActive ? t('profile.statusActive') : t('profile.statusDisabled')}
                      variant={sp.isActive ? 'success' : 'warning'}
                    />
                  </View>

                  <View style={styles.spActionRow}>
                    <TouchableOpacity
                      onPress={() => handleToggleSalesperson(sp.id)}
                      style={[
                        styles.spActionPill,
                        {
                          backgroundColor: sp.isActive
                            ? isDark ? 'rgba(255,69,58,0.15)' : '#FEE2E2'
                            : isDark ? 'rgba(48,209,88,0.15)' : '#DCFCE7',
                        },
                      ]}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name={sp.isActive ? 'pause-circle-outline' : 'play-circle-outline'}
                        size={14}
                        color={sp.isActive ? colors.error : colors.success}
                      />
                      <Text
                        style={[
                          styles.spActionPillText,
                          { color: sp.isActive ? colors.error : colors.success },
                        ]}
                      >
                        {sp.isActive ? t('profile.deactivate') : t('profile.activate')}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleResetPassword(sp)}
                      style={[
                        styles.spActionPill,
                        { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F2F2F7' },
                      ]}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="refresh-outline" size={14} color={colors.textSecondary} />
                      <Text style={[styles.spActionPillText, { color: colors.charcoal }]}>
                        {t('profile.resetPin')}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleSendExistingSms(sp)}
                      style={[
                        styles.spActionPill,
                        { backgroundColor: isDark ? 'rgba(0,122,255,0.16)' : '#E0F2FE' },
                      ]}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="chatbubble-ellipses-outline" size={14} color={colors.primary} />
                      <Text style={[styles.spActionPillText, { color: colors.primary }]}>
                        {t('profile.smsBtn')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}

              <Button
                title={t('profile.addSalespersonBtn')}
                variant="secondary"
                size="sm"
                onPress={() => setShowAddModal(true)}
                style={{ marginTop: spacing[4] }}
              />
            </Card>
          </View>
        )}

        {/* Legal & Compliance Section */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          {t('profile.legalSection')}
        </Text>
        <Card>
          <TouchableOpacity
            style={[styles.menuRow, { borderBottomColor: colors.separator, borderBottomWidth: 1 }]}
            onPress={() => router.push('/privacy-policy')}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconBox, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="shield-checkmark" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1, paddingLeft: 10 }}>
              <Text style={[styles.menuTitle, { color: colors.charcoal }]}>
                {t('profile.privacyTitle')}
              </Text>
              <Text style={[styles.menuSub, { color: colors.textSecondary }]}>
                {t('profile.privacySub')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuRow}
            onPress={() => router.push('/privacy-policy')}
            activeOpacity={0.7}
          >
            <View style={[styles.menuIconBox, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="document-text" size={18} color={colors.primary} />
            </View>
            <View style={{ flex: 1, paddingLeft: 10 }}>
              <Text style={[styles.menuTitle, { color: colors.charcoal }]}>
                {t('profile.termsTitle')}
              </Text>
              <Text style={[styles.menuSub, { color: colors.textSecondary }]}>
                {t('profile.termsSub')}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </Card>

        {/* App Version Info */}
        <View style={{ alignItems: 'center', marginTop: spacing[4], marginBottom: spacing[2] }}>
          <Text style={{ fontSize: 11.5, color: colors.textSecondary, fontWeight: '500' }}>
            {t('profile.platformVersion')}
          </Text>
        </View>

        {/* Logout Section */}
        <View style={{ marginTop: spacing[3], marginBottom: spacing[4] }}>
          <Button
            title={t('profile.signOut')}
            variant="destructive"
            icon={<Ionicons name="log-out-outline" size={17} color={colors.error} />}
            onPress={handleLogout}
          />
        </View>

        {/* Modal: Add Salesperson - Apple Bottom Sheet */}
        <Modal
          visible={showAddModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowAddModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.separator }]}>
              {/* Apple Sheet Grabber */}
              <View style={styles.grabberTrack}>
                <View style={[styles.grabberBar, { backgroundColor: colors.separator }]} />
              </View>

              <View style={[styles.modalHeader, { borderBottomColor: colors.separator }]}>
                <Text style={[styles.modalTitle, { color: colors.charcoal }]}>
                  {t('profile.modalAddSpTitle')}
                </Text>
                <TouchableOpacity
                  onPress={() => setShowAddModal(false)}
                  style={[styles.modalCloseBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F2F2F7' }]}
                >
                  <Ionicons name="close" size={18} color={colors.charcoal} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.modalHelper, { color: colors.textSecondary }]}>
                {t('profile.modalAddSpHelper')}
              </Text>

              <Input
                label={t('profile.fullNameLabel')}
                placeholder="e.g. Anandhan Muthusamy"
                value={newSpName}
                onChangeText={setNewSpName}
              />

              <Input
                label={t('profile.emailIdLabel')}
                placeholder="e.g. anandhan@shriamudha.com"
                value={newSpEmail}
                onChangeText={setNewSpEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Input
                label={t('profile.mobileLabel')}
                placeholder="e.g. 9842100011"
                value={newSpMobile}
                onChangeText={setNewSpMobile}
                keyboardType="phone-pad"
              />

              <Input
                label={t('profile.initialPasswordLabel')}
                placeholder="e.g. Shri@1234 (auto-generated if blank)"
                value={newSpPassword}
                onChangeText={setNewSpPassword}
                autoCapitalize="none"
              />

              <View style={styles.modalBtnRow}>
                <Button
                  title={t('actions.cancel')}
                  variant="outline"
                  onPress={() => setShowAddModal(false)}
                  style={{ flex: 1 }}
                />
                <Button
                  title={t('profile.createInviteBtn')}
                  variant="primary"
                  onPress={handleAddSalesperson}
                  loading={isCreatingSp}
                  style={{ flex: 1 }}
                />
              </View>
            </View>
          </View>
        </Modal>

        {/* Salesperson Credentials + Normal SMS Modal */}
        <Modal
          visible={!!createdCredentials}
          transparent
          animationType="slide"
          onRequestClose={() => setCreatedCredentials(null)}
        >
          <View style={styles.modalOverlay}>
            <View
              style={[
                styles.modalCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.grabberTrack}>
                <View style={[styles.grabberBar, { backgroundColor: colors.border }]} />
              </View>
              <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
                <Text style={[styles.modalTitle, { color: colors.charcoal }]}>
                  {t('profile.credentialsReadyTitle')}
                </Text>
                <TouchableOpacity
                  onPress={() => setCreatedCredentials(null)}
                  style={[styles.modalCloseBtn, { backgroundColor: colors.background }]}
                >
                  <Ionicons name="close" size={18} color={colors.charcoal} />
                </TouchableOpacity>
              </View>

              {createdCredentials && (
                <>
                  <Text style={[styles.modalHelper, { color: colors.textSecondary }]}>
                    {t('profile.credentialsReadyDesc')}
                  </Text>

                  <View
                    style={{
                      backgroundColor: isDark ? 'rgba(0,122,255,0.12)' : '#F0F9FF',
                      borderColor: colors.primary + '40',
                      borderWidth: 1,
                      borderRadius: radii.lg,
                      padding: spacing[4],
                      gap: 10,
                      marginBottom: spacing[3],
                    }}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                        {t('profile.loginIdLabel')}
                      </Text>
                      <Text style={{ fontSize: 15, fontWeight: '800', color: colors.charcoal }}>
                        {createdCredentials.username}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                        {t('profile.passwordLabel')}
                      </Text>
                      <Text style={{ fontSize: 15, fontWeight: '800', color: colors.primary }}>
                        {createdCredentials.password}
                      </Text>
                    </View>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                      <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                        {t('profile.pinLabel')}
                      </Text>
                      <Text style={{ fontSize: 15, fontWeight: '800', color: colors.charcoal }}>
                        {createdCredentials.pin}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.modalBtnRow}>
                    <Button
                      title={t('actions.confirm')}
                      variant="outline"
                      onPress={() => setCreatedCredentials(null)}
                      style={{ flex: 1 }}
                    />
                    <Button
                      title={t('profile.sendNormalSmsBtn')}
                      variant="primary"
                      onPress={() =>
                        launchNormalSms(createdCredentials.mobile, createdCredentials.smsMessage)
                      }
                      style={{ flex: 1 }}
                    />
                  </View>
                </>
              )}
            </View>
          </View>
        </Modal>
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
  },
  userCard: {
    alignItems: 'center',
    paddingVertical: spacing[6],
    borderRadius: radii['2xl'],
    marginBottom: spacing[4],
  },
  avatarCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[3],
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '700',
  },
  userName: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  userRole: {
    fontSize: 13,
    fontWeight: '400',
    marginTop: 3,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: spacing[5],
    marginBottom: spacing[2],
    paddingHorizontal: spacing[1],
  },
  insetCard: {
    borderRadius: radii.xl,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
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
  segmentText: {
    fontSize: 13,
    letterSpacing: -0.2,
  },
  themeHelper: {
    fontSize: 11.5,
    marginTop: spacing[3],
    textAlign: 'center',
    fontWeight: '400',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  infoRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  settingIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  adminTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing[5],
    marginBottom: spacing[2],
    paddingHorizontal: spacing[1],
  },
  capacityHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  capacityTitle: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  capacitySub: {
    fontSize: 12,
    fontWeight: '400',
    marginTop: 2,
  },
  spItemRow: {
    paddingVertical: spacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  spInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
  },
  spAvatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spName: {
    fontSize: 14.5,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  spEmail: {
    fontSize: 12,
    fontWeight: '400',
    marginTop: 2,
  },
  spActionRow: {
    flexDirection: 'row',
    gap: spacing[2],
    marginTop: spacing[2],
    paddingLeft: 46,
  },
  spActionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  spActionPillText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    padding: spacing[5],
    borderTopWidth: StyleSheet.hairlineWidth,
    maxHeight: '90%',
  },
  grabberTrack: {
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  grabberBar: {
    width: 36,
    height: 5,
    borderRadius: 2.5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[3],
    paddingBottom: spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  modalCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalHelper: {
    fontSize: 12.5,
    lineHeight: 18,
    marginBottom: spacing[4],
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: spacing[3],
    marginTop: spacing[4],
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[3],
  },
  menuIconBox: {
    width: 36,
    height: 36,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  menuSub: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
});
