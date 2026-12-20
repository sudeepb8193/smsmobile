import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { getInitials } from '@/lib/money';
import { useResolvedImageSource } from '@/lib/media/mediaService';
import { useSmsTheme } from '@/theme';

export type SMSAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface SMSAvatarProps {
  uri?: string | null;
  name?: string | null;
  size?: SMSAvatarSize;
  goldRing?: boolean;
  statusColor?: string;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const SIZE_MAP: Record<SMSAvatarSize, number> = {
  xs: 28,
  sm: 36,
  md: 44,
  lg: 56,
  xl: 76,
};

export function SMSAvatar({
  uri,
  name,
  size = 'md',
  goldRing = false,
  statusColor,
  accessibilityLabel,
  style,
  testID,
}: SMSAvatarProps) {
  const theme = useSmsTheme();
  const dim = SIZE_MAP[size];
  const initials = getInitials(name);
  const fontSize = Math.max(11, Math.round(dim * 0.36));
  const imageSource = useResolvedImageSource(uri);

  return (
    <View
      testID={testID}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel ?? (name ? `${name} avatar` : 'User avatar')}
      style={[
        styles.container,
        {
          width: dim,
          height: dim,
          borderRadius: dim / 2,
          backgroundColor: theme.colors.primarySoft,
          borderWidth: goldRing ? 2 : 1,
          borderColor: goldRing ? theme.colors.gold : theme.colors.primaryBorder,
        },
        style,
      ]}
    >
      {imageSource ? (
        <Image
          source={imageSource}
          style={{
            width: dim - 4,
            height: dim - 4,
            borderRadius: (dim - 4) / 2,
          }}
          contentFit="cover"
          transition={180}
        />
      ) : (
        <Text
          style={[
            styles.initials,
            {
              fontSize,
              color: theme.isDark ? theme.colors.primaryScale[200] : theme.colors.primaryDeep,
              fontWeight: theme.typography.fontWeights.bold,
            },
          ]}
        >
          {initials}
        </Text>
      )}

      {statusColor ? (
        <View
          style={[
            styles.statusDot,
            {
              backgroundColor: statusColor,
              borderColor: theme.colors.surface,
              width: Math.max(10, Math.round(dim * 0.25)),
              height: Math.max(10, Math.round(dim * 0.25)),
              borderRadius: Math.max(5, Math.round(dim * 0.125)),
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', position: 'relative' },
  initials: { letterSpacing: 0.4 },
  statusDot: { position: 'absolute', bottom: 0, right: 0, borderWidth: 2 },
});
