import { Platform, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useSmsTheme } from '@/theme';

export interface SmsLogoProps {
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'inverse' | 'hero';
  showTagline?: boolean;
}

const SERIF_FONT = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'serif',
});

export function SmsLogo({
  size = 'md',
  variant = 'default',
  showTagline = false,
}: SmsLogoProps) {
  const theme = useSmsTheme();

  if (variant === 'hero') {
    const iconSize = size === 'sm' ? 42 : size === 'lg' ? 68 : 54;
    const titleSize = size === 'sm' ? 28 : size === 'lg' ? 44 : 34;

    return (
      <View style={styles.heroWrap}>
        <Svg width={iconSize} height={iconSize} viewBox="0 0 64 64" fill="none">
          <Defs>
            <LinearGradient id="smsGoldGrad" x1="12" y1="6" x2="52" y2="56" gradientUnits="userSpaceOnUse">
              <Stop offset="0%" stopColor="#FEF08A" />
              <Stop offset="48%" stopColor="#EAB308" />
              <Stop offset="100%" stopColor="#B45309" />
            </LinearGradient>
          </Defs>
          {/* Central teardrop crown petal */}
          <Path
            d="M32 6C32 6 22 18.5 22 29.5C22 36.2 26.4 41.5 32 41.5C37.6 41.5 42 36.2 42 29.5C42 18.5 32 6 32 6Z"
            stroke="url(#smsGoldGrad)"
            strokeWidth={2.7}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M32 14.5C29.4 19.2 27.6 23.6 27.6 28.4C27.6 31.8 29.5 34.4 32 34.4C34.5 34.4 36.4 31.8 36.4 28.4C36.4 23.6 34.6 19.2 32 14.5Z"
            fill="url(#smsGoldGrad)"
          />
          {/* Sweeping left floral petal */}
          <Path
            d="M23.5 26C15.5 28 10 35 12 42.5C13.8 49 21 51 27.5 47.5C29.6 46.3 31.1 44.5 32 42.5"
            stroke="url(#smsGoldGrad)"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M17.5 38C18.5 34.2 21.8 32 25.5 33.2"
            stroke="url(#smsGoldGrad)"
            strokeWidth={2.1}
            strokeLinecap="round"
          />
          {/* Sweeping right floral petal */}
          <Path
            d="M40.5 26C48.5 28 54 35 52 42.5C50.2 49 43 51 36.5 47.5C34.4 46.3 32.9 44.5 32 42.5"
            stroke="url(#smsGoldGrad)"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M46.5 38C45.5 34.2 42.2 32 38.5 33.2"
            stroke="url(#smsGoldGrad)"
            strokeWidth={2.1}
            strokeLinecap="round"
          />
          <Circle cx={32} cy={47.5} r={2.2} fill="url(#smsGoldGrad)" />
        </Svg>

        <Text
          accessibilityRole="text"
          style={[
            styles.heroWordmark,
            {
              fontSize: titleSize,
              fontFamily: SERIF_FONT,
              color: '#F6D37A',
            },
          ]}
        >
          SMS
        </Text>

        {showTagline ? (
          <View style={styles.heroTaglineWrap}>
            <Text style={styles.heroSubtitle}>Salon Management System</Text>
            <Text style={styles.heroMotto}>Look Good • Feel Great</Text>
          </View>
        ) : null}
      </View>
    );
  }

  const iconSize = size === 'sm' ? 30 : size === 'lg' ? 52 : 38;
  const titleSize = size === 'sm' ? 18 : size === 'lg' ? 26 : 21;

  const isInverse = variant === 'inverse';
  const primaryStroke = isInverse ? '#D8B4FE' : theme.colors.primary;
  const secondaryStroke = isInverse ? theme.colors.gold : theme.colors.primaryHover;
  const titleColor = isInverse ? '#FFFFFF' : theme.colors.textPrimary;
  const accentTextColor = isInverse ? theme.colors.gold : theme.colors.primary;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.iconBadge,
          {
            width: iconSize + 10,
            height: iconSize + 10,
            borderRadius: theme.radius.lg,
            backgroundColor: isInverse ? 'rgba(255,255,255,0.12)' : theme.colors.primarySoft,
            borderColor: isInverse ? 'rgba(212,175,55,0.45)' : theme.colors.primaryBorder,
          },
        ]}
      >
        <Svg width={iconSize} height={iconSize} viewBox="0 0 48 48" fill="none">
          <Path
            d="M24 6C24 6 15 16 15 25C15 31.075 19.029 35 24 35C28.971 35 33 31.075 33 25C33 16 24 6 24 6Z"
            stroke={primaryStroke}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M17.5 17C13 20 8 26 8 32C8 36.5 12 39 16.5 39C20.5 39 23 36.5 24 35"
            stroke={secondaryStroke}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="M30.5 17C35 20 40 26 40 32C40 36.5 36 39 31.5 39C27.5 39 25 36.5 24 35"
            stroke={secondaryStroke}
            strokeWidth={2.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Circle cx={24} cy={24} r={2.6} fill={theme.colors.gold} />
        </Svg>
      </View>

      <View style={styles.textWrap}>
        <Text
          style={[
            styles.title,
            {
              color: titleColor,
              fontSize: titleSize,
              fontWeight: theme.typography.fontWeights.extrabold,
            },
          ]}
        >
          SMS <Text style={{ color: accentTextColor }}>Salon</Text>
        </Text>
        {showTagline ? (
          <Text
            style={{
              marginTop: 2,
              color: isInverse ? '#E9D5FF' : theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.xs,
              fontWeight: theme.typography.fontWeights.medium,
              letterSpacing: 0.4,
            }}
          >
            Look Good • Feel Great
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  heroWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroWordmark: {
    marginTop: 6,
    fontWeight: '700',
    letterSpacing: 3.5,
  },
  heroTaglineWrap: {
    alignItems: 'center',
    marginTop: 6,
    gap: 10,
  },
  heroSubtitle: {
    color: '#F5F3FF',
    fontSize: 16,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  heroMotto: {
    color: '#E9D5FF',
    fontSize: 13.5,
    fontWeight: '500',
    letterSpacing: 0.5,
  },
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  textWrap: {
    flexShrink: 1,
  },
  title: {
    letterSpacing: -0.4,
  },
});
