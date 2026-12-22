import type { ReactElement, ReactNode } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
  type FlatListProps,
  type ListRenderItem,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSmsTheme } from '@/theme';
import { SMSButton, SMSSkeletonCard } from '@/components/ui';
import { SMSEmptyState, SMSErrorState } from '@/components/feedback';
import { normalizeApiError } from '@/lib/api/errors';
import { useCollapsibleHeaderScroll } from './CollapsibleHeaderContext';

export interface SMSInfiniteListProps<TItem> {
  data: readonly TItem[];
  renderItem: ListRenderItem<TItem>;
  keyExtractor: (item: TItem, index: number) => string;
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  isRefetching?: boolean;
  isFetchingNextPage?: boolean;
  isFetchNextPageError?: boolean;
  hasNextPage?: boolean;
  totalCount?: number;
  onLoadMore?: () => void;
  onRefresh?: () => void;
  onRetryNextPage?: () => void;
  listHeader?: ReactElement | null;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  emptyComponent?: ReactElement | null;
  errorTitle?: string;
  loadingComponent?: ReactElement | null;
  skeletonCount?: number;
  showEndReachedFooter?: boolean;
  endReachedLabel?: string;
  itemSpacing?: number;
  onEndReachedThreshold?: number;
  contentContainerStyle?: StyleProp<ViewStyle>;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  footerExtra?: ReactNode;
  onScroll?: FlatListProps<TItem>['onScroll'];
  onContentSizeChange?: FlatListProps<TItem>['onContentSizeChange'];
}

/**
 * Shared performant infinite-scroll `FlatList` for all paginated SMS mobile modules.
 * Provides skeleton initial loading, pull-to-refresh, empty/error states,
 * automatic bottom pagination, inline next-page retry, and safe-area spacing.
 */
