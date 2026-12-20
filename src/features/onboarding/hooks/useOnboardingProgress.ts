import { useCallback, useEffect, useMemo } from 'react';
import { BackHandler } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ONBOARDING_STEPS } from '../utils/constants';

export function useOnboardingProgress(currentStepNumber: 1 | 2 | 3 | 4 | 5) {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string; organizationId?: string }>();

  const currentStepMeta = useMemo(
    () => ONBOARDING_STEPS[currentStepNumber - 1] ?? ONBOARDING_STEPS[0]!,
    [currentStepNumber],
  );

  const progressRatio = currentStepNumber / ONBOARDING_STEPS.length;
  const progressPercent = Math.round(progressRatio * 100);
  const canGoBack = currentStepNumber > 1;
  const isLastStep = currentStepNumber === 5;

  const buildRouteUrl = useCallback(
    (stepNumber: 1 | 2 | 3 | 4 | 5) => {
      const target = ONBOARDING_STEPS[stepNumber - 1]?.route ?? '/(onboarding)/business';
      const search = new URLSearchParams();
      if (params.mode) search.set('mode', String(params.mode));
      if (params.organizationId) search.set('organizationId', String(params.organizationId));
      const qs = search.toString();
      return qs ? `${target}?${qs}` : target;
    },
    [params.mode, params.organizationId],
  );

  const goToStep = useCallback(
    (stepNumber: 1 | 2 | 3 | 4 | 5) => {
      router.replace(buildRouteUrl(stepNumber) as never);
    },
    [buildRouteUrl, router],
  );

  const goBackStep = useCallback(() => {
    if (currentStepNumber > 1) {
      goToStep((currentStepNumber - 1) as 1 | 2 | 3 | 4 | 5);
      return true;
    }
    if (params.mode === 'edit' && router.canGoBack()) {
      router.back();
      return true;
    }
    return false;
  }, [currentStepNumber, goToStep, params.mode, router]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (currentStepNumber > 1) {
        goBackStep();
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [currentStepNumber, goBackStep]);

  return {
    steps: ONBOARDING_STEPS,
    currentStepNumber,
    totalSteps: ONBOARDING_STEPS.length,
    currentStepMeta,
    progressRatio,
    progressPercent,
    canGoBack,
    isLastStep,
    isEditMode: params.mode === 'edit',
    goToStep,
    goBackStep,
  };
}
