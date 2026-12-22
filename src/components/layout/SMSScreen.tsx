import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { WifiOff } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import {
  CollapsibleHeaderContext,
  type CollapsibleHeaderContextValue,
} from './CollapsibleHeaderContext';
import { KeyboardAvoiding } from './KeyboardAndActions';

const HEADER_ANIM_DURATION_MS = 240;
const COLLAPSE_COOLDOWN_MS = 340;
const HIDE_SCROLL_THRESHOLD_PX = 16;
const SHOW_SCROLL_THRESHOLD_PX = 10;
const MIN_START_HIDE_Y_PX = 28;
const TOP_REVEAL_Y_PX = 10;

export interface SMSScreenProps {
  children: ReactNode;
  scrollable?: boolean;
  keyboardAware?: boolean;
  isOffline?: boolean;
  padded?: boolean;
  safeTop?: boolean;
  safeBottom?: boolean;
  collapsibleHeader?: boolean;
  header?: ReactNode;
  footer?: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

export function SMSScreen({
  children,
  scrollable = false,
  keyboardAware = false,
  isOffline = false,
  padded = true,
  safeTop = false,
  safeBottom = true,
  collapsibleHeader = true,
  header,
  footer,
  style,
  contentStyle,
}: SMSScreenProps) {
  const theme = useSmsTheme();
  const insets = useSafeAreaInsets();
  const isHeaderCollapsible = Boolean(header) && collapsibleHeader;
  const effectiveTopInset = safeTop ? 0 : insets.top;

  const [isCollapsed, setIsCollapsed] = useState(false);
  const [measuredHeaderHeight, setMeasuredHeaderHeight] = useState(0);

  const progressSv = useSharedValue(1);
  const headerHeightSv = useSharedValue(0);
  const topInsetSv = useSharedValue(effectiveTopInset);

  const headerHeightRef = useRef(0);
  const isHeaderVisibleRef = useRef(true);
  const lastScrollYRef = useRef(0);
  const lastLayoutHeightRef = useRef(0);
  const lastContentHeightRef = useRef(0);
  const accumulatedDeltaRef = useRef(0);
  const cooldownUntilRef = useRef(0);

  useEffect(() => {
    topInsetSv.value = effectiveTopInset;
  }, [effectiveTopInset, topInsetSv]);

  useEffect(() => {
    if (measuredHeaderHeight > 0) {
      headerHeightSv.value = measuredHeaderHeight;
    }
  }, [measuredHeaderHeight, headerHeightSv]);

  useEffect(() => {
    progressSv.value = withTiming(isCollapsed ? 0 : 1, {
      duration: HEADER_ANIM_DURATION_MS,
      easing: Easing.out(Easing.cubic),
    });
  }, [isCollapsed, progressSv]);

  const setHeaderVisible = useCallback((visible: boolean) => {
    if (isHeaderVisibleRef.current === visible) return;
    isHeaderVisibleRef.current = visible;
    cooldownUntilRef.current = Date.now() + COLLAPSE_COOLDOWN_MS;
    accumulatedDeltaRef.current = 0;
    setIsCollapsed(!visible);
  }, []);

  const handleHeaderLayout = useCallback((event: LayoutChangeEvent) => {
    const nextHeight = Math.round(event.nativeEvent.layout.height);
    if (nextHeight > 0 && Math.abs(nextHeight - headerHeightRef.current) > 1) {
      headerHeightRef.current = nextHeight;
      setMeasuredHeaderHeight(nextHeight);
    }
  }, []);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!isHeaderCollapsible) return;

      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
      const y = Math.max(0, contentOffset.y);
      const layoutH = layoutMeasurement.height;
      const contentH = contentSize.height;
      lastContentHeightRef.current = contentH;

      // Ignore scroll offset jumps caused by header resize animations or keyboard layout changes.
      if (
        lastLayoutHeightRef.current > 0 &&
        Math.abs(layoutH - lastLayoutHeightRef.current) > 2
      ) {
        lastLayoutHeightRef.current = layoutH;
        lastScrollYRef.current = y;
        accumulatedDeltaRef.current = 0;
        if (
          y <= TOP_REVEAL_Y_PX &&
          !isHeaderVisibleRef.current &&
          Date.now() >= cooldownUntilRef.current
        ) {
          setHeaderVisible(true);
        }
        return;
      }

      if (lastLayoutHeightRef.current === 0 && layoutH > 0) {
        lastLayoutHeightRef.current = layoutH;
      }

      const dy = y - lastScrollYRef.current;
      lastScrollYRef.current = y;

      if (y <= TOP_REVEAL_Y_PX) {
        accumulatedDeltaRef.current = 0;
        if (!isHeaderVisibleRef.current && Date.now() >= cooldownUntilRef.current) {
          setHeaderVisible(true);
        }
        return;
      }

      if (Date.now() < cooldownUntilRef.current) {
        accumulatedDeltaRef.current = 0;
        return;
      }

      // Ignore rubber-band overscroll bounce at the very bottom so header does not flicker open.
      if (layoutH > 0 && contentH > layoutH && y + layoutH >= contentH - 2 && dy < 0) {
        return;
      }

      if (
        (dy > 0 && accumulatedDeltaRef.current < 0) ||
        (dy < 0 && accumulatedDeltaRef.current > 0)
      ) {
        accumulatedDeltaRef.current = 0;
      }
      accumulatedDeltaRef.current += dy;

      const headerH = headerHeightRef.current;
      const collapsibleSpan = Math.max(0, headerH - effectiveTopInset);

