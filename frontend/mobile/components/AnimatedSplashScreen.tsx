import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  Dimensions,
  Platform,
  TouchableOpacity,
  Image,
} from 'react-native';

const { width, height } = Dimensions.get('window');

interface Props {
  onFinish?: () => void;
  minDurationMs?: number;
}

export const AnimatedSplashScreen: React.FC<Props> = ({
  onFinish,
  minDurationMs = 2600,
}) => {
  const [isVisible, setIsVisible] = useState(true);

  // STEP 1 - Background & Ambient Glow Values
  const bgOpacity = useRef(new Animated.Value(0)).current;
  const glowPulse = useRef(new Animated.Value(0.8)).current;

  // STEP 2 - Central Logo Animation Values
  const logoScale = useRef(new Animated.Value(0.4)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const ringRotate = useRef(new Animated.Value(0)).current;
  const ringScale = useRef(new Animated.Value(0.7)).current;
  const ringOpacity = useRef(new Animated.Value(0)).current;

  // STEP 3 - Gold Coin Animation Values (Floating & Rotation)
  const coin1Float = useRef(new Animated.Value(0)).current;
  const coin2Float = useRef(new Animated.Value(0)).current;
  const coin3Float = useRef(new Animated.Value(0)).current;
  const coinRotate = useRef(new Animated.Value(0)).current;
  const coinsOpacity = useRef(new Animated.Value(0)).current;

  // STEP 4 - Brand Name Reveal
  const brandTranslateY = useRef(new Animated.Value(24)).current;
  const brandOpacity = useRef(new Animated.Value(0)).current;
  const brandLetterSpacing = useRef(new Animated.Value(0)).current;

  // STEP 5 - Tagline Reveal
  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const taglineTranslateY = useRef(new Animated.Value(12)).current;

  // STEP 6 - Loading Progress Animation
  const progressWidth = useRef(new Animated.Value(0)).current;
  const progressOpacity = useRef(new Animated.Value(0)).current;

  // STEP 7 - Login Transition Fadeout
  const screenFadeOut = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Continuous ambient glow breathing
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowPulse, {
          toValue: 1.15,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(glowPulse, {
          toValue: 0.85,
          duration: 1600,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Continuous ring slow rotation
    Animated.loop(
      Animated.timing(ringRotate, {
        toValue: 1,
        duration: 14000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    // Continuous gold coins rotation & floating motion
    Animated.loop(
      Animated.timing(coinRotate, {
        toValue: 1,
        duration: 4000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(coin1Float, {
          toValue: -8,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(coin1Float, {
          toValue: 6,
          duration: 1200,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(coin2Float, {
          toValue: 7,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(coin2Float, {
          toValue: -7,
          duration: 1400,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(coin3Float, {
          toValue: -6,
          duration: 1000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(coin3Float, {
          toValue: 5,
          duration: 1000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();

    // CHOREOGRAPHED 7-STEP ENTRANCE SEQUENCE
    Animated.sequence([
      // STEP 1: Background & Ambient Glow
      Animated.timing(bgOpacity, {
        toValue: 1,
        duration: 350,
        useNativeDriver: true,
      }),

      // STEP 2: Central Logo Reveal & Scaling
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 6,
          tension: 45,
          useNativeDriver: true,
        }),
        Animated.timing(ringOpacity, {
          toValue: 0.9,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.spring(ringScale, {
          toValue: 1,
          friction: 7,
          tension: 40,
          useNativeDriver: true,
        }),
      ]),

      // STEP 3: Gold Coins Reveal
      Animated.timing(coinsOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),

      // STEP 4: Brand Name Reveal
      Animated.parallel([
        Animated.timing(brandOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.spring(brandTranslateY, {
          toValue: 0,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(brandLetterSpacing, {
          toValue: 1,
          duration: 600,
          useNativeDriver: false,
        }),
      ]),

      // STEP 5: Tagline Reveal
      Animated.parallel([
        Animated.timing(taglineOpacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.spring(taglineTranslateY, {
          toValue: 0,
          friction: 8,
          useNativeDriver: true,
        }),
      ]),

      // STEP 6: Loading Progress Bar
      Animated.parallel([
        Animated.timing(progressOpacity, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(progressWidth, {
          toValue: 1,
          duration: 750,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: false,
        }),
      ]),
    ]).start();

    // Auto Dismiss (STEP 7: Login Transition)
    const timer = setTimeout(() => {
      dismissSplash();
    }, minDurationMs);

    return () => clearTimeout(timer);
  }, []);

  const dismissSplash = () => {
    Animated.timing(screenFadeOut, {
      toValue: 0,
      duration: 450,
      easing: Easing.in(Easing.ease),
      useNativeDriver: Platform.OS !== 'web',
    }).start(() => {
      setIsVisible(false);
      onFinish?.();
    });

    setTimeout(() => {
      setIsVisible(false);
      onFinish?.();
    }, 550);
  };

  if (!isVisible) return null;

  const spin = ringRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const coinSpin = coinRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <Animated.View
      style={[
        styles.container,
        {
          opacity: screenFadeOut,
        },
      ]}
      pointerEvents={isVisible ? 'auto' : 'none'}
    >
      <TouchableOpacity
        activeOpacity={1}
        style={styles.innerTouchable}
        onPress={dismissSplash}
      >
        {/* STEP 1: Ambient Golden Glow on Deep Charcoal/Black */}
        <Animated.View
          style={[
            styles.ambientTopGlow,
            {
              transform: [{ scale: glowPulse }],
              opacity: bgOpacity,
            },
          ]}
        />
        <Animated.View
          style={[
            styles.ambientCenterGlow,
            {
              transform: [{ scale: glowPulse }],
              opacity: bgOpacity,
            },
          ]}
        />

        {/* STEP 2 & 3: Logo Reveal with Rotating Gold Coins */}
        <View style={styles.centerSection}>
          <View style={styles.emblemContainer}>
            {/* Outer Geometric Gold Ring */}
            <Animated.View
              style={[
                styles.outerRing,
                {
                  transform: [{ rotate: spin }, { scale: ringScale }],
                  opacity: ringOpacity,
                },
              ]}
            />

            {/* Subtle Metallic Gold Pulse Halo */}
            <Animated.View
              style={[
                styles.pulseHalo,
                {
                  transform: [{ scale: ringScale }],
                  opacity: ringOpacity,
                },
              ]}
            />

            {/* Central Metallic Gold Crest Card with Real Company Logo */}
            <Animated.View
              style={[
                styles.crestCard,
                {
                  opacity: logoOpacity,
                  transform: [{ scale: logoScale }],
                },
              ]}
            >
              <View style={styles.sheenReflection} />
              <Image
                source={require('../assets/images/app-logo.png')}
                style={styles.splashLogoImage}
                resizeMode="contain"
              />
            </Animated.View>

            {/* STEP 3: Small Premium Floating & Rotating Gold Coins */}
            {/* Gold Coin 1 (Top-Left) */}
            <Animated.View
              style={[
                styles.goldCoin,
                styles.coinPos1,
                {
                  opacity: coinsOpacity,
                  transform: [
                    { translateY: coin1Float },
                    { rotateY: coinSpin },
                  ],
                },
              ]}
            >
              <Text style={styles.coinSymbol}>₹</Text>
            </Animated.View>

            {/* Gold Coin 2 (Top-Right) */}
            <Animated.View
              style={[
                styles.goldCoin,
                styles.coinPos2,
                {
                  opacity: coinsOpacity,
                  transform: [
                    { translateY: coin2Float },
                    { rotateY: coinSpin },
                  ],
                },
              ]}
            >
              <Text style={styles.coinSymbol}>★</Text>
            </Animated.View>

            {/* Gold Coin 3 (Bottom-Right) */}
            <Animated.View
              style={[
                styles.goldCoin,
                styles.coinPos3,
                {
                  opacity: coinsOpacity,
                  transform: [
                    { translateY: coin3Float },
                    { rotateY: coinSpin },
                  ],
                },
              ]}
            >
              <Text style={styles.coinSymbol}>₹</Text>
            </Animated.View>
          </View>

          {/* STEP 4: Brand Name Reveal */}
          <Animated.View
            style={[
              styles.textSection,
              {
                opacity: brandOpacity,
                transform: [{ translateY: brandTranslateY }],
              },
            ]}
          >
            <Text style={styles.brandMainText}>SHRI AMUDHA FINANCE</Text>
            <View style={styles.goldLineRow}>
              <View style={styles.goldDividerLine} />
              <Text style={styles.brandSubBadge}>PREMIUM FINTECH CORE</Text>
              <View style={styles.goldDividerLine} />
            </View>
          </Animated.View>

          {/* STEP 5: Tagline Reveal */}
          <Animated.View
            style={[
              styles.taglineSection,
              {
                opacity: taglineOpacity,
                transform: [{ translateY: taglineTranslateY }],
              },
            ]}
          >
            <Text style={styles.taglineText}>
              Trust • Growth • Financial Security
            </Text>
            <Text style={styles.tamilTaglineText}>
              ஸ்ரீ அமுதா நிதி நிறுவனம் • நம்பிக்கை • வளர்ச்சி
            </Text>
          </Animated.View>
        </View>

        {/* STEP 6: Elegant Gold Progress Indicator & Transition Hint */}
        <Animated.View
          style={[
            styles.bottomSection,
            {
              opacity: progressOpacity,
            },
          ]}
        >
          {/* Gold Progress Track */}
          <View style={styles.progressBarTrack}>
            <Animated.View
              style={[
                styles.progressBarFill,
                {
                  width: progressWidth.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>

          {/* Institutional Trust Badge */}
          <View style={styles.trustBadge}>
            <View style={styles.trustDot} />
            <Text style={styles.trustText}>
              256-BIT ENCRYPTION • SECURE FINTECH ENGINE
            </Text>
          </View>

          <Text style={styles.tapToSkip}>Tap anywhere to continue</Text>
        </Animated.View>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    zIndex: 99999,
    backgroundColor: '#080808', // Deep Charcoal / Black Background (Step 1)
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerTouchable: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 56,
    paddingHorizontal: 24,
  },
  ambientTopGlow: {
    position: 'absolute',
    top: -height * 0.15,
    width: width * 1.3,
    height: width * 1.3,
    borderRadius: (width * 1.3) / 2,
    backgroundColor: 'rgba(212, 175, 55, 0.08)', // Subtle Golden Ambient Glow (Step 1)
  },
  ambientCenterGlow: {
    position: 'absolute',
    top: height * 0.2,
    width: width * 0.9,
    height: width * 0.9,
    borderRadius: (width * 0.9) / 2,
    backgroundColor: 'rgba(245, 197, 66, 0.06)',
  },
  centerSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: height * 0.06,
    width: '100%',
  },
  emblemContainer: {
    width: 180,
    height: 180,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  outerRing: {
    position: 'absolute',
    width: 172,
    height: 172,
    borderRadius: 86,
    borderWidth: 1.5,
    borderColor: 'rgba(212, 175, 55, 0.45)', // Premium Gold Ring
    borderStyle: 'dashed',
  },
  pulseHalo: {
    position: 'absolute',
    width: 144,
    height: 144,
    borderRadius: 72,
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    shadowColor: '#D4AF37',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 28,
    elevation: 14,
  },
  crestCard: {
    width: 114,
    height: 114,
    borderRadius: 32,
    backgroundColor: '#111111', // Dark Surface
    borderWidth: 1.5,
    borderColor: 'rgba(212, 175, 55, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#D4AF37',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 10,
    overflow: 'hidden',
  },
  splashLogoImage: {
    width: 86,
    height: 86,
    borderRadius: 20,
  },
  sheenReflection: {
    position: 'absolute',
    top: -20,
    left: -20,
    right: -20,
    height: 60,
    backgroundColor: 'rgba(245, 197, 66, 0.15)',
    transform: [{ rotate: '-25deg' }],
  },
  symbolBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rupeeEmboss: {
    fontSize: 44,
    fontWeight: '900',
    color: '#D4AF37',
    textShadowColor: 'rgba(245, 197, 66, 0.8)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
    fontFamily: Platform.OS === 'web' ? 'Poppins, sans-serif' : undefined,
  },
  gemCrown: {
    marginLeft: -4,
    marginTop: -22,
  },
  crownEmoji: {
    fontSize: 16,
  },
  crestSub: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    color: '#F5C542',
    marginTop: 2,
    fontFamily: Platform.OS === 'web' ? 'Poppins, sans-serif' : undefined,
  },

  // STEP 3: Floating Rotating Premium Gold Coins
  goldCoin: {
    position: 'absolute',
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#1A1811',
    borderWidth: 1.5,
    borderColor: '#D4AF37',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#D4AF37',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.7,
    shadowRadius: 8,
    elevation: 6,
  },
  coinPos1: {
    top: 6,
    left: 8,
  },
  coinPos2: {
    top: 14,
    right: 6,
  },
  coinPos3: {
    bottom: 8,
    right: 14,
  },
  coinSymbol: {
    fontSize: 13,
    fontWeight: '800',
    color: '#F5C542',
    lineHeight: 16,
  },

  // STEP 4: Brand Typography
  textSection: {
    alignItems: 'center',
    marginTop: 28,
  },
  brandMainText: {
    fontSize: 25,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 1.5,
    textAlign: 'center',
    fontFamily: Platform.OS === 'web' ? 'Poppins, sans-serif' : undefined,
  },
  goldLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  goldDividerLine: {
    width: 24,
    height: 1,
    backgroundColor: 'rgba(212, 175, 55, 0.5)',
  },
  brandSubBadge: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#D4AF37',
    letterSpacing: 1.8,
    fontFamily: Platform.OS === 'web' ? 'Poppins, sans-serif' : undefined,
  },

  // STEP 5: Tagline
  taglineSection: {
    alignItems: 'center',
    marginTop: 18,
  },
  taglineText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F5C542',
    letterSpacing: 0.6,
    textAlign: 'center',
    fontFamily: Platform.OS === 'web' ? 'Poppins, sans-serif' : undefined,
  },
  tamilTaglineText: {
    fontSize: 11.5,
    color: '#A3A3A3',
    marginTop: 4,
    letterSpacing: 0.2,
    textAlign: 'center',
  },

  // STEP 6: Bottom Progress
  bottomSection: {
    width: '100%',
    alignItems: 'center',
  },
  progressBarTrack: {
    width: Math.min(width * 0.65, 240),
    height: 3.5,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 20,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#D4AF37', // Gold progress indicator
    borderRadius: 2,
  },
  trustBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: 'rgba(212, 175, 55, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
  },
  trustDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4ADE80',
  },
  trustText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#D4AF37',
    letterSpacing: 0.6,
  },
  tapToSkip: {
    fontSize: 11,
    color: '#737373',
    marginTop: 14,
  },
});
