import React from 'react';
import {
  TouchableOpacity,
  Text,
  View,
  ActivityIndicator,
  StyleSheet,
  ViewStyle,
  TextStyle,
  Animated,
  Platform,
} from 'react-native';
import { useTheme } from '../features/theme/ThemeContext';
import { radii, spacing, controls } from '@shared/theme/spacing';
import { motionTokens } from '@shared/motion/tokens';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'destructive' | 'outline' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  textStyle,
  icon,
}) => {
  const { colors, isDark } = useTheme();
  const scaleAnim = React.useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.96, // Apple standard press-scale
      useNativeDriver: Platform.OS !== 'web',
      ...motionTokens.spring.appleTouch,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: Platform.OS !== 'web',
      ...motionTokens.spring.appleTouch,
    }).start();
  };

  const getContainerStyle = (): ViewStyle => {
    switch (variant) {
      case 'secondary':
        return {
          backgroundColor: isDark ? colors.surfaceElevated : '#E5E5EA',
          borderWidth: 0,
        };
      case 'destructive':
        return {
          backgroundColor: colors.errorSoft,
          borderWidth: 1,
          borderColor: isDark ? 'rgba(255, 69, 58, 0.35)' : 'rgba(255, 69, 58, 0.25)',
        };
      case 'outline':
        return {
          backgroundColor: 'transparent',
          borderWidth: 1.5,
          borderColor: colors.primary,
        };
      case 'ghost':
        return {
          backgroundColor: 'transparent',
        };
      case 'primary':
      default:
        return {
          backgroundColor: colors.primary,
          shadowColor: colors.primary,
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: isDark ? 0.40 : 0.24,
          shadowRadius: 10,
          elevation: 3,
        };
    }
  };

  const getTextStyle = (): TextStyle => {
    switch (variant) {
      case 'secondary':
        return {
          color: colors.text,
        };
      case 'destructive':
        return {
          color: colors.error,
        };
      case 'outline':
        return {
          color: colors.primary,
        };
      case 'ghost':
        return {
          color: colors.textSecondary,
        };
      case 'primary':
      default:
        return {
          color: colors.onPrimary,
        };
    }
  };

  const getSizeStyle = (): ViewStyle => {
    switch (size) {
      case 'sm':
        return styles.sizeSm;
      case 'lg':
        return styles.sizeLg;
      case 'md':
      default:
        return styles.sizeMd;
    }
  };

  const getTextSizeStyle = (): TextStyle => {
    switch (size) {
      case 'sm':
        return styles.textSm;
      case 'lg':
        return styles.textLg;
      case 'md':
      default:
        return styles.textMd;
    }
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        activeOpacity={0.88}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled || loading}
        accessibilityRole="button"
        accessibilityLabel={title}
        style={[
          styles.baseContainer,
          getContainerStyle(),
          getSizeStyle(),
          (disabled || loading) && {
            opacity: 0.45,
            backgroundColor: colors.surfaceMuted,
            shadowOpacity: 0,
            elevation: 0,
          },
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator
            color={variant === 'primary' ? colors.onPrimary : colors.text}
            size="small"
          />
        ) : (
          <View style={styles.contentRow}>
            {icon ? <View style={styles.iconBox}>{icon}</View> : null}
            <Text
              style={[
                styles.baseText,
                getTextStyle(),
                getTextSizeStyle(),
                disabled && { color: colors.textDisabled },
                textStyle,
              ]}
              numberOfLines={1}
            >
              {title}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  baseContainer: {
    borderRadius: radii.md, // 14px
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[4],
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBox: {
    marginRight: spacing[2],
  },
  sizeSm: {
    height: controls.hSm, // 36px
    minHeight: controls.hSm,
    paddingHorizontal: spacing[3],
    borderRadius: radii.sm,
  },
  sizeMd: {
    height: controls.hMd, // 44px (Apple HIG target)
    minHeight: controls.hMd,
    borderRadius: radii.md,
  },
  sizeLg: {
    height: controls.hLg, // 52px (Apple Primary CTA)
    minHeight: controls.hLg,
    paddingHorizontal: spacing[6],
    borderRadius: radii.lg,
  },
  baseText: {
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  textSm: {
    fontSize: 13,
  },
  textMd: {
    fontSize: 15,
  },
  textLg: {
    fontSize: 17,
  },
});
