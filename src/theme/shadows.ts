import type { ViewStyle } from 'react-native';

export type ShadowStyle = Pick<
  ViewStyle,
  'shadowColor' | 'shadowOffset' | 'shadowOpacity' | 'shadowRadius' | 'elevation'
>;

export function createShadows(isDark: boolean, primaryColor: string) {
  const shadowBaseColor = isDark ? '#000000' : '#0F172A';

  return {
    none: {
      shadowColor: 'transparent',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: 0,
    } satisfies ShadowStyle,
    sm: {
      shadowColor: shadowBaseColor,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: isDark ? 0.45 : 0.06,
      shadowRadius: 3,
      elevation: isDark ? 2 : 1,
    } satisfies ShadowStyle,
    md: {
      shadowColor: shadowBaseColor,
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: isDark ? 0.55 : 0.09,
      shadowRadius: 10,
      elevation: isDark ? 5 : 3,
    } satisfies ShadowStyle,
    lg: {
      shadowColor: shadowBaseColor,
      shadowOffset: { width: 0, height: 10 },
      shadowOpacity: isDark ? 0.65 : 0.14,
      shadowRadius: 20,
      elevation: isDark ? 9 : 6,
    } satisfies ShadowStyle,
    brandGlow: {
      shadowColor: primaryColor,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: isDark ? 0.4 : 0.25,
      shadowRadius: 14,
      elevation: 6,
    } satisfies ShadowStyle,
  };
}

export type SmsShadows = ReturnType<typeof createShadows>;
