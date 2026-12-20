import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { X } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSIconButton } from './SMSIconButton';

export interface SMSModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  dismissOnBackdropPress?: boolean;
  showCloseButton?: boolean;
  children: ReactNode;
  footer?: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

export function SMSModal({
  visible,
  onClose,
  title,
  subtitle,
  dismissOnBackdropPress = true,
  showCloseButton = true,
  children,
  footer,
  contentStyle,
  testID,
}: SMSModalProps) {
  const theme = useSmsTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.root}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close dialog"
          style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]}
          onPress={dismissOnBackdropPress ? onClose : undefined}
        />

        <View
          testID={testID}
          accessibilityViewIsModal
          style={[
            styles.dialog,
            theme.shadows.lg,
            {
              backgroundColor: theme.colors.card,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.xl,
            },
            contentStyle,
          ]}
        >
          {(title || showCloseButton) ? (
            <View style={styles.header}>
              <View style={styles.headerText}>
                {title ? (
                  <Text
                    style={[
                      styles.title,
                      {
                        color: theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.lg,
                        fontWeight: theme.typography.fontWeights.bold,
                      },
                    ]}
                  >
                    {title}
                  </Text>
                ) : null}
                {subtitle ? (
                  <Text
                    style={[
                      styles.subtitle,
                      {
                        color: theme.colors.textSecondary,
                        fontSize: theme.typography.fontSizes.sm,
                      },
                    ]}
                  >
                    {subtitle}
                  </Text>
                ) : null}
              </View>

              {showCloseButton ? (
                <SMSIconButton
                  size="sm"
                  variant="ghost"
                  accessibilityLabel="Close modal"
                  onPress={onClose}
                  icon={<X size={18} color={theme.colors.textSecondary} />}
                />
              ) : null}
            </View>
          ) : null}

          <View style={styles.body}>{children}</View>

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
  root: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  backdrop: { ...StyleSheet.absoluteFill },
  dialog: { width: '100%', maxWidth: 440, borderWidth: 1, padding: 20 },
  header: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 },
  headerText: { flex: 1, marginRight: 12 },
  title: { marginBottom: 2 },
  subtitle: { marginTop: 2, lineHeight: 18 },
  body: { width: '100%' },
  footer: { marginTop: 18, paddingTop: 14, borderTopWidth: 1 },
});
