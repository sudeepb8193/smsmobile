import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MapPin, Search } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSInput } from '@/components/ui';
import { customersApi } from '../api/customers.api';
import type {
  AddressAutocompleteSuggestion,
  PickedAddressFields,
} from '../types';

function createSessionToken(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface AddressAutocompleteFieldProps {
  countryCode?: string;
  onSelectAddress: (picked: PickedAddressFields) => void;
  placeholder?: string;
  testID?: string;
}

export function AddressAutocompleteField({
  countryCode = '',
  onSelectAddress,
  placeholder = 'Search street address...',
  testID,
}: AddressAutocompleteFieldProps) {
  const theme = useSmsTheme();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<
    AddressAutocompleteSuggestion[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const sessionTokenRef = useRef<string>('');

  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) return undefined;
    if (!sessionTokenRef.current) {
      sessionTokenRef.current = createSessionToken();
    }
    const timer = setTimeout(() => {
      void (async () => {
        try {
          setLoading(true);
          const list = await customersApi.fetchAddressSuggestions(
            q,
            countryCode,
            sessionTokenRef.current,
          );
          setSuggestions(Array.isArray(list) ? list : []);
          setOpen(true);
        } catch {
          setSuggestions([]);
        } finally {
          setLoading(false);
        }
      })();
    }, 350);

    return () => clearTimeout(timer);
  }, [query, countryCode]);

  const handleChangeText = (value: string) => {
    setQuery(value);
    if (value.trim().length < 3) {
      setSuggestions([]);
      setOpen(false);
    }
  };

  const handlePick = async (item: AddressAutocompleteSuggestion) => {
    const placeId = item.placeId || item.place_id;
    if (!placeId) {
      setOpen(false);
      return;
    }
    try {
      setLoading(true);
      const picked = await customersApi.fetchAddressDetails(
        placeId,
        sessionTokenRef.current || createSessionToken(),
      );
      onSelectAddress({
        ...picked,
        addressLine1:
          picked.addressLine1 || item.description || item.formattedAddress || '',
        countryCode: (picked.countryCode || countryCode || 'IN')
          .toUpperCase()
          .slice(0, 2),
      });
      setQuery(item.description || picked.addressLine1 || '');
      setOpen(false);
      sessionTokenRef.current = createSessionToken();
    } catch {
      setOpen(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <SMSInput
        testID={testID}
        label="Address Lookup (Optional)"
        value={query}
        onChangeText={handleChangeText}
        onFocus={() => {
          if (suggestions.length > 0) setOpen(true);
        }}
        placeholder={placeholder}
        leftIcon={<Search size={16} color={theme.colors.textMuted} />}
        helperText={loading ? 'Searching matching addresses...' : undefined}
      />

      {open && suggestions.length > 0 ? (
        <View
          style={[
            styles.dropdown,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          {suggestions.slice(0, 6).map((item, idx) => (
            <Pressable
              key={item.placeId || item.place_id || String(idx)}
              accessibilityRole="button"
              onPress={() => void handlePick(item)}
              style={({ pressed }) => [
                styles.optionRow,
                {
                  borderBottomColor: theme.colors.border,
                  borderBottomWidth:
                    idx === Math.min(suggestions.length, 6) - 1 ? 0 : 1,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <MapPin
                size={15}
                color={theme.colors.primary}
                style={{ marginTop: 2 }}
              />
              <Text
                style={{
                  flex: 1,
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                }}
              >
                {item.description || item.formattedAddress || 'Address match'}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 4 },
  dropdown: {
    borderWidth: 1,
    overflow: 'hidden',
    marginTop: 4,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
});
