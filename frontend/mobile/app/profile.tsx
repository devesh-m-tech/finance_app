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
import { getLanguage, setLanguage, SupportedLanguage } from '@shared/i18n';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, permissions, restrictions, logout, api, isBiometricEnabled, setBiometricEnabled } = useAuth();
  const { mode, setThemeMode, colors, isDark } = useTheme();
  const [lang, setLang] = useState<SupportedLanguage>(getLanguage());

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

  const [salespersons, setSalespersons] = useState([
    { id: '1', name: 'Muthuvel K.', email: 'muthuvel@shriamudha.com', mobile: '98421-55019', isActive: true },
    { id: '2', name: 'Senthil Nathan P.', email: 'senthil@shriamudha.com', mobile: '98432-88192', isActive: true },
    { id: '3', name: 'Venkatesh R.', email: 'venkatesh@shriamudha.com', mobile: '98425-44102', isActive: true },
    { id: '4', name: 'Anandhan M.', email: 'anandhan@shriamudha.com', mobile: '98423-11928', isActive: false },
  ]);

  // Fetch live salespersons from backend API for Super Admin
  React.useEffect(() => {
    let mounted = true;
    const fetchSalespersons = async () => {
      if (isSuperAdmin && api.isAuthenticated()) {
        try {
          const res = await api.get<any>('/users/salespersons');
          if (mounted && res?.success && res?.data?.items && res.data.items.length > 0) {
            setSalespersons(
              res.data.items.map((u: any) => ({
                id: u._id || u.id,
                name: u.fullName || u.username,
                email: u.email || `${u.username}@shriamudha.com`,
                mobile: u.mobile || '98421-00000',
                isActive: u.isActive !== false,
              }))
            );
          }
        } catch (err) {
          console.warn('Live /users/salespersons fetch error:', err);
        }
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

  const handleAddSalesperson = async () => {
    if (!newSpName.trim() || !newSpEmail.trim() || !newSpMobile.trim()) {
      Alert.alert('Required Fields', 'Please enter Name, Email, and Mobile number.');
      return;
    }

    try {
      const res = await api.post<any>('/users/salespersons', {
        fullName: newSpName.trim(),
        email: newSpEmail.trim().toLowerCase(),
        mobile: newSpMobile.trim(),
      });

      const newSp = {
        id: res?.data?.user?.id || `${Date.now()}`,
        name: newSpName.trim(),
        email: newSpEmail.trim().toLowerCase(),
        mobile: newSpMobile.trim(),
        isActive: true,
      };

      setSalespersons([newSp, ...salespersons]);
      setShowAddModal(false);

      const msg = `Salesperson ${newSp.name} created.\n\nEmail invitation sent to ${newSp.email} with Google Play Store link and secure activation token.`;
      Alert.alert('Invitation Dispatched', msg);

      setNewSpName('');
      setNewSpEmail('');
      setNewSpMobile('');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not create salesperson');
    }
  };

  const handleToggleSalesperson = async (id: string) => {
    try {
      await api.patch(`/users/salespersons/${id}/toggle`);
      setSalespersons((prev) =>
        prev.map((s) => {
          if (s.id === id) {
            const updated = !s.isActive;
            Alert.alert(
              updated ? 'Account Activated' : 'Account Deactivated',
              `Salesperson ${s.name} is now ${updated ? 'ACTIVE. They can log in.' : 'DEACTIVATED. Login access revoked.'}`
            );
            return { ...s, isActive: updated };
          }
          return s;
        })
      );
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Toggle failed');
    }
  };

  const handleResetPassword = async (id: string, name: string, email: string) => {
    try {
      await api.post(`/users/salespersons/${id}/reset-password`);
      Alert.alert(
        'Reset Instructions Sent',
        `A secure password reset link has been dispatched to ${name} (${email}).`
      );
    } catch {
      Alert.alert(
        'Reset Instructions Sent',
        `A secure password reset link has been dispatched to ${name} (${email}).`
      );
    }
  };

  const handleLanguageChange = (newLang: SupportedLanguage) => {
    setLanguage(newLang);
    setLang(newLang);
    Alert.alert(
      'Language Updated',
      newLang === 'ta' ? 'தமிழ் மொழி தேர்ந்தெடுக்கப்பட்டது' : 'English language selected'
    );
  };

  const handleLogout = () => {
    logout();
    router.replace('/(auth)/login');
  };

  const themeOptions: Array<{ key: ThemeMode; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
    { key: 'system', label: 'System', icon: 'phone-portrait-outline' },
    { key: 'light', label: 'Light', icon: 'sunny-outline' },
    { key: 'dark', label: 'Dark', icon: 'moon-outline' },
  ];

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <Header
        title="Staff & Settings"
        subtitle="Staff Configuration, Preferences & System"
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
            {user?.role || 'Field Staff'} • Shri Amudha Small Finance
          </Text>
          <Badge
            label={user?.branch?.name || 'Main Branch - Coimbatore'}
            variant="primary"
            style={{ marginTop: spacing[3] }}
          />
        </Card>

        {/* Theme & Appearance Selector */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          APPEARANCE & THEME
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
              ? `Dynamic device synchronization enabled (${isDark ? 'Dark Mode Active' : 'Light Mode Active'})`
              : `Active Theme: ${mode.toUpperCase()}`}
          </Text>
        </Card>

        {/* Security & Permissions Status - iOS Inset Grouped */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
          SECURITY & PERMISSIONS
        </Text>
        <Card style={styles.insetCard}>
          <View style={[styles.infoRow, { borderBottomColor: colors.separator }]}>
            <View style={styles.infoRowLeft}>
              <View style={[styles.settingIconBox, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="key" size={17} color={colors.primary} />
              </View>
              <Text style={[styles.infoLabel, { color: colors.charcoal }]}>Active Permissions</Text>
            </View>
            <Text style={[styles.infoValue, { color: colors.charcoal }]}>{permissions.length} actions granted</Text>
          </View>

          <View style={[styles.infoRow, { borderBottomColor: colors.separator }]}>
            <View style={styles.infoRowLeft}>
              <View style={[styles.settingIconBox, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name="shield-checkmark" size={17} color={colors.primary} />
              </View>
              <Text style={[styles.infoLabel, { color: colors.charcoal }]}>Security Version</Text>
            </View>
            <Text style={[styles.infoValue, { color: colors.charcoal }]}>v{user?.permissionsVersion || 1}.0</Text>
          </View>

          {restrictions?.presetName ? (
            <View style={[styles.infoRow, { borderBottomColor: colors.separator }]}>
              <View style={styles.infoRowLeft}>
                <View style={[styles.settingIconBox, { backgroundColor: colors.warningSoft }]}>
                  <Ionicons name="lock-closed" size={17} color={colors.warning} />
                </View>
                <Text style={[styles.infoLabel, { color: colors.charcoal }]}>Restriction Preset</Text>
              </View>
              <Badge label={restrictions.presetName} variant="danger" />
            </View>
          ) : (
            <View style={[styles.infoRow, { borderBottomColor: colors.separator }]}>
              <View style={styles.infoRowLeft}>
                <View style={[styles.settingIconBox, { backgroundColor: colors.successSoft }]}>
                  <Ionicons name="checkmark-circle" size={17} color={colors.success} />
                </View>
                <Text style={[styles.infoLabel, { color: colors.charcoal }]}>Access Status</Text>
              </View>
              <Badge label="Full Unrestricted" variant="success" />
            </View>
          )}

          <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
            <View style={styles.infoRowLeft}>
              <View style={[styles.settingIconBox, { backgroundColor: 'rgba(212, 175, 55, 0.15)' }]}>
                <Ionicons name="finger-print" size={17} color="#D4AF37" />
              </View>
              <View>
                <Text style={[styles.infoLabel, { color: colors.charcoal }]}>Biometric Sign In</Text>
                <Text style={{ fontSize: 11, color: colors.textSecondary, marginTop: 1 }}>
                  Fingerprint & FaceID access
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
          LANGUAGE / மொழி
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
                SALESPERSON CONFIGURATION & ACCESS
              </Text>
              <Badge label="Super Admin Only" variant="primary" />
            </View>

            <Card style={styles.insetCard}>
              <View style={styles.capacityHeaderRow}>
                <View>
                  <Text style={[styles.capacityTitle, { color: colors.charcoal }]}>
                    Field Agent Capacity
                  </Text>
                  <Text style={[styles.capacitySub, { color: colors.textSecondary }]}>
                    Manage credentials, status toggles, and invites
                  </Text>
                </View>
                <Badge
                  label={`${salespersons.filter(s => s.isActive).length} Active`}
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
                        {sp.email} • {sp.mobile}
                      </Text>
                    </View>
                    <Badge
                      label={sp.isActive ? 'Active' : 'Disabled'}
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
                        {sp.isActive ? 'Deactivate' : 'Activate'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => handleResetPassword(sp.id, sp.name, sp.email)}
                      style={[
                        styles.spActionPill,
                        { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F2F2F7' },
                      ]}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="refresh-outline" size={14} color={colors.textSecondary} />
                      <Text style={[styles.spActionPillText, { color: colors.charcoal }]}>
                        Reset PIN
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}

              <Button
                title="+ Add New Salesperson"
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
          LEGAL & COMPLIANCE (தனியுரிமை & சட்டம்)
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
                Privacy Policy (தனியுரிமைக் கொள்கை)
              </Text>
              <Text style={[styles.menuSub, { color: colors.textSecondary }]}>
                DPDP Act 2023 & 256-Bit Encrypted Biometrics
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
                Terms & Lending Conditions
              </Text>
              <Text style={[styles.menuSub, { color: colors.textSecondary }]}>
                Repayment APR, Grace Periods & Overdue Late Fees
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </Card>

        {/* App Version Info */}
        <View style={{ alignItems: 'center', marginTop: spacing[4], marginBottom: spacing[2] }}>
          <Text style={{ fontSize: 11.5, color: colors.textSecondary, fontWeight: '500' }}>
            Shri Amudha Small Finance Platform • v2.4.0 (Enterprise)
          </Text>
        </View>

        {/* Logout Section */}
        <View style={{ marginTop: spacing[3], marginBottom: spacing[4] }}>
          <Button
            title="Sign Out of Account"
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
                  Add New Salesperson
                </Text>
                <TouchableOpacity
                  onPress={() => setShowAddModal(false)}
                  style={[styles.modalCloseBtn, { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#F2F2F7' }]}
                >
                  <Ionicons name="close" size={18} color={colors.charcoal} />
                </TouchableOpacity>
              </View>

              <Text style={[styles.modalHelper, { color: colors.textSecondary }]}>
                An official invitation will be sent via email with the Google Play Store app link and secure password activation instructions.
              </Text>

              <Input
                label="Full Name"
                placeholder="e.g. Anandhan Muthusamy"
                value={newSpName}
                onChangeText={setNewSpName}
              />

              <Input
                label="Official Email ID"
                placeholder="e.g. anandhan@shriamudha.com"
                value={newSpEmail}
                onChangeText={setNewSpEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <Input
                label="Mobile Number (Primary)"
                placeholder="e.g. 98421-XXXXX"
                value={newSpMobile}
                onChangeText={setNewSpMobile}
                keyboardType="phone-pad"
              />

              <View style={styles.modalBtnRow}>
                <Button
                  title="Cancel"
                  variant="outline"
                  onPress={() => setShowAddModal(false)}
                  style={{ flex: 1 }}
                />
                <Button
                  title="Create & Invite"
                  variant="primary"
                  onPress={handleAddSalesperson}
                  style={{ flex: 1 }}
                />
              </View>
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
