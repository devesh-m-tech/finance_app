import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Pressable,
  TouchableOpacity,
  Image,
  Platform,
  Easing,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CountUp } from './CountUp';
import { useLanguage } from '../features/i18n/LanguageContext';

export interface RealisticFinanceCardProps {
  /** Top-left series/tier tag, e.g. "FIELD AGENT PASS" or "EXECUTIVE VAULT" */
  cardTierLabel: string;
  /** Top-right live pill text, e.g. "ROUTE LIVE", "BRANCH OPS", "LIVE LEDGER" */
  liveStatusLabel: string;
  /** Accent tint for the live indicator dot & highlights */
  accentColor?: string;
  /** Main metric title above currency, e.g. "COLLECTED TODAY" */
  metricLabel: string;
  /** Main numerical value in paise (animated via CountUp) */
  amountPaise: number;
  /** Card holder display name embossed on bottom-left */
  holderName: string;
  /** Masked card/branch serial, e.g. "4921  ••••  ••••  2026" */
  cardSerial?: string;
  /** Secondary branch/account badge on bottom-right */
  footerRightLabel?: string;
  footerRightValue?: string;
  /** Optional progress bar (e.g. Daily Target %) */
  progressPercent?: number;
  progressLeftText?: string;
  progressRightText?: string;
  /** Card theme variant */
  themeVariant?: 'obsidian-gold' | 'sapphire-metal' | 'emerald-obsidian';
  /** Optional press handler */
  onPress?: () => void;
  style?: ViewStyle;
}

/**
 * Animated metallic banking/treasury card with shimmer sweep,
 * embossed EMV gold chip, contactless NFC waves, balance privacy toggle,
 * pulsing live status halo, and spring touch physics.
 */