      if (isHeaderVisibleRef.current) {
        const overflow = contentH - layoutH;
        const canCollapseSafely =
          headerH > 0 && overflow > Math.max(80, collapsibleSpan + 28);
        if (
          canCollapseSafely &&
          y > MIN_START_HIDE_Y_PX &&
          accumulatedDeltaRef.current >= HIDE_SCROLL_THRESHOLD_PX
        ) {
          setHeaderVisible(false);
        }
      } else if (accumulatedDeltaRef.current <= -SHOW_SCROLL_THRESHOLD_PX) {
        setHeaderVisible(true);
      }
    },
    [effectiveTopInset, isHeaderCollapsible, setHeaderVisible],
  );

  const handleContentSizeChange = useCallback(
    (_width: number, contentHeight: number) => {
      lastContentHeightRef.current = contentHeight;
      if (!isHeaderCollapsible || isHeaderVisibleRef.current) return;

      const headerH = headerHeightRef.current;
      const collapsibleSpan = Math.max(0, headerH - effectiveTopInset);
      const layoutH = lastLayoutHeightRef.current;
      if (layoutH > 0 && contentHeight <= layoutH + collapsibleSpan + 24) {
        setHeaderVisible(true);
      }
    },
    [effectiveTopInset, isHeaderCollapsible, setHeaderVisible],
  );

  const safeSpacerAnimatedStyle = useAnimatedStyle(() => {
    const measuredH = headerHeightSv.value;
    const insetH = topInsetSv.value;
    if (measuredH <= 0 || insetH <= 0) {
      return { height: 0 };
    }
    return {
      height: Math.round(insetH * (1 - progressSv.value)),
    };
  });

  const headerClipAnimatedStyle = useAnimatedStyle(() => {
    const measuredH = headerHeightSv.value;
    if (measuredH <= 0) {
      return {};
    }
    return {
      height: Math.round(measuredH * progressSv.value),
      overflow: 'hidden',
    };
  });

  const headerInnerAnimatedStyle = useAnimatedStyle(() => {
    const measuredH = headerHeightSv.value;
    if (measuredH <= 0) {
      return {
        opacity: 1,
        transform: [{ translateY: 0 }],
      };
    }
    const p = progressSv.value;
    const span = Math.max(0, measuredH - topInsetSv.value);
    const opacity = Math.min(1, Math.max(0, p * 1.15 - 0.15));
    return {
      opacity,
      transform: [{ translateY: -(1 - p) * span }],
    };
  });

  const collapsibleContextValue = useMemo<CollapsibleHeaderContextValue | null>(
    () =>
      isHeaderCollapsible
        ? {
            onScroll: handleScroll,
            onContentSizeChange: handleContentSizeChange,
            scrollEventThrottle: 16,
          }
        : null,
    [handleContentSizeChange, handleScroll, isHeaderCollapsible],
  );

  const body = scrollable ? (
    <ScrollView
      testID="sms-screen-scroll"
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      scrollEventThrottle={isHeaderCollapsible ? 16 : undefined}
      onScroll={isHeaderCollapsible ? handleScroll : undefined}
      onContentSizeChange={isHeaderCollapsible ? handleContentSizeChange : undefined}
      contentContainerStyle={[
        padded ? { padding: theme.spacing.base } : null,
        safeBottom && !footer ? { paddingBottom: Math.max(insets.bottom, theme.spacing.lg) } : null,
        contentStyle,
      ]}
    >
      {children}
    </ScrollView>
  ) : (
    <View
      style={[
        styles.flex,
        padded ? { padding: theme.spacing.base } : null,
        safeBottom && !footer ? { paddingBottom: Math.max(insets.bottom, theme.spacing.base) } : null,
        contentStyle,
      ]}
    >
      {children}
    </View>
  );

  const wrappedBody = keyboardAware ? <KeyboardAvoiding>{body}</KeyboardAvoiding> : body;

  const renderedHeader = header ? (
    isHeaderCollapsible ? (
      <>
        <Animated.View
          pointerEvents="none"
          style={[
            { backgroundColor: theme.colors.background },
            safeSpacerAnimatedStyle,
          ]}
        />
        <Animated.View
          testID="sms-screen-header-container"
          accessibilityState={{ expanded: !isCollapsed }}
          pointerEvents={isCollapsed ? 'none' : 'auto'}
          style={headerClipAnimatedStyle}
        >
          <Animated.View
            onLayout={handleHeaderLayout}
            style={[styles.headerInner, headerInnerAnimatedStyle]}
          >
            {header}
          </Animated.View>
        </Animated.View>
        {isCollapsed ? (
          <StatusBar style={theme.isDark ? 'light' : 'dark'} animated />
        ) : null}
      </>
    ) : (
      header
    )
  ) : null;

  return (
    <CollapsibleHeaderContext.Provider value={collapsibleContextValue}>
      <View
        style={[
          styles.flex,
          {
            backgroundColor: theme.colors.background,
            paddingTop: safeTop ? insets.top : 0,
          },
          style,
        ]}
      >
        {renderedHeader}
        {isOffline ? (
          <View
            accessibilityRole="alert"
            style={[
              styles.offlineBanner,
              {
                backgroundColor: theme.colors.warningSoft,
                borderBottomColor: theme.colors.warning,
              },
            ]}
          >
            <WifiOff size={14} color={theme.colors.warning} />
            <Text
              style={{
                marginLeft: 8,
                color: theme.colors.warning,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: theme.typography.fontWeights.semibold,
              }}
            >
              You are offline. Changes may not sync until connection is restored.
            </Text>
          </View>
        ) : null}
        {wrappedBody}
        {footer}
      </View>
    </CollapsibleHeaderContext.Provider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  headerInner: {
    flexShrink: 0,
  },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
});
