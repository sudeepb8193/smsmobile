import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Building2, Check, Plus, Store } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useBranch, usePermission, useToast } from '@/hooks';
import { OFFICIAL_ROLE_SLUGS } from '@/lib/permissions';
import { SMSBottomSheet, SMSButton, SMSMenuItem, SMSSearchInput } from '@/components';

export interface BranchSwitcherModalProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * Owner-only searchable active branch context switcher mirroring web `BranchSwitcher.jsx`.
 */
export function BranchSwitcherModal({ visible, onClose }: BranchSwitcherModalProps) {
  const router = useRouter();
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const { can, canAccessRoute } = usePermission();
  const { branches, selectedBranch, setSelectedBranch, isSuperAdmin } = useBranch();
  const [search, setSearch] = useState('');

  const isOwner = canAccessRoute({ allowedRoles: [OFFICIAL_ROLE_SLUGS.OWNER] });
  const canCreateBranch = isOwner && can('branches.create');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return branches;
    return branches.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        (b.code && b.code.toLowerCase().includes(q)),
    );
  }, [branches, search]);

  if (isSuperAdmin || !isOwner) return null;

  return (
    <SMSBottomSheet
      visible={visible}
      onClose={onClose}
      title={`Switch Branch (${branches.length})`}
    >
      <View style={styles.root}>
        <SMSSearchInput
          testID="branch-switcher-search"
          placeholder="Search branches..."
          value={search}
          onChangeText={setSearch}
          onClear={() => setSearch('')}
        />

        {filtered.length === 0 ? (
          <View style={styles.emptyBox}>
            <Store size={24} color={theme.colors.primary} />
            <Text style={{ color: theme.colors.textMuted, fontSize: 13 }}>
              No matching branches found.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {filtered.map((branch) => {
              const active = selectedBranch?.id === branch.id;
              return (
                <SMSMenuItem
                  key={branch.id}
                  testID={`branch-switcher-item-${branch.code ?? branch.id}`}
                  title={branch.name}
                  subtitle={`${branch.code ?? 'BRANCH'} • ${branch.status ?? 'active'}`}
                  badge={active ? 'Active' : undefined}
                  showChevron={!active}
                  icon={({ color, size }) =>
                    active ? <Check size={size} color={color} /> : <Building2 size={size} color={color} />
                  }
                  onPress={() => {
                    void setSelectedBranch(branch);
                    showToast({
                      variant: 'success',
                      title: 'Branch Context Updated',
                      message: `Active context switched to ${branch.name}.`,
                    });
                    onClose();
                  }}
                />
              );
            })}
          </View>
        )}

        <View style={styles.footer}>
          <SMSButton
            title="Manage All Branches"
            variant="outline"
            onPress={() => {
              onClose();
              router.push('/(staff)/branches' as never);
            }}
            fullWidth
          />
          {canCreateBranch ? (
            <SMSButton
              title="Add New Branch"
              variant="primary"
              leftIcon={<Plus size={15} color="#FFFFFF" />}
              onPress={() => {
                onClose();
                router.push('/(staff)/branches/create' as never);
              }}
              fullWidth
            />
          ) : null}
        </View>
      </View>
    </SMSBottomSheet>
  );
}

const styles = StyleSheet.create({
  root: { gap: 12 },
  list: { gap: 8 },
  emptyBox: { alignItems: 'center', justifyContent: 'center', paddingVertical: 24, gap: 8 },
  footer: { gap: 8, marginTop: 4 },
});
