import {
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { Search, X } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';

export interface SMSSearchInputProps extends Omit<TextInputProps, 'style'> {
  value: string;
  onChangeText: (text: string) => void;
  onClear?: () => void;
  containerStyle?: StyleProp<ViewStyle>;
}

export function SMSSearchInput({
  value,
  onChangeText,
  onClear,
  placeholder = 'Search...',
  containerStyle,
  accessibilityLabel,
  ...rest
}: SMSSearchInputProps) {
  const theme = useSmsTheme();

  return (
    <View
      style={[
        styles.container,
        {
          minHeight: theme.touchTargets.buttonHeightMd,
          borderRadius: theme.radius.pill,
          backgroundColor: theme.colors.input,
          borderColor: theme.colors.border,
        },
        containerStyle,
      ]}
    >
      <Search size={18} color={theme.colors.textMuted} style={styles.icon} />
      <TextInput
        {...rest}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={theme.colors.textMuted}
        accessibilityLabel={accessibilityLabel ?? placeholder}
        returnKeyType="search"
        style={[
          styles.input,
          { color: theme.colors.textPrimary, fontSize: theme.typography.fontSizes.md },
        ]}
      />
      {value.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => {
            onChangeText('');
            onClear?.();
          }}
          style={styles.clearBtn}
        >
          <X size={16} color={theme.colors.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, paddingHorizontal: 14 },
  icon: { marginRight: 8 },
  input: { flex: 1, paddingVertical: 10 },
  clearBtn: { padding: 4, marginLeft: 4 },
});
