import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Header } from '../components/Header';
import { Card } from '../components/Card';
import { Button } from '../components/Button';
import { useTheme } from '../features/theme/ThemeContext';
import { spacing } from '@shared/theme/spacing';

export default function ModalScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <View style={[styles.safeArea, { backgroundColor: colors.bg }]}>
      <Header title="Information Modal" onBack={() => router.back()} />
      <View style={styles.container}>
        <Card variant="hero" style={styles.card}>
          <Text style={[styles.title, { color: colors.charcoal }]}>Shri Amudha Field Platform</Text>
          <Text style={[styles.desc, { color: colors.textSecondary }]}>
            Fully verified enterprise micro-finance architecture with biometric KYC, Maker-Checker credit underwriting, and live daily cash handover reconciliation.
          </Text>
          <Button
            title="Dismiss Modal"
            variant="primary"
            onPress={() => router.back()}
            style={{ marginTop: spacing[4] }}
          />
        </Card>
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
    padding: spacing[4],
    justifyContent: 'center',
  },
  card: {
    padding: spacing[5],
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    marginBottom: spacing[2],
  },
  desc: {
    fontSize: 13.5,
    lineHeight: 20,
  },
});
