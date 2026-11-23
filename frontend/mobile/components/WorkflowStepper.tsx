import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../features/theme/ThemeContext';
import { spacing, radii } from '@shared/theme/spacing';

export interface WorkflowStepperProps {
  states: string[];
  currentState: string;
}

export const WorkflowStepper: React.FC<WorkflowStepperProps> = ({
  states,
  currentState,
}) => {
  const { colors, isDark } = useTheme();
  const currentIndex = states.indexOf(currentState);

  return (
    <View style={styles.container}>
      <View style={styles.track}>
        {states.map((state, idx) => {
          const isDone = idx < currentIndex;
          const isCurrent = idx === currentIndex;
          return (
            <React.Fragment key={state}>
              {idx > 0 && (
                <View
                  style={[
                    styles.connectorLine,
                    { backgroundColor: colors.border },
                    idx <= currentIndex && { backgroundColor: colors.primary },
                  ]}
                />
              )}
              <View style={styles.nodeColumn}>
                <View
                  style={[
                    styles.circleNode,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                    isDone && {
                      backgroundColor: isDark ? 'rgba(74, 222, 128, 0.15)' : colors.successSoft,
                      borderColor: colors.success,
                    },
                    isCurrent && {
                      backgroundColor: colors.primary,
                      borderColor: colors.primaryDeep,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.nodeText,
                      { color: colors.textSecondary },
                      isDone && { color: colors.success },
                      isCurrent && { color: colors.onPrimary },
                    ]}
                  >
                    {isDone ? '✓' : idx + 1}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.stateLabel,
                    { color: colors.textSecondary },
                    isCurrent && { color: colors.text, fontWeight: '700' },
                  ]}
                  numberOfLines={1}
                >
                  {state.replace(/_/g, ' ')}
                </Text>
              </View>
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingVertical: spacing[2],
    marginVertical: spacing[2],
  },
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nodeColumn: {
    alignItems: 'center',
    width: 58,
  },
  connectorLine: {
    flex: 1,
    height: 2,
    marginBottom: 14,
  },
  circleNode: {
    width: 22,
    height: 22,
    borderRadius: radii.full,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  nodeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  stateLabel: {
    fontSize: 9,
    textAlign: 'center',
  },
});
