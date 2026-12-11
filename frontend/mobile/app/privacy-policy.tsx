import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Badge } from '../components/Badge';
import { useTheme } from '../features/theme/ThemeContext';
import { useLanguage } from '../features/i18n/LanguageContext';
import { spacing, radii } from '@shared/theme/spacing';

type PolicyTab = 'privacy' | 'terms' | 'dpdp';

export default function PrivacyPolicyScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState<PolicyTab>('privacy');

  const tabs: Array<{ key: PolicyTab; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
    { key: 'privacy', label: t('privacy.privacyTab'), icon: 'shield-checkmark-outline' },
    { key: 'terms', label: t('privacy.termsTab'), icon: 'document-text-outline' },
    { key: 'dpdp', label: t('privacy.dpdpTab'), icon: 'lock-closed-outline' },
  ];

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <Header
        title={t('privacy.title')}
        onBack={() => router.back()}
      />

      {/* Segmented Tab Bar */}
      <View style={[styles.tabBarContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={[styles.tabSegment, { backgroundColor: colors.surfaceMuted }]}>
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[
                  styles.tabItem,
                  active && [styles.tabItemActive, { backgroundColor: colors.surface }],
                ]}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={tab.icon}
                  size={14}
                  color={active ? colors.primary : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.tabLabel,
                    {
                      color: active ? colors.charcoal : colors.textSecondary,
                      fontWeight: active ? '700' : '500',
                    },
                  ]}
                  numberOfLines={1}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Effective Date & Version Badge */}
        <View style={styles.badgeRow}>
          <Badge label="RBI & DPDP Compliant (India)" variant="success" />
          <Text style={[styles.versionText, { color: colors.textSecondary }]}>
            Version 2.4 • Effective: Nov 2026
          </Text>
        </View>

        {/* ================= TAB 1: PRIVACY POLICY ================= */}
        {activeTab === 'privacy' && (
          <View>
            <Card variant="hero" style={styles.heroCard}>
              <View style={styles.heroHeader}>
                <View style={[styles.heroIconBox, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name="shield-checkmark" size={26} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.heroTitle, { color: colors.charcoal }]}>
                    Privacy Policy (தனியுரிமைக் கொள்கை)
                  </Text>
                  <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
                    Shri Amudha Small Finance Platform
                  </Text>
                </View>
              </View>
              <Text style={[styles.heroBody, { color: colors.charcoal }]}>
                Shri Amudha Small Finance is committed to safeguarding the personal, demographic, and financial privacy of our borrowers, guarantors, and field agents in accordance with the Digital Personal Data Protection Act (DPDP 2023) and RBI Digital Lending Directives.
              </Text>
            </Card>

            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                1. Information We Collect (சேகரிக்கப்படும் தகவல்கள்)
              </Text>
              <Card style={styles.contentCard}>
                <Text style={[styles.paragraph, { color: colors.charcoal }]}>
                  We collect information strictly necessary to underwrite, disburse, and service micro-finance loans:
                </Text>

                <View style={styles.bulletItem}>
                  <Ionicons name="person-outline" size={16} color={colors.primary} style={styles.bulletIcon} />
                  <View style={styles.bulletTextContainer}>
                    <Text style={[styles.bulletTitle, { color: colors.charcoal }]}>Identity & Demographics:</Text>
                    <Text style={[styles.bulletDesc, { color: colors.textSecondary }]}>
                      Full legal name, mobile number, current residence address, Aadhaar number (verified with Verhoeff checksum & stored in masked format), and PAN card format.
                    </Text>
                  </View>
                </View>

                <View style={styles.bulletItem}>
                  <Ionicons name="finger-print-outline" size={16} color={colors.primary} style={styles.bulletIcon} />
                  <View style={styles.bulletTextContainer}>
                    <Text style={[styles.bulletTitle, { color: colors.charcoal }]}>Biometric Fingerprint Data:</Text>
                    <Text style={[styles.bulletDesc, { color: colors.textSecondary }]}>
                      Captured via optical biometric scanner (Mantra MFS100). Thumbprint is immediately converted into an encrypted ISO minutiae template for digital loan contract signature. We NEVER store or share raw fingerprint images.
                    </Text>
                  </View>
                </View>

                <View style={styles.bulletItem}>
                  <Ionicons name="location-outline" size={16} color={colors.primary} style={styles.bulletIcon} />
                  <View style={styles.bulletTextContainer}>
                    <Text style={[styles.bulletTitle, { color: colors.charcoal }]}>Location & Field Verification:</Text>
                    <Text style={[styles.bulletDesc, { color: colors.textSecondary }]}>
                      GPS coordinates are captured strictly at the moment of borrower KYC onboarding and physical collection visits to verify customer presence and route authenticity. Continuous background location is NOT tracked.
                    </Text>
                  </View>
                </View>

                <View style={styles.bulletItem}>
                  <Ionicons name="card-outline" size={16} color={colors.primary} style={styles.bulletIcon} />
                  <View style={styles.bulletTextContainer}>
                    <Text style={[styles.bulletTitle, { color: colors.charcoal }]}>Financial & Repayment Data:</Text>
                    <Text style={[styles.bulletDesc, { color: colors.textSecondary }]}>
                      Credit bureau history (CIBIL/Experian), bank account details (for e-NACH/AutoPay debit), and real-time loan repayment transaction records.
                    </Text>
                  </View>
                </View>
              </Card>
            </View>

            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                2. How We Use Your Data (பயன்பாட்டு நெறிமுறைகள்)
              </Text>
              <Card style={styles.contentCard}>
                <Text style={[styles.paragraph, { color: colors.charcoal }]}>
                  Your data is strictly utilized for authorized micro-lending operations:
                </Text>
                <Text style={[styles.itemText, { color: colors.charcoal }]}>• Evaluating loan underwriting and creditworthiness with authorized credit bureaus.</Text>
                <Text style={[styles.itemText, { color: colors.charcoal }]}>• Generating legally binding Loan Agreements, Pawn Tickets, and Sanction Letters.</Text>
                <Text style={[styles.itemText, { color: colors.charcoal }]}>• Dispatching instant transaction receipts and EMI schedules via SMS and WhatsApp.</Text>
                <Text style={[styles.itemText, { color: colors.charcoal }]}>• Processing automated EMI collections through NPCI NACH / e-Mandate.</Text>
                <Text style={[styles.itemText, { color: colors.charcoal }]}>• Complying with statutory reporting requirements to Reserve Bank of India and FIU-IND.</Text>
              </Card>
            </View>

            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                3. Zero Unauthorised Sharing (தரவு பகிர்வு மறுப்பு)
              </Text>
              <Card style={styles.contentCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing[2] }}>
                  <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                  <Text style={[styles.highlightTitle, { color: colors.charcoal }]}>
                    No Selling or Telemarketing Sharing
                  </Text>
                </View>
                <Text style={[styles.paragraph, { color: colors.textSecondary }]}>
                  We do NOT sell, rent, monetize, or trade any customer or guarantor personal information to third-party advertisers, telemarketing agencies, or unauthorized brokers.
                </Text>
              </Card>
            </View>
          </View>
        )}

        {/* ================= TAB 2: TERMS OF SERVICE ================= */}
        {activeTab === 'terms' && (
          <View>
            <Card variant="hero" style={styles.heroCard}>
              <View style={styles.heroHeader}>
                <View style={[styles.heroIconBox, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name="document-text" size={26} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.heroTitle, { color: colors.charcoal }]}>
                    Terms & Lending Conditions
                  </Text>
                  <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
                    Micro-Finance Lending Terms & Penalties
                  </Text>
                </View>
              </View>
              <Text style={[styles.heroBody, { color: colors.charcoal }]}>
                By applying for credit or executing a loan agreement through Shri Amudha Small Finance, the borrower and co-signer agree to these statutory lending terms.
              </Text>
            </Card>

            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                1. Loan Tenures & Annual Percentage Rate (APR)
              </Text>
              <Card style={styles.contentCard}>
                <Text style={[styles.paragraph, { color: colors.charcoal }]}>
                  In full compliance with Google Play Store Financial Services Policy and RBI Fair Practices Code:
                </Text>
                <View style={styles.tableRow}>
                  <Text style={[styles.tableLabel, { color: colors.textSecondary }]}>Minimum Repayment Period:</Text>
                  <Text style={[styles.tableVal, { color: colors.charcoal }]}>61 Days (Daily / Weekly / Monthly)</Text>
                </View>
                <View style={styles.tableRow}>
                  <Text style={[styles.tableLabel, { color: colors.textSecondary }]}>Maximum Repayment Period:</Text>
                  <Text style={[styles.tableVal, { color: colors.charcoal }]}>36 Months</Text>
                </View>
                <View style={styles.tableRow}>
                  <Text style={[styles.tableLabel, { color: colors.textSecondary }]}>Maximum APR (Statutory):</Text>
                  <Text style={[styles.tableVal, { color: colors.primary, fontWeight: '700' }]}>18.0% - 24.0% per annum</Text>
                </View>
                <View style={styles.tableRow}>
                  <Text style={[styles.tableLabel, { color: colors.textSecondary }]}>Processing Fee:</Text>
                  <Text style={[styles.tableVal, { color: colors.charcoal }]}>1.0% - 2.0% (Disclosed in Sanction Letter)</Text>
                </View>
              </Card>
            </View>

            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                2. Overdue Penal Charges & NACH Bounce
              </Text>
              <Card style={styles.contentCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing[2] }}>
                  <Ionicons name="alert-circle" size={18} color={colors.warning} />
                  <Text style={[styles.highlightTitle, { color: colors.charcoal }]}>
                    Statutory Late Payment Terms
                  </Text>
                </View>
                <Text style={[styles.paragraph, { color: colors.charcoal }]}>
                  • **Due Date Grace Period:** Borrowers receive an automated grace period (up to 3 business days) before penal charges accrue.
                </Text>
                <Text style={[styles.paragraph, { color: colors.charcoal }]}>
                  • **Overdue Penalty:** Failure to remit scheduled installments on or before the due date incurs a flat late charge (e.g. ₹500 or statutory 2% per month) added automatically to outstanding arrears.
                </Text>
                <Text style={[styles.paragraph, { color: colors.charcoal }]}>
                  • **NACH Bounce Charges:** In case an automated e-Mandate / NACH debit instruction is returned unpaid due to insufficient balance, bank return charges shall apply as governed by Section 25 of the Payment and Settlement Systems Act, 2007.
                </Text>
              </Card>
            </View>

            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                3. Collateral & Pawn Ticket Regulations
              </Text>
              <Card style={styles.contentCard}>
                <Text style={[styles.paragraph, { color: colors.charcoal }]}>
                  For Gold, Silver, and Vehicle loans:
                </Text>
                <Text style={[styles.itemText, { color: colors.charcoal }]}>
                  • Pledged gold/silver bullion is appraised at daily certified market rates and securely held in multi-lock fireproof vaulting.
                </Text>
                <Text style={[styles.itemText, { color: colors.charcoal }]}>
                  • For hypothecated vehicles, failure to remediate default following final legal demand notice may result in repossession under Indian contract law.
                </Text>
              </Card>
            </View>
          </View>
        )}

        {/* ================= TAB 3: DPDP & RBI COMPLIANCE ================= */}
        {activeTab === 'dpdp' && (
          <View>
            <Card variant="hero" style={styles.heroCard}>
              <View style={styles.heroHeader}>
                <View style={[styles.heroIconBox, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name="lock-closed" size={26} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.heroTitle, { color: colors.charcoal }]}>
                    Data Protection & Security
                  </Text>
                  <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
                    DPDP Act 2023 & RBI Information Security
                  </Text>
                </View>
              </View>
              <Text style={[styles.heroBody, { color: colors.charcoal }]}>
                Enterprise-grade security controls protect every transaction, document, and biometric profile across our cloud servers and mobile devices.
              </Text>
            </Card>

            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                1. Technical & Cryptographic Safeguards
              </Text>
              <Card style={styles.contentCard}>
                <View style={styles.bulletItem}>
                  <Ionicons name="key-outline" size={18} color={colors.primary} style={styles.bulletIcon} />
                  <View style={styles.bulletTextContainer}>
                    <Text style={[styles.bulletTitle, { color: colors.charcoal }]}>256-Bit AES Storage Encryption:</Text>
                    <Text style={[styles.bulletDesc, { color: colors.textSecondary }]}>
                      All borrower records, Aadhaar numbers, and biometric minutiae templates are encrypted at rest using AES-256 with strict cryptographic salt.
                    </Text>
                  </View>
                </View>

                <View style={styles.bulletItem}>
                  <Ionicons name="globe-outline" size={18} color={colors.primary} style={styles.bulletIcon} />
                  <View style={styles.bulletTextContainer}>
                    <Text style={[styles.bulletTitle, { color: colors.charcoal }]}>TLS 1.3 Transport Security:</Text>
                    <Text style={[styles.bulletDesc, { color: colors.textSecondary }]}>
                      Every communication between field agent mobile tablets, web browsers, and backend microservices is protected with modern TLS 1.3 encryption.
                    </Text>
                  </View>
                </View>

                <View style={styles.bulletItem}>
                  <Ionicons name="shield-outline" size={18} color={colors.primary} style={styles.bulletIcon} />
                  <View style={styles.bulletTextContainer}>
                    <Text style={[styles.bulletTitle, { color: colors.charcoal }]}>Role-Based Access Control (RBAC):</Text>
                    <Text style={[styles.bulletDesc, { color: colors.textSecondary }]}>
                      Strict separation of duties. Field Salespersons cannot view company P&L or delete loan histories. Managers cannot modify Super Admin system rules.
                    </Text>
                  </View>
                </View>
              </Card>
            </View>

            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                2. Nodal Grievance Redressal Officer (புகார் அதிகாரி)
              </Text>
              <Card style={styles.contentCard}>
                <Text style={[styles.paragraph, { color: colors.charcoal }]}>
                  In compliance with RBI Guidelines on Digital Lending and Information Technology Rules, borrowers may contact our dedicated Grievance Officer:
                </Text>

                <View style={[styles.officerBox, { backgroundColor: colors.surfaceMuted, borderColor: colors.border }]}>
                  <Text style={[styles.officerName, { color: colors.charcoal }]}>
                    Nodal Grievance Officer: Legal & Compliance Division
                  </Text>
                  <Text style={[styles.officerDetail, { color: colors.textSecondary }]}>
                    Shri Amudha Small Finance
                  </Text>
                  <Text style={[styles.officerDetail, { color: colors.textSecondary }]}>
                    Head Office: 14/2, Cross Cut Road, Gandhipuram, Coimbatore, Tamil Nadu - 641012
                  </Text>
                  <TouchableOpacity
                    onPress={() => Linking.openURL('mailto:grievance@shriamudha.com')}
                    style={{ marginTop: 4 }}
                  >
                    <Text style={[styles.linkText, { color: colors.primary }]}>
                      Email: grievance@shriamudha.com
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => Linking.openURL('tel:+919842155019')}
                    style={{ marginTop: 2 }}
                  >
                    <Text style={[styles.linkText, { color: colors.primary }]}>
                      Helpline: +91 98421 55019 / +91 422 2490000
                    </Text>
                  </TouchableOpacity>
                </View>
                <Text style={[styles.grievanceNote, { color: colors.textSecondary }]}>
                  Grievances are formally acknowledged within 24 hours and resolved within 14 business days.
                </Text>
              </Card>
            </View>
          </View>
        )}

        {/* Footer Note */}
        <View style={styles.footerNoteBox}>
          <Text style={[styles.footerNoteText, { color: colors.textSecondary }]}>
            © 2026 Shri Amudha Small Finance. All Rights Reserved. Compliant with Reserve Bank of India (RBI) Micro-Finance & Digital Lending Regulatory Framework.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  tabBarContainer: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderBottomWidth: 1,
  },
  tabSegment: {
    flexDirection: 'row',
    borderRadius: radii.lg,
    padding: 3,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: radii.md,
  },
  tabItemActive: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  tabLabel: {
    fontSize: 11.5,
  },
  scrollContent: {
    padding: spacing[4],
    paddingBottom: 64,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  versionText: {
    fontSize: 11.5,
    fontWeight: '500',
  },
  heroCard: {
    padding: spacing[4],
    marginBottom: spacing[4],
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    marginBottom: spacing[2],
  },
  heroIconBox: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    fontSize: 12.5,
    marginTop: 1,
  },
  heroBody: {
    fontSize: 13,
    lineHeight: 19,
    marginTop: spacing[2],
  },
  section: {
    marginBottom: spacing[4],
  },
  sectionTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    letterSpacing: -0.2,
    marginBottom: spacing[2],
    textTransform: 'uppercase',
  },
  contentCard: {
    padding: spacing[4],
  },
  paragraph: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: spacing[2],
  },
  bulletItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: spacing[3],
    gap: spacing[2],
  },
  bulletIcon: {
    marginTop: 2,
  },
  bulletTextContainer: {
    flex: 1,
  },
  bulletTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  bulletDesc: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  itemText: {
    fontSize: 12.5,
    lineHeight: 19,
    marginBottom: 6,
  },
  highlightTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  tableLabel: {
    fontSize: 12.5,
  },
  tableVal: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  officerBox: {
    padding: spacing[3],
    borderRadius: radii.md,
    borderWidth: 1,
    marginTop: spacing[2],
    marginBottom: spacing[2],
  },
  officerName: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  officerDetail: {
    fontSize: 12,
    lineHeight: 17,
  },
  linkText: {
    fontSize: 12.5,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  grievanceNote: {
    fontSize: 11.5,
    fontStyle: 'italic',
    marginTop: 4,
  },
  footerNoteBox: {
    marginTop: spacing[4],
    paddingHorizontal: spacing[2],
  },
  footerNoteText: {
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
  },
});
