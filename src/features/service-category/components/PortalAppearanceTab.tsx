import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import {
  AlertCircle,
  Camera,
  Check,
  ImagePlus,
  RotateCcw,
  Save,
  Shuffle,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { runtimeConfig } from '@/config';
import { useSmsTheme } from '@/theme';
import { usePermission, useToast } from '@/hooks';
import { SMSDropdown } from '@/components/forms';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSInput,
} from '@/components/ui';
import {
  captureImageWithCamera,
  pickImageFromLibrary,
  type PickedImageAsset,
} from '@/services/camera';
import {
  getRandomPicsumUrl,
  uploadMedia,
  useResolvedImageSource,
  type LocalMediaFile,
} from '@/lib/media/mediaService';
import type {
  CategoryMediaItem,
  CategoryMediaType,
  ServiceCategoryRecord,
  UploadCategoryMediaJsonPayload,
} from '../types';
import { CategoryPortalPreview } from './CategoryPortalPreview';

export interface PortalAppearanceTabProps {
  categories: ServiceCategoryRecord[];
  initialSelectedCategory?: ServiceCategoryRecord | null;
  onUploadMedia: (params: {
    categoryId: string;
    payload: FormData | UploadCategoryMediaJsonPayload;
  }) => Promise<CategoryMediaItem>;
  onDeleteMedia: (params: {
    categoryId: string;
    mediaId: string;
  }) => Promise<unknown>;
  onInvalidate: () => Promise<void>;
}

function MediaAssetPreview({
  url,
  aspectRatio,
}: {
  url: string;
  aspectRatio: number;
}) {
  const theme = useSmsTheme();
  const source = useResolvedImageSource(url);

  if (!url || !source) {
    return (
      <View
        style={[
          styles.emptyDropzone,
          {
            aspectRatio,
            backgroundColor: theme.colors.background,
            borderColor: theme.colors.border,
            borderRadius: theme.radius.lg,
          },
        ]}
      >
        <ImagePlus size={24} color={theme.colors.textMuted} />
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            marginTop: 6,
          }}
        >
          No image selected
        </Text>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.filledPreview,
        {
          aspectRatio,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
        },
      ]}
    >
      <Image source={source} contentFit="cover" style={StyleSheet.absoluteFill} />
    </View>
  );
}

interface PortalAppearanceEditorProps {
  activeCategory: ServiceCategoryRecord | null;
  categoryOptions: { value: string; label: string }[];
  onSelectCategory: (nextId: string, isDirty: boolean) => void;
  onUploadMedia: PortalAppearanceTabProps['onUploadMedia'];
  onDeleteMedia: PortalAppearanceTabProps['onDeleteMedia'];
  onInvalidate: PortalAppearanceTabProps['onInvalidate'];
}

