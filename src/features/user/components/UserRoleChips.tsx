import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ShieldAlert, Star, X } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBadge, SMSButton } from '@/components/ui';
import type { UserRoleRef } from '../types';

export interface UserRoleChipsProps {
  roles: UserRoleRef[];
  readOnly?: boolean;
  onMakePrimary?: (role: UserRoleRef) => void;
  onRemoveRole?: (role: UserRoleRef) => void;
  onAddRoleClick?: () => void;
}

export function UserRoleChips({
  roles,
  readOnly = false,
  onMakePrimary,
  onRemoveRole,
  onAddRoleClick,
}: UserRoleChipsProps) {
  const theme = useSmsTheme();

  if (!roles || roles.length === 0) {
    return (
      <View style={styles.emptyWrap}>
        <SMSBadge label="No Active Roles" variant="gold" size="sm" />
        {!readOnly && onAddRoleClick ? (
          <SMSButton
            title="+ Add Role"
            variant="ghost"
            size="sm"
            onPress={onAddRoleClick}
          />
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      {roles.map((r) => {
        const key = r.roleId || r.id;
        const isPrimary = Boolean(r.isPrimary);
        const isInactive = Boolean(r.isRoleInactive);

        return (
          <View
            key={key}
            style={[
              styles.chip,
              {
                backgroundColor: isPrimary
                  ? theme.colors.primary
                  : isInactive
                    ? theme.colors.goldSoft
                    : theme.colors.surface,
                borderColor: isPrimary
                  ? theme.colors.primary
                  : isInactive
                    ? theme.colors.gold
                    : theme.colors.border,
              },
            ]}
          >
            {isPrimary ? <Star size={12} color="#FDE047" /> : null}
            {isInactive ? (
              <ShieldAlert
                size={12}
                color={isPrimary ? '#FFFFFF' : theme.colors.goldText}
              />
            ) : null}

            <Text
              style={{
                color: isPrimary ? theme.colors.onPrimary : theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xs,
                fontWeight: isPrimary
                  ? theme.typography.fontWeights.bold
                  : theme.typography.fontWeights.semibold,
              }}
            >
              {r.name}
            </Text>

            {isPrimary ? (
              <View style={styles.primaryTag}>
                <Text style={styles.primaryTagText}>PRIMARY</Text>
              </View>
            ) : null}

            {!readOnly && !isPrimary && onMakePrimary ? (
              <Pressable
                testID={`make-primary-role-${key}`}
                accessibilityRole="button"
                accessibilityLabel={`Make ${r.name} primary`}
                onPress={() => onMakePrimary(r)}
                style={[styles.actionPill, { borderColor: theme.colors.border }]}
              >
                <Star size={10} color={theme.colors.primary} />
                <Text
                  style={{
                    color: theme.colors.primary,
                    fontSize: 10,
                    fontWeight: theme.typography.fontWeights.bold,
                  }}
                >
                  Primary
                </Text>
              </Pressable>
            ) : null}

            {!readOnly && onRemoveRole ? (
              <Pressable
                testID={`remove-role-${key}`}
                accessibilityRole="button"
                accessibilityLabel={`Remove role ${r.name}`}
                onPress={() => onRemoveRole(r)}
                style={styles.removeBtn}
              >
                <X
                  size={13}
                  color={isPrimary ? theme.colors.onPrimary : theme.colors.danger}
                />
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  primaryTag: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  primaryTagText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  removeBtn: {
    padding: 2,
  },
});
