import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Animated,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Header } from '../components/Header';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { Badge } from '../components/Badge';
import { CountUp } from '../components/CountUp';
import { Skeleton } from '../components/Skeleton';
import { useTheme } from '../features/theme/ThemeContext';
import { spacing, radii } from '@shared/theme/spacing';
import { typography } from '@shared/theme/typography';
import { motionTokens } from '@shared/motion/tokens';

export default function DesignSystemScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();

  // Motion playground state
  const [motionBoxScale] = useState(new Animated.Value(1));
  const [countUpValue, setCountUpValue] = useState(12500000); // 1,25,000 INR
  const [testInput, setTestInput] = useState('292832014034');

  const triggerSpring = (preset: 'gentle' | 'snappy' | 'bouncy') => {
    Animated.sequence([
      Animated.timing(motionBoxScale, {
        toValue: 1.15,
        duration: motionTokens.duration.fast,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.spring(motionBoxScale, {
        toValue: 1,
        useNativeDriver: Platform.OS !== 'web',
        ...motionTokens.spring[preset],
      }),
    ]).start();
  };

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <Header
        title="Design System & Tokens"
        subtitle={`Corporate Enterprise Banking (${isDark ? 'Dark Mode' : 'Light Mode'})`}
        onBack={() => router.back()}
      />
      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: 96 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Section 1: Active Theme Swatches */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>1. ACTIVE THEME COLOR TOKENS</Text>
        <View style={styles.swatchGrid}>
          <View style={[styles.swatch, { backgroundColor: colors.primary }]}>
            <Text style={[styles.swatchTextDark, { color: colors.onPrimary }]}>primary {colors.primary}</Text>
          </View>
          <View style={[styles.swatch, { backgroundColor: colors.primaryDeep }]}>
            <Text style={[styles.swatchTextDark, { color: '#FFF' }]}>primary-deep {colors.primaryDeep}</Text>
          </View>
          <View style={[styles.swatch, { backgroundColor: colors.primarySoft, borderColor: colors.border }]}>
            <Text style={[styles.swatchTextDark, { color: isDark ? colors.primary : colors.primaryText }]}>
              primary-soft
            </Text>
          </View>
          <View style={[styles.swatch, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.swatchTextDark, { color: colors.text }]}>surface {colors.surface}</Text>
          </View>
          <View style={[styles.swatch, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
            <Text style={[styles.swatchTextDark, { color: colors.text }]}>elevated {colors.surfaceElevated}</Text>
          </View>
          <View style={[styles.swatch, { backgroundColor: colors.bg, borderColor: colors.border }]}>
            <Text style={[styles.swatchTextDark, { color: colors.text }]}>bg {colors.bg}</Text>
          </View>
        </View>

        {/* Section 2: Motion Playground */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>2. MOTION TOKENS</Text>
        <Card variant="hero">
          <Text style={[styles.cardHeader, { color: colors.text }]}>Physics-Based Spring Presets</Text>
          <View style={styles.playgroundBoxContainer}>
            <Animated.View
              style={[
                styles.playgroundBox,
                { backgroundColor: colors.primary, borderColor: colors.primaryDeep, transform: [{ scale: motionBoxScale }] },
              ]}
            >
              <Text style={[styles.boxText, { color: colors.onPrimary }]}>Interactive Box</Text>
            </Animated.View>
          </View>
          <View style={styles.buttonRow}>
            <Button
              title="Gentle Spring"
              size="sm"
              variant="secondary"
              onPress={() => triggerSpring('gentle')}
              style={{ flex: 1 }}
            />
            <Button
              title="Snappy Spring"
              size="sm"
              variant="primary"
              onPress={() => triggerSpring('snappy')}
              style={{ flex: 1 }}
            />
            <Button
              title="Bouncy Spring"
              size="sm"
              variant="outline"
              onPress={() => triggerSpring('bouncy')}
              style={{ flex: 1 }}
            />
          </View>
        </Card>

        {/* Section 3: Animated CountUp */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>3. FINANCIAL COUNT-UP (TABULAR NUMS)</Text>
        <Card>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Integer Paise to Indian Rupee Tabular Animation:</Text>
          <CountUp
            endPaise={countUpValue}
            style={[styles.countUpDisplay, { color: colors.text }]}
          />
          <View style={styles.buttonRow}>
            <Button
              title="₹50,000"
              size="sm"
              variant="secondary"
              onPress={() => setCountUpValue(5000000)}
              style={{ flex: 1 }}
            />
            <Button
              title="₹1,25,000"
              size="sm"
              variant="secondary"
              onPress={() => setCountUpValue(12500000)}
              style={{ flex: 1 }}
            />
            <Button
              title="₹5,80,000"
              size="sm"
              variant="secondary"
              onPress={() => setCountUpValue(58000000)}
              style={{ flex: 1 }}
            />
          </View>
        </Card>

        {/* Section 4: Buttons System */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>4. STANDARDIZED BUTTONS (44PX+ TOUCH TARGET)</Text>
        <Button
          title="Primary Yellow CTA (Charcoal Text)"
          variant="primary"
          onPress={() => {}}
          style={{ marginBottom: spacing[2] }}
        />
        <Button
          title="Secondary Surface with Neutral Border"
          variant="secondary"
          onPress={() => {}}
          style={{ marginBottom: spacing[2] }}
        />
        <Button
          title="Destructive Red Soft Fill"
          variant="destructive"
          onPress={() => {}}
          style={{ marginBottom: spacing[2] }}
        />
        <Button
          title="Loading State Spinner"
          variant="primary"
          loading
          onPress={() => {}}
        />

        {/* Section 5: Cards & Collateral Tints */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>5. CARDS & COLLATERAL VARIANTS</Text>
        <Card variant="default">
          <Text style={[styles.cardHeader, { color: colors.text }]}>Standard Application Card</Text>
          <Text style={[styles.cardBody, { color: colors.textSecondary }]}>
            14-18px radius with 1px border and soft depth.
          </Text>
        </Card>

        <Card variant="gold">
          <Text style={[styles.cardHeader, { color: colors.text }]}>Gold Loan Appraisal Card</Text>
          <Text style={[styles.cardBody, { color: colors.textSecondary }]}>
            Theme-tuned warm surface with gold accent border.
          </Text>
        </Card>

        <Card variant="silver">
          <Text style={[styles.cardHeader, { color: colors.text }]}>Silver Pawn Collateral Card</Text>
          <Text style={[styles.cardBody, { color: colors.textSecondary }]}>
            Theme-tuned metallic silver elevated surface.
          </Text>
        </Card>

        {/* Section 6: CIBIL & Status Badges */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>6. STATUS BADGES & CIBIL SCORE INDICATORS</Text>
        <View style={styles.badgeRow}>
          <Badge label="Active Loan" variant="success" />
          <Badge label="Pending Verification" variant="warning" />
          <Badge label="Overdue Loan" variant="danger" />
          <Badge label="Informational" variant="info" />
          <Badge label="Archived" variant="neutral" />
        </View>
        <View style={[styles.badgeRow, { marginTop: spacing[2] }]}>
          <Badge label="" variant="cibil" cibilScore={780} />
          <Badge label="" variant="cibil" cibilScore={690} />
          <Badge label="" variant="cibil" cibilScore={540} />
        </View>

        {/* Section 7: Form Inputs & Validation */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>7. FORM INPUTS & VERHOEFF VALIDATION</Text>
        <Input
          label="Aadhaar Number (12 Digits)"
          value={testInput}
          onChangeText={setTestInput}
          helperText="Verhoeff algorithm validated automatically (AES-256)"
        />

        {/* Section 8: Skeletons */}
        <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>8. SKELETON SHIMMER PLACEHOLDERS</Text>
        <Skeleton height={20} style={{ marginBottom: spacing[2] }} />
        <Skeleton height={44} borderRadius={radii.sm} />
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
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginTop: spacing[5],
    marginBottom: spacing[2],
  },
  swatchGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  swatch: {
    flex: 1,
    minWidth: '45%',
    height: 52,
    borderRadius: radii.sm,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  swatchTextDark: {
    fontSize: 12,
    fontWeight: '700',
  },
  cardHeader: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  cardBody: {
    fontSize: 13,
    lineHeight: 18,
  },
  playgroundBoxContainer: {
    alignItems: 'center',
    paddingVertical: spacing[3],
  },
  playgroundBox: {
    width: 90,
    height: 90,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  boxText: {
    fontSize: 12,
    fontWeight: '700',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: spacing[2],
    marginTop: spacing[2],
  },
  label: {
    fontSize: 12,
    marginBottom: 4,
  },
  countUpDisplay: {
    fontSize: 28,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    marginVertical: spacing[1],
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
});