function PortalAppearanceEditor({
  activeCategory,
  categoryOptions,
  onSelectCategory,
  onUploadMedia,
  onDeleteMedia,
  onInvalidate,
}: PortalAppearanceEditorProps) {
  const theme = useSmsTheme();
  const { can } = usePermission();
  const { showToast } = useToast();

  const canManageMedia = can('service_categories.media');
  const isDev = runtimeConfig.env === 'development';

  const initialThumb = activeCategory?.media?.find(
    (m) => m.mediaType === 'thumbnail',
  );
  const initialBanner = activeCategory?.media?.find(
    (m) => m.mediaType === 'banner',
  );
  const initialCustomIcon = activeCategory?.media?.find(
    (m) => m.mediaType === 'custom_icon',
  );

  const [thumbnailUrl, setThumbnailUrl] = useState(
    () => initialThumb?.mediaUrl || '',
  );
  const [thumbnailAlt, setThumbnailAlt] = useState(
    () => initialThumb?.altText || '',
  );
  const [thumbnailFile, setThumbnailFile] = useState<LocalMediaFile | null>(
    null,
  );

  const [bannerUrl, setBannerUrl] = useState(
    () => initialBanner?.mediaUrl || '',
  );
  const [bannerAlt, setBannerAlt] = useState(
    () => initialBanner?.altText || '',
  );
  const [bannerFile, setBannerFile] = useState<LocalMediaFile | null>(null);

  const [customIconUrl, setCustomIconUrl] = useState(
    () => initialCustomIcon?.mediaUrl || '',
  );
  const [deletingMedia, setDeletingMedia] = useState<CategoryMediaItem | null>(
    null,
  );
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isPickingMedia, setIsPickingMedia] = useState<CategoryMediaType | null>(
    null,
  );

  const resetFields = () => {
    setThumbnailUrl(initialThumb?.mediaUrl || '');
    setThumbnailAlt(initialThumb?.altText || '');
    setThumbnailFile(null);
    setBannerUrl(initialBanner?.mediaUrl || '');
    setBannerAlt(initialBanner?.altText || '');
    setBannerFile(null);
    setCustomIconUrl(initialCustomIcon?.mediaUrl || '');
    setIsDirty(false);
  };

  const handlePickedAsset = async (
    mediaType: 'thumbnail' | 'banner',
    picked: PickedImageAsset | null,
  ) => {
    if (!picked) return;
    if (picked.fileSize && picked.fileSize > 5 * 1024 * 1024) {
      showToast({
        message: 'Image file size cannot exceed 5 MB',
        variant: 'error',
      });
      return;
    }

    const localFile: LocalMediaFile = {
      uri: picked.uri,
      name: picked.fileName,
      type: picked.mimeType,
    };

    try {
      setIsPickingMedia(mediaType);
      if (isDev) {
        const uploaded = await uploadMedia(localFile, 'services');
        const nextUrl = uploaded.url || uploaded.fileUrl;
        if (mediaType === 'thumbnail') {
          setThumbnailUrl(nextUrl);
          setThumbnailFile(null);
        } else {
          setBannerUrl(nextUrl);
          setBannerFile(null);
        }
        showToast({
          message: 'Image uploaded (Local sample applied)',
          variant: 'success',
        });
      } else {
        if (mediaType === 'thumbnail') {
          setThumbnailUrl(localFile.uri);
          setThumbnailFile(localFile);
        } else {
          setBannerUrl(localFile.uri);
          setBannerFile(localFile);
        }
      }
      setIsDirty(true);
    } catch {
      showToast({
        message: 'Failed to process selected image',
        variant: 'error',
      });
    } finally {
      setIsPickingMedia(null);
    }
  };

  const handleShuffleDevSample = (mediaType: 'thumbnail' | 'banner') => {
    const sampleUrl =
      mediaType === 'thumbnail'
        ? getRandomPicsumUrl(null, 600, 600)
        : getRandomPicsumUrl(null, 1200, 450);

    if (mediaType === 'thumbnail') {
      setThumbnailUrl(sampleUrl);
      setThumbnailFile(null);
    } else {
      setBannerUrl(sampleUrl);
      setBannerFile(null);
    }
    setIsDirty(true);
  };

  const buildMultipartFormData = (
    file: LocalMediaFile,
    mediaType: CategoryMediaType,
    altText: string,
  ): FormData => {
    const fd = new FormData();
    fd.append('file', {
      uri: file.uri,
      name: file.name,
      type: file.type,
    } as unknown as Blob);
    fd.append('mediaType', mediaType);
    fd.append('altText', altText);
    fd.append('displayOrder', '0');
    return fd;
  };

  const handleSaveAppearance = async () => {
    if (!activeCategory) return;
    setIsSaving(true);

    try {
      if (thumbnailUrl) {
        if (
          thumbnailFile ||
          thumbnailUrl !== initialThumb?.mediaUrl ||
          thumbnailAlt !== initialThumb?.altText
        ) {
          const resolvedAlt =
            thumbnailAlt.trim() || `${activeCategory.name} thumbnail`;
          if (thumbnailFile) {
            await onUploadMedia({
              categoryId: activeCategory.id,
              payload: buildMultipartFormData(
                thumbnailFile,
                'thumbnail',
                resolvedAlt,
              ),
            });
          } else {
            await onUploadMedia({
              categoryId: activeCategory.id,
              payload: {
                mediaType: 'thumbnail',
                mediaUrl: thumbnailUrl,
                altText: resolvedAlt,
                displayOrder: 0,
              },
            });
          }
        }
      } else if (initialThumb) {
        await onDeleteMedia({
          categoryId: activeCategory.id,
          mediaId: initialThumb.id,
        });
      }

      if (bannerUrl) {
        if (
          bannerFile ||
          bannerUrl !== initialBanner?.mediaUrl ||
          bannerAlt !== initialBanner?.altText
        ) {
          const resolvedAlt =
            bannerAlt.trim() || `${activeCategory.name} promotional banner`;
          if (bannerFile) {
            await onUploadMedia({
              categoryId: activeCategory.id,
              payload: buildMultipartFormData(bannerFile, 'banner', resolvedAlt),
            });
          } else {
            await onUploadMedia({
              categoryId: activeCategory.id,
              payload: {
                mediaType: 'banner',
                mediaUrl: bannerUrl,
                altText: resolvedAlt,
                displayOrder: 0,
              },
            });
          }
        }
      } else if (initialBanner) {
        await onDeleteMedia({
          categoryId: activeCategory.id,
          mediaId: initialBanner.id,
        });
      }

      await onInvalidate();
      setIsDirty(false);
      setThumbnailFile(null);
      setBannerFile(null);
      showToast({
        message: `Portal appearance saved successfully for "${activeCategory.name}"`,
        variant: 'success',
      });
    } catch {
      // Mutation toast handles error feedback
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDeleteMedia = async () => {
    if (!deletingMedia || !activeCategory) return;
    try {
      await onDeleteMedia({
        categoryId: activeCategory.id,
        mediaId: deletingMedia.id,
      });
      if (deletingMedia.mediaType === 'thumbnail') {
        setThumbnailUrl('');
        setThumbnailAlt('');
        setThumbnailFile(null);
      }
      if (deletingMedia.mediaType === 'banner') {
        setBannerUrl('');
        setBannerAlt('');
        setBannerFile(null);
      }
      if (deletingMedia.mediaType === 'custom_icon') {
        setCustomIconUrl('');
      }
      setDeletingMedia(null);
      setIsDirty(false);
      await onInvalidate();
    } catch {
      // Handled by mutation toast
    }
  };

  return (
    <View testID="portal-appearance-tab" style={styles.stack}>
      {/* Top Category Selector & Save Bar */}
      <SMSCard style={styles.headerCard}>
        <View style={styles.headerTitleRow}>
          <Sparkles size={16} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.fontSizes.sm,
              fontWeight: theme.typography.fontWeights.bold,
            }}
          >
            Portal Presentation & Media
          </Text>
          {isDirty ? (
            <SMSBadge label="Unsaved Changes" variant="warning" size="sm" />
          ) : null}
        </View>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            marginTop: 2,
          }}
        >
          Configure visual assets displayed on the customer booking portal and
          promotional campaigns.
        </Text>

        <View style={styles.selectorRow}>
          <SMSDropdown
            testID="portal-category-select"
            label="Target Category"
            options={categoryOptions}
            value={activeCategory?.id ?? ''}
            onChange={(nextId) => onSelectCategory(nextId, isDirty)}
            placeholder="Select Category..."
          />

          {canManageMedia ? (
            <View style={styles.topSaveActions}>
              {isDirty ? (
                <SMSButton
                  title="Discard"
                  size="sm"
                  variant="ghost"
                  disabled={isSaving}
                  leftIcon={
                    <RotateCcw size={14} color={theme.colors.textSecondary} />
                  }
                  onPress={resetFields}
                />
              ) : null}
              <SMSButton
                testID="portal-save-appearance-btn"
                title={isSaving ? 'Saving...' : 'Save Appearance'}
                size="sm"
                variant="primary"
                loading={isSaving}
                disabled={!activeCategory || isSaving || !isDirty}
                leftIcon={<Save size={14} color={theme.colors.onPrimary} />}
                onPress={() => void handleSaveAppearance()}
              />
            </View>
          ) : null}
        </View>
      </SMSCard>

      {/* 1. Category Thumbnail Card (1:1 Square) */}
      <SMSCard style={styles.mediaCard}>
        <View style={styles.mediaHeader}>
          <View style={styles.mediaTitleWrap}>
            <View style={styles.mediaBadgeRow}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Category Thumbnail Image
              </Text>
              <SMSBadge label="1:1 Square" variant="neutral" size="sm" />
            </View>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Displayed on customer portal service catalog cards. Min 400x400 px
              · Max 5 MB.
            </Text>
          </View>

          {thumbnailUrl && canManageMedia ? (
            <SMSButton
              testID="portal-remove-thumbnail-btn"
              title=""
              size="sm"
              variant="ghost"
              accessibilityLabel="Remove Thumbnail"
              leftIcon={<Trash2 size={16} color={theme.colors.danger} />}
              onPress={() => {
                if (initialThumb) setDeletingMedia(initialThumb);
                else {
                  setThumbnailUrl('');
                  setThumbnailFile(null);
                  setIsDirty(true);
                }
              }}
            />
          ) : null}
        </View>

        <View style={styles.thumbPreviewBox}>
          <MediaAssetPreview url={thumbnailUrl} aspectRatio={1} />
        </View>

        {canManageMedia ? (
          <View style={styles.pickerActions}>
            <SMSButton
              testID="portal-pick-thumb-gallery-btn"
              title="Library"
              size="sm"
              variant="secondary"
              loading={isPickingMedia === 'thumbnail'}
              leftIcon={<ImagePlus size={14} color={theme.colors.primary} />}
              onPress={() =>
                void pickImageFromLibrary().then((asset) =>
                  handlePickedAsset('thumbnail', asset),
                )
              }
            />
            <SMSButton
              title="Camera"
              size="sm"
              variant="outline"
              loading={isPickingMedia === 'thumbnail'}
              leftIcon={<Camera size={14} color={theme.colors.textPrimary} />}
              onPress={() =>
                void captureImageWithCamera().then((asset) =>
                  handlePickedAsset('thumbnail', asset),
                )
              }
            />
            {isDev ? (
              <SMSButton
                testID="portal-shuffle-thumb-btn"
                title="Sample"
                size="sm"
                variant="outline"
                leftIcon={<Shuffle size={14} color={theme.colors.textPrimary} />}
                onPress={() => handleShuffleDevSample('thumbnail')}
              />
            ) : null}
          </View>
        ) : null}

        <View style={styles.altGroup}>
          <View style={styles.altLabelRow}>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: 11,
                fontWeight: theme.typography.fontWeights.semibold,
              }}
            >
              Thumbnail Alt Text (Accessibility & SEO)
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
              {thumbnailAlt.length}/150
            </Text>
          </View>
          <SMSInput
            testID="portal-thumbnail-alt-input"
            value={thumbnailAlt}
            editable={canManageMedia}
            maxLength={150}
            onChangeText={(txt) => {
              setThumbnailAlt(txt);
              setIsDirty(true);
            }}
            placeholder={`e.g. ${activeCategory?.name || 'Category'} treatments thumbnail`}
          />
        </View>
      </SMSCard>

      {/* 2. Promotional Hero Banner Card (16:9 / 3:1 Wide) */}
      <SMSCard style={styles.mediaCard}>
        <View style={styles.mediaHeader}>
          <View style={styles.mediaTitleWrap}>
            <View style={styles.mediaBadgeRow}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Promotional Hero Banner
              </Text>
              <SMSBadge label="16:9 / 3:1 Wide" variant="neutral" size="sm" />
            </View>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Featured on portal homepage header for promotions. Min 1200x400 px
              · Max 5 MB.
            </Text>
          </View>

          {bannerUrl && canManageMedia ? (
            <SMSButton
              testID="portal-remove-banner-btn"
              title=""
              size="sm"
              variant="ghost"
              accessibilityLabel="Remove Banner"
              leftIcon={<Trash2 size={16} color={theme.colors.danger} />}
              onPress={() => {
                if (initialBanner) setDeletingMedia(initialBanner);
                else {
                  setBannerUrl('');
                  setBannerFile(null);
                  setIsDirty(true);
                }
              }}
            />
          ) : null}
        </View>

        <MediaAssetPreview url={bannerUrl} aspectRatio={16 / 7} />

        {canManageMedia ? (
          <View style={styles.pickerActions}>
            <SMSButton
              testID="portal-pick-banner-gallery-btn"
              title="Library"
              size="sm"
              variant="secondary"
              loading={isPickingMedia === 'banner'}
              leftIcon={<ImagePlus size={14} color={theme.colors.primary} />}
              onPress={() =>
                void pickImageFromLibrary().then((asset) =>
                  handlePickedAsset('banner', asset),
                )
              }
            />
            <SMSButton
              title="Camera"
              size="sm"
              variant="outline"
              loading={isPickingMedia === 'banner'}
              leftIcon={<Camera size={14} color={theme.colors.textPrimary} />}
              onPress={() =>
                void captureImageWithCamera().then((asset) =>
                  handlePickedAsset('banner', asset),
                )
              }
            />
            {isDev ? (
              <SMSButton
                testID="portal-shuffle-banner-btn"
                title="Sample"
                size="sm"
                variant="outline"
                leftIcon={<Shuffle size={14} color={theme.colors.textPrimary} />}
                onPress={() => handleShuffleDevSample('banner')}
              />
            ) : null}
          </View>
        ) : null}

        <View style={styles.altGroup}>
          <View style={styles.altLabelRow}>
            <Text
              style={{
                color: theme.colors.textSecondary,
                fontSize: 11,
                fontWeight: theme.typography.fontWeights.semibold,
              }}
            >
              Banner Alt Text (Accessibility & SEO)
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
              {bannerAlt.length}/150
            </Text>
          </View>
          <SMSInput
            testID="portal-banner-alt-input"
            value={bannerAlt}
            editable={canManageMedia}
            maxLength={150}
            onChangeText={(txt) => {
              setBannerAlt(txt);
              setIsDirty(true);
            }}
            placeholder={`e.g. ${activeCategory?.name || 'Category'} promotional banner`}
          />
        </View>
      </SMSCard>

      {/* Sync Status Bar */}
      <SMSCard style={styles.statusFooterCard}>
        <View style={styles.syncStatusRow}>
          {isDirty ? (
            <>
              <AlertCircle size={15} color={theme.colors.warning} />
              <Text
                style={{
                  flex: 1,
                  color: theme.colors.warning,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.medium,
                }}
              >
                You have unsaved appearance modifications.
              </Text>
            </>
          ) : (
            <>
              <Check size={15} color={theme.colors.success} />
              <Text
                style={{
                  flex: 1,
                  color: theme.colors.success,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.medium,
                }}
              >
                All media assets are saved and synchronized.
              </Text>
            </>
          )}
        </View>
      </SMSCard>

      {/* Live Customer Portal Mockup */}
      <SMSCard style={styles.previewCard}>
        <View
          style={[
            styles.previewHeader,
            { borderBottomColor: theme.colors.borderSubtle },
          ]}
        >
          <View style={styles.headerTitleRow}>
            <Sparkles size={15} color={theme.colors.primary} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Live Customer Portal Mockup
            </Text>
          </View>
          <Text style={{ color: theme.colors.textMuted, fontSize: 11, marginTop: 2 }}>
            Real-time preview of how &ldquo;{activeCategory?.name || 'Category'}
            &rdquo; renders to online customers.
          </Text>
        </View>

        <CategoryPortalPreview
          category={activeCategory}
          thumbnailUrl={thumbnailUrl}
          bannerUrl={bannerUrl}
          customIconUrl={customIconUrl}
        />
      </SMSCard>

      {/* Delete Media confirmation */}
      <SMSConfirmationDialog
        testID="portal-delete-media-dialog"
        visible={Boolean(deletingMedia)}
        title="Remove Category Media?"
        message={`Are you sure you want to remove this ${deletingMedia?.mediaType ?? ''} asset? The customer portal will automatically fall back to the standard category icon.`}
        confirmLabel="Remove Media"
        cancelLabel="Cancel"
        destructive
        onCancel={() => setDeletingMedia(null)}
        onConfirm={() => void handleConfirmDeleteMedia()}
      />
    </View>
  );
}

