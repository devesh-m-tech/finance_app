import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../features/theme/ThemeContext';
import { radii, spacing } from '@shared/theme/spacing';

export interface ThemeToggleProps {
  compact?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ compact = false }) => {
  const { isDark, toggleTheme, colors } = useTheme();

  return (
    <TouchableOpacity
      onPress={toggleTheme}
      style={[
        styles.toggleBtn,
        compact && styles.compactBtn,
        {
          backgroundColor: isDark ? colors.surfaceElevated : colors.surfaceMuted,
          borderColor: colors.border,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Switch to ${isDark ? 'Light' : 'Dark'} mode`}
      activeOpacity={0.8}
    >
      <Ionicons
        name={isDark ? 'sunny' : 'moon'}
        size={compact ? 16 : 15}
        color={isDark ? colors.primary : colors.textSecondary}
      />
      {!compact && (
        <Text style={[styles.label, { color: isDark ? colors.primary : colors.textSecondary }]}>
          {isDark ? 'Light' : 'Dark'}
        </Text>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[3],
    height: 34,
    borderRadius: radii.pill,
    borderWidth: 1,
    gap: 6,
  },
  compactBtn: {
    paddingHorizontal: 0,
    width: 34,
    height: 34,
  },
  label: {
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
});
