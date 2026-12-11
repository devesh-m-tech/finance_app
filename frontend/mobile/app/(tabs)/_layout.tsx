import React, { useRef, useEffect } from 'react';
import { Tabs } from 'expo-router';
import { Text, View, StyleSheet, Platform, Animated, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../features/theme/ThemeContext';
import { useLanguage } from '../../features/i18n/LanguageContext';

// Vector icons with web SVG fallback
function HomeIcon({ focused, color }: { focused: boolean; color: string }) {
  if (Platform.OS === 'web') {
    return (
      <svg
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill={focused ? 'currentColor' : 'none'}
        stroke={color}
        strokeWidth={focused ? '2.4' : '2'}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 9.5L12 3l9 6.5V20a1.5 1.5 0 0 1-1.5 1.5H4.5A1.5 1.5 0 0 1 3 20V9.5z" />
        <polyline points="9 21 9 12 15 12 15 21" />
      </svg>
    );
  }
  return <Ionicons name={focused ? 'home' : 'home-outline'} size={20} color={color} />;
}

function ClientsIcon({ focused, color }: { focused: boolean; color: string }) {
  if (Platform.OS === 'web') {
    return (
      <svg
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={focused ? '2.4' : '2'}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }
  return <Ionicons name={focused ? 'people' : 'people-outline'} size={20} color={color} />;
}

function CollectIcon({ focused, color }: { focused: boolean; color: string }) {
  if (Platform.OS === 'web') {
    return (
      <svg
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={focused ? '2.4' : '2'}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="2" y="6" width="20" height="12" rx="2.5" />
        <circle cx="12" cy="12" r="2.5" fill={focused ? color : 'none'} />
        <path d="M6 12h.01M18 12h.01" />
      </svg>
    );
  }
  return <Ionicons name={focused ? 'wallet' : 'wallet-outline'} size={20} color={color} />;
}

function ReceiptsIcon({ focused, color }: { focused: boolean; color: string }) {
  if (Platform.OS === 'web') {
    return (
      <svg
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={focused ? '2.4' : '2'}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z" />
        <line x1="8" y1="7" x2="16" y2="7" />
        <line x1="8" y1="11" x2="16" y2="11" />
        <line x1="8" y1="15" x2="13" y2="15" />
      </svg>
    );
  }
  return <Ionicons name={focused ? 'receipt' : 'receipt-outline'} size={20} color={color} />;
}

function ProfileIcon({ focused, color }: { focused: boolean; color: string }) {
  if (Platform.OS === 'web') {
    return (
      <svg
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={focused ? '2.4' : '2'}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    );
  }
  return <Ionicons name={focused ? 'person' : 'person-outline'} size={20} color={color} />;
}

function ReportsIcon({ focused, color }: { focused: boolean; color: string }) {
  if (Platform.OS === 'web') {
    return (
      <svg
        width="21"
        height="21"
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={focused ? '2.4' : '2'}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    );
  }
  return <Ionicons name={focused ? 'pie-chart' : 'pie-chart-outline'} size={20} color={color} />;
}

// Tactile Press Feedback Button
function AnimatedTabButton(props: any) {
  const pressAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(pressAnim, {
      toValue: 0.9,
      friction: 8,
      tension: 160,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressAnim, {
      toValue: 1,
      friction: 5,
      tension: 120,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  };

  return (
    <Pressable
      {...props}
      onPressIn={(e) => {
        handlePressIn();
        props.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        handlePressOut();
        props.onPressOut?.(e);
      }}
      style={[props.style, styles.tabBarItemPressable]}
    >
      <Animated.View
        style={{
          transform: [{ scale: pressAnim }],
          width: '100%',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {props.children}
      </Animated.View>
    </Pressable>
  );
}

interface CustomTabItemProps {
  focused: boolean;
  title: string;
  renderIcon: (props: { focused: boolean; color: string }) => React.ReactNode;
}

function CustomTabItem({ focused, title, renderIcon }: CustomTabItemProps) {
  const { colors, isDark } = useTheme();
  const anim = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: focused ? 1 : 0,
      tension: 90,
      friction: 7,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [focused]);

  const activeColor = colors.primary;
  const inactiveColor = colors.textSecondary;

  const iconScale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1.08],
  });

  const iconTranslateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, -1],
  });

  const pillOpacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const pillScale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.75, 1],
  });

  const indicatorScaleX = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.001, 1],
  });

  const indicatorOpacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <View style={styles.tabItemContainer}>
      <Animated.View
        style={[
          styles.iconContainer,
          {
            transform: [
              { scale: iconScale },
              { translateY: iconTranslateY },
            ],
          },
        ]}
      >
        {/* Animated Glow Pill Background */}
        <Animated.View
          style={[
            styles.animatedPill,
            {
              opacity: pillOpacity,
              transform: [{ scale: pillScale }],
              backgroundColor: colors.primarySoft,
              borderColor: colors.primaryBorder,
            },
          ]}
        />
        {renderIcon({
          focused,
          color: focused ? activeColor : inactiveColor,
        })}
      </Animated.View>

      <Text
        allowFontScaling={false}
        style={[
          styles.tabLabel,
          {
            color: focused ? colors.primary : inactiveColor,
            fontWeight: focused ? '700' : '500',
          },
        ]}
        numberOfLines={1}
        ellipsizeMode="clip"
      >
        {title}
      </Text>

      {/* Sleek Active Indicator Capsule */}
      <View style={styles.indicatorTrack}>
        <Animated.View
          style={[
            styles.activeIndicator,
            {
              opacity: indicatorOpacity,
              transform: [{ scaleX: indicatorScaleX }],
              backgroundColor: colors.primary,
            },
          ]}
        />
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();

  const tabHeight = Platform.OS === 'web' ? 70 : Math.max(68, 54 + (insets.bottom || 10));
  const bottomPadding = Platform.OS === 'web' ? 10 : Math.max(8, (insets.bottom || 8));

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: [
          styles.tabBar,
          {
            backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF',
            borderTopColor: colors.separator,
            shadowColor: '#000000',
            height: tabHeight,
            paddingBottom: bottomPadding,
          },
        ],
        tabBarShowLabel: false,
        tabBarItemStyle: styles.tabBarItem,
        tabBarButton: (props) => <AnimatedTabButton {...props} />,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('nav.home'),
          tabBarIcon: ({ focused }) => (
            <CustomTabItem
              focused={focused}
              title={t('nav.home')}
              renderIcon={(props) => <HomeIcon {...props} />}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="customers"
        options={{
          title: t('nav.customers'),
          tabBarIcon: ({ focused }) => (
            <CustomTabItem
              focused={focused}
              title={t('nav.customers')}
              renderIcon={(props) => <ClientsIcon {...props} />}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="collect"
        options={{
          title: t('nav.collections'),
          tabBarIcon: ({ focused }) => (
            <CustomTabItem
              focused={focused}
              title={t('nav.collections')}
              renderIcon={(props) => <CollectIcon {...props} />}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="receipts"
        options={{
          title: t('nav.receipts'),
          tabBarIcon: ({ focused }) => (
            <CustomTabItem
              focused={focused}
              title={t('nav.receipts')}
              renderIcon={(props) => <ReceiptsIcon {...props} />}
            />
          ),
        }}
      />

      {/* Reports & Profit/Loss Statement Tab */}
      <Tabs.Screen
        name="two"
        options={{
          title: t('nav.reports'),
          tabBarIcon: ({ focused }) => (
            <CustomTabItem
              focused={focused}
              title={t('nav.reports')}
              renderIcon={(props) => <ReportsIcon {...props} />}
            />
          ),
        }}
      />

    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 6,
    elevation: 20,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    ...(Platform.OS === 'web'
      ? ({
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
      } as any)
      : {}),
  },
  tabBarItem: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  tabBarItemPressable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabItemContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 2,
  },
  iconContainer: {
    width: 48,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
    position: 'relative',
  },
  animatedPill: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 14,
    borderWidth: 1,
  },
  tabLabel: {
    fontSize: 9.5,
    textAlign: 'center',
    letterSpacing: -0.3,
    lineHeight: 12,
    includeFontPadding: false,
    paddingHorizontal: 0,
  },
  indicatorTrack: {
    height: 3,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 3,
  },
  activeIndicator: {
    width: 16,
    height: 2.5,
    borderRadius: 1.5,
  },
});
