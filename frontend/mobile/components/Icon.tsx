import React from 'react';
import { Text, TextStyle, ViewStyle } from 'react-native';
import { colors } from '@shared/theme/colors';

interface IconProps {
  name: string;
  size?: number;
  color?: string;
  style?: TextStyle | ViewStyle;
  accessibilityLabel?: string;
}

const ICON_MAP: Record<string, string> = {
  'arrow-back': '←',
  'checkmark-circle': '✓',
  'alert-circle': '⚠️',
  'camera': '📷',
  'camera-outline': '📷',
  'finger-print': '🔒',
  'finger-print-outline': '🔒',
  'calendar': '📅',
  'calendar-outline': '📅',
  'today-outline': '🗓️',
  'bicycle-outline': '🛵',
  'diamond-outline': '💎',
  'business-outline': '🏢',
  'car': '🚗',
  'cube': '📦',
  'sparkles': '✨',
  'business': '🏢',
  'search': '🔍',
  'close': '✕',
  'add': '+',
  'person': '👤',
  'wallet': '💳',
  'document-text': '📄',
};

export const Ionicons: React.FC<IconProps> = ({
  name,
  size = 20,
  color = colors.charcoal,
  style,
  accessibilityLabel,
}) => {
  const glyph = ICON_MAP[name] || '•';
  return (
    <Text
      accessibilityLabel={accessibilityLabel || name}
      style={[
        {
          fontSize: size * 0.9,
          color,
          textAlign: 'center',
          lineHeight: size,
          fontWeight: '600',
        },
        style as TextStyle,
      ]}
    >
      {glyph}
    </Text>
  );
};

export default Ionicons;
