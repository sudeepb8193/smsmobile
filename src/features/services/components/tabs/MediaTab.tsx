import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Image as ImageIcon,
  ImagePlus,
  Info,
  Shuffle,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import { runtimeConfig } from '@/config';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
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
import {
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSIconButton,
  SMSInput,
} from '@/components/ui';
import { useServiceMutations } from '../../hooks/useServices';
import type { ServiceMediaType, ServiceRecord } from '../../types';

export interface MediaTabProps {
  service: ServiceRecord;
  organizationId?: string | null;
  canEdit: boolean;
}

function PreviewImage({
  url,
  aspectRatio,
}: {
  url?: string | null;
  aspectRatio: number;
}) {
  const theme = useSmsTheme();
  const source = useResolvedImageSource(url ?? '');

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

export function MediaTab({ service, organizationId, canEdit }: MediaTabProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const mutations = useServiceMutations(organizationId);
  const isDev = runtimeConfig.env === 'development';

  const mediaList = service.serviceMedia ?? [];
  const thumbnail = mediaList.find((m) => m.mediaType === 'thumbnail') ?? null;
  const gallery = mediaList
    .filter((m) => m.mediaType === 'gallery')
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const categoryThumb =
    service.category?.serviceCategoryMedia?.find(
      (m) => m.mediaType === 'thumbnail',
    )?.mediaUrl ||
    service.category?.media?.find((m) => m.mediaType === 'thumbnail')
      ?.mediaUrl ||
    '';

  const [thumbnailAlt, setThumbnailAlt] = useState(
    () => thumbnail?.altText ?? '',
  );
  const [galleryAlt, setGalleryAlt] = useState('');
  const [deletingMediaId, setDeletingMediaId] = useState<string | null>(null);
  const [uploadingType, setUploadingType] = useState<ServiceMediaType | null>(
    null,
  );

  const buildMultipartFormData = (
    file: LocalMediaFile,
    mediaType: ServiceMediaType,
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
    return fd;
  };

  const handlePickedAsset = async (
    mediaType: ServiceMediaType,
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

    const resolvedAlt =
      mediaType === 'thumbnail'
        ? thumbnailAlt.trim() || `${service.name} thumbnail`
        : galleryAlt.trim() || `${service.name} gallery photo`;

    try {
      setUploadingType(mediaType);
      if (isDev) {
        const uploaded = await uploadMedia(localFile, 'services');
        const nextUrl = uploaded.url || uploaded.fileUrl;
        await mutations.uploadServiceMedia.mutateAsync({
          serviceId: service.id,
          payload: {
            mediaType,
            mediaUrl: nextUrl,
            altText: resolvedAlt,
          },
        });
      } else {
        await mutations.uploadServiceMedia.mutateAsync({
          serviceId: service.id,
          payload: buildMultipartFormData(localFile, mediaType, resolvedAlt),
        });
      }
      if (mediaType === 'gallery') {
        setGalleryAlt('');
      }
    } catch {
      // Handled by mutation toast
    } finally {
      setUploadingType(null);
    }
  };

  const handleUploadSample = async (mediaType: ServiceMediaType) => {
    const sampleUrl =
      mediaType === 'thumbnail'
        ? getRandomPicsumUrl(null, 600, 600)
        : getRandomPicsumUrl(null, 1000, 750);
    const resolvedAlt =
      mediaType === 'thumbnail'
        ? thumbnailAlt.trim() || `${service.name} thumbnail`
        : galleryAlt.trim() || `${service.name} gallery photo`;

    try {
      setUploadingType(mediaType);
      await mutations.uploadServiceMedia.mutateAsync({
        serviceId: service.id,
        payload: {
          mediaType,
          mediaUrl: sampleUrl,
          altText: resolvedAlt,
        },
      });
      if (mediaType === 'gallery') setGalleryAlt('');
    } catch {
      // Handled by mutation toast
    } finally {
      setUploadingType(null);
    }
  };

  const handleSaveThumbnailAlt = async () => {
    if (!thumbnail) return;
    if (thumbnailAlt.trim() === (thumbnail.altText ?? '').trim()) return;
    try {
      await mutations.updateServiceMedia.mutateAsync({
        serviceId: service.id,
        mediaId: thumbnail.id,
        dto: { altText: thumbnailAlt.trim() },
      });
    } catch {
      // Toast handled in mutation
    }
  };

  const handleMoveGalleryItem = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= gallery.length) return;
    const reordered = [...gallery];
    const [moved] = reordered.splice(index, 1);
    if (!moved) return;
    reordered.splice(targetIndex, 0, moved);
    await mutations.reorderGallery.mutateAsync({
      serviceId: service.id,
      mediaIds: reordered.map((m) => m.id),
    });
  };

  const handleDeleteConfirm = async () => {
    if (!deletingMediaId) return;
    try {
      await mutations.deleteServiceMedia.mutateAsync({
        serviceId: service.id,
        mediaId: deletingMediaId,
      });
      setDeletingMediaId(null);
    } catch {
      // Toast handled in mutation
    }
  };

  return (
    <View testID="service-media-tab" style={styles.container}>
      {/* SECTION 1: THUMBNAIL */}
      <SMSCard variant="elevated" style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.titleLeft}>
            <ImageIcon size={16} color={theme.colors.primary} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Service Primary Thumbnail
            </Text>
          </View>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: 10,
              fontFamily: 'monospace',
            }}
          >
            400x400px (1:1)
          </Text>
        </View>

        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            lineHeight: 17,
          }}
        >
          Displayed on search results, category menus, customer booking cards, and POS selection tiles.
        </Text>

        <PreviewImage url={thumbnail?.mediaUrl} aspectRatio={1} />

        {canEdit ? (
          <View style={styles.uploadRow}>
            <SMSButton
              testID="media-thumb-library-btn"
              title="Library"
              variant="outline"
              size="sm"
              loading={uploadingType === 'thumbnail'}
              leftIcon={<ImagePlus size={14} color={theme.colors.primary} />}
              onPress={() =>
                void pickImageFromLibrary().then((asset) =>
                  handlePickedAsset('thumbnail', asset),
                )
              }
              style={styles.flex1}
            />
            <SMSButton
              testID="media-thumb-camera-btn"
              title="Camera"
              variant="outline"
              size="sm"
              loading={uploadingType === 'thumbnail'}
              leftIcon={<Camera size={14} color={theme.colors.primary} />}
              onPress={() =>
                void captureImageWithCamera().then((asset) =>
                  handlePickedAsset('thumbnail', asset),
                )
              }
              style={styles.flex1}
            />
            {isDev ? (
              <SMSButton
                testID="media-thumb-sample-btn"
                title="Sample"
                variant="secondary"
                size="sm"
                loading={uploadingType === 'thumbnail'}
                leftIcon={<Shuffle size={14} color={theme.colors.primary} />}
                onPress={() => void handleUploadSample('thumbnail')}
                style={styles.flex1}
              />
            ) : null}
          </View>
        ) : null}

        <SMSInput
          testID="media-thumb-alt-input"
          label="Thumbnail Alt Text (Accessibility & SEO)"
          placeholder="e.g. Master stylist applying balayage highlights"
          value={thumbnailAlt}
          onChangeText={setThumbnailAlt}
          maxLength={150}
          disabled={!canEdit}
          onBlur={() => void handleSaveThumbnailAlt()}
          helperText="Describe the image content for screen readers and SEO"
        />

        {thumbnail && canEdit ? (
          <View style={styles.uploadRow}>
            <SMSButton
              title="Save Alt Text"
              variant="outline"
              size="sm"
              loading={mutations.updateServiceMedia.isPending}
              onPress={() => void handleSaveThumbnailAlt()}
              style={styles.flex1}
            />
            <SMSButton
              testID="media-thumb-delete-btn"
              title="Remove Thumbnail"
              variant="danger"
              size="sm"
              leftIcon={<Trash2 size={14} color={theme.colors.onPrimary} />}
              onPress={() => setDeletingMediaId(thumbnail.id)}
              style={styles.flex1}
            />
          </View>
        ) : null}

        {!thumbnail ? (
          <View
            style={[
              styles.fallbackBanner,
              {
                backgroundColor: theme.colors.warningSoft,
                borderColor: theme.colors.warning,
                borderRadius: theme.radius.lg,
              },
            ]}
          >
            <Info size={16} color={theme.colors.warning} />
            <Text
              style={{
                flex: 1,
                color: theme.colors.warning,
                fontSize: theme.typography.fontSizes.xs,
                lineHeight: 17,
              }}
            >
              <Text style={{ fontWeight: '700' }}>
                Automatic Media Fallback:{' '}
              </Text>
              No direct service thumbnail uploaded. The customer booking portal will display the parent category thumbnail{' '}
              {categoryThumb
                ? '(Category image available).'
                : '(or default system placeholder).'}
            </Text>
          </View>
        ) : null}
      </SMSCard>

      {/* SECTION 2: SHOWCASE GALLERY */}
      <SMSCard variant="elevated" style={styles.card}>
        <View style={styles.headerRow}>
          <View style={styles.titleLeft}>
            <Sparkles size={16} color={theme.colors.primary} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Service Showcase Gallery ({gallery.length})
            </Text>
          </View>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: 10,
              fontFamily: 'monospace',
            }}
          >
            800x600px+ (4:3)
          </Text>
        </View>

        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            lineHeight: 17,
          }}
        >
          Display before/after results and treatment photos on the customer portal service detail page. Reorder items to change carousel sequence.
        </Text>

        {canEdit ? (
          <View style={styles.galleryAddBox}>
            <SMSInput
              testID="media-gallery-alt-input"
              label="Next Gallery Image Alt Text"
              placeholder="Optional caption for the new gallery image"
              value={galleryAlt}
              onChangeText={setGalleryAlt}
              maxLength={150}
            />
            <View style={styles.uploadRow}>
              <SMSButton
                testID="media-gallery-library-btn"
                title="Add Photo"
                variant="outline"
                size="sm"
                loading={uploadingType === 'gallery'}
                leftIcon={<ImagePlus size={14} color={theme.colors.primary} />}
                onPress={() =>
                  void pickImageFromLibrary().then((asset) =>
                    handlePickedAsset('gallery', asset),
                  )
                }
                style={styles.flex1}
              />
              <SMSButton
                testID="media-gallery-camera-btn"
                title="Camera"
                variant="outline"
                size="sm"
                loading={uploadingType === 'gallery'}
                leftIcon={<Camera size={14} color={theme.colors.primary} />}
                onPress={() =>
                  void captureImageWithCamera().then((asset) =>
                    handlePickedAsset('gallery', asset),
                  )
                }
                style={styles.flex1}
              />
              {isDev ? (
                <SMSButton
                  testID="media-gallery-sample-btn"
                  title="Sample"
                  variant="secondary"
                  size="sm"
                  loading={uploadingType === 'gallery'}
                  leftIcon={<Shuffle size={14} color={theme.colors.primary} />}
                  onPress={() => void handleUploadSample('gallery')}
                  style={styles.flex1}
                />
              ) : null}
            </View>
          </View>
        ) : null}

        {gallery.length === 0 ? (
          <View
            style={[
              styles.emptyGalleryBox,
              {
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
              No gallery images added yet. Upload treatment photos to build customer confidence before booking.
            </Text>
          </View>
        ) : (
          <View style={styles.galleryList}>
            {gallery.map((item, idx) => (
              <View
                key={item.id}
                testID={`media-gallery-card-${item.id}`}
                style={[
                  styles.galleryCard,
                  {
                    backgroundColor: theme.colors.background,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.lg,
                  },
                ]}
              >
                <PreviewImage url={item.mediaUrl} aspectRatio={4 / 3} />
                <View style={styles.galleryMeta}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.xs,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    #{idx + 1} • {item.altText || 'No alt text provided'}
                  </Text>

                  {canEdit ? (
                    <View style={styles.galleryActions}>
                      <View style={styles.reorderBtns}>
                        <SMSIconButton
                          testID={`media-gallery-up-${item.id}`}
                          accessibilityLabel="Move gallery item up"
                          variant="outline"
                          disabled={
                            idx === 0 || mutations.reorderGallery.isPending
                          }
                          onPress={() => void handleMoveGalleryItem(idx, -1)}
                          icon={
                            <ArrowUp size={15} color={theme.colors.primary} />
                          }
                        />
                        <SMSIconButton
                          testID={`media-gallery-down-${item.id}`}
                          accessibilityLabel="Move gallery item down"
                          variant="outline"
                          disabled={
                            idx === gallery.length - 1 ||
                            mutations.reorderGallery.isPending
                          }
                          onPress={() => void handleMoveGalleryItem(idx, 1)}
                          icon={
                            <ArrowDown size={15} color={theme.colors.primary} />
                          }
                        />
                      </View>
                      <SMSIconButton
                        testID={`media-gallery-delete-${item.id}`}
                        accessibilityLabel="Delete gallery photo"
                        variant="outline"
                        onPress={() => setDeletingMediaId(item.id)}
                        icon={<Trash2 size={15} color={theme.colors.danger} />}
                      />
                    </View>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        )}
      </SMSCard>

      <SMSConfirmationDialog
        testID="media-delete-dialog"
        visible={Boolean(deletingMediaId)}
        title="Delete Image"
        message="Are you sure you want to remove this media image from the service catalog?"
        confirmLabel="Delete Image"
        destructive
        loading={mutations.deleteServiceMedia.isPending}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => setDeletingMediaId(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 14 },
  card: { gap: 12 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  emptyDropzone: {
    width: '100%',
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filledPreview: {
    width: '100%',
    overflow: 'hidden',
    borderWidth: 1,
  },
  uploadRow: { flexDirection: 'row', gap: 8 },
  flex1: { flex: 1 },
  fallbackBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderWidth: 1,
  },
  galleryAddBox: { gap: 10 },
  emptyGalleryBox: {
    padding: 20,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  galleryList: { gap: 12 },
  galleryCard: {
    overflow: 'hidden',
    borderWidth: 1,
  },
  galleryMeta: { padding: 12, gap: 10 },
  galleryActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reorderBtns: { flexDirection: 'row', gap: 8 },
});
