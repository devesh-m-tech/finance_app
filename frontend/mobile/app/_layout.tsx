import React, { useState, useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../features/auth/AuthContext';
import { ThemeProvider, useTheme } from '../features/theme/ThemeContext';
import { LanguageProvider } from '../features/i18n/LanguageContext';
import { Platform, View, StyleSheet, useWindowDimensions } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AnimatedSplashScreen } from '../components/AnimatedSplashScreen';

function ThemedAppShell() {
  const { width } = useWindowDimensions();
  const isDesktopWeb = Platform.OS === 'web' && width > 600;
  const { colors, isDark } = useTheme();
  const { user, isInitialized } = useAuth();
  const [isSplashFinished, setIsSplashFinished] = useState(false);
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    if (!isInitialized) return;
    const inAuthGroup = segments.some((s) => s === '(auth)' || s === 'login');
    if (!user && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (user && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [user, isInitialized, segments]);

  return (
    <View
      style={[
        Platform.OS === 'web' ? styles.webWrapper : styles.nativeWrapper,
        { backgroundColor: colors.bg },
      ]}
    >
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View
        style={[
          isDesktopWeb ? styles.desktopFrame : styles.nativeWrapper,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="new-customer"
            options={{
              headerShown: false,
              presentation: 'card',
            }}
          />
          <Stack.Screen
            name="handover"
            options={{
              headerShown: false,
              presentation: 'card',
            }}
          />
          <Stack.Screen
            name="expenses"
            options={{
              headerShown: false,
              presentation: 'card',
            }}
          />
          <Stack.Screen
            name="loans"
            options={{
              headerShown: false,
              presentation: 'card',
            }}
          />
          <Stack.Screen
            name="design-system"
            options={{
              headerShown: false,
              presentation: 'modal',
            }}
          />
          <Stack.Screen
            name="no-access"
            options={{
              headerShown: false,
              presentation: 'modal',
            }}
          />
          <Stack.Screen
            name="privacy-policy"
            options={{
              headerShown: false,
              presentation: 'card',
            }}
          />
          <Stack.Screen
            name="staff"
            options={{
              headerShown: false,
              presentation: 'card',
            }}
          />
          <Stack.Screen
            name="profile"
            options={{
              headerShown: false,
              presentation: 'card',
            }}
          />
        </Stack>

        {!isSplashFinished && (
          <AnimatedSplashScreen onFinish={() => setIsSplashFinished(true)} />
        )}
      </View>
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <ThemedAppShell />
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  nativeWrapper: {
    flex: 1,
    width: '100%',
  },
  webWrapper: {
    flex: 1,
    width: '100%',
    height: '100%',
    minHeight: '100vh' as any,
    alignItems: 'center',
    justifyContent: 'center',
  },
  desktopFrame: {
    width: '100%',
    maxWidth: 440,
    height: '100%',
    maxHeight: 920,
    overflow: 'hidden',
    borderRadius: 20,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
  },
});
