import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSIconButton } from './SMSIconButton';

export interface SMSBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  scrollable?: boolean;
  maxHeightPercent?: `${number}%`;
  children: ReactNode;
  footer?: ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SMSBottomSheet({
  visible,
  onClose,
  title,
  subtitle,
  scrollable = true,
  maxHeightPercent = '82%',
  children,
  footer,
  style,
  testID,
}: SMSBottomSheetProps) {
  const theme = useSmsTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.root}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close bottom sheet"
          style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]}
          onPress={onClose}
        />

        <View
          testID={testID}
          accessibilityViewIsModal
          style={[
            styles.sheet,
            theme.shadows.lg,
            {
              maxHeight: maxHeightPercent,
              backgroundColor: theme.colors.card,
              borderColor: theme.colors.border,
              borderTopLeftRadius: theme.radius['2xl'],
              borderTopRightRadius: theme.radius['2xl'],
              paddingBottom: Math.max(insets.bottom, theme.spacing.base),
            },
            style,
          ]}
        >
          <View style={styles.handleWrap}>
            <View style={[styles.handle, { backgroundColor: theme.colors.border }]} />
          </View>

          {title ? (
            <View style={[styles.header, { borderBottomColor: theme.colors.borderSubtle }]}>
              <View style={styles.headerText}>
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.lg,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  {title}
                </Text>
                {subtitle ? (
                  <Text
                    style={{
                      marginTop: 2,
                      color: theme.colors.textSecondary,
                      fontSize: theme.typography.fontSizes.sm,
                    }}
                  >
                    {subtitle}
                  </Text>
                ) : null}
              </View>
              <SMSIconButton
                size="sm"
                variant="ghost"
                accessibilityLabel="Close sheet"
                onPress={onClose}
                icon={<X size={18} color={theme.colors.textSecondary} />}
              />
            </View>
          ) : null}

          {scrollable ? (
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.scrollContent}
            >
              {children}
            </ScrollView>
          ) : (
            <View style={styles.scrollContent}>{children}</View>
          )}

          {footer ? (
            <View style={[styles.footer, { borderTopColor: theme.colors.borderSubtle }]}>
              {footer}
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill },
  sheet: { width: '100%', borderTopWidth: 1, overflow: 'hidden' },
  handleWrap: { alignItems: 'center', paddingTop: 10, paddingBottom: 6 },
  handle: { width: 40, height: 4, borderRadius: 2 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  headerText: { flex: 1, marginRight: 12 },
  scrollContent: { paddingHorizontal: 20, paddingVertical: 16 },
  footer: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1 },
});