export function SMSInfiniteList<TItem>({
  data,
  renderItem,
  keyExtractor,
  isLoading = false,
  isError = false,
  error,
  isRefetching = false,
  isFetchingNextPage = false,
  isFetchNextPageError = false,
  hasNextPage = false,
  totalCount,
  onLoadMore,
  onRefresh,
  onRetryNextPage,
  listHeader = null,
  emptyTitle = 'Nothing Here Yet',
  emptyDescription = 'No matching records were found.',
  emptyActionLabel,
  onEmptyAction,
  emptyComponent,
  errorTitle = 'Could Not Load Items',
  loadingComponent,
  skeletonCount = 3,
  showEndReachedFooter = true,
  endReachedLabel,
  itemSpacing = 12,
  onEndReachedThreshold = 0.4,
  contentContainerStyle,
  style,
  testID,
  footerExtra,
  onScroll,
  onContentSizeChange,
}: SMSInfiniteListProps<TItem>) {
  const theme = useSmsTheme();
  const insets = useSafeAreaInsets();
  const headerScroll = useCollapsibleHeaderScroll();

  const handleListScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    headerScroll?.onScroll(event);
    onScroll?.(event);
  };

  const handleListContentSizeChange = (width: number, height: number) => {
    headerScroll?.onContentSizeChange(width, height);
    onContentSizeChange?.(width, height);
  };

  const handleEndReached = () => {
    if (!hasNextPage || isFetchingNextPage || isLoading || isFetchNextPageError) {
      return;
    }
    onLoadMore?.();
  };

  const renderEmpty = () => {
    if (isLoading) {
      if (loadingComponent) return loadingComponent;
      return (
        <View testID="infinite-list-skeleton" style={styles.skeletonStack}>
          {Array.from({ length: skeletonCount }).map((_, idx) => (
            <SMSSkeletonCard key={`skeleton-${idx}`} />
          ))}
        </View>
      );
    }

    if (isError) {
      const normalized = normalizeApiError(error);
      return (
        <SMSErrorState
          title={errorTitle}
          message={normalized.message}
          errorCode={normalized.code}
          retryLabel="Retry"
          onRetry={onRefresh}
        />
      );
    }

    if (emptyComponent) return emptyComponent;

    return (
      <SMSEmptyState
        title={emptyTitle}
        description={emptyDescription}
        actionLabel={emptyActionLabel}
        onAction={onEmptyAction}
      />
    );
  };

  const renderFooter = () => {
    if (isLoading && data.length === 0) return null;

    if (isFetchingNextPage) {
      return (
        <View testID="infinite-list-loading-more" style={styles.footerLoader}>
          <ActivityIndicator size="small" color={theme.colors.primary} />
          <Text
            style={{
              marginLeft: 8,
              color: theme.colors.textSecondary,
              fontSize: theme.typography.fontSizes.xs,
              fontWeight: theme.typography.fontWeights.medium,
            }}
          >
            Loading more...
          </Text>
        </View>
      );
    }

    if (isFetchNextPageError) {
      return (
        <View
          testID="infinite-list-next-error"
          style={[
            styles.nextErrorBox,
            {
              backgroundColor: theme.colors.dangerSoft,
              borderColor: theme.colors.danger,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <Text
            style={{
              flex: 1,
              color: theme.colors.danger,
              fontSize: theme.typography.fontSizes.xs,
              fontWeight: theme.typography.fontWeights.medium,
            }}
          >
            Could not load the next page.
          </Text>
          {onRetryNextPage ? (
            <SMSButton
              testID="infinite-list-retry-next-button"
              title="Retry"
              size="sm"
              variant="outline"
              onPress={onRetryNextPage}
            />
          ) : null}
        </View>
      );
    }

    if (!hasNextPage && data.length > 0 && showEndReachedFooter) {
      const resolvedTotal = totalCount && totalCount > data.length ? totalCount : data.length;
      const summaryText =
        endReachedLabel ??
        (resolvedTotal === data.length
          ? `Showing all ${data.length} ${data.length === 1 ? 'item' : 'items'}`
          : `Showing ${data.length} of ${resolvedTotal} items`);

      return (
        <View testID="infinite-list-end" style={styles.endFooter}>
          <Text
            style={{
              color: theme.colors.textMuted,
              fontSize: theme.typography.fontSizes.xs,
            }}
          >
            {summaryText}
          </Text>
          {footerExtra}
        </View>
      );
    }

    return footerExtra ? <View style={styles.endFooter}>{footerExtra}</View> : null;
  };

  return (
    <FlatList
      testID={testID}
      style={[styles.flex, style]}
      data={isLoading && data.length === 0 ? [] : data}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      initialNumToRender={10}
      maxToRenderPerBatch={10}
      windowSize={7}
      onEndReachedThreshold={onEndReachedThreshold}
      onEndReached={handleEndReached}
      scrollEventThrottle={headerScroll?.scrollEventThrottle ?? 16}
      onScroll={headerScroll || onScroll ? handleListScroll : undefined}
      onContentSizeChange={
        headerScroll || onContentSizeChange ? handleListContentSizeChange : undefined
      }
      refreshControl={
        onRefresh ? (
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={onRefresh}
            tintColor={theme.colors.primary}
            colors={[theme.colors.primary]}
          />
        ) : undefined
      }
      ItemSeparatorComponent={() => <View style={{ height: itemSpacing }} />}
      ListHeaderComponent={listHeader ?? undefined}
      ListHeaderComponentStyle={listHeader ? { marginBottom: itemSpacing } : undefined}
      ListEmptyComponent={renderEmpty}
      ListFooterComponent={renderFooter}
      contentContainerStyle={[
        {
          padding: theme.spacing.base,
          paddingBottom: Math.max(insets.bottom + 16, theme.spacing.xl),
          flexGrow: data.length === 0 ? 1 : undefined,
        },
        contentContainerStyle,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  skeletonStack: { gap: 12 },
  footerLoader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  nextErrorBox: {
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  endFooter: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
});
