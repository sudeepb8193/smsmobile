import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Check, ChevronDown, ChevronRight } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSBadge, SMSButton } from '@/components/ui';
import type { ModulePermissionItem } from '../types';

export interface StaffPermissionSubgroup {
  id: string;
  title: string;
  description: string;
  keys: readonly string[];
}

export const MODULE_05_STAFF_GROUPS: readonly StaffPermissionSubgroup[] = [
  {
    id: 'identity',
    title: '1. Employee Profile & Identity',
    description: 'Core staff records, status management, notes, and commission profile rules.',
    keys: [
      'staff.view',
      'staff.profile.view',
      'staff.create',
      'staff.profile.edit',
      'staff.profile.edit_own',
      'staff.delete',
      'staff.status.manage',
      'staff.notes.view',
      'staff.notes.edit',
      'staff.commission.view',
      'staff.commission.edit',
    ],
  },
  {
    id: 'personal',
    title: '2. Personal & Contact Details',
    description: 'Confidential address, phone, date of birth, and personal contact fields.',
    keys: ['staff.personal.view', 'staff.personal.edit', 'staff.personal.edit_own'],
  },
  {
    id: 'emergency',
    title: '3. Emergency Contact',
    description: 'Next-of-kin and emergency notification details.',
    keys: [
      'staff.emergency_contact.view',
      'staff.emergency_contact.edit',
      'staff.emergency_contact.edit_own',
    ],
  },
  {
    id: 'employment',
    title: '4. Employment & Department History',
    description: 'Designation, hire date, tenure, and reporting hierarchy.',
    keys: ['staff.employment.view', 'staff.employment.edit'],
  },
  {
    id: 'skills',
    title: '5. Skills & Qualifications',
    description: 'Certifications, specialisations, and service skill tags.',
    keys: ['staff.skills.view', 'staff.skills.edit', 'staff.skills.edit_own'],
  },
  {
    id: 'documents',
    title: '6. Document Management',
    description: 'ID proofs, onboarding forms, uploads, verification, and deletion.',
    keys: [
      'staff.documents.view',
      'staff.documents.upload',
      'staff.documents.delete',
      'staff.documents.verify',
    ],
  },
  {
    id: 'branches',
    title: '7. Branch Assignment',
    description: 'Multi-branch transfers, home branch linking, and assignment removal.',
    keys: ['staff.branches.view', 'staff.branches.assign', 'staff.branches.remove'],
  },
];

export interface StaffPermissionGroupsProps {
  permissions: ModulePermissionItem[];
  isActionGranted: (permKey: string) => boolean;
  onTogglePermission: (moduleCode: string, permKey: string, permAction: string) => void;
  onSetKeysGranted?: (moduleCode: string, keys: readonly string[], granted: boolean) => void;
}

