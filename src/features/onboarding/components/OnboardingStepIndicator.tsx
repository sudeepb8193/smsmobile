import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import type { OnboardingStepMeta } from '../types';

export interface OnboardingStepIndicatorProps {
  steps: readonly OnboardingStepMeta[];
  currentStep: number;
  onSelectStep?: (stepNumber: 1 | 2 | 3 | 4 | 5) => void;
}

export function OnboardingStepIndicator({
  steps,
  currentStep,
  onSelectStep,
}: OnboardingStepIndicatorProps) {
  const theme = useSmsTheme();

  return (
    <View style={styles.row}>
      {steps.map((step) => {
        const isDone = step.stepNumber < currentStep;
        const isCurrent = step.stepNumber === currentStep;
        const canTap = Boolean(onSelectStep && step.stepNumber <= currentStep);

        return (
          <Pressable
            key={step.stepNumber}
            testID={`onboarding-step-pill-${step.stepNumber}`}
            accessibilityRole="button"
            accessibilityLabel={`Step ${step.stepNumber}: ${step.shortTitle}`}
            accessibilityState={{ selected: isCurrent, disabled: !canTap }}
            disabled={!canTap}
            onPress={() => onSelectStep?.(step.stepNumber)}
            style={styles.stepItem}
          >
            <View
              style={[
                styles.circle,
                {
                  backgroundColor: isCurrent
                    ? theme.colors.gold
                    : isDone
                      ? '#FFFFFF'
                      : 'rgba(255,255,255,0.16)',
                  borderColor: isCurrent
                    ? theme.colors.gold
                    : isDone
                      ? '#FFFFFF'
                      : 'rgba(255,255,255,0.35)',
                },
              ]}
            >
              {isDone ? (
                <Check size={12} strokeWidth={3} color={theme.colors.primaryScale[900]} />
              ) : (
                <Text
                  style={{
                    color: isCurrent ? '#18181B' : '#FFFFFF',
                    fontSize: 11,
                    fontWeight: '700',
                  }}
                >
                  {step.stepNumber}
                </Text>
              )}
            </View>
            <Text
              numberOfLines={1}
              style={{
                marginTop: 4,
                color: isCurrent ? '#FFFFFF' : isDone ? '#E9D5FF' : 'rgba(255,255,255,0.65)',
                fontSize: 10,
                fontWeight: isCurrent ? '700' : '500',
              }}
            >
              {step.shortTitle}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
  },
  stepItem: {
    flex: 1,
    alignItems: 'center',
  },
  circle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
