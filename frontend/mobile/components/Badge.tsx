import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../features/theme/ThemeContext';
import { getCibilScoreColor } from '@shared/theme/colors';
import { radii, spacing } from '@shared/theme/spacing';

export interface BadgeProps {
  label: string;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'premium' | 'cibil';
  cibilScore?: number;
  icon?: string;
  style?: ViewStyle;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'primary',
  cibilScore,
  icon,
  style,
}) => {
  const { colors, isDark } = useTheme();

  if (variant === 'cibil' && cibilScore !== undefined) {
    const cibilInfo = getCibilScoreColor(cibilScore, isDark);
    return (
      <View
        style={[
          styles.badge,
          {
            backgroundColor: cibilInfo.bg,
            borderColor: cibilInfo.color,
            borderWidth: 1,
          },
          style,
        ]}
      >
        <View style={[styles.dot, { backgroundColor: cibilInfo.color }]} />
        <Text style={[styles.badgeText, { color: cibilInfo.textColor }]}>
          CIBIL {cibilScore} • {cibilInfo.label}
        </Text>
      </View>
    );
  }

  const getVariantStyle = () => {
    switch (variant) {
      case 'success':
        return { bg: colors.successSoft, text: colors.success, dot: colors.success };
      case 'warning':
        return { bg: colors.warningSoft, text: colors.warning, dot: colors.warning };
      case 'danger':
        return { bg: colors.errorSoft, text: colors.error, dot: colors.error };
      case 'info':
        return { bg: colors.infoSoft, text: colors.info, dot: colors.info };
      case 'premium':
        return { bg: colors.premiumSoft, text: colors.premium, dot: colors.premium };
      case 'neutral':
        return { bg: isDark ? '#2C2C2E' : '#E5E5EA', text: colors.textSecondary, dot: colors.textSecondary };
      case 'primary':
      default:
        return {
          bg: colors.primarySoft,
          text: colors.primary,
          dot: colors.primary,
        };
    }
  };

  const currentVariant = getVariantStyle();

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: currentVariant.bg,
          borderColor: isDark ? 'rgba(255, 255, 255, 0.12)' : 'transparent',
          borderWidth: isDark ? 1 : 0,
        },
        style,
      ]}
    >
      <View style={[styles.dot, { backgroundColor: currentVariant.dot }]} />
      <Text style={[styles.badgeText, { color: currentVariant.text }]}>
        {icon ? `${icon} ` : ''}
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing[2] + 4,
    paddingVertical: 3.5,
    borderRadius: radii.pill,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
