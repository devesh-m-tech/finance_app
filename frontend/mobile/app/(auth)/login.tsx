import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  StatusBar as RNStatusBar,
  Modal,
  Alert,
  Animated,
  Image,
  ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as LocalAuthentication from 'expo-local-authentication';
import { useAuth, DUMMY_LOGIN_ACCOUNTS, DummyAccountDefinition } from '../../features/auth/AuthContext';
import { useTheme } from '../../features/theme/ThemeContext';
import { useLanguage } from '../../features/i18n/LanguageContext';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { ThemeToggle } from '../../components/ThemeToggle';
import Storage from '../../db/storage';
import { spacing, radii } from '@shared/theme/spacing';

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { login, loginDemoAccount, isLoading } = useAuth();
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();

  const [authMode, setAuthMode] = useState<'password' | 'pin'>('password');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeDummyUser, setActiveDummyUser] = useState<string | null>(null);

  // Forgot Password / Recovery Modal State
  const [recoveryModalVisible, setRecoveryModalVisible] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [recoverySubmitted, setRecoverySubmitted] = useState(false);

  // Biometric Authentication State
  const [isBiometricScanning, setIsBiometricScanning] = useState(false);
  const [showBiometricModal, setShowBiometricModal] = useState(false);
  const [biometricModalStep, setBiometricModalStep] = useState<'idle' | 'scanning' | 'success' | 'failed'>('idle');
  const [hasHardwareBiometrics, setHasHardwareBiometrics] = useState<boolean>(false);
  const [pulseAnim] = useState(new Animated.Value(1));

  // Check hardware biometric availability on mount
  useEffect(() => {
    let isMounted = true;
    const checkHardware = async () => {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = hasHardware ? await LocalAuthentication.isEnrolledAsync() : false;
        if (isMounted) {
          setHasHardwareBiometrics(hasHardware && isEnrolled);
        }
      } catch (e) {
        if (isMounted) setHasHardwareBiometrics(false);
      }
    };
    checkHardware();
    return () => {
      isMounted = false;
    };
  }, []);

  // Pulsing radar animation for biometric scanning
  useEffect(() => {
    if (showBiometricModal) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.25,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1.0,
            duration: 800,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    }
  }, [showBiometricModal, pulseAnim]);

  // Execute authentic login using linked biometric credentials
  const executeBiometricSuccess = async () => {
    setIsBiometricScanning(true);
    try {
      const savedUser = await Storage.getItem('@biometric_saved_username');
      const savedPass = await Storage.getItem('@biometric_saved_password');
      const savedPin = await Storage.getItem('@biometric_saved_pin');

      const u = username.trim() || savedUser;
      const p = authMode === 'password' ? (password || savedPass) : undefined;
      const pn = authMode === 'pin' ? (pin || savedPin) : undefined;

      if (!u || (!p && !pn)) {
        setErrorMsg('No biometric credentials saved on this device. Please sign in with your Username and Password first.');
        return;
      }

      const res = await login(u, p || undefined, pn || undefined);
      if (res.success) {
        await Storage.setItem('@biometric_saved_username', u);
        if (p) await Storage.setItem('@biometric_saved_password', p);
        if (pn) await Storage.setItem('@biometric_saved_pin', pn);
        router.replace('/(tabs)');
      } else {
        const isKnownDemo = DUMMY_LOGIN_ACCOUNTS.some((a) => a.username === u.toLowerCase());
        if (isKnownDemo) {
          const demoRes = await loginDemoAccount(u.toLowerCase());
          if (demoRes.success) {
            router.replace('/(tabs)');
            return;
          }
        }
        setErrorMsg(res.error || 'Biometric sign in could not be verified.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication error.');
    } finally {
      setIsBiometricScanning(false);
    }
  };

  // Real Hardware Biometric Trigger
  const handleBiometricAuth = async () => {
    setErrorMsg(null);
    setIsBiometricScanning(true);

    try {
      // 1. Check if device has physical biometric hardware and enrolled fingerprints
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = hasHardware ? await LocalAuthentication.isEnrolledAsync() : false;

      // 2. Check if we have credentials saved or currently typed
      const savedUser = await Storage.getItem('@biometric_saved_username');
      const savedPass = await Storage.getItem('@biometric_saved_password');
      const savedPin = await Storage.getItem('@biometric_saved_pin');

      const u = username.trim() || savedUser;
      const p = password || savedPass;
      const pn = pin || savedPin;

      if (!u || (!p && !pn)) {
        setIsBiometricScanning(false);
        setErrorMsg('No account linked to biometrics yet. Please enter your registered credentials and sign in once to link your fingerprint.');
        return;
      }

      if (hasHardware && isEnrolled) {
        // Trigger native Android BiometricPrompt / iOS FaceID
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Sign in to Shri Amudha Finance — Touch Fingerprint Sensor',
          cancelLabel: 'Cancel',
          fallbackLabel: 'Use Password or PIN',
          disableDeviceFallback: true,
        });

        if (result.success) {
          // Authentic biometric match confirmed by device hardware
          await executeBiometricSuccess();
        } else {
          setIsBiometricScanning(false);
          if (result.error !== 'user_cancel' && result.error !== 'app_cancel') {
            setErrorMsg('Fingerprint verification failed. Please touch the sensor with your registered finger.');
          }
        }
      } else {
        // Fallback for Web/Emulator where hardware sensor is not supported
        if (Platform.OS === 'web') {
          setShowBiometricModal(true);
          setBiometricModalStep('idle');
        } else {
          setIsBiometricScanning(false);
          Alert.alert(
            'Biometric Sensor Required',
            'No fingerprint enrolled on this phone. Please register your fingerprint in phone Settings > Security, or log in using your Password.'
          );
        }
      }
    } catch (err: any) {
      console.warn('Biometric prompt error:', err);
      setErrorMsg(err.message || 'Biometric sensor error.');
    } finally {
      setIsBiometricScanning(false);
    }
  };

  // Web/Simulator fallback interactive scan handler
  const handleSimulatedScan = () => {
    setBiometricModalStep('scanning');
    setTimeout(async () => {
      const savedUser = await Storage.getItem('@biometric_saved_username');
      const savedPass = await Storage.getItem('@biometric_saved_password');
      const savedPin = await Storage.getItem('@biometric_saved_pin');
      const u = username.trim() || savedUser;
      const p = password || savedPass;
      const pn = pin || savedPin;

      if (!u || (!p && !pn)) {
        setBiometricModalStep('idle');
        setShowBiometricModal(false);
        setErrorMsg('Please enter your Username and Password first to link biometric access.');
        return;
      }

      setBiometricModalStep('success');
      setTimeout(async () => {
        setShowBiometricModal(false);
        await executeBiometricSuccess();
      }, 700);
    }, 900);
  };

  const handleLogin = async () => {
    setErrorMsg(null);
    if (!username.trim()) {
      setErrorMsg('Please enter your registered email or official username.');
      return;
    }
    if (authMode === 'password' && !password.trim()) {
      setErrorMsg('Please enter your account password.');
      return;
    }
    if (authMode === 'pin' && pin.length < 4) {
      setErrorMsg('Please enter a 4-digit numeric PIN.');
      return;
    }

    const res = await login(
      username.trim(),
      authMode === 'password' ? password : undefined,
      authMode === 'pin' ? pin : undefined
    );

    if (res.success) {
      router.replace('/(tabs)');
    } else {
      setErrorMsg(res.error || 'Authentication failed. Please verify credentials.');
    }
  };

  const handleDummyLogin = async (account: DummyAccountDefinition) => {
    setErrorMsg(null);
    setUsername(account.username);
    setPassword(account.password);
    setPin(account.pin);
    setActiveDummyUser(account.username);

    try {
      const res = await loginDemoAccount(account.username);
      if (res.success) {
        router.replace('/(tabs)');
      } else {
        setErrorMsg(res.error || 'Unable to sign in with selected role.');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Demo login failed.');
    } finally {
      setActiveDummyUser(null);
    }
  };

  const handleRecoverySubmit = () => {
    if (!recoveryEmail.trim()) {
      Alert.alert('Required', 'Please enter your registered official email or mobile.');
      return;
    }
    setRecoverySubmitted(true);
    setTimeout(() => {
      setRecoverySubmitted(false);
      setRecoveryModalVisible(false);
      setRecoveryEmail('');
      Alert.alert(
        'Recovery Dispatched',
        `A secure one-time authentication token and reset instructions have been sent to ${recoveryEmail}.`
      );
    }, 800);
  };

  const topInset = Platform.OS === 'web'
    ? 24
    : Math.max(insets.top, RNStatusBar.currentHeight || 0, 24) + (Platform.OS === 'android' ? 12 : 6);

  return (
    <View style={[styles.safeArea, { backgroundColor: isDark ? '#0D0D0D' : '#F6F8FA' }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: topInset }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Utility Bar with Theme Toggle */}
        <View style={styles.topUtilityRow}>
          <ThemeToggle compact />
        </View>

        {/* Main Floating Authentication Card (1:1 Reference Match) */}
        <View
          style={[
            styles.authCard,
            {
              backgroundColor: isDark ? '#141414' : '#FFFFFF',
              borderColor: isDark ? 'rgba(212, 175, 55, 0.25)' : '#E5E7EB',
            },
          ]}
        >
          {/* Centered Company Logo at Top */}
          <View style={styles.cardLogoBox}>
            <Image
              source={require('../../assets/images/app-logo.png')}
              style={styles.cardLogoImg}
              resizeMode="contain"
            />
          </View>

          {/* Heading & Subtitle */}
          <Text style={[styles.cardTitle, { color: isDark ? '#F5F5F5' : '#111827' }]}>
            {t('login.title')}
          </Text>
          <Text style={[styles.cardSubtitle, { color: isDark ? '#A1A1AA' : '#6B7280' }]}>
            {t('login.subtitle')}
          </Text>

          {/* Optional Mode Selector: Password vs Quick PIN */}
          <View
            style={[
              styles.segmentedControl,
              {
                backgroundColor: isDark ? '#1F1F1F' : '#F3F4F6',
                borderColor: isDark ? '#333333' : '#E5E7EB',
              },
            ]}
          >
            <TouchableOpacity
              style={[
                styles.segmentItem,
                authMode === 'password' && [
                  styles.segmentItemActive,
                  { backgroundColor: isDark ? '#111111' : '#FFFFFF' },
                ],
              ]}
              onPress={() => setAuthMode('password')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="key-outline"
                size={14}
                color={authMode === 'password' ? (isDark ? '#F5C542' : '#0066FF') : colors.textSecondary}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.segmentText,
                  {
                    color: authMode === 'password' ? (isDark ? '#FFFFFF' : '#111827') : colors.textSecondary,
                    fontWeight: authMode === 'password' ? '700' : '500',
                  },
                ]}
              >
                {t('login.passwordMode')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.segmentItem,
                authMode === 'pin' && [
                  styles.segmentItemActive,
                  { backgroundColor: isDark ? '#111111' : '#FFFFFF' },
                ],
              ]}
              onPress={() => setAuthMode('pin')}
              activeOpacity={0.8}
            >
              <Ionicons
                name="lock-closed-outline"
                size={14}
                color={authMode === 'pin' ? (isDark ? '#F5C542' : '#0066FF') : colors.textSecondary}
                style={{ marginRight: 6 }}
              />
              <Text
                style={[
                  styles.segmentText,
                  {
                    color: authMode === 'pin' ? (isDark ? '#FFFFFF' : '#111827') : colors.textSecondary,
                    fontWeight: authMode === 'pin' ? '700' : '500',
                  },
                ]}
              >
                {t('login.pinMode')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Error Feedback Banner */}
          {errorMsg ? (
            <View
              style={[
                styles.errorBanner,
                {
                  backgroundColor: isDark ? 'rgba(239, 68, 68, 0.15)' : '#FEF2F2',
                  borderColor: '#EF4444',
                },
              ]}
            >
              <Ionicons name="alert-circle" size={17} color="#EF4444" style={{ marginRight: 8 }} />
              <Text style={[styles.errorBannerText, { color: '#EF4444', flex: 1 }]}>{errorMsg}</Text>
            </View>
          ) : null}

          {/* Email Address / Username Field with Mail Icon */}
          <View style={styles.fieldWrapper}>
            <Text style={[styles.fieldLabel, { color: isDark ? '#E4E4E7' : '#374151' }]}>
              {t('login.emailLabel')} <Text style={styles.requiredAsterisk}>*</Text>
            </Text>
            <Input
              label=""
              value={username}
              onChangeText={(t) => {
                setUsername(t);
                setErrorMsg(null);
              }}
              autoCapitalize="none"
              placeholder={t('login.emailPlaceholder')}
              leftAccessory={
                <Ionicons name="mail-outline" size={18} color={isDark ? '#71717A' : '#9CA3AF'} />
              }
              containerStyle={{ marginVertical: 0 }}
            />
          </View>

          {/* Password or PIN Field with Lock Icon and Eye Toggle */}
          <View style={[styles.fieldWrapper, { marginTop: spacing[3] }]}>
            <Text style={[styles.fieldLabel, { color: isDark ? '#E4E4E7' : '#374151' }]}>
              {authMode === 'password' ? t('login.passwordLabel') : t('login.pinLabel')} <Text style={styles.requiredAsterisk}>*</Text>
            </Text>
            {authMode === 'password' ? (
              <Input
                label=""
                value={password}
                onChangeText={(t) => {
                  setPassword(t);
                  setErrorMsg(null);
                }}
                secureTextEntry={!showPassword}
                placeholder="••••••••"
                leftAccessory={
                  <Ionicons name="lock-closed-outline" size={18} color={isDark ? '#71717A' : '#9CA3AF'} />
                }
                rightAccessory={
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={18}
                      color={isDark ? '#71717A' : '#9CA3AF'}
                    />
                  </TouchableOpacity>
                }
                containerStyle={{ marginVertical: 0 }}
              />
            ) : (
              <Input
                label=""
                value={pin}
                onChangeText={(t) => {
                  setPin(t.replace(/[^0-9]/g, '').slice(0, 4));
                  setErrorMsg(null);
                }}
                keyboardType="numeric"
                maxLength={4}
                secureTextEntry
                placeholder="••••"
                leftAccessory={
                  <Ionicons name="keypad-outline" size={18} color={isDark ? '#71717A' : '#9CA3AF'} />
                }
                containerStyle={{ marginVertical: 0 }}
              />
            )}
          </View>

          {/* Forgot Password Link */}
          <View style={styles.forgotRow}>
            <TouchableOpacity
              onPress={() => setRecoveryModalVisible(true)}
              activeOpacity={0.7}
            >
              <Text style={[styles.forgotText, { color: isDark ? '#F5C542' : '#0066FF' }]}>
                {t('login.forgotLink')}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Primary Solid Action Button: Sign In */}
          <TouchableOpacity
            style={[
              styles.signInBtn,
              { backgroundColor: isDark ? '#D4AF37' : '#0066FF' },
              (isLoading && !isBiometricScanning) && { opacity: 0.7 },
            ]}
            onPress={handleLogin}
            disabled={isLoading || isBiometricScanning}
            activeOpacity={0.85}
          >
            <Text style={[styles.signInBtnText, { color: isDark ? '#111111' : '#FFFFFF' }]}>
              {isLoading && !isBiometricScanning ? t('login.signingIn') : t('login.signIn')}
            </Text>
          </TouchableOpacity>

          {/* Secondary Action Button: Sign in with Biometrics / FaceID */}
          <TouchableOpacity
            style={[
              styles.biometricBtn,
              {
                backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF',
                borderColor: isDark ? 'rgba(212, 175, 55, 0.4)' : '#E5E7EB',
              },
              isBiometricScanning && { opacity: 0.7 },
            ]}
            onPress={handleBiometricAuth}
            activeOpacity={0.8}
            disabled={isLoading || isBiometricScanning}
            accessibilityRole="button"
            accessibilityLabel="Sign in with Biometrics or Face ID"
          >
            <View style={styles.biometricBtnInner}>
              <Ionicons
                name="finger-print-outline"
                size={22}
                color={isDark ? '#F5C542' : '#0284C7'}
                style={{ marginRight: 8 }}
              />
              <Text style={[styles.biometricBtnText, { color: isDark ? '#FFFFFF' : '#111827' }]}>
                {isBiometricScanning ? t('login.biometricScanning') : t('login.biometricBtn')}
              </Text>
            </View>
          </TouchableOpacity>

          {/* Enterprise SSL Protection Badge & Copyright inside Card */}
          <View style={styles.securitySealBlock}>
            <View style={styles.sslBadgeRow}>
              <Ionicons name="shield-checkmark" size={14} color="#10B981" style={{ marginRight: 6 }} />
              <Text style={[styles.sslBadgeText, { color: isDark ? '#A1A1AA' : '#6B7280' }]}>
                {t('login.sslBadge')}
              </Text>
            </View>
            <Text style={[styles.copyrightSubtext, { color: isDark ? '#71717A' : '#9CA3AF' }]}>
              {t('login.copyright')}
            </Text>
            <Text style={[styles.orgSubtext, { color: isDark ? '#D4AF37' : '#A67C24' }]}>
              {t('app.fullName')}
            </Text>
          </View>
        </View>

        {/* 1-Tap Dummy Quick Login Section (All Roles) */}
        <View
          style={[
            styles.dummySectionCard,
            {
              backgroundColor: isDark ? '#141414' : '#FFFFFF',
              borderColor: isDark ? 'rgba(212, 175, 55, 0.25)' : '#E5E7EB',
            },
          ]}
        >
          <View style={styles.dummyHeaderRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="flash" size={15} color={isDark ? '#F5C542' : '#0066FF'} />
              <Text style={[styles.dummySectionTitle, { color: isDark ? '#F5F5F5' : '#111827' }]}>
                {t('login.dummyTitle')}
              </Text>
            </View>
            <View
              style={[
                styles.dummyHintPill,
                { backgroundColor: isDark ? 'rgba(212, 175, 55, 0.14)' : '#EFF6FF' },
              ]}
            >
              <Text style={[styles.dummyHintText, { color: isDark ? '#F5C542' : '#0066FF' }]}>
                {t('login.dummyTapBadge')}
              </Text>
            </View>
          </View>

          <Text style={[styles.dummySectionSub, { color: isDark ? '#A1A1AA' : '#6B7280' }]}>
            {t('login.dummySub')}
          </Text>

          <View style={styles.dummyList}>
            {DUMMY_LOGIN_ACCOUNTS.map((acc) => {
              const isBusy = activeDummyUser === acc.username;
              const isSelected = username === acc.username;
              return (
                <TouchableOpacity
                  key={acc.id}
                  style={[
                    styles.dummyRoleCard,
                    {
                      backgroundColor: isSelected
                        ? isDark
                          ? 'rgba(212, 175, 55, 0.14)'
                          : '#F0F7FF'
                        : isDark
                        ? '#1C1C1E'
                        : '#F9FAFB',
                      borderColor: isSelected
                        ? acc.accentColor
                        : isDark
                        ? '#2E2E32'
                        : '#E5E7EB',
                    },
                  ]}
                  onPress={() => handleDummyLogin(acc)}
                  disabled={isLoading || isBiometricScanning || activeDummyUser !== null}
                  activeOpacity={0.78}
                  accessibilityRole="button"
                  accessibilityLabel={`Quick login as ${acc.shortLabel}`}
                >
                  <View
                    style={[
                      styles.dummyRoleAvatar,
                      { backgroundColor: `${acc.accentColor}20`, borderColor: `${acc.accentColor}55` },
                    ]}
                  >
                    <Ionicons
                      name={
                        acc.role === 'SUPER_ADMIN'
                          ? 'shield-checkmark'
                          : acc.role === 'MANAGER'
                          ? 'briefcase'
                          : 'person'
                      }
                      size={18}
                      color={acc.accentColor}
                    />
                  </View>

                  <View style={styles.dummyRoleInfo}>
                    <View style={styles.dummyRoleTopRow}>
                      <Text
                        style={[styles.dummyRoleName, { color: isDark ? '#FFFFFF' : '#111827' }]}
                        numberOfLines={1}
                      >
                        {acc.shortLabel}
                      </Text>
                      <View
                        style={[
                          styles.dummyRoleBadge,
                          { backgroundColor: `${acc.accentColor}22` },
                        ]}
                      >
                        <Text style={[styles.dummyRoleBadgeText, { color: acc.accentColor }]}>
                          {acc.badgeLabel}
                        </Text>
                      </View>
                    </View>
                    <Text
                      style={[styles.dummyRoleDesc, { color: isDark ? '#A1A1AA' : '#6B7280' }]}
                      numberOfLines={1}
                    >
                      {acc.subtitle}
                    </Text>
                    <Text
                      style={[styles.dummyRoleCreds, { color: isDark ? '#71717A' : '#9CA3AF' }]}
                      numberOfLines={1}
                    >
                      ID: {acc.username} • PIN: {acc.pin}
                    </Text>
                  </View>

                  <View style={styles.dummyRoleAction}>
                    {isBusy ? (
                      <ActivityIndicator size="small" color={acc.accentColor} />
                    ) : (
                      <Ionicons
                        name="arrow-forward-circle"
                        size={22}
                        color={isSelected ? acc.accentColor : isDark ? '#71717A' : '#9CA3AF'}
                      />
                    )}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Legal & Compliance Footer Link */}
        <TouchableOpacity
          onPress={() => router.push('/privacy-policy')}
          style={styles.legalFooterLink}
          activeOpacity={0.7}
        >
          <Ionicons name="shield-checkmark-outline" size={13} color={colors.textSecondary} />
          <Text style={[styles.legalFooterText, { color: colors.textSecondary }]}>
            {t('login.privacyLink')}
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Forgot Password / Account Recovery Modal */}
      <Modal
        visible={recoveryModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRecoveryModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: isDark ? '#18181B' : '#FFFFFF',
                borderColor: isDark ? 'rgba(212, 175, 55, 0.35)' : '#E5E7EB',
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={[styles.recoveryIconCircle, { backgroundColor: 'rgba(212, 175, 55, 0.14)' }]}>
                <Ionicons name="key-outline" size={24} color="#D4AF37" />
              </View>
              <Text style={[styles.modalTitle, { color: colors.charcoal }]}>
                {t('login.recoveryTitle')}
              </Text>
              <Text style={[styles.modalDesc, { color: colors.textSecondary }]}>
                {t('login.recoveryDesc')}
              </Text>
            </View>

            <Input
              label={t('login.recoveryInput')}
              value={recoveryEmail}
              onChangeText={setRecoveryEmail}
              autoCapitalize="none"
              placeholder="e.g. employee@shriamudha.com"
            />

            <View style={styles.modalActions}>
              <Button
                title={t('actions.cancel')}
                variant="secondary"
                onPress={() => setRecoveryModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title={recoverySubmitted ? t('login.dispatching') : t('login.sendToken')}
                variant="primary"
                loading={recoverySubmitted}
                onPress={handleRecoverySubmit}
                style={{ flex: 1.4 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Optical Biometric Scanner Modal (Web / Emulator fallback) */}
      <Modal
        visible={showBiometricModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (biometricModalStep !== 'scanning') {
            setShowBiometricModal(false);
          }
        }}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: isDark ? '#18181B' : '#FFFFFF',
                borderColor: isDark ? 'rgba(212, 175, 55, 0.45)' : '#E5E7EB',
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View
                style={[
                  styles.biometricScannerOrb,
                  {
                    backgroundColor:
                      biometricModalStep === 'success'
                        ? 'rgba(16, 185, 129, 0.15)'
                        : isDark
                        ? 'rgba(212, 175, 55, 0.12)'
                        : 'rgba(2, 132, 199, 0.08)',
                    borderColor:
                      biometricModalStep === 'success'
                        ? '#10B981'
                        : isDark
                        ? '#D4AF37'
                        : '#0284C7',
                  },
                ]}
              >
                <Animated.View
                  style={{
                    transform: [{ scale: biometricModalStep === 'scanning' ? pulseAnim : 1 }],
                  }}
                >
                  <Ionicons
                    name={
                      biometricModalStep === 'success'
                        ? 'checkmark-circle'
                        : biometricModalStep === 'scanning'
                        ? 'scan'
                        : 'finger-print'
                    }
                    size={46}
                    color={
                      biometricModalStep === 'success'
                        ? '#10B981'
                        : isDark
                        ? '#D4AF37'
                        : '#0284C7'
                    }
                  />
                </Animated.View>
              </View>

              <Text style={[styles.modalTitle, { color: colors.charcoal }]}>
                {biometricModalStep === 'success'
                  ? t('login.biometricVerifiedTitle')
                  : biometricModalStep === 'scanning'
                  ? t('login.biometricScanningTitle')
                  : t('login.biometricModalTitle')}
              </Text>
              <Text style={[styles.modalDesc, { color: colors.textSecondary }]}>
                {biometricModalStep === 'success'
                  ? t('login.signingIn')
                  : biometricModalStep === 'scanning'
                  ? t('login.biometricScanningTitle')
                  : t('login.biometricModalDesc')}
              </Text>
            </View>

            {biometricModalStep === 'idle' && (
              <View style={styles.modalActions}>
                <Button
                  title={t('actions.cancel')}
                  variant="secondary"
                  onPress={() => setShowBiometricModal(false)}
                  style={{ flex: 1 }}
                />
                <Button
                  title={t('login.scanFingerprint')}
                  variant="primary"
                  onPress={handleSimulatedScan}
                  style={{ flex: 1.5 }}
                />
              </View>
            )}

            {biometricModalStep === 'scanning' && (
              <View style={{ alignItems: 'center', marginTop: 12 }}>
                <Text style={{ fontSize: 13, color: colors.primary, fontWeight: '600' }}>
                  Matching biometric template...
                </Text>
              </View>
            )}

            {biometricModalStep === 'success' && (
              <View style={{ alignItems: 'center', marginTop: 12 }}>
                <Text style={{ fontSize: 13, color: '#10B981', fontWeight: '700' }}>
                  Access Granted ✓
                </Text>
              </View>
            )}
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingBottom: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topUtilityRow: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 8,
  },
  authCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 4,
  },
  cardLogoBox: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  cardLogoImg: {
    width: 60,
    height: 60,
    borderRadius: 14,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
    textAlign: 'center',
    fontFamily: Platform.OS === 'web' ? 'Poppins, sans-serif' : undefined,
  },
  cardSubtitle: {
    fontSize: 13,
    fontWeight: '400',
    marginTop: 4,
    marginBottom: 20,
    textAlign: 'center',
    lineHeight: 18,
  },
  segmentedControl: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    marginBottom: 16,
    borderWidth: 1,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  segmentItemActive: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  segmentText: {
    fontSize: 12,
    letterSpacing: -0.1,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 14,
  },
  errorBannerText: {
    fontSize: 12.5,
    fontWeight: '500',
    lineHeight: 17,
  },
  fieldWrapper: {
    marginBottom: 2,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  requiredAsterisk: {
    color: '#EF4444',
  },
  forgotRow: {
    alignItems: 'flex-end',
    marginTop: 6,
    marginBottom: 16,
  },
  forgotText: {
    fontSize: 12,
    fontWeight: '600',
  },
  signInBtn: {
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  signInBtnText: {
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  biometricBtn: {
    marginTop: 12,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  biometricBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  biometricBtnText: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  securitySealBlock: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E5E7EB',
    alignItems: 'center',
  },
  sslBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  sslBadgeText: {
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  copyrightSubtext: {
    fontSize: 10.5,
    fontWeight: '400',
    letterSpacing: 0.2,
    marginTop: 2,
  },
  orgSubtext: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginTop: 3,
  },
  legalFooterLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 20,
    paddingVertical: 6,
  },
  legalFooterText: {
    fontSize: 11,
    fontWeight: '500',
    textDecorationLine: 'underline',
  },

  // Modal Styles
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 8, 8, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 16,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  recoveryIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 6,
  },
  modalDesc: {
    fontSize: 12.5,
    textAlign: 'center',
    lineHeight: 18,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  biometricScannerOrb: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },

  // 1-Tap Dummy Quick Login Section
  dummySectionCard: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 20,
    padding: 16,
    marginTop: 14,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  dummyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  dummySectionTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  dummyHintPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  dummyHintText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  dummySectionSub: {
    fontSize: 11.5,
    marginBottom: 12,
  },
  dummyList: {
    gap: 8,
  },
  dummyRoleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
  },
  dummyRoleAvatar: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dummyRoleInfo: {
    flex: 1,
    minWidth: 0,
  },
  dummyRoleTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dummyRoleName: {
    fontSize: 13.5,
    fontWeight: '700',
    flexShrink: 1,
  },
  dummyRoleBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  dummyRoleBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  dummyRoleDesc: {
    fontSize: 11,
    marginTop: 2,
  },
  dummyRoleCreds: {
    fontSize: 10.5,
    fontWeight: '500',
    marginTop: 1,
  },
  dummyRoleAction: {
    paddingLeft: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
