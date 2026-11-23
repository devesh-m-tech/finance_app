import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  StyleSheet,
  TextInputProps,
  ViewStyle,
} from 'react-native';
import { useTheme } from '../features/theme/ThemeContext';
import { radii, spacing, controls } from '@shared/theme/spacing';

export interface InputProps extends TextInputProps {
  label: string;
  error?: string | null;
  helperText?: string;
  containerStyle?: ViewStyle;
  rightAccessory?: React.ReactNode;
  leftAccessory?: React.ReactNode;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  helperText,
  containerStyle,
  rightAccessory,
  leftAccessory,
  ...props
}) => {
  const { colors, isDark } = useTheme();
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      ) : null}
      <View
        style={[
          styles.inputWrapper,
          {
            backgroundColor: isDark ? colors.surfaceElevated : colors.surface,
            borderColor: error ? colors.error : isFocused ? colors.primary : colors.border,
            borderWidth: isFocused ? 1.5 : 1,
          },
        ]}
      >
        {leftAccessory && <View style={styles.leftAccessoryBox}>{leftAccessory}</View>}
        <TextInput
          style={[
            styles.input,
            {
              color: colors.text,
              flex: 1,
            },
          ]}
          placeholderTextColor={colors.textTertiary}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          {...props}
        />
        {rightAccessory && <View style={styles.accessoryBox}>{rightAccessory}</View>}
      </View>
      {error ? (
        <Text style={[styles.errorText, { color: colors.error }]}>{error}</Text>
      ) : helperText ? (
        <Text style={[styles.helperText, { color: colors.textSecondary }]}>{helperText}</Text>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: spacing[2],
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: spacing[1] + 2,
    letterSpacing: 0,
  },
  inputWrapper: {
    height: 48,
    borderRadius: radii.md,
    paddingHorizontal: spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
  },
  input: {
    height: '100%',
    fontSize: 15,
    letterSpacing: -0.2,
    paddingVertical: 0,
  },
  accessoryBox: {
    marginLeft: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  leftAccessoryBox: {
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 12,
    marginTop: spacing[1],
    fontWeight: '500',
    letterSpacing: 0,
  },
  helperText: {
    fontSize: 12,
    marginTop: spacing[1],
    letterSpacing: 0,
  },
});
