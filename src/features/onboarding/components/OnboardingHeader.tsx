import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Save } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBadge } from '@/components/ui';
import { ONBOARDING_STEPS } from '../utils/constants';
import { OnboardingProgress } from './OnboardingProgress';
import { OnboardingStepIndicator } from './OnboardingStepIndicator';

export interface OnboardingHeaderProps {
  currentStep: 1 | 2 | 3 | 4 | 5;
  title: string;
  subtitle?: string;
  onBackPress?: () => void;
  onSaveDraftPress?: () => void;
  onSelectStep?: (stepNumber: 1 | 2 | 3 | 4 | 5) => void;
  isSaving?: boolean;
  hasUnsavedChanges?: boolean;
}

export function OnboardingHeader({
  currentStep,
  title,
  subtitle,
  onBackPress,
  onSaveDraftPress,
  onSelectStep,
  isSaving = false,
  hasUnsavedChanges = false,
}: OnboardingHeaderProps) {
  const theme = useSmsTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top + 8, 16),
          backgroundColor: theme.isDark
            ? theme.colors.surface
            : theme.colors.primaryScale[900],
          borderBottomColor: theme.isDark
            ? theme.colors.border
            : theme.colors.primaryScale[800],
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.leftControls}>
          {onBackPress ? (
            <Pressable
              testID="onboarding-back-button"
              accessibilityRole="button"
              accessibilityLabel="Previous step"
              hitSlop={8}
              onPress={onBackPress}
              style={styles.backBtn}
            >
              <ArrowLeft size={19} color="#FFFFFF" />
            </Pressable>
          ) : null}

          <View style={styles.brandBlock}>
            <View style={styles.brandRow}>
              <Text style={styles.brandMark}>SMS</Text>
              <SMSBadge
                label={`Step ${currentStep} of ${ONBOARDING_STEPS.length}`}
                variant="gold"
                size="sm"
              />
            </View>
            <Text style={styles.titleText} numberOfLines={1}>
              {title}
            </Text>
          </View>
        </View>

        {onSaveDraftPress ? (
          <Pressable
            testID="onboarding-save-draft-button"
            accessibilityRole="button"
            accessibilityLabel="Save progress"
            disabled={isSaving}
            onPress={onSaveDraftPress}
            style={[
              styles.saveChip,
              {
                opacity: isSaving ? 0.6 : 1,
                borderColor: hasUnsavedChanges ? theme.colors.gold : 'rgba(255,255,255,0.28)',
              },
            ]}
          >
            <Save size={13} color={theme.colors.gold} />
            <Text style={styles.saveText}>{isSaving ? 'Saving...' : 'Save'}</Text>
          </Pressable>
        ) : null}
      </View>

      {subtitle ? (
        <Text style={styles.subtitleText} numberOfLines={2}>
          {subtitle}
        </Text>
      ) : null}

      <View style={styles.progressWrap}>
        <OnboardingProgress currentStep={currentStep} totalSteps={ONBOARDING_STEPS.length} />
        <OnboardingStepIndicator
          steps={ONBOARDING_STEPS}
          currentStep={currentStep}
          onSelectStep={onSelectStep}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  leftControls: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBlock: {
    flex: 1,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 3,
  },
  brandMark: {
    color: '#F5D07A',
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  titleText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  subtitleText: {
    marginTop: 4,
    color: '#E9D5FF',
    fontSize: 12,
    lineHeight: 17,
  },
  saveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  progressWrap: {
    marginTop: 12,
    gap: 10,
  },
});
