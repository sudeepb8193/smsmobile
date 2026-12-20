import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Edit, FileText, Plus, Sparkles } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { SMSEmptyState, SMSLoading } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSSwitch,
} from '@/components/ui';
import type { LeaveTypeRecord } from '../types';

export interface LeaveTypesPolicyTabProps {
  leaveTypes: LeaveTypeRecord[];
  isLoading?: boolean;
  onOpenCreateModal: () => void;
  onOpenEditModal: (leaveType: LeaveTypeRecord) => void;
  onToggleStatus: (args: {
    id: string;
    isActive: boolean;
    status: string;
  }) => Promise<unknown>;
  onSeedDefaults: () => Promise<unknown>;
  isSeeding?: boolean;
  canManage?: boolean;
}

export function LeaveTypesPolicyTab({
  leaveTypes,
  isLoading = false,
  onOpenCreateModal,
  onOpenEditModal,
  onToggleStatus,
  onSeedDefaults,
  isSeeding = false,
  canManage = false,
}: LeaveTypesPolicyTabProps) {
  const theme = useSmsTheme();
  const [seedConfirmOpen, setSeedConfirmOpen] = useState(false);

  const handleConfirmSeed = async () => {
    await onSeedDefaults();
    setSeedConfirmOpen(false);
  };

  return (
    <View testID="leave-policies-tab" style={styles.container}>
      <SMSCard style={styles.headerCard}>
        <View style={styles.titleRow}>
          <FileText size={15} color={theme.colors.primary} />
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontSize: 15,
              fontWeight: '700',
            }}
          >
            Leave Policies &amp; Accrual Rules
          </Text>
        </View>
        <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
          Configure leave entitlements, carry-forward caps, and document gates.
        </Text>

        {canManage ? (
          <View style={styles.actionsRow}>
            <SMSButton
              testID="policies-seed-defaults-btn"
              title="Seed Defaults"
              variant="outline"
              size="sm"
              loading={isSeeding}
              leftIcon={<Sparkles size={14} color={theme.colors.primary} />}
              onPress={() => setSeedConfirmOpen(true)}
              style={styles.half}
            />
            <SMSButton
              testID="policies-add-type-btn"
              title="Add Leave Type"
              variant="primary"
              size="sm"
              leftIcon={<Plus size={14} color="#FFFFFF" />}
              onPress={onOpenCreateModal}
              style={styles.half}
            />
          </View>
        ) : null}
      </SMSCard>

      {isLoading && leaveTypes.length === 0 ? (
        <SMSLoading label="Loading leave policies..." />
      ) : leaveTypes.length > 0 ? (
        <View style={styles.list}>
          {leaveTypes.map((lt) => {
            const active = lt.status
              ? lt.status === 'active'
              : (lt.isActive ?? true);
            const entitlement = Number(
              lt.annualEntitlementDays ?? lt.annualEntitlement ?? 0,
            );
            const accrual = (lt.accrualMethod ?? '').toLowerCase();
            const accrualLabel =
              accrual === 'annual_grant'
                ? 'Annual Grant'
                : accrual === 'monthly_accrual'
                  ? `${Number(lt.monthlyAccrualDays ?? lt.monthlyAccrualRate ?? 1)}d / mo`
                  : 'None';
            const docReq =
              lt.documentRequiredAfterDays !== null &&
              lt.documentRequiredAfterDays !== undefined
                ? true
                : Boolean(lt.isDocumentRequired);
            const gender = (
              lt.applicableGender ??
              lt.genderApplicability ??
              'all'
            ).toLowerCase();

            return (
              <SMSCard
                key={lt.id}
                testID={`leave-type-card-${lt.id}`}
                style={styles.card}
              >
                <View style={styles.cardTop}>
                  <View style={styles.titleWrap}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 15,
                        fontWeight: '700',
                      }}
                    >
                      {lt.name}
                    </Text>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                      Code: {lt.code}
                    </Text>
                  </View>
                  <SMSBadge
                    label={lt.isPaid ? 'Paid' : 'Unpaid'}
                    variant={lt.isPaid ? 'success' : 'neutral'}
                    size="sm"
                  />
                </View>

                <Text
                  numberOfLines={2}
                  style={{ color: theme.colors.textMuted, fontSize: 12 }}
                >
                  {lt.description || 'Standard organizational leave category.'}
                </Text>

                <View
                  style={[
                    styles.rulesGrid,
                    {
                      backgroundColor: theme.colors.cardHover,
                      borderColor: theme.colors.borderSubtle,
                      borderRadius: theme.radius.md,
                    },
                  ]}
                >
                  <View style={styles.ruleCell}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      Entitlement
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 12,
                        fontWeight: '700',
                      }}
                    >
                      {entitlement} days/yr
                    </Text>
                  </View>
                  <View style={styles.ruleCell}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      Accrual
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textSecondary,
                        fontSize: 12,
                        fontWeight: '600',
                      }}
                    >
                      {accrualLabel}
                    </Text>
                  </View>
                  <View style={styles.ruleCell}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      Carry Forward
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textSecondary,
                        fontSize: 12,
                        fontWeight: '600',
                      }}
                    >
                      Max {Number(lt.maxCarryForwardDays ?? 0)} days
                    </Text>
                  </View>
                  <View style={styles.ruleCell}>
                    <Text style={{ color: theme.colors.textMuted, fontSize: 10 }}>
                      Min Notice
                    </Text>
                    <Text
                      style={{
                        color: theme.colors.textSecondary,
                        fontSize: 12,
                        fontWeight: '600',
                      }}
                    >
                      {lt.minNoticeDays ?? 0} day(s)
                    </Text>
                  </View>
                </View>

                {docReq || gender !== 'all' ? (
                  <View style={styles.tagsRow}>
                    {docReq ? (
                      <SMSBadge
                        label={`Doc >= ${Number(lt.documentRequiredAfterDays ?? lt.documentRequiredThreshold ?? 1)}d`}
                        variant="danger"
                        size="sm"
                      />
                    ) : null}
                    {gender !== 'all' ? (
                      <SMSBadge
                        label={
                          gender.includes('female')
                            ? 'Female Only'
                            : 'Male Only'
                        }
                        variant="primary"
                        size="sm"
                      />
                    ) : null}
                  </View>
                ) : null}

                <View
                  style={[
                    styles.footerRow,
                    { borderTopColor: theme.colors.borderSubtle },
                  ]}
                >
                  {canManage ? (
                    <SMSSwitch
                      testID={`leave-type-toggle-${lt.id}`}
                      label={active ? 'Active' : 'Disabled'}
                      value={active}
                      onValueChange={(checked) =>
                        void onToggleStatus({
                          id: lt.id,
                          isActive: checked,
                          status: checked ? 'active' : 'inactive',
                        })
                      }
                      style={styles.switchWrap}
                    />
                  ) : (
                    <SMSBadge
                      label={active ? 'Active' : 'Inactive'}
                      variant={active ? 'success' : 'neutral'}
                      size="sm"
                    />
                  )}

                  {canManage ? (
                    <SMSButton
                      testID={`leave-type-edit-${lt.id}`}
                      title="Edit"
                      variant="outline"
                      size="sm"
                      leftIcon={<Edit size={13} color={theme.colors.primary} />}
                      onPress={() => onOpenEditModal(lt)}
                    />
                  ) : null}
                </View>
              </SMSCard>
            );
          })}
        </View>
      ) : (
        <SMSEmptyState
          title="No Leave Policies Configured"
          description="Initialize standard salon leave policies or create custom categories."
          actionLabel={canManage ? 'Seed Standard Policies' : undefined}
          onAction={canManage ? () => setSeedConfirmOpen(true) : undefined}
        />
      )}

      <SMSConfirmationDialog
        visible={seedConfirmOpen}
        onCancel={() => setSeedConfirmOpen(false)}
        onConfirm={() => void handleConfirmSeed()}
        title="Initialize Standard Leave Policies?"
        message="Creates standard salon leave categories (Sick, Casual, Annual, Maternity, Paternity, Unpaid) if they do not already exist."
        confirmLabel="Initialize Policies"
        loading={isSeeding}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  headerCard: { gap: 8 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actionsRow: { flexDirection: 'row', gap: 8 },
  half: { flex: 1 },
  list: { gap: 10 },
  card: { gap: 10 },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleWrap: { flex: 1, gap: 2 },
  rulesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderWidth: 1,
    padding: 10,
    gap: 10,
  },
  ruleCell: { width: '46%', gap: 2 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 10,
  },
  switchWrap: { flex: 1 },
});