export function StaffPermissionGroups({
  permissions,
  isActionGranted,
  onTogglePermission,
  onSetKeysGranted,
}: StaffPermissionGroupsProps) {
  const theme = useSmsTheme();
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({
    identity: true,
  });

  const permByKey = useMemo(() => {
    const map = new Map<string, ModulePermissionItem>();
    for (const p of permissions) {
      map.set(p.key, p);
    }
    return map;
  }, [permissions]);

  const groups = useMemo(() => {
    const knownKeys = new Set<string>();
    const built = MODULE_05_STAFF_GROUPS.map((grp) => {
      const items: ModulePermissionItem[] = [];
      for (const k of grp.keys) {
        knownKeys.add(k);
        const found = permByKey.get(k);
        if (found) items.push(found);
      }
      return {
        ...grp,
        items,
      };
    }).filter((grp) => grp.items.length > 0);

    const extraItems = permissions.filter((p) => !knownKeys.has(p.key));
    if (extraItems.length > 0) {
      built.push({
        id: 'extra_utilities',
        title: 'Additional Staff Utilities & Export',
        description: 'Legacy or supplementary staff permissions.',
        keys: extraItems.map((i) => i.key),
        items: extraItems,
      });
    }
    return built;
  }, [permByKey, permissions]);

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    for (const grp of groups) next[grp.id] = true;
    setExpandedMap(next);
  };

  const collapseAll = () => {
    const next: Record<string, boolean> = {};
    for (const grp of groups) next[grp.id] = false;
    setExpandedMap(next);
  };

  const handleGroupBulk = (items: ModulePermissionItem[], grant: boolean) => {
    const keys = items.map((i) => i.key);
    if (onSetKeysGranted) {
      onSetKeysGranted('staff', keys, grant);
      return;
    }
    for (const item of items) {
      const granted = isActionGranted(item.key);
      if (grant && !granted) {
        onTogglePermission('staff', item.key, item.action);
      } else if (!grant && granted) {
        onTogglePermission('staff', item.key, item.action);
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.toolbar}>
        <Text
          style={{
            color: theme.colors.textMuted,
            fontSize: theme.typography.fontSizes.xs,
            fontWeight: theme.typography.fontWeights.semibold,
          }}
        >
          Module 05 Granular Staff Sub-Groups ({groups.length})
        </Text>
        <View style={styles.toolbarActions}>
          <SMSButton title="Expand All" variant="ghost" size="sm" onPress={expandAll} />
          <SMSButton title="Collapse All" variant="ghost" size="sm" onPress={collapseAll} />
        </View>
      </View>

      {groups.map((grp) => {
        const isExpanded = Boolean(expandedMap[grp.id]);
        const grantedCount = grp.items.filter((i) => isActionGranted(i.key)).length;
        return (
          <View
            key={grp.id}
            style={[
              styles.groupCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.md,
              },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                setExpandedMap((prev) => ({ ...prev, [grp.id]: !isExpanded }))
              }
              style={styles.groupHeader}
            >
              <View style={styles.groupTitleRow}>
                {isExpanded ? (
                  <ChevronDown size={16} color={theme.colors.primary} />
                ) : (
                  <ChevronRight size={16} color={theme.colors.textMuted} />
                )}
                <View style={styles.groupTextWrap}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontSize: theme.typography.fontSizes.sm,
                      fontWeight: theme.typography.fontWeights.bold,
                    }}
                  >
                    {grp.title}
                  </Text>
                  <Text
                    style={{
                      color: theme.colors.textMuted,
                      fontSize: theme.typography.fontSizes.xs,
                      marginTop: 2,
                    }}
                  >
                    {grp.description}
                  </Text>
                </View>
              </View>
              <SMSBadge
                label={`${grantedCount}/${grp.items.length}`}
                variant={grantedCount > 0 ? 'primary' : 'neutral'}
                size="sm"
              />
            </Pressable>

            {isExpanded ? (
              <View style={[styles.groupBody, { borderTopColor: theme.colors.borderSubtle }]}>
                <View style={styles.groupBulkRow}>
                  <SMSButton
                    title="Select All"
                    variant="outline"
                    size="sm"
                    onPress={() => handleGroupBulk(grp.items, true)}
                  />
                  <SMSButton
                    title="Clear"
                    variant="ghost"
                    size="sm"
                    onPress={() => handleGroupBulk(grp.items, false)}
                  />
                </View>

                {grp.items.map((perm) => {
                  const granted = isActionGranted(perm.key);
                  return (
                    <Pressable
                      key={perm.key}
                      testID={`staff-perm-${perm.key}`}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: granted }}
                      onPress={() => onTogglePermission('staff', perm.key, perm.action)}
                      style={[
                        styles.permRow,
                        {
                          borderColor: granted ? theme.colors.primary : theme.colors.borderSubtle,
                          backgroundColor: granted ? theme.colors.primarySoft : theme.colors.card,
                        },
                      ]}
                    >
                      <View
                        style={[
                          styles.checkbox,
                          {
                            borderColor: granted ? theme.colors.primary : theme.colors.border,
                            backgroundColor: granted ? theme.colors.primary : theme.colors.input,
                          },
                        ]}
                      >
                        {granted ? <Check size={12} color={theme.colors.onPrimary} /> : null}
                      </View>
                      <View style={styles.permInfo}>
                        <Text
                          style={{
                            color: theme.colors.textPrimary,
                            fontSize: theme.typography.fontSizes.sm,
                            fontWeight: theme.typography.fontWeights.semibold,
                          }}
                        >
                          {perm.label}
                        </Text>
                        <Text
                          style={{
                            color: theme.colors.textMuted,
                            fontSize: theme.typography.fontSizes.xs,
                            fontFamily: 'monospace',
                            marginTop: 2,
                          }}
                        >
                          {perm.key}
                        </Text>
                      </View>
                      <SMSBadge
                        label={perm.action.toUpperCase()}
                        variant={granted ? 'gold' : 'neutral'}
                        size="sm"
                      />
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
    gap: 8,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 6,
  },
  toolbarActions: {
    flexDirection: 'row',
    gap: 4,
  },
  groupCard: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  groupTitleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  groupTextWrap: {
    flex: 1,
  },
  groupBody: {
    borderTopWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  groupBulkRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  permRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permInfo: {
    flex: 1,
  },
});
