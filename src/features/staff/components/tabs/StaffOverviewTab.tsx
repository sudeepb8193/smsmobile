import { StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  Award,
  Briefcase,
  Building2,
  CheckCircle2,
  FileText,
  Link,
  PhoneCall,
  Unlink,
  User,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { SMSBadge, SMSButton, SMSCard } from '@/components/ui';
import type { StaffRecord } from '../../types';

export type StaffDetailTabKey =
  | 'overview'
  | 'contact'
  | 'employment'
  | 'skills'
  | 'documents'
  | 'branches';

export interface StaffOverviewTabProps {
  staff: StaffRecord;
  onOpenLinkModal: () => void;
  onUnlinkUser: () => void;
  onTabChange: (tab: StaffDetailTabKey) => void;
  unlinking?: boolean;
}

export function StaffOverviewTab({
  staff,
  onOpenLinkModal,
  onUnlinkUser,
  onTabChange,
  unlinking = false,
}: StaffOverviewTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission(staff.homeBranchId);

  const current = staff.currentEmployment ?? {};
  const emergencyList =
    staff.emergencyContacts ?? staff.staffEmergencyContacts ?? [];
  const primaryEmergency =
    emergencyList.find((c) => c.priority === 'primary') ?? emergencyList[0];

  const canLink = can('staff.manage') || can('staff.link_user');
  const skillTagsCount = (staff.qualifications ?? []).filter(
    (q) => q.recordType === 'skill_tag',
  ).length;
  const formalCertificatesCount = (staff.qualifications ?? []).filter(
    (q) => q.recordType === 'formal_qualification',
  ).length;
  const activeDocumentsCount = (staff.documents ?? []).filter(
    (d) => d.status === 'active',
  ).length;
  const hasNationalId = Boolean(staff.contacts?.hasNationalId);

  return (
    <View style={styles.container}>
      {staff.hasMissingEmergencyContact ? (
        <SMSCard
          style={[
            styles.alertCard,
            {
              backgroundColor: theme.colors.warningSoft,
              borderColor: theme.colors.warning,
            },
          ]}
        >
          <View style={styles.alertRow}>
            <AlertTriangle size={18} color={theme.colors.warning} />
            <View style={styles.alertText}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Missing Emergency Contact
              </Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                This active employee has no designated emergency contact on record.
              </Text>
            </View>
            {(can('staff_emergency.create') || can('staff_emergency.manage')) ? (
              <SMSButton
                testID="overview-add-emergency-btn"
                title="Add Contact"
                variant="outline"
                size="sm"
                onPress={() => onTabChange('contact')}
              />
            ) : null}
          </View>
        </SMSCard>
      ) : null}

      {(staff.expiringQualificationsCount ?? 0) > 0 ? (
        <SMSCard
          style={[
            styles.alertCard,
            {
              backgroundColor: theme.colors.dangerSoft,
              borderColor: theme.colors.danger,
            },
          ]}
        >
          <View style={styles.alertRow}>
            <AlertTriangle size={18} color={theme.colors.danger} />
            <View style={styles.alertText}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.xs,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Qualifications Expiring Soon or Expired
              </Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 11 }}>
                {staff.expiringQualificationsCount} certificate(s) require renewal attention.
              </Text>
            </View>
            {can('staff_qualification.view') ? (
              <SMSButton
                title="View"
                variant="outline"
                size="sm"
                onPress={() => onTabChange('skills')}
              />
            ) : null}
          </View>
        </SMSCard>
      ) : null}

      {/* Current Position */}
      <SMSCard style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <Briefcase size={16} color={theme.colors.primary} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Current Position
            </Text>
          </View>
          <SMSButton
            title="Timeline"
            variant="ghost"
            size="sm"
            onPress={() => onTabChange('employment')}
          />
        </View>

        <View style={styles.kvList}>
          <View style={styles.kvRow}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              Designation:
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 12,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {current.designation || staff.currentDesignation || 'Staff Member'}
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              Department:
            </Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
              {current.department || staff.currentDepartment || 'Operations'}
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              Employment Type:
            </Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
              {String(current.employmentType || 'full_time').replace('_', '-')}
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              Joined Date:
            </Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
              {current.joiningDate
                ? new Date(current.joiningDate).toLocaleDateString()
                : new Date(staff.createdAt).toLocaleDateString()}
            </Text>
          </View>
        </View>
      </SMSCard>

      {/* Branch Scope */}
      <SMSCard style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <Building2 size={16} color={theme.colors.success} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Branch Scope
            </Text>
          </View>
          <SMSButton
            title="Manage"
            variant="ghost"
            size="sm"
            onPress={() => onTabChange('branches')}
          />
        </View>

        <View style={styles.kvList}>
          <View style={styles.kvRow}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              Home Branch:
            </Text>
            <SMSBadge
              label={staff.homeBranch?.name || 'Primary'}
              variant="primary"
              size="sm"
            />
          </View>
          {staff.homeBranch?.code ? (
            <View style={styles.kvRow}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                Branch Code:
              </Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                {staff.homeBranch.code}
              </Text>
            </View>
          ) : null}
          <View style={styles.kvRow}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              Secondary Branches:
            </Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
              {(staff.branchAssignments ?? []).filter(
                (b) => b.assignmentType === 'secondary' && !b.effectiveTo,
              ).length}{' '}
              active
            </Text>
          </View>
        </View>
      </SMSCard>

      {/* Linked Login Account */}
      <SMSCard testID="overview-login-account-card" style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <User size={16} color={theme.colors.primary} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Login Account
            </Text>
          </View>
        </View>

        {staff.user ? (
          <View style={styles.accountBody}>
            <View style={styles.userRow}>
              <CheckCircle2 size={15} color={theme.colors.success} />
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 13,
                  fontWeight: theme.typography.fontWeights.semibold,
                  flex: 1,
                }}
              >
                {staff.user.displayName || staff.user.email}
              </Text>
              <SMSBadge
                label={staff.user.status || 'active'}
                variant={staff.user.status === 'active' ? 'success' : 'neutral'}
                size="sm"
              />
            </View>
            {staff.user.email ? (
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                {staff.user.email}
              </Text>
            ) : null}
            {canLink ? (
              <SMSButton
                testID="overview-unlink-user-btn"
                title="Unlink Account"
                variant="outline"
                size="sm"
                leftIcon={<Unlink size={13} color={theme.colors.danger} />}
                loading={unlinking}
                onPress={onUnlinkUser}
              />
            ) : null}
          </View>
        ) : (
          <View style={styles.accountBody}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              This employee has an independent HR record without a linked system login.
            </Text>
            {canLink ? (
              <SMSButton
                testID="overview-link-user-btn"
                title="Link Login Account"
                variant="outline"
                size="sm"
                leftIcon={<Link size={13} color={theme.colors.primary} />}
                onPress={onOpenLinkModal}
              />
            ) : null}
          </View>
        )}
      </SMSCard>

      {/* Primary Emergency Contact Summary */}
      <SMSCard style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <PhoneCall size={16} color={theme.colors.warning} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Primary Emergency Contact
            </Text>
          </View>
          <SMSButton
            title="All Contacts"
            variant="ghost"
            size="sm"
            onPress={() => onTabChange('contact')}
          />
        </View>
        {primaryEmergency ? (
          <View style={styles.kvList}>
            <View style={styles.kvRow}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                Name:
              </Text>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 12,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {primaryEmergency.contactName}
              </Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                Relationship:
              </Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                {primaryEmergency.relationship || 'Emergency'}
              </Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                Phone:
              </Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                {primaryEmergency.phoneNumber}
              </Text>
            </View>
          </View>
        ) : (
          <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
            No emergency contact registered yet.
          </Text>
        )}
      </SMSCard>

      {/* Skills & Qualifications Summary */}
      <SMSCard testID="overview-skills-summary-card" style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <Award size={16} color={theme.colors.info} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Skills & Qualifications
            </Text>
          </View>
          <SMSButton
            testID="overview-skills-view-btn"
            title="View"
            variant="ghost"
            size="sm"
            onPress={() => onTabChange('skills')}
          />
        </View>
        <View style={styles.kvList}>
          <View style={styles.kvRow}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              Skill Tags:
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 12,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {skillTagsCount}
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              Formal Certificates:
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 12,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {formalCertificatesCount}
            </Text>
          </View>
        </View>
      </SMSCard>

      {/* HR Documents Summary */}
      <SMSCard testID="overview-documents-summary-card" style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <FileText size={16} color={theme.colors.success} />
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              HR Documents
            </Text>
          </View>
          <SMSButton
            testID="overview-documents-manage-btn"
            title="Manage"
            variant="ghost"
            size="sm"
            onPress={() => onTabChange('documents')}
          />
        </View>
        <View style={styles.kvList}>
          <View style={styles.kvRow}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              Active Documents:
            </Text>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: 12,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              {activeDocumentsCount}
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
              National ID on File:
            </Text>
            <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
              {hasNationalId ? 'Yes (Encrypted)' : 'Not Provided'}
            </Text>
          </View>
        </View>
      </SMSCard>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  alertCard: { borderWidth: 1 },
  alertRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  alertText: { flex: 1, gap: 2 },
  card: { gap: 10 },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  kvList: { gap: 6 },
  kvRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  accountBody: { gap: 8 },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