export function PortalAppearanceTab({
  categories,
  initialSelectedCategory = null,
  onUploadMedia,
  onDeleteMedia,
  onInvalidate,
}: PortalAppearanceTabProps) {
  const [selectedCatId, setSelectedCatId] = useState(
    () => initialSelectedCategory?.id || categories[0]?.id || '',
  );
  const [pendingSwitchCatId, setPendingSwitchCatId] = useState<string | null>(
    null,
  );

  const allCategories = useMemo(
    () =>
      categories.flatMap((cat) => [cat, ...(cat.children ? cat.children : [])]),
    [categories],
  );

  const activeCategory = useMemo(
    () =>
      allCategories.find((c) => c.id === selectedCatId) ??
      categories[0] ??
      null,
    [allCategories, categories, selectedCatId],
  );

  const categoryOptions = useMemo(
    () =>
      categories.flatMap((cat) => [
        { value: cat.id, label: `${cat.name} (Top-Level)` },
        ...(cat.children ?? []).map((sub) => ({
          value: sub.id,
          label: `↳ ${sub.name} (${cat.name})`,
        })),
      ]),
    [categories],
  );

  return (
    <>
      <PortalAppearanceEditor
        key={activeCategory?.id ?? 'empty'}
        activeCategory={activeCategory}
        categoryOptions={categoryOptions}
        onSelectCategory={(nextId, isDirty) => {
          if (isDirty) {
            setPendingSwitchCatId(nextId);
          } else {
            setSelectedCatId(nextId);
          }
        }}
        onUploadMedia={onUploadMedia}
        onDeleteMedia={onDeleteMedia}
        onInvalidate={onInvalidate}
      />

      <SMSConfirmationDialog
        visible={Boolean(pendingSwitchCatId)}
        title="Discard Unsaved Changes?"
        message="You have unsaved media or alt-text changes for this category. Switch category anyway?"
        confirmLabel="Switch Category"
        cancelLabel="Stay Here"
        destructive
        onCancel={() => setPendingSwitchCatId(null)}
        onConfirm={() => {
          if (pendingSwitchCatId) {
            setSelectedCatId(pendingSwitchCatId);
          }
          setPendingSwitchCatId(null);
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 14,
  },
  headerCard: {
    padding: 14,
    gap: 10,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  selectorRow: {
    gap: 10,
    marginTop: 4,
  },
  topSaveActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  mediaCard: {
    padding: 14,
    gap: 12,
  },
  mediaHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  mediaTitleWrap: {
    flex: 1,
    gap: 3,
  },
  mediaBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  thumbPreviewBox: {
    maxWidth: 200,
    width: '100%',
    alignSelf: 'center',
  },
  emptyDropzone: {
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  filledPreview: {
    borderWidth: 1,
    overflow: 'hidden',
    width: '100%',
  },
  pickerActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  altGroup: {
    gap: 5,
  },
  altLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusFooterCard: {
    padding: 12,
  },
  syncStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  previewCard: {
    padding: 14,
    gap: 12,
  },
  previewHeader: {
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
