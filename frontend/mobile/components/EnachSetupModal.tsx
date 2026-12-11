import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../features/theme/ThemeContext';
import { spacing, radii } from '@shared/theme/spacing';
import { Button } from './Button';
import { Input } from './Input';

export interface EnachScheduleConfig {
  amountRupees: number;
  intervalType: 'DAY' | 'WEEK' | 'MONTH';
  firstChargeDate: string;
  cycles: number;
}

interface EnachSetupModalProps {
  visible: boolean;
  borrowerName: string;
  borrowerMobile: string;
  bankSummary?: string;
  defaultAmountRupees: number;
  defaultFrequency?: 'DAY' | 'WEEK' | 'MONTH';
  defaultCycles?: number;
  loading?: boolean;
  onClose: () => void;
  onConfirm: (config: EnachScheduleConfig) => void;
}

function getNextMonthlyDateForDay(dayOfMonth: number): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  let target = new Date(y, m, dayOfMonth);
  const tomorrow = new Date(y, m, now.getDate() + 1);
  if (target.getTime() < tomorrow.getTime()) {
    target = new Date(y, m + 1, dayOfMonth);
  }
  const yyyy = target.getFullYear();
  const mm = String(target.getMonth() + 1).padStart(2, '0');
  const dd = String(target.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export const EnachSetupModal: React.FC<EnachSetupModalProps> = ({
  visible,
  borrowerName,
  borrowerMobile,
  bankSummary,
  defaultAmountRupees,
  defaultFrequency = 'MONTH',
  defaultCycles = 12,
  loading = false,
  onClose,
  onConfirm,
}) => {
  const { colors, isDark } = useTheme();

  const [amountStr, setAmountStr] = useState(String(defaultAmountRupees || 500));
  const [intervalType, setIntervalType] = useState<'DAY' | 'WEEK' | 'MONTH'>(defaultFrequency);
  const [selectedDay, setSelectedDay] = useState<number>(5);
  const [firstChargeDate, setFirstChargeDate] = useState<string>(() => getNextMonthlyDateForDay(5));
  const [cyclesStr, setCyclesStr] = useState<string>(String(defaultCycles || 12));

  useEffect(() => {
    if (visible) {
      setAmountStr(String(Math.max(100, Math.round(defaultAmountRupees || 500))));
      setIntervalType(defaultFrequency || 'MONTH');
      setSelectedDay(5);
      setFirstChargeDate(getNextMonthlyDateForDay(5));
      setCyclesStr(String(defaultCycles || 12));
    }
  }, [visible, defaultAmountRupees, defaultFrequency, defaultCycles]);

  const handleSelectDay = (day: number) => {
    setSelectedDay(day);
    setFirstChargeDate(getNextMonthlyDateForDay(day));
  };

  const handleSubmit = () => {
    const amt = Math.max(1, parseFloat(amountStr || '0') || 0);
    const cyc = Math.max(1, parseInt(cyclesStr || '12', 10) || 12);
    onConfirm({
      amountRupees: amt,
      intervalType,
      firstChargeDate: firstChargeDate.trim(),
      cycles: cyc,
    });
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: colors.surface }]}>
          <View style={styles.grabberTrack}>
            <View style={[styles.grabber, { backgroundColor: colors.borderStrong }]} />
          </View>

          <View style={[styles.header, { borderBottomColor: colors.separator }]}>
            <View style={{ flex: 1, paddingRight: 8 }}>
              <Text style={[styles.title, { color: colors.charcoal }]}>
                Setup Monthly AutoPay (eNACH)
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 2 }}>
                {borrowerName} • {borrowerMobile}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={colors.charcoal} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 460 }}>
            {bankSummary ? (
              <View
                style={[
                  styles.bankBanner,
                  { backgroundColor: isDark ? 'rgba(59,130,246,0.12)' : '#EFF6FF', borderColor: '#3B82F640' },
                ]}
              >
                <Ionicons name="business-outline" size={16} color="#2563EB" />
                <Text style={{ fontSize: 12, color: colors.charcoal, flex: 1, fontWeight: '600' }}>
                  {bankSummary}
                </Text>
              </View>
            ) : null}

            <Input
              label="Auto-Debit Amount per Cycle (₹) *"
              value={amountStr}
              onChangeText={setAmountStr}
              keyboardType="numeric"
              placeholder="e.g. 2500"
            />

            <Text style={[styles.label, { color: colors.textSecondary }]}>AUTO-DEBIT FREQUENCY</Text>
            <View style={styles.pillRow}>
              {(
                [
                  { id: 'MONTH', label: 'Monthly' },
                  { id: 'WEEK', label: 'Weekly' },
                  { id: 'DAY', label: 'Daily' },
                ] as const
              ).map((f) => {
                const active = intervalType === f.id;
                return (
                  <TouchableOpacity
                    key={f.id}
                    onPress={() => setIntervalType(f.id)}
                    style={[
                      styles.pill,
                      {
                        flex: 1,
                        backgroundColor: active ? colors.primary : colors.surfaceMuted,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12.5,
                        fontWeight: '700',
                        color: active ? '#080808' : colors.charcoal,
                      }}
                    >
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {intervalType === 'MONTH' && (
              <>
                <Text style={[styles.label, { color: colors.textSecondary, marginTop: spacing[3] }]}>
                  MONTHLY DEBIT DAY (WHICH DATE EACH MONTH)
                </Text>
                <View style={styles.pillRow}>
                  {[1, 5, 10, 15, 20, 25].map((day) => {
                    const active = selectedDay === day;
                    return (
                      <TouchableOpacity
                        key={day}
                        onPress={() => handleSelectDay(day)}
                        style={[
                          styles.pill,
                          {
                            paddingHorizontal: 11,
                            backgroundColor: active ? '#2563EB' : colors.surfaceMuted,
                            borderColor: active ? '#2563EB' : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            color: active ? '#FFFFFF' : colors.charcoal,
                          }}
                        >
                          {day}th
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            <View style={{ flexDirection: 'row', gap: spacing[3], marginTop: spacing[3] }}>
              <View style={{ flex: 1.3 }}>
                <Input
                  label="First Auto-Debit Date *"
                  value={firstChargeDate}
                  onChangeText={setFirstChargeDate}
                  placeholder="YYYY-MM-DD"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Input
                  label="Total Cycles *"
                  value={cyclesStr}
                  onChangeText={setCyclesStr}
                  keyboardType="number-pad"
                  placeholder="e.g. 12"
                />
              </View>
            </View>

            <View
              style={[
                styles.summaryBox,
                { backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : '#F8FAFC', borderColor: colors.border },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.charcoal }}>
                Schedule Preview:
              </Text>
              <Text style={{ fontSize: 12, color: colors.textSecondary, marginTop: 3, lineHeight: 18 }}>
                ₹{(parseFloat(amountStr || '0') || 0).toLocaleString('en-IN')} will auto-debit{' '}
                {intervalType === 'MONTH' ? 'every month' : intervalType === 'WEEK' ? 'every week' : 'daily'}{' '}
                starting {firstChargeDate} for {cyclesStr || '12'} cycles via Cashfree eNACH / UPI AutoPay.
              </Text>
            </View>
          </ScrollView>

          <View style={styles.btnRow}>
            <Button title="Cancel" variant="outline" onPress={onClose} style={{ flex: 1 }} />
            <Button
              title={loading ? 'Activating...' : 'Activate AutoPay ✓'}
              variant="primary"
              loading={loading}
              onPress={handleSubmit}
              style={{ flex: 1.4 }}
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
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    padding: spacing[5],
    maxHeight: '88%',
  },
  grabberTrack: {
    alignItems: 'center',
    marginBottom: spacing[2],
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: 2.5,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: spacing[3],
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
  },
  bankBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: radii.md,
    borderWidth: 1,
    marginBottom: spacing[3],
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  pillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  pill: {
    paddingVertical: 8,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryBox: {
    marginTop: spacing[2],
    padding: 12,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  btnRow: {
    flexDirection: 'row',
    gap: spacing[3],
    marginTop: spacing[4],
  },
});

