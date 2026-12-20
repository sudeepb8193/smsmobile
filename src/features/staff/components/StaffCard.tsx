import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Edit,
  Eye,
  Link,
  MoreVertical,
  Phone,
  Scissors,
  Trash2,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { SMSAvatar, SMSBadge, SMSBottomSheet, SMSCard } from '@/components/ui';
import { StaffStatusBadge } from './StaffStatusBadge';
import type { StaffRecord } from '../types';

export interface StaffCardProps {
  staff: StaffRecord;
  onPressProfile: (staff: StaffRecord) => void;
  onPressDesignations: (staff: StaffRecord) => void;
  onOpenStatusModal?: (staff: StaffRecord) => void;
  onOpenLinkModal?: (staff: StaffRecord) => void;
  onOpenDeleteModal?: (staff: StaffRecord) => void;
}

export function StaffCard({
  staff,
  onPressProfile,
  onPressDesignations,
  onOpenStatusModal,
  onOpenLinkModal,
  onOpenDeleteModal,
}: StaffCardProps) {
  const theme = useSmsTheme();
  const { can } = usePermission(staff.homeBranchId);
  const [menuOpen, setMenuOpen] = useState(false);

  const designation =
    staff.currentDesignation || staff.currentEmployment?.designation || 'Staff Member';
  const department = staff.currentDepartment || staff.currentEmployment?.department;
  const phone = staff.contacts?.personalPhone;

  const canViewProfile = can('staff.view');
  const canManageStatus =
    can('staff.manage') || can('staff.manage_status') || can('staff.update');
  const canLinkAccount = can('staff.manage') || can('staff.link_user');
  const canTerminate =
    can('staff.manage') || can('staff.delete') || can('staff.terminate');

  return (
    <>
      <SMSCard style={styles.card}>
        <View style={styles.topRow}>
          <View style={styles.topBadges}>
            <StaffStatusBadge status={staff.employmentStatus} />
            {staff.employeeCode ? (
              <SMSBadge label={staff.employeeCode} variant="neutral" size="sm" />
            ) : null}
          </View>
          <Pressable
            testID={`staff-card-menu-${staff.id}`}
            accessibilityRole="button"
            accessibilityLabel={`Actions for ${staff.fullName}`}
            onPress={() => setMenuOpen(true)}
            style={[styles.menuBtn, { borderColor: theme.colors.borderSubtle }]}
          >
            <MoreVertical size={16} color={theme.colors.textSecondary} />
          </Pressable>
        </View>

        <Pressable
          testID={`staff-card-${staff.id}`}
          onPress={() => onPressProfile(staff)}
        >
          <View style={styles.identityRow}>
            <SMSAvatar
              name={staff.fullName}
              uri={staff.profilePhotoUrl}
              size="md"
              goldRing={staff.employmentStatus === 'active'}
            />
            <View style={styles.identityText}>
              <Text
                numberOfLines={1}
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.md,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {staff.fullName}
              </Text>
              <Text
                numberOfLines={1}
                style={{
                  color: theme.colors.primary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {designation}
                {department ? (
                  <Text style={{ color: theme.colors.textMuted }}> • {department}</Text>
                ) : null}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.metaSection,
              {
                borderTopColor: theme.colors.borderSubtle,
                borderBottomColor: theme.colors.borderSubtle,
              },
            ]}
          >
            <View style={styles.metaLine}>
              <Building2 size={13} color={theme.colors.primary} />
              <Text
                numberOfLines={1}
                style={{
                  color: theme.colors.textSecondary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.semibold,
                }}
              >
                {staff.homeBranch?.name || 'Home Branch Unassigned'}
              </Text>
            </View>

            <View style={styles.metaLine}>
              <Phone size={13} color={theme.colors.primary} />
              <Text
                numberOfLines={1}
                style={{
                  color: theme.colors.textMuted,
                  fontSize: theme.typography.fontSizes.xs,
                }}
              >
                {phone || 'No phone recorded'}
              </Text>
            </View>

            {staff.hasMissingEmergencyContact ? (
              <View
                style={[
                  styles.statusBanner,
                  {
                    backgroundColor: theme.colors.warningSoft,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <AlertTriangle size={12} color={theme.colors.warning} />
                <Text
                  style={{
                    color: theme.colors.warning,
                    fontSize: 11,
                    fontWeight: theme.typography.fontWeights.semibold,
                  }}
                >
                  Missing emergency contact
                </Text>
              </View>
            ) : (
              <View
                style={[
                  styles.statusBanner,
                  {
                    backgroundColor: theme.colors.successSoft,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <CheckCircle2 size={12} color={theme.colors.success} />
                <Text
                  style={{
                    color: theme.colors.success,
                    fontSize: 11,
                    fontWeight: theme.typography.fontWeights.semibold,
                  }}
                >
                  Emergency contact verified
                </Text>
              </View>
            )}
          </View>
        </Pressable>
      </SMSCard>

      <SMSBottomSheet
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        title={staff.fullName}
      >
        <View style={styles.sheetList}>
          {canViewProfile ? (
            <>
              <Pressable
                testID={`staff-action-profile-${staff.id}`}
                onPress={() => {
                  setMenuOpen(false);
                  onPressProfile(staff);
                }}
                style={styles.sheetItem}
              >
                <Eye size={16} color={theme.colors.primary} />
                <Text style={{ color: theme.colors.textPrimary, fontSize: 14 }}>
                  View Profile
                </Text>
              </Pressable>

              <Pressable
                testID={`staff-action-designations-${staff.id}`}
                onPress={() => {
                  setMenuOpen(false);
                  onPressDesignations(staff);
                }}
                style={styles.sheetItem}
              >
                <Scissors size={16} color={theme.colors.primary} />
                <Text style={{ color: theme.colors.textPrimary, fontSize: 14 }}>
                  Services & Designations
                </Text>
              </Pressable>
            </>
          ) : null}

          {canManageStatus ? (
            <Pressable
              testID={`staff-action-status-${staff.id}`}
              onPress={() => {
                setMenuOpen(false);
                onOpenStatusModal?.(staff);
              }}
              style={styles.sheetItem}
            >
              <Edit size={16} color={theme.colors.primary} />
              <Text style={{ color: theme.colors.textPrimary, fontSize: 14 }}>
                Change Status
              </Text>
            </Pressable>
          ) : null}

          {!staff.user && canLinkAccount ? (
            <Pressable
              testID={`staff-action-link-${staff.id}`}
              onPress={() => {
                setMenuOpen(false);
                onOpenLinkModal?.(staff);
              }}
              style={styles.sheetItem}
            >
              <Link size={16} color={theme.colors.primary} />
              <Text style={{ color: theme.colors.textPrimary, fontSize: 14 }}>
                Link Login Account
              </Text>
            </Pressable>
          ) : null}

          {canTerminate ? (
            <Pressable
              testID={`staff-action-terminate-${staff.id}`}
              onPress={() => {
                setMenuOpen(false);
                onOpenDeleteModal?.(staff);
              }}
              style={styles.sheetItem}
            >
              <Trash2 size={16} color={theme.colors.danger} />
              <Text style={{ color: theme.colors.danger, fontSize: 14 }}>
                Terminate Employee
              </Text>
            </Pressable>
          ) : null}
        </View>
      </SMSBottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  topBadges: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap', flex: 1 },
  menuBtn: { borderWidth: 1, borderRadius: 999, padding: 6 },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  identityText: { flex: 1, gap: 2 },
  metaSection: { borderTopWidth: 1, borderBottomWidth: 1, paddingVertical: 10, gap: 6 },
  metaLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginTop: 2,
  },
  sheetList: { gap: 4, paddingBottom: 8 },
  sheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 6,
  },
});
