import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Animated,
  Easing,
  TouchableOpacity,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../features/theme/ThemeContext';
import { useLanguage } from '../features/i18n/LanguageContext';
import { spacing, radii } from '@shared/theme/spacing';
import { Button } from './Button';

export interface PrintRow {
  label: string;
  value: string;
  bold?: boolean;
}

export interface PrintJobData {
  title: string;
  subtitle?: string;
  referenceNo: string;
  dateText?: string;
  highlightLabel?: string;
  highlightAmount?: string;
  rows: PrintRow[];
  footerNote?: string;
  rawPayload?: string;
  printerType?: 'THERMAL' | 'PDF';
}

interface ThermalPrintModalProps {
  visible: boolean;
  job: PrintJobData | null;
  onClose: () => void;
}

type PrintStage = 'CONNECTING' | 'PRINTING' | 'COMPLETE';

const BARCODE_WIDTHS = [2, 1, 3, 1, 2, 2, 1, 4, 1, 2, 1, 3, 2, 1, 2, 1, 3, 1, 2, 2, 1, 3, 1, 2];

export const ThermalPrintModal: React.FC<ThermalPrintModalProps> = ({
  visible,
  job,
  onClose,
}) => {
  const { colors, isDark } = useTheme();
  const { t } = useLanguage();

  const [stage, setStage] = useState<PrintStage>('CONNECTING');
  const [progressPct, setProgressPct] = useState(0);
  const [runKey, setRunKey] = useState(0);

  // Core animations
  const paperSlideY = useRef(new Animated.Value(-340)).current;
  const paperVibrationX = useRef(new Animated.Value(0)).current;
  const printHeadScanX = useRef(new Animated.Value(0)).current;
  const ledOpacity = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const stampScale = useRef(new Animated.Value(0.4)).current;
  const stampOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible || !job) return;

    setStage('CONNECTING');
    setProgressPct(0);

    paperSlideY.setValue(-340);
    paperVibrationX.setValue(0);
    printHeadScanX.setValue(0);
    progressAnim.setValue(0);
    stampScale.setValue(0.4);
    stampOpacity.setValue(0);

    // Blinking printer LED while connecting/printing
    const ledLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(ledOpacity, {
          toValue: 0.25,
          duration: 280,
          useNativeDriver: true,
        }),
        Animated.timing(ledOpacity, {
          toValue: 1,
          duration: 280,
          useNativeDriver: true,
        }),
      ])
    );
    ledLoop.start();

    // Sweeping thermal printhead laser beam inside the paper slot
    const headLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(printHeadScanX, {
          toValue: 1,
          duration: 380,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(printHeadScanX, {
          toValue: 0,
          duration: 380,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    // Micro mechanical roller vibration while feeding paper
    const vibLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(paperVibrationX, {
          toValue: 0.7,
          duration: 45,
          useNativeDriver: true,
        }),
        Animated.timing(paperVibrationX, {
          toValue: -0.7,
          duration: 45,
          useNativeDriver: true,
        }),
      ])
    );

    // Phase 1: Pairing / Spooling (0 -> 22%)
    const phase1Timer = setTimeout(() => {
      setStage('PRINTING');
      headLoop.start();
      vibLoop.start();

      // Stepped paper ejection mimicking a real 58mm thermal line-feed printer
      Animated.sequence([
        Animated.timing(paperSlideY, {
          toValue: -255,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.delay(90),
        Animated.timing(paperSlideY, {
          toValue: -175,
          duration: 420,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.delay(80),
        Animated.timing(paperSlideY, {
          toValue: -88,
          duration: 440,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.delay(80),
        Animated.timing(paperSlideY, {
          toValue: 0,
          duration: 520,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    }, 520);

    // Smooth progress bar across the full 2.65s print cycle
    const progListener = progressAnim.addListener(({ value }) => {
      setProgressPct(Math.round(value * 100));
    });

    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 2620,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start(({ finished }) => {
      if (!finished) return;
      ledLoop.stop();
      headLoop.stop();
      vibLoop.stop();
      ledOpacity.setValue(1);
      paperVibrationX.setValue(0);
      setStage('COMPLETE');

      Animated.parallel([
        Animated.spring(stampScale, {
          toValue: 1,
          friction: 5,
          tension: 95,
          useNativeDriver: true,
        }),
        Animated.timing(stampOpacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    });

    return () => {
      clearTimeout(phase1Timer);
      progressAnim.removeListener(progListener);
      ledLoop.stop();
      headLoop.stop();
      vibLoop.stop();
    };
  }, [visible, job, runKey]);

  if (!job) return null;

  const isPdf = job.printerType === 'PDF';
  const ledColor =
    stage === 'CONNECTING'
      ? '#FF9F0A'
      : stage === 'PRINTING'
      ? '#0A84FF'
      : '#30D158';

  const statusText =
    stage === 'CONNECTING'
      ? isPdf
        ? t('printModal.preparingPdf')
        : t('printModal.connectingPrinter')
      : stage === 'PRINTING'
      ? `${t('printModal.printingSlip')} ${progressPct}%`
      : t('printModal.printComplete');

  const scanTranslateX = printHeadScanX.interpolate({
    inputRange: [0, 1],
    outputRange: [-110, 110],
  });

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const handleShareSlip = async () => {
    const lines = [
      'SHRI AMUDHA SMALL FINANCE',
      job.title,
      `Ref: ${job.referenceNo}`,
      ...(job.highlightAmount ? [`${job.highlightLabel || 'Amount'}: ${job.highlightAmount}`] : []),
      '----------------------------',
      ...job.rows.map((r) => `${r.label}: ${r.value}`),
      '----------------------------',
      job.rawPayload || job.footerNote || 'Verified Official Printout',
    ].join('\n');
    try {
      await Share.share({ message: lines, title: job.title });
    } catch {
      // Ignored if user cancels share sheet
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View
          style={[
            styles.dialogShell,
            {
              backgroundColor: isDark ? '#141416' : '#F2F4F8',
              borderColor: isDark ? '#2C2C2E' : '#DCE1EA',
            },
          ]}
        >
          {/* Realistic Printer Hardware Head */}
          <View style={styles.printerBody}>
            <View style={styles.printerTopRow}>
              <View style={styles.printerBrandWrap}>
                <Ionicons
                  name={isPdf ? 'document-text' : 'print'}
                  size={16}
                  color="#E5E7EB"
                />
                <Text style={styles.printerBrandText}>
                  {isPdf ? 'SA-PDF ENGINE v2.4' : '58MM BT THERMAL'}
                </Text>
              </View>

              <View style={styles.ledPill}>
                <Animated.View
                  style={[
                    styles.ledDot,
                    { backgroundColor: ledColor, opacity: ledOpacity },
                  ]}
                />
                <Text style={[styles.ledText, { color: ledColor }]}>
                  {stage === 'CONNECTING'
                    ? 'WAIT'
                    : stage === 'PRINTING'
                    ? 'FEED'
                    : 'READY'}
                </Text>
              </View>
            </View>

            <Text style={styles.printerStatusLabel}>{statusText}</Text>

            {/* Recessed Paper Output Slit + Sweeping Thermal Head Laser */}
            <View style={styles.paperSlotRecess}>
              {stage === 'PRINTING' && (
                <Animated.View
                  style={[
                    styles.thermalBeam,
                    { transform: [{ translateX: scanTranslateX }] },
                  ]}
                />
              )}
            </View>
          </View>

          {/* Animated Emerging Thermal Paper Slip */}
          <View style={styles.paperViewport}>
            <Animated.View
              style={[
                styles.paperSheet,
                {
                  transform: [
                    { translateY: paperSlideY },
                    { translateX: paperVibrationX },
                  ],
                },
              ]}
            >
              {/* Paper Header */}
              <Text style={styles.paperOrg}>SHRI AMUDHA SMALL FINANCE</Text>
              <Text style={styles.paperSub}>
                {job.subtitle || 'Coimbatore Main Branch • RBI Compliant'}
              </Text>

              <View style={styles.dashedLine} />

              <Text style={styles.paperTitle}>{job.title.toUpperCase()}</Text>
              <Text style={styles.paperRef}>
                {job.referenceNo}
                {job.dateText ? `  •  ${job.dateText}` : ''}
              </Text>

              {job.highlightAmount && (
                <View style={styles.amountHighlightBox}>
                  <Text style={styles.amountHighlightLabel}>
                    {job.highlightLabel || 'TOTAL'}
                  </Text>
                  <Text style={styles.amountHighlightValue}>
                    {job.highlightAmount}
                  </Text>
                </View>
              )}

              <View style={styles.dashedLine} />

              {/* Slip Rows */}
              <View style={styles.rowsContainer}>
                {job.rows.map((row, idx) => (
                  <View key={`${row.label}-${idx}`} style={styles.slipRow}>
                    <Text style={styles.slipLabel} numberOfLines={1}>
                      {row.label}
                    </Text>
                    <Text
                      style={[
                        styles.slipValue,
                        row.bold && { fontWeight: '800', color: '#0F172A' },
                      ]}
                      numberOfLines={1}
                    >
                      {row.value}
                    </Text>
                  </View>
                ))}
              </View>

              <View style={styles.dashedLine} />

              {/* Verification Stamp & Barcode */}
              <Animated.View
                style={[
                  styles.verifiedStampWrap,
                  {
                    opacity: stampOpacity,
                    transform: [{ scale: stampScale }],
                  },
                ]}
              >
                <Ionicons name="checkmark-circle" size={14} color="#059669" />
                <Text style={styles.verifiedStampText}>
                  {job.footerNote || t('printModal.verifiedPrinted')}
                </Text>
              </Animated.View>

              {/* Thermal Receipt Barcode */}
              <View style={styles.barcodeRow}>
                {BARCODE_WIDTHS.map((w, i) => (
                  <View
                    key={i}
                    style={[
                      styles.barcodeBar,
                      {
                        width: w,
                        marginHorizontal: i % 2 === 0 ? 1 : 2,
                      },
                    ]}
                  />
                ))}
              </View>

              {/* Serrated Perforated Bottom Tear Edge */}
              <View style={styles.tearEdgeRow}>
                {Array.from({ length: 24 }).map((_, i) => (
                  <View key={i} style={styles.tearTooth} />
                ))}
              </View>
            </Animated.View>
          </View>

          {/* Animated Progress Bar */}
          <View style={styles.progressSection}>
            <View
              style={[
                styles.progressTrack,
                { backgroundColor: isDark ? '#2C2C2E' : '#DFE4EC' },
              ]}
            >
              <Animated.View
                style={[
                  styles.progressFill,
                  {
                    width: progressWidth,
                    backgroundColor:
                      stage === 'COMPLETE' ? '#30D158' : colors.primary,
                  },
                ]}
              />
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.footerBtns}>
            <TouchableOpacity
              onPress={() => setRunKey((k) => k + 1)}
              style={[
                styles.reprintBtn,
                {
                  borderColor: colors.border,
                  backgroundColor: isDark ? '#1E1E22' : '#FFFFFF',
                },
              ]}
              activeOpacity={0.75}
            >
              <Ionicons name="refresh" size={16} color={colors.charcoal} />
              <Text style={[styles.reprintText, { color: colors.charcoal }]}>
                {t('printModal.reprintBtn')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleShareSlip}
              style={[
                styles.reprintBtn,
                {
                  borderColor: colors.border,
                  backgroundColor: isDark ? '#1E1E22' : '#FFFFFF',
                },
              ]}
              activeOpacity={0.75}
            >
              <Ionicons name="share-outline" size={16} color={colors.primary} />
              <Text style={[styles.reprintText, { color: colors.primary }]}>
                {t('printModal.shareBtn')}
              </Text>
            </TouchableOpacity>

            <Button
              title={t('printModal.doneBtn')}
              variant="primary"
              size="sm"
              onPress={onClose}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(10, 12, 18, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing[4],
  },
  dialogShell: {
    width: '100%',
    maxWidth: 380,
    borderRadius: radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 18,
  },
  printerBody: {
    backgroundColor: '#1B1D24',
    paddingTop: spacing[4],
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[3],
    borderBottomWidth: 2,
    borderBottomColor: '#0B0C10',
  },
  printerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  printerBrandWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  printerBrandText: {
    color: '#D1D5DB',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
  },
  ledPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  ledDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  ledText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  printerStatusLabel: {
    color: '#F9FAFB',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 10,
  },
  paperSlotRecess: {
    height: 10,
    backgroundColor: '#07080B',
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#2E323D',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  thermalBeam: {
    width: 72,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#38BDF8',
    shadowColor: '#38BDF8',
    shadowOpacity: 0.9,
    shadowRadius: 6,
  },
  paperViewport: {
    overflow: 'hidden',
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[2],
    backgroundColor: 'rgba(0,0,0,0.06)',
    minHeight: 270,
    alignItems: 'center',
  },
  paperSheet: {
    width: '100%',
    backgroundColor: '#FFFDF7',
    paddingTop: spacing[3],
    paddingHorizontal: spacing[4],
    paddingBottom: 10,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#E5E0D5',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 5,
  },
  paperOrg: {
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1,
    color: '#0F172A',
  },
  paperSub: {
    textAlign: 'center',
    fontSize: 9.5,
    color: '#64748B',
    marginTop: 2,
  },
  dashedLine: {
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    marginVertical: 8,
  },
  paperTitle: {
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '800',
    color: '#1E293B',
    letterSpacing: 0.6,
  },
  paperRef: {
    textAlign: 'center',
    fontSize: 10,
    fontFamily: 'monospace',
    color: '#475569',
    marginTop: 2,
  },
  amountHighlightBox: {
    marginTop: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: '#F1F5F9',
    borderRadius: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amountHighlightLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
  },
  amountHighlightValue: {
    fontSize: 15,
    fontWeight: '900',
    color: '#0F172A',
  },
  rowsContainer: {
    gap: 5,
  },
  slipRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  slipLabel: {
    fontSize: 10.5,
    color: '#64748B',
    flex: 1,
  },
  slipValue: {
    fontSize: 11,
    fontFamily: 'monospace',
    fontWeight: '600',
    color: '#334155',
    textAlign: 'right',
    maxWidth: '58%',
  },
  verifiedStampWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#10B981',
    backgroundColor: '#ECFDF5',
    alignSelf: 'center',
    marginBottom: 8,
  },
  verifiedStampText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#047857',
    letterSpacing: 0.4,
  },
  barcodeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    height: 18,
    marginBottom: 6,
  },
  barcodeBar: {
    height: 16,
    backgroundColor: '#0F172A',
  },
  tearEdgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 2,
    marginHorizontal: -spacing[4],
    overflow: 'hidden',
  },
  tearTooth: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#FFFDF7',
  },
  progressSection: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[2],
    paddingBottom: spacing[2],
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  footerBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[4],
    paddingTop: spacing[1],
  },
  reprintBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  reprintText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
});