export const RealisticFinanceCard: React.FC<RealisticFinanceCardProps> = ({
  cardTierLabel,
  liveStatusLabel,
  accentColor = '#D4AF37',
  metricLabel,
  amountPaise,
  holderName,
  cardSerial = '4921  8820  ••••  2026',
  footerRightLabel,
  footerRightValue,
  progressPercent,
  progressLeftText,
  progressRightText,
  themeVariant = 'obsidian-gold',
  onPress,
  style,
}) => {
  const { language } = useLanguage();
  const [balanceHidden, setBalanceHidden] = useState(false);

  // Animations
  const entranceAnim = useRef(new Animated.Value(0)).current;
  const shimmerAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const pressScale = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const floatOrbAnim = useRef(new Animated.Value(0)).current;

  const useNative = Platform.OS !== 'web';

  // Entrance + looping ambient shimmer, pulse, and glow orb
  useEffect(() => {
    Animated.spring(entranceAnim, {
      toValue: 1,
      friction: 8,
      tension: 65,
      useNativeDriver: useNative,
    }).start();

    const shimmerLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(1400),
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1550,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: useNative,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 0,
          useNativeDriver: useNative,
        }),
        Animated.delay(2200),
      ])
    );

    const pulseLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.out(Easing.ease),
          useNativeDriver: useNative,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 1200,
          easing: Easing.in(Easing.ease),
          useNativeDriver: useNative,
        }),
      ])
    );

    const orbLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatOrbAnim, {
          toValue: 1,
          duration: 3400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: useNative,
        }),
        Animated.timing(floatOrbAnim, {
          toValue: 0,
          duration: 3400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: useNative,
        }),
      ])
    );

    shimmerLoop.start();
    pulseLoop.start();
    orbLoop.start();

    return () => {
      shimmerLoop.stop();
      pulseLoop.stop();
      orbLoop.stop();
    };
  }, [entranceAnim, shimmerAnim, pulseAnim, floatOrbAnim, useNative]);

  // Smoothly animate progress bar whenever percentage updates
  useEffect(() => {
    if (typeof progressPercent === 'number') {
      const clamped = Math.max(0, Math.min(progressPercent, 100));
      Animated.timing(progressAnim, {
        toValue: clamped,
        duration: 900,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    }
  }, [progressPercent, progressAnim]);

  const palette =
    themeVariant === 'sapphire-metal'
      ? {
          bg: '#0E1729',
          surfaceBand: 'rgba(255, 255, 255, 0.04)',
          orbPrimary: 'rgba(148, 163, 184, 0.10)',
          orbSecondary: 'rgba(255, 255, 255, 0.05)',
          border: 'rgba(255, 255, 255, 0.14)',
          accent: accentColor || '#38BDF8',
          liveDot: '#38BDF8',
          liveBg: 'rgba(56, 189, 248, 0.18)',
        }
      : themeVariant === 'emerald-obsidian'
      ? {
          bg: '#101815',
          surfaceBand: 'rgba(255, 255, 255, 0.04)',
          orbPrimary: 'rgba(16, 185, 129, 0.12)',
          orbSecondary: 'rgba(255, 255, 255, 0.04)',
          border: 'rgba(255, 255, 255, 0.14)',
          accent: accentColor || '#4ADE80',
          liveDot: '#4ADE80',
          liveBg: 'rgba(21, 128, 61, 0.28)',
        }
      : {
          bg: '#121318',
          surfaceBand: 'rgba(255, 255, 255, 0.035)',
          orbPrimary: 'rgba(255, 255, 255, 0.06)',
          orbSecondary: 'rgba(255, 255, 255, 0.03)',
          border: 'rgba(255, 255, 255, 0.14)',
          accent: accentColor || '#D4AF37',
          liveDot: '#4ADE80',
          liveBg: 'rgba(21, 128, 61, 0.26)',
        };

  const handlePressIn = () => {
    Animated.spring(pressScale, {
      toValue: 0.975,
      friction: 7,
      tension: 180,
      useNativeDriver: useNative,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      friction: 5,
      tension: 120,
      useNativeDriver: useNative,
    }).start();
  };

  const shimmerTranslateX = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-220, 440],
  });

  const pulseHaloScale = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2.1],
  });

  const pulseHaloOpacity = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.7, 0],
  });

  const orbTranslateX = floatOrbAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 18],
  });

  const orbTranslateY = floatOrbAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -10],
  });

  const entranceTranslateY = entranceAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [16, 0],
  });

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View
      style={[
        {
          opacity: entranceAnim,
          transform: [{ translateY: entranceTranslateY }, { scale: pressScale }],
        },
        style,
      ]}
    >
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.cardShell,
          {
            backgroundColor: palette.bg,
            borderColor: palette.border,
          },
        ]}
      >
        {/* Top metallic specular rim */}
        <View style={styles.topRimHighlight} />

        {/* Ambient floating luxury metallic light orbs */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.ambientOrbPrimary,
            {
              backgroundColor: palette.orbPrimary,
              transform: [{ translateX: orbTranslateX }, { translateY: orbTranslateY }],
            },
          ]}
        />
        <View
          pointerEvents="none"
          style={[styles.ambientOrbSecondary, { backgroundColor: palette.orbSecondary }]}
        />

        {/* Diagonal brushed-metal sheen stripe */}
        <View
          pointerEvents="none"
          style={[styles.brushedBand, { backgroundColor: palette.surfaceBand }]}
        />

        {/* Subtle card corner ring watermark */}
        <View pointerEvents="none" style={styles.watermarkRingOuter}>
          <View style={styles.watermarkRingInner} />
        </View>

        {/* Continuous holographic shimmer light sweep */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.shimmerBeamWrap,
            {
              transform: [{ translateX: shimmerTranslateX }, { rotate: '22deg' }],
            },
          ]}
        >
          <View style={styles.shimmerBeamSoft} />
          <View style={styles.shimmerBeamCore} />
          <View style={styles.shimmerBeamSoft} />
        </Animated.View>

        {/* ROW 1: Brand Emblem + Tier Name + Live Status Pulse */}
        <View style={styles.topHeaderRow}>
          <View style={styles.brandBadgeGroup}>
            <Image
              source={require('../assets/images/app-logo.png')}
              style={styles.miniLogo}
              resizeMode="contain"
            />
            <View>
              <Text style={styles.issuerText}>
                {language === 'ta' ? 'ஸ்ரீ அமுத' : 'SHRI AMUDHA'}
              </Text>
              <Text style={[styles.tierText, { color: palette.accent }]}>
                {cardTierLabel}
              </Text>
            </View>
          </View>

          <View style={[styles.liveBadge, { backgroundColor: palette.liveBg }]}>
            <View style={styles.liveDotContainer}>
              <Animated.View
                style={[
                  styles.livePulseHalo,
                  {
                    backgroundColor: palette.liveDot,
                    transform: [{ scale: pulseHaloScale }],
                    opacity: pulseHaloOpacity,
                  },
                ]}
              />
              <View style={[styles.liveDotCore, { backgroundColor: palette.liveDot }]} />
            </View>
            <Text style={[styles.liveBadgeText, { color: palette.liveDot }]}>
              {liveStatusLabel}
            </Text>
          </View>
        </View>

        {/* ROW 2: Realistic Gold EMV Chip + Contactless NFC + Card Number */}
        <View style={styles.chipAndNfcRow}>
          {/* Metallic Gold EMV Chip with etched contacts */}
          <View style={styles.emvChip}>
            <View style={styles.emvHorizontalTop} />
            <View style={styles.emvHorizontalBottom} />
            <View style={styles.emvVerticalLeft} />
            <View style={styles.emvVerticalRight} />
            <View style={styles.emvCenterCore} />
          </View>

          {/* Contactless NFC Icon */}
          <Ionicons
            name="wifi"
            size={18}
            color="rgba(255, 255, 255, 0.65)"
            style={styles.nfcIcon}
          />

          <Text style={styles.serialNumber}>{cardSerial}</Text>
        </View>

        {/* ROW 3: Primary Balance / Portfolio Readout with Privacy Eye Toggle */}
        <View style={styles.metricSection}>
          <View style={styles.metricLabelRow}>
            <Text style={styles.metricLabel}>{metricLabel}</Text>
            <TouchableOpacity
              onPress={() => setBalanceHidden((prev) => !prev)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.eyeButton}
              accessibilityRole="button"
              accessibilityLabel={balanceHidden ? 'Show amount' : 'Hide amount'}
            >
              <Ionicons
                name={balanceHidden ? 'eye-off-outline' : 'eye-outline'}
                size={15}
                color="rgba(255, 255, 255, 0.72)"
              />
            </TouchableOpacity>
          </View>

          {balanceHidden ? (
            <Text style={styles.maskedAmount}>₹ ••,••,•••</Text>
          ) : (
            <CountUp endPaise={amountPaise} style={styles.heroAmount} />
          )}
        </View>

        {/* Optional Animated Progress Bar */}
        {typeof progressPercent === 'number' && (
          <View style={styles.progressSection}>
            <View style={styles.progressTrack}>
              <Animated.View
                style={[
                  styles.progressFill,
                  {
                    width: progressWidth,
                    backgroundColor: palette.accent,
                  },
                ]}
              >
                <View style={styles.progressGlint} />
              </Animated.View>
            </View>
            <View style={styles.progressLabelsRow}>
              <Text style={styles.progressLeftLabel}>{progressLeftText}</Text>
              <Text style={[styles.progressRightLabel, { color: palette.accent }]}>
                {progressRightText}
              </Text>
            </View>
          </View>
        )}

        {/* ROW 4: Embossed Cardholder Footer */}
        <View style={styles.cardFooterRow}>
          <View style={{ flex: 1, paddingRight: 8 }}>
            <Text style={styles.footerMicroLabel}>
              {language === 'ta' ? 'அங்கீகரிக்கப்பட்டவர்' : 'AUTHORIZED HOLDER'}
            </Text>
            <Text style={styles.footerHolderName} numberOfLines={1}>
              {holderName.toUpperCase()}
            </Text>
          </View>

          {footerRightLabel && (
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.footerMicroLabel}>{footerRightLabel}</Text>
              <Text style={[styles.footerRightVal, { color: '#FFFFFF' }]}>
                {footerRightValue}
              </Text>
            </View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  cardShell: {
    borderRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 18,
    borderWidth: 1,
    position: 'relative',
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.34,
    shadowRadius: 22,
    elevation: 10,
    marginVertical: 6,
  },
  topRimHighlight: {
    position: 'absolute',
    top: 0,
    left: 14,
    right: 14,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  ambientOrbPrimary: {
    position: 'absolute',
    top: -70,
    right: -45,
    width: 210,
    height: 210,
    borderRadius: 105,
  },
  ambientOrbSecondary: {
    position: 'absolute',
    bottom: -85,
    left: -50,
    width: 190,
    height: 190,
    borderRadius: 95,
  },
  brushedBand: {
    position: 'absolute',
    top: -40,
    left: -60,
    width: '150%',
    height: 95,
    transform: [{ rotate: '-10deg' }],
  },
  watermarkRingOuter: {
    position: 'absolute',
    right: -28,
    bottom: -36,
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  watermarkRingInner: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
  },
  shimmerBeamWrap: {
    position: 'absolute',
    top: -60,
    bottom: -60,
    width: 90,
    flexDirection: 'row',
    alignItems: 'stretch',
    opacity: 0.6,
  },
  shimmerBeamSoft: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.025)',
  },
  shimmerBeamCore: {
    width: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },

  topHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  brandBadgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  miniLogo: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.45)',
  },
  issuerText: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.68)',
    letterSpacing: 1.4,
  },
  tierText: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    marginTop: 1,
  },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.10)',
  },
  liveDotContainer: {
    width: 10,
    height: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  livePulseHalo: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  liveDotCore: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },

  chipAndNfcRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  emvChip: {
    width: 38,
    height: 27,
    borderRadius: 6,
    backgroundColor: '#D4AF37',
    borderWidth: 1,
    borderColor: '#F6E299',
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
  },
  emvHorizontalTop: {
    position: 'absolute',
    top: 8,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(65, 45, 5, 0.45)',
  },
  emvHorizontalBottom: {
    position: 'absolute',
    bottom: 8,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(65, 45, 5, 0.45)',
  },
  emvVerticalLeft: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 11,
    width: 1,
    backgroundColor: 'rgba(65, 45, 5, 0.45)',
  },
  emvVerticalRight: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 11,
    width: 1,
    backgroundColor: 'rgba(65, 45, 5, 0.45)',
  },
  emvCenterCore: {
    width: 14,
    height: 11,
    borderRadius: 2,
    borderWidth: 1,
    borderColor: 'rgba(65, 45, 5, 0.45)',
    backgroundColor: 'rgba(255, 240, 185, 0.35)',
  },
  nfcIcon: {
    marginLeft: 10,
    transform: [{ rotate: '90deg' }],
  },
  serialNumber: {
    marginLeft: 'auto',
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.65)',
    letterSpacing: 1.6,
    fontVariant: ['tabular-nums'],
  },

  metricSection: {
    marginBottom: 8,
  },
  metricLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metricLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1.1,
    color: 'rgba(255, 255, 255, 0.62)',
    textTransform: 'uppercase',
  },
  eyeButton: {
    width: 28,
    height: 24,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAmount: {
    fontSize: 34,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.9,
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  maskedAmount: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 2,
    marginTop: 4,
  },

  progressSection: {
    marginTop: 6,
    marginBottom: 4,
  },
  progressTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    position: 'relative',
    overflow: 'hidden',
  },
  progressGlint: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
  progressLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  progressLeftLabel: {
    fontSize: 11.5,
    color: 'rgba(255, 255, 255, 0.65)',
    fontWeight: '500',
  },
  progressRightLabel: {
    fontSize: 12,
    fontWeight: '700',
  },

  cardFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.14)',
  },
  footerMicroLabel: {
    fontSize: 8.5,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.45)',
    letterSpacing: 1.0,
    marginBottom: 2,
  },
  footerHolderName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.92)',
    letterSpacing: 1.1,
  },
  footerRightVal: {
    fontSize: 12.5,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
