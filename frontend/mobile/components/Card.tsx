import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../features/theme/ThemeContext';
import { radii, spacing } from '@shared/theme/spacing';

export interface CardProps {
  children: React.ReactNode;
  variant?: 'default' | 'gold' | 'silver' | 'hero' | 'graphite' | 'glass' | 'inset';
  style?: ViewStyle | ViewStyle[];
}

export const Card: React.FC<CardProps> = ({
  children,
  variant = 'default',
  style,
}) => {
  const { colors, isDark } = useTheme();

  const getVariantStyle = (): ViewStyle => {
    switch (variant) {
      case 'hero':
      case 'graphite':
        // Physical Graphite Metal Card
        return {
          backgroundColor: '#1B1C20',
          borderColor: 'rgba(255, 255, 255, 0.12)',
          borderWidth: StyleSheet.hairlineWidth,
        };
      case 'gold':
        return {
          backgroundColor: isDark ? '#1F1B12' : '#FFFFFF',
          borderColor: isDark ? 'rgba(212, 175, 55, 0.40)' : 'rgba(212, 175, 55, 0.35)',
          borderWidth: 1,
        };
      case 'silver':
      case 'inset':
        return {
          backgroundColor: colors.surface,
          borderColor: colors.separator,
          borderWidth: StyleSheet.hairlineWidth,
        };
      case 'glass':
        return {
          backgroundColor: isDark ? 'rgba(28, 28, 30, 0.66)' : 'rgba(255, 255, 255, 0.72)',
          borderColor: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.70)',
          borderWidth: StyleSheet.hairlineWidth,
        };
      case 'default':
      default:
        return {
          backgroundColor: colors.surface,
          borderColor: colors.separator,
          borderWidth: StyleSheet.hairlineWidth,
        };
    }
  };

  const isHero = variant === 'hero' || variant === 'graphite';

  return (
    <View
      style={[
        styles.baseCard,
        getVariantStyle(),
        {
          shadowColor: '#000000',
          shadowOpacity: isHero ? (isDark ? 0.45 : 0.16) : (isDark ? 0.25 : 0.04),
          shadowOffset: isHero ? { width: 0, height: 8 } : { width: 0, height: 2 },
          shadowRadius: isHero ? 24 : 8,
          elevation: isHero ? 6 : 2,
        },
        style,
      ]}
    >
      {/* Fine inner highlight on physical metal hero card */}
      {isHero && <View style={styles.heroHighlight} />}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  baseCard: {
    borderRadius: radii['2xl'], // 24px Apple Squircle
    padding: spacing[5],         // 20px padding
    marginVertical: spacing[2],
    position: 'relative',
    overflow: 'hidden',
  },
  heroHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
});
