import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../components/Header';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { useTheme } from '../features/theme/ThemeContext';
import { spacing, radii } from '@shared/theme/spacing';
import { t } from '@shared/i18n';

export default function NoAccessScreen() {
  const router = useRouter();
  const { colors, isDark } = useTheme();

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <Header title="Restricted Area" onBack={() => router.replace('/(tabs)')} />
      <View style={styles.container}>
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: isDark ? 'rgba(217, 119, 6, 0.16)' : colors.warningSoft,
              borderColor: colors.warning,
            },
          ]}
        >
          <Ionicons name="lock-closed" size={32} color={colors.warning} />
        </View>

        <Text style={[styles.title, { color: colors.charcoal }]}>{t('app.noAccessTitle')}</Text>
        <Text style={[styles.desc, { color: colors.textSecondary }]}>{t('app.noAccessDesc')}</Text>

        <Card variant="hero" style={styles.infoCard}>
          <Text style={[styles.infoTitle, { color: colors.primaryText }]}>
            Role-Based Access Control
          </Text>
          <Text style={[styles.infoText, { color: colors.charcoal }]}>
            Your assigned role does not grant permission to view or execute this resource.
            Any unauthorized access attempt is automatically recorded in the immutable audit ledger.
          </Text>
        </Card>

        <Button
          title="Return to Dashboard"
          variant="primary"
          onPress={() => router.replace('/(tabs)')}
          style={styles.actionBtn}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[6],
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[4],
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: spacing[2],
    letterSpacing: -0.4,
  },
  desc: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: spacing[5],
    lineHeight: 20,
    maxWidth: 320,
  },
  infoCard: {
    width: '100%',
    marginBottom: spacing[6],
    padding: spacing[5],
    borderRadius: radii['2xl'],
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 6,
    letterSpacing: 0.2,
  },
  infoText: {
    fontSize: 13,
    lineHeight: 19,
  },
  actionBtn: {
    width: '100%',
    maxWidth: 320,
  },
});
