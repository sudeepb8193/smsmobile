import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Key, Layers, Sparkles } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBadge, SMSCard } from '@/components/ui';
import { SMSSearchInput } from '@/components/forms';
import { SMSEmptyState } from '@/components/feedback';
import type { EffectivePermissionUnionItem } from '../types';

export interface EffectivePermissionsDrawerProps {
  effectivePermissions: EffectivePermissionUnionItem[];
  userDisplayName: string;
}

export function EffectivePermissionsDrawer({
  effectivePermissions,
  userDisplayName,
}: EffectivePermissionsDrawerProps) {
  const theme = useSmsTheme();
  const [searchQuery, setSearchQuery] = useState('');

  const groupedModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? effectivePermissions.filter(
          (p) =>
            (p.label ?? '').toLowerCase().includes(q) ||
            p.permissionKey.toLowerCase().includes(q) ||
            (p.moduleLabel ?? '').toLowerCase().includes(q),
        )
      : effectivePermissions;

    const map = new Map<string, EffectivePermissionUnionItem[]>();
    for (const perm of filtered) {
      const modKey = perm.moduleLabel || perm.moduleCode || 'General';
      const existing = map.get(modKey);
      if (existing) {
        existing.push(perm);
      } else {
        map.set(modKey, [perm]);
      }
    }
    return Array.from(map.entries());
  }, [effectivePermissions, searchQuery]);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Sparkles size={16} color={theme.colors.success} />
          <View style={styles.titleCol}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Effective Permissions (Union)
            </Text>
            <Text
              style={{
                color: theme.colors.textMuted,
                fontSize: 11,
              }}
            >
              Computed across active roles for {userDisplayName}
            </Text>
          </View>
        </View>
        <SMSBadge
          label={`${effectivePermissions.length} Grants`}
          variant="success"
          size="sm"
        />
      </View>

      <SMSSearchInput
        testID="effective-permissions-search"
        placeholder="Search permissions..."
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      {effectivePermissions.length === 0 ? (
        <SMSEmptyState
          title="No Effective Permissions"
          description="Assign an active role to grant permissions."
        />
      ) : groupedModules.length === 0 ? (
        <SMSEmptyState
          title="No Matches Found"
          description="No permissions match your current search query."
        />
      ) : (
        <View style={styles.modulesList}>
          {groupedModules.map(([modName, perms]) => (
            <SMSCard key={modName} style={styles.moduleCard}>
              <View style={[styles.moduleHeader, { borderBottomColor: theme.colors.borderSubtle }]}>
                <Layers size={14} color={theme.colors.primary} />
                <Text
                  style={{
                    color: theme.colors.textPrimary,
                    fontSize: theme.typography.fontSizes.xs,
                    fontWeight: theme.typography.fontWeights.bold,
                    flex: 1,
                  }}
                >
                  {modName.toUpperCase()}
                </Text>
                <SMSBadge label={`${perms.length}`} variant="neutral" size="sm" />
              </View>

              <View style={styles.permStack}>
                {perms.map((p) => (
                  <View
                    key={p.id || p.permissionKey}
                    style={[
                      styles.permItem,
                      {
                        borderColor: theme.colors.borderSubtle,
                        backgroundColor: theme.colors.surface,
                      },
                    ]}
                  >
                    <View style={styles.permTop}>
                      <View style={styles.permTitleRow}>
                        <Key size={12} color={theme.colors.primary} />
                        <Text
                          style={{
                            color: theme.colors.textPrimary,
                            fontSize: theme.typography.fontSizes.xs,
                            fontWeight: theme.typography.fontWeights.bold,
                            flex: 1,
                          }}
                        >
                          {p.label || p.permissionKey}
                        </Text>
                      </View>
                      <SMSBadge
                        label={String(p.action).toUpperCase()}
                        variant="neutral"
                        size="sm"
                      />
                    </View>

                    {p.description ? (
                      <Text
                        numberOfLines={2}
                        style={{
                          color: theme.colors.textMuted,
                          fontSize: 11,
                          marginTop: 3,
                        }}
                      >
                        {p.description}
                      </Text>
                    ) : null}

                    {p.grantedByRoles && p.grantedByRoles.length > 0 ? (
                      <View style={styles.grantedByRow}>
                        <Text
                          style={{
                            color: theme.colors.textMuted,
                            fontSize: 10,
                          }}
                        >
                          Granted by:
                        </Text>
                        {p.grantedByRoles.map((g) => (
                          <SMSBadge
                            key={g.roleId}
                            label={g.roleName}
                            variant={g.isPrimary ? 'primary' : 'neutral'}
                            size="sm"
                          />
                        ))}
                      </View>
                    ) : null}
                  </View>
                ))}
              </View>
            </SMSCard>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleCol: {
    flex: 1,
  },
  modulesList: {
    gap: 10,
  },
  moduleCard: {
    gap: 8,
  },
  moduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderBottomWidth: 1,
    paddingBottom: 6,
  },
  permStack: {
    gap: 8,
  },
  permItem: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
  },
  permTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  permTitleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  grantedByRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
});
