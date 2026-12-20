import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSmsTheme } from '@/theme';
import landingImage from '../../../../assets/images/landingimage.png';
import { SmsLogo } from './SmsLogo';

export interface BrandedSplashProps {
  statusText?: string;
}

export function BrandedSplash({
  statusText = 'Restoring your salon session...',
}: BrandedSplashProps) {
  const theme = useSmsTheme();
  const insets = useSafeAreaInsets();

  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.94);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) });
    scale.value = withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) });
  }, [opacity, scale]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <View
      testID="branded-splash"
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.primaryScale[950],
        },
      ]}
    >
      <Image
        source={landingImage}
        contentFit="cover"
        contentPosition="center"
        style={StyleSheet.absoluteFill}
        accessibilityIgnoresInvertColors
      />

      <Animated.View
        style={[
          styles.heroHeader,
          { paddingTop: Math.max(insets.top + 36, 56) },
          animatedStyle,
        ]}
      >
        <SmsLogo size="lg" variant="hero" showTagline />
      </Animated.View>

      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom + 14, 24) },
        ]}
      >
        <ActivityIndicator size="small" color={theme.colors.gold} />
        <Text
          style={{
            marginTop: 8,
            color: '#F3E8FF',
            fontSize: theme.typography.fontSizes.xs,
            fontWeight: theme.typography.fontWeights.medium,
          }}
        >
          {statusText}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroHeader: {
    width: '100%',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  footer: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
});
