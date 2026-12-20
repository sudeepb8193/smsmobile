import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Award,
  Building2,
  Clock,
  Scissors,
  ShieldCheck,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useAuth, useBranch } from '@/hooks';
import { AppHeader, SMSScreen } from '@/components/layout';
import { SMSEmptyState, SMSErrorState, SMSLoading } from '@/components/feedback';
import { SMSBadge, SMSCard } from '@/components/ui';
import { ProficiencyDots } from '../components/common/ProficiencyDots';
import { getDesignationDisplayLabel } from '../components/StaffDesignationsTab';
import {
  useMyStaffProfileQuery,
  useStaffDesignationsTabQuery,
  useStaffServicesTabQuery,
  useStaffSkillsTabQuery,
} from '../api/staffDesignation.queries';

export function StaffMyServicesScreen() {
  const router = useRouter();
  const theme = useSmsTheme();
  const { user } = useAuth();
  const { selectedOrganization } = useBranch();

  const orgId = user?.organizationId ?? selectedOrganization?.id ?? null;
  const myProfileQuery = useMyStaffProfileQuery(orgId, true);
  const staff = myProfileQuery.data ?? null;

  const designationsQuery = useStaffDesignationsTabQuery(
    staff?.id ?? '',
    orgId,
    Boolean(staff?.id),
  );
  const servicesQuery = useStaffServicesTabQuery(
    staff?.id ?? '',
    orgId,
    Boolean(staff?.id),
  );
  const skillsQuery = useStaffSkillsTabQuery(
    staff?.id ?? '',
    orgId,
    Boolean(staff?.id),
  );

  const isLoading =
    myProfileQuery.isLoading ||
    (Boolean(staff?.id) &&
      (designationsQuery.isLoading ||
        servicesQuery.isLoading ||
        skillsQuery.isLoading));

  const primaryDes = designationsQuery.data?.primaryDesignation ?? null;
  const assignedServices = servicesQuery.data?.assignments ?? [];
  const skills = skillsQuery.data?.skills ?? [];

  return (
    <SMSScreen
      scrollable
      header={
        <AppHeader
          testID="staff-my-services-header"
          title="My Services & Specialties"
          subtitle="Bookable catalog & certified techniques"
          onBackPress={() => router.back()}
        />
      }
    >
      {isLoading ? (
        <SMSLoading label="Loading your assigned services..." />
      ) : myProfileQuery.isError || !staff ? (
        <SMSErrorState
          title="Profile Unavailable"
          message="Could not load your staff service assignments."
          onRetry={() => void myProfileQuery.refetch()}
        />
      ) : (
        <View style={styles.container}>
          <SMSCard style={styles.bannerCard}>
            <View style={styles.bannerHeader}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.md,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                {staff.fullName}
              </Text>
              {primaryDes ? (
                <SMSBadge
                  label={getDesignationDisplayLabel(primaryDes)}
                  variant="primary"
                  size="sm"
                />
              ) : null}
            </View>
            <View style={styles.bannerCounts}>
              <SMSBadge
                label={`${assignedServices.length} Authorized Service${assignedServices.length === 1 ? '' : 's'}`}
                variant="success"
                size="sm"
              />
              <SMSBadge
                label={`${skills.length} Technique${skills.length === 1 ? '' : 's'}`}
                variant="neutral"
                size="sm"
              />
            </View>
          </SMSCard>

          <View style={styles.section}>
            <View style={styles.sectionTitle}>
              <Scissors size={16} color={theme.colors.primary} />
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Bookable Services
              </Text>
            </View>

            {assignedServices.length > 0 ? (
              <View style={styles.list}>
                {assignedServices.map((srv) => (
                  <SMSCard key={srv.id} style={styles.card}>
                    <View style={styles.serviceTop}>
                      {srv.categoryName ? (
                        <SMSBadge label={srv.categoryName} variant="primary" size="sm" />
                      ) : null}
                      <Text
                        style={{
                          color: theme.colors.textPrimary,
                          fontSize: theme.typography.fontSizes.xs,
                          fontWeight: theme.typography.fontWeights.bold,
                        }}
                      >
                        ₹{srv.basePriceAmount}
                      </Text>
                    </View>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: theme.typography.fontSizes.sm,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      {srv.serviceName}
                    </Text>
                    <View style={styles.metaRow}>
                      <Clock size={12} color={theme.colors.textMuted} />
                      <Text
                        style={{
                          color: theme.colors.textSecondary,
                          fontSize: theme.typography.fontSizes.xs,
                        }}
                      >
                        Duration: {srv.effectiveDurationMinutes} mins
                      </Text>
                      {srv.durationOverrideMinutes ? (
                        <SMSBadge label="Custom override" variant="primary" size="sm" />
                      ) : null}
                    </View>
                    {srv.branchOverridesCount > 0 ? (
                      <View style={styles.metaRow}>
                        <Building2 size={12} color={theme.colors.warning} />
                        <Text
                          style={{
                            color: theme.colors.warning,
                            fontSize: 11,
                            fontWeight: theme.typography.fontWeights.semibold,
                          }}
                        >
                          Not available at {srv.branchOverridesCount} branch location(s)
                        </Text>
                      </View>
                    ) : null}
                  </SMSCard>
                ))}
              </View>
            ) : (
              <SMSEmptyState
                icon={<Scissors size={26} color={theme.colors.primary} />}
                title="No Services Assigned Yet"
                description="Your salon manager has not assigned service catalog items to your profile yet."
              />
            )}
          </View>

          <View style={styles.section}>
            <View style={styles.sectionTitle}>
              <Award size={16} color={theme.colors.gold} />
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: theme.typography.fontSizes.sm,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                Professional Techniques & Skills
              </Text>
            </View>

            {skills.length > 0 ? (
              <View style={styles.list}>
                {skills.map((sk) => {
                  const isVerified = sk.verificationStatus === 'manager_verified';
                  return (
                    <SMSCard key={sk.id} style={styles.card}>
                      <View style={styles.serviceTop}>
                        <Text
                          style={{
                            color: theme.colors.textPrimary,
                            fontSize: theme.typography.fontSizes.sm,
                            fontWeight: theme.typography.fontWeights.bold,
                            flex: 1,
                          }}
                        >
                          {sk.skillName}
                        </Text>
                        {isVerified ? (
                          <ShieldCheck size={16} color={theme.colors.success} />
                        ) : (
                          <SMSBadge label="Declared" variant="warning" size="sm" />
                        )}
                      </View>
                      <ProficiencyDots level={sk.proficiencyLevel} />
                    </SMSCard>
                  );
                })}
              </View>
            ) : (
              <SMSCard>
                <Text
                  style={{
                    color: theme.colors.textMuted,
                    fontSize: theme.typography.fontSizes.xs,
                  }}
                >
                  No specific skills or techniques declared on your profile.
                </Text>
              </SMSCard>
            )}
          </View>
        </View>
      )}
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingBottom: 20 },
  bannerCard: { gap: 10 },
  bannerHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  bannerCounts: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  section: { gap: 10 },
  sectionTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  list: { gap: 10 },
  card: { gap: 8 },
  serviceTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
});
