import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { ArrowRight, ChevronRight, Sparkles } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useResolvedImageSource } from '@/lib/media/mediaService';
import { renderCategoryIcon } from '../constants/iconCatalog';
import type { ServiceCategoryRecord } from '../types';

export interface CategoryPortalPreviewProps {
  category: ServiceCategoryRecord | null;
  thumbnailUrl?: string;
  bannerUrl?: string;
  customIconUrl?: string;
}

export function CategoryPortalPreview({
  category,
  thumbnailUrl,
  bannerUrl,
  customIconUrl,
}: CategoryPortalPreviewProps) {
  const theme = useSmsTheme();

  const savedThumb = category?.media?.find(
    (m) => m.mediaType === 'thumbnail',
  )?.mediaUrl;
  const savedBanner = category?.media?.find(
    (m) => m.mediaType === 'banner',
  )?.mediaUrl;
  const savedCustomIcon = category?.media?.find(
    (m) => m.mediaType === 'custom_icon',
  )?.mediaUrl;

  const effectiveThumb = thumbnailUrl || savedThumb;
  const effectiveBanner = bannerUrl || savedBanner;
  const effectiveCustomIcon = customIconUrl || savedCustomIcon;

  const thumbSource = useResolvedImageSource(effectiveThumb);
  const bannerSource = useResolvedImageSource(effectiveBanner);
  const customIconSource = useResolvedImageSource(effectiveCustomIcon);

  if (!category) {
    return (
      <View
        style={[
          styles.emptyPreview,
          {
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            borderRadius: theme.radius.lg,
          },
        ]}
      >
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            textAlign: 'center',
          }}
        >
          Select a category to view customer portal appearance preview
        </Text>
      </View>
    );
  }

  return (
    <View testID="category-portal-preview" style={styles.container}>
      {/* 1. Portal Category Grid Card (1:1 Square) */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Sparkles size={13} color={theme.colors.primary} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Portal Category Grid Card
            </Text>
          </View>
          <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
            Aspect Ratio 1:1
          </Text>
        </View>

        <View
          style={[
            styles.gridCard,
            {
              backgroundColor: theme.colors.card,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.xl,
            },
          ]}
        >
          <View
            style={[
              styles.squareMedia,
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
              <View style={styles.fallbackTile}>
                <View
                  style={[
                    styles.fallbackIconBox,
                    {
                      backgroundColor: theme.colors.primarySoft,
                      borderColor: theme.colors.primaryBorder,
                      borderRadius: theme.radius.lg,
                    },
                  ]}
                >
                  {customIconSource ? (
                    <Image
                      source={customIconSource}
                      contentFit="contain"
                      style={styles.customIconImg}
                    />
                  ) : (
                    renderCategoryIcon(
                      category.iconKey,
                      30,
                      theme.colors.primary,
                    )
                  )}
                </View>
                <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                  Default Icon Tile
                </Text>
              </View>
            )}

            <View style={styles.serviceCountPill}>
              <Text style={styles.serviceCountText}>
                {category.servicesCount || 0} Services
              </Text>
            </View>
          </View>

          <View style={styles.gridCardBody}>
            <View style={styles.gridTitleRow}>
              <Text
                numberOfLines={1}
                style={{
                  flex: 1,
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {category.name}
              </Text>
              <ChevronRight size={16} color={theme.colors.textMuted} />
            </View>
            {category.description ? (
              <Text
                numberOfLines={1}
                style={{
                  color: theme.colors.textMuted,
                  fontSize: 11,
                  marginTop: 2,
                }}
              >
                {category.description}
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      {/* 2. Homepage Promotional Hero Banner (3:1 Wide) */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <Sparkles size={13} color={theme.colors.primary} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Homepage Promotional Hero Banner
            </Text>
          </View>
          <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
            Aspect Ratio 16:9 / 3:1
          </Text>
        </View>

        <View
          style={[
            styles.bannerFrame,
            {
              backgroundColor: theme.colors.background,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.xl,
            },
          ]}
        >
          {bannerSource ? (
            <Image
              source={bannerSource}
              contentFit="cover"
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <View style={styles.bannerFallbackBg}>
              {renderCategoryIcon(category.iconKey, 32, theme.colors.primary)}
            </View>
          )}

          <View style={styles.bannerScrim}>
            <View
              style={[
                styles.featuredTag,
                {
                  backgroundColor: 'rgba(126, 34, 206, 0.35)',
                  borderColor: 'rgba(216, 180, 254, 0.45)',
                },
              ]}
            >
              <Text style={styles.featuredTagText}>FEATURED CATEGORY</Text>
            </View>
            <Text numberOfLines={1} style={styles.bannerTitle}>
              {category.name}
            </Text>
            <View
              style={[
                styles.bookNowPill,
                { backgroundColor: theme.colors.primary },
              ]}
            >
              <Text style={styles.bookNowText}>Book Now</Text>
              <ArrowRight size={12} color="#FFFFFF" />
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  emptyPreview: {
    borderWidth: 1,
    borderStyle: 'dashed',
    padding: 20,
    alignItems: 'center',
  },
  container: {
    gap: 18,
  },
  section: {
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gridCard: {
    width: '100%',
    maxWidth: 250,
    alignSelf: 'center',
    borderWidth: 1,
    overflow: 'hidden',
  },
  squareMedia: {
    width: '100%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  fallbackTile: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  fallbackIconBox: {
    width: 60,
    height: 60,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customIconImg: {
    width: 38,
    height: 38,
  },
  serviceCountPill: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  serviceCountText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  gridCardBody: {
    padding: 12,
  },
  gridTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  bannerFrame: {
    width: '100%',
    minHeight: 140,
    aspectRatio: 16 / 7,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  bannerFallbackBg: {
    ...StyleSheet.absoluteFill,
    alignItems: 'flex-end',
    justifyContent: 'center',
    paddingRight: 28,
    opacity: 0.35,
  },
  bannerScrim: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.62)',
    paddingHorizontal: 18,
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: 6,
  },
  featuredTag: {
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  featuredTagText: {
    color: '#E9D5FF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
  },
  bookNowPill: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  bookNowText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});
