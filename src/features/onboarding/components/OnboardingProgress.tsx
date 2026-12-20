import { StyleSheet, View } from 'react-native';
import { useSmsTheme } from '@/theme';

export interface OnboardingProgressProps {
  currentStep: number;
  totalSteps?: number;
}

export function OnboardingProgress({
  currentStep,
  totalSteps = 5,
}: OnboardingProgressProps) {
  const theme = useSmsTheme();
  const safeTotal = Math.max(1, totalSteps);
  const ratio = Math.min(1, Math.max(0, currentStep / safeTotal));

  return (
    <View
      testID="onboarding-progress-bar"
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: safeTotal, now: currentStep }}
      style={[
        styles.track,
        {
          backgroundColor: theme.isDark
            ? 'rgba(255,255,255,0.12)'
            : 'rgba(255,255,255,0.22)',
          borderRadius: theme.radius.pill,
        },
      ]}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${Math.round(ratio * 100)}%`,
            backgroundColor: theme.colors.gold,
            borderRadius: theme.radius.pill,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 6,
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
