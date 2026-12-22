import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Scissors,
  Sparkles,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useResolvedImageSource } from '@/lib/media/mediaService';
import { SMSBadge, SMSCard } from '@/components/ui';
import type { ServiceStatus } from '../types';

export interface ServicePortalPreviewProps {
  name?: string;
  categoryName?: string;
  description?: string | null;
  basePrice?: number | string;
  durationMinutes?: number | string;
  defaultDiscount?: number | string;
  onlineBookingEnabled?: boolean;
  status?: ServiceStatus;
  thumbnailUrl?: string | null;
  categoryThumbnailUrl?: string | null;
}

export function ServicePortalPreview({
  name = 'Service Name',
  categoryName = 'Category',
  description = '',
  basePrice = 0,
  durationMinutes = 30,
  defaultDiscount = 0,
  onlineBookingEnabled = true,
  status = 'active',
  thumbnailUrl = '',
  categoryThumbnailUrl = '',
}: ServicePortalPreviewProps) {
  const theme = useSmsTheme();

  const effectiveThumb = thumbnailUrl || categoryThumbnailUrl || '';
  const thumbSource = useResolvedImageSource(effectiveThumb);

  const priceNum = Number(basePrice) || 0;
  const discountNum = Number(defaultDiscount) || 0;
  const hasDiscount = discountNum > 0 && discountNum <= 100;
  const discountedPrice = hasDiscount
    ? Math.round(priceNum * (1 - discountNum / 100) * 100) / 100
    : priceNum;
  const durationDisplay = Number(durationMinutes) || 30;
  const isBookable = onlineBookingEnabled && status === 'active';

  return (
    <View testID="service-portal-preview" style={styles.wrapper}>
      <View style={styles.titleRow}>
        <View style={styles.titleLeft}>
          <Sparkles size={14} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.xs,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            Live Customer Portal Preview
          </Text>
        </View>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: 10,
            fontFamily: 'monospace',
          }}
        >
          Customer Portal Card
        </Text>
      </View>

      <SMSCard variant="elevated" padded={false} style={styles.card}>
        <View
          style={[
            styles.mediaBox,
            {
              backgroundColor: theme.colors.background,
              borderBottomColor: theme.colors.border,
            },
          ]}
        >
          {thumbSource ? (
            <Image
              source={thumbSource}
              contentFit="cover"
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <View style={styles.placeholderBox}>
              <View
                style={[
                  styles.iconBadge,
                  {
                    backgroundColor: theme.colors.primarySoft,
                    borderColor: theme.colors.primaryBorder,
                    borderRadius: theme.radius.lg,
                  },
                ]}
              >
                <Scissors size={24} color={theme.colors.primary} />
              </View>
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: 11,
                  marginTop: 6,
                }}
              >
                {categoryThumbnailUrl
                  ? 'Category Thumbnail Fallback'
                  : 'Standard Fallback Placeholder'}
              </Text>
            </View>
          )}

          <View style={styles.topLeftBadges}>
            <View style={styles.darkPill}>
              <Text style={styles.darkPillText}>
                {categoryName || 'General'}
              </Text>
            </View>
            {hasDiscount ? (
              <View
                style={[
                  styles.discountPill,
                  { backgroundColor: theme.colors.success },
                ]}
              >
                <Text style={styles.darkPillText}>-{discountNum}% OFF</Text>
              </View>
            ) : null}
          </View>

          {status !== 'active' ? (
            <View style={styles.topRightBadge}>
              <SMSBadge
                label={status === 'discontinued' ? 'Discontinued' : 'Inactive'}
                variant={status === 'discontinued' ? 'danger' : 'warning'}
                size="sm"
              />
            </View>
          ) : null}
        </View>

        <View style={styles.body}>
          <Text
            numberOfLines={1}
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.md,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            {name?.trim() || 'Untitled Service'}
          </Text>

          {description?.trim() ? (
            <Text
              numberOfLines={2}
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 16,
              }}
            >
              {description}
            </Text>
          ) : (
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: theme.typography.fontSizes.xs,
                fontStyle: 'italic',
              }}
            >
              No description provided yet.
            </Text>
          )}

          <View
            style={[
              styles.metaRow,
              { borderTopColor: theme.colors.borderSubtle },
            ]}
          >
            <View style={styles.metaItem}>
              <Clock size={13} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.medium,
                }}
              >
                {durationDisplay} mins
              </Text>
            </View>

            <View style={styles.metaItem}>
              {onlineBookingEnabled ? (
                <>
                  <CheckCircle2 size={13} color={theme.colors.success} />
                  <Text
                    style={{
                      color: theme.colors.success,
                      fontSize: theme.typography.fontSizes.xs,
                      fontWeight: theme.typography.fontWeights.medium,
                    }}
                  >
                    Online Booking
                  </Text>
                </>
              ) : (
                <>
                  <AlertCircle size={13} color={theme.colors.textMuted} />
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: theme.typography.fontSizes.xs,
                    }}
                  >
                    Walk-in / POS Only
                  </Text>
                </>
              )}
            </View>
          </View>

          <View style={styles.footerRow}>
            <View>
              <View style={styles.priceRow}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.lg,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  ₹{discountedPrice}
                </Text>
                {hasDiscount ? (
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: theme.typography.fontSizes.xs,
                      textDecorationLine: 'line-through',
                    }}
                  >
                    ₹{priceNum}
                  </Text>
                ) : null}
              </View>
              <Text
                style={{
                  color: theme.colors.textMuted,
                  fontSize: 10,
                }}
              >
                Base price
              </Text>
            </View>

            <View
              style={[
                styles.ctaBadge,
                {
                  borderRadius: theme.radius.md,
                  backgroundColor: isBookable
                    ? theme.colors.primary
                    : theme.colors.background,
                  borderColor: isBookable
                    ? theme.colors.primary
                    : theme.colors.border,
                },
              ]}
            >
              <Text
                style={{
                  color: isBookable
                    ? theme.colors.onPrimary
                    : theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {isBookable ? 'Book Now' : 'Unavailable'}
              </Text>
              <ArrowRight
                size={12}
                color={
                  isBookable ? theme.colors.onPrimary : theme.colors.textMuted
                }
              />
            </View>
          </View>
        </View>
      </SMSCard>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 8 },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  card: { overflow: 'hidden' },
  mediaBox: {
    width: '100%',
    aspectRatio: 16 / 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 1,
  },
  placeholderBox: { alignItems: 'center', padding: 12 },
  iconBadge: {
    width: 48,
    height: 48,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topLeftBadges: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  darkPill: {
    backgroundColor: 'rgba(0,0,0,0.68)',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  discountPill: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  darkPillText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  topRightBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
  },
  body: { padding: 14, gap: 8 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  ctaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 1,
  },
});
