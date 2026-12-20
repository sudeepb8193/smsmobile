import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SMSTabs, type SMSTabItem } from '@/components/ui';
import type { RolePermissionTabKey } from '../types';

const NAV_TABS: readonly SMSTabItem<RolePermissionTabKey>[] = [
  { key: 'roles', label: 'Roles & Scopes' },
  { key: 'permissions', label: 'Catalog' },
  { key: 'overrides', label: 'Staff Overrides' },
];

export interface RolePermissionNavTabsProps {
  activeTab: RolePermissionTabKey;
  onBeforeNavigate?: (targetTab: RolePermissionTabKey) => boolean;
}

export function RolePermissionNavTabs({
  activeTab,
  onBeforeNavigate,
}: RolePermissionNavTabsProps) {
  const router = useRouter();

  const handleChange = (nextTab: RolePermissionTabKey) => {
    if (nextTab === activeTab) return;
    if (onBeforeNavigate && !onBeforeNavigate(nextTab)) {
      return;
    }

    if (nextTab === 'roles') {
      router.replace('/(staff)/roles' as never);
    } else if (nextTab === 'permissions') {
      router.replace('/(staff)/roles/permissions' as never);
    } else {
      router.replace('/(staff)/roles/staff-overrides' as never);
    }
  };

  return (
    <View style={styles.container}>
      <SMSTabs
        testID="role-permission-nav-tabs"
        items={NAV_TABS}
        activeKey={activeTab}
        onChange={handleChange}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
});
