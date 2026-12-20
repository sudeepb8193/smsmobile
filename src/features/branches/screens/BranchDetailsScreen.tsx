import { Linking, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import {
  Building,
  CheckCircle2,
  Clock,
  Copy,
  Edit,
  Globe2,
  Mail,
  MapPin,
  Pause,
  Phone,
  Play,
  Trash2,
  User,
  Users,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useNetworkStatus } from '@/hooks';
import { normalizeApiError } from '@/lib/api/errors';
import { useResolvedImageSource } from '@/lib/media/mediaService';
import {
  AppHeader,
  SMSButton,
  SMSCard,
  SMSErrorState,
  SMSLoading,
  SMSScreen,
} from '@/components';
import { BranchDeleteModal } from '../components/BranchDeleteModal';
import { BranchStatusBadge } from '../components/BranchStatusBadge';
import { BranchTypeBadge } from '../components/BranchTypeBadge';
import { CopySettingsModal } from '../components/CopySettingsModal';
import { BRANCH_WEEKDAYS } from '../schemas/branchForm.schema';
import { useBranchDetails } from '../hooks/useBranchManagement';

export function BranchDetailsScreen() {
  const theme = useSmsTheme();
  const { isOffline } = useNetworkStatus();
  const {
    branch,
    loading,
    isError,
    error,
    statusUpdating,
    isCurrentActive,
    canEditBranch,
    canDeleteBranch,
    isDeleteModalOpen,
    setIsDeleteModalOpen,
    isCopyModalOpen,
    setIsCopyModalOpen,
    refetch,
    handleStatusChange,
    handleSetActiveContext,
    handleBackToBranches,
    handleNavigateToEdit,
    handleDeleteSuccess,
    handleCopySuccess,
  } = useBranchDetails();

  const coverSource = useResolvedImageSource(branch?.coverImageUrl);

  if (loading) {
    return (
      <SMSScreen
        safeTop={false}
        header={<AppHeader title="Branch Profile" onBackPress={handleBackToBranches} />}
      >
        <SMSLoading label="Loading branch profile..." fullScreen />
      </SMSScreen>
    );
  }

  if (isError || !branch) {
    const normalized = normalizeApiError(error);
    return (
      <SMSScreen
        safeTop={false}
        header={<AppHeader title="Branch Profile" onBackPress={handleBackToBranches} />}
      >
        <SMSErrorState
          title="Branch Not Found"
          message={normalized.message}
          errorCode={normalized.code}
          retryLabel="Retry"
          onRetry={() => {
            void refetch();
          }}
        />
      </SMSScreen>
    );
  }

  const primaryManager = branch.branchManagerAssignments?.find(
    (a) => a.assignmentType === 'primary',
  );
  const managerName =
    primaryManager?.staff?.fullName ?? primaryManager?.user?.displayName ?? null;
  const managerSubtitle =
    primaryManager?.staff?.employeeCode ?? primaryManager?.user?.email ?? null;

  return (
    <SMSScreen
      scrollable
      safeTop={false}
      isOffline={isOffline}
      header={
        <AppHeader
          title={branch.name}
          subtitle={`${branch.code} • ${branch.branchType}`}
          onBackPress={handleBackToBranches}
          rightAction={
            canEditBranch ? (
              <SMSButton
                testID="branch-details-edit-header-button"
                title="Edit"
                size="sm"
                variant="secondary"
                leftIcon={<Edit size={14} color={theme.colors.primary} />}
                onPress={handleNavigateToEdit}
              />
            ) : undefined
          }
        />
      }
    >
      <View style={styles.root}>
        {/* Hero Card */}
        <SMSCard variant="elevated" padded={false}>
          <View
            style={[styles.heroCover, { backgroundColor: theme.colors.primaryScale[950] }]}
          >
            {coverSource ? (
              <Image
                source={coverSource}
                contentFit="cover"
                style={StyleSheet.absoluteFill}
              />
            ) : (
              <View style={styles.heroFallback}>
                <Building size={44} color={theme.colors.primaryScale[300]} />
                <Text style={{ color: theme.colors.primaryScale[200], fontSize: 11, fontWeight: '700' }}>
                  {branch.branchType.toUpperCase()} SALON FACILITY
                </Text>
              </View>
            )}

            <View style={styles.heroBadges}>
              <BranchStatusBadge status={branch.status} size="md" />
              <BranchTypeBadge type={branch.branchType} size="md" />
            </View>

            {isCurrentActive ? (
              <View
                style={[
                  styles.activePill,
                  { backgroundColor: theme.colors.primary, borderRadius: theme.radius.pill },
                ]}
              >
                <CheckCircle2 size={13} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>
                  Current Session Context
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.heroBody}>
            <View style={styles.heroCodeRow}>
              <View
                style={[
                  styles.codePill,
                  {
                    backgroundColor: theme.colors.primarySoft,
                    borderColor: theme.colors.primaryBorder,
                    borderRadius: theme.radius.xs,
                  },
                ]}
              >
                <Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: '700' }}>
                  {branch.code}
                </Text>
              </View>
              <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                Created {new Date(branch.createdAt).toLocaleDateString()}
              </Text>
            </View>

            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.xl,
                fontWeight: theme.typography.fontWeights.bold,
                marginTop: 6,
              }}
            >
              {branch.name}
            </Text>

            {branch.branchAddress?.city ? (
              <View style={styles.inlineRow}>
                <MapPin size={14} color={theme.colors.primary} />
                <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
                  {branch.branchAddress.addressLine1
                    ? `${branch.branchAddress.addressLine1}, `
                    : ''}
                  {branch.branchAddress.city}
                  {branch.branchAddress.state ? `, ${branch.branchAddress.state}` : ''}
                </Text>
              </View>
            ) : null}

            <View style={styles.actionsWrap}>
              {!isCurrentActive && branch.status === 'active' ? (
                <SMSButton
                  testID="branch-details-set-active-button"
                  title="Set as Active Context"
                  size="sm"
                  variant="secondary"
                  onPress={handleSetActiveContext}
                />
              ) : null}

              {canEditBranch ? (
                <>
                  {branch.status === 'active' ? (
                    <SMSButton
                      testID="branch-details-temp-close-button"
                      title="Temporarily Close"
                      size="sm"
                      variant="outline"
                      loading={statusUpdating}
                      leftIcon={<Pause size={14} color={theme.colors.warning} />}
                      onPress={() => {
                        void handleStatusChange('temporarily_closed');
                      }}
                    />
                  ) : branch.status === 'temporarily_closed' || branch.status === 'draft' ? (
                    <SMSButton
                      testID="branch-details-activate-button"
                      title="Activate Branch"
                      size="sm"
                      variant="primary"
                      loading={statusUpdating}
                      leftIcon={<Play size={14} color="#FFFFFF" />}
                      onPress={() => {
                        void handleStatusChange('active');
                      }}
                    />
                  ) : null}

                  <SMSButton
                    testID="branch-details-copy-settings-button"
                    title="Copy Settings"
                    size="sm"
                    variant="outline"
                    leftIcon={<Copy size={14} color={theme.colors.primary} />}
                    onPress={() => setIsCopyModalOpen(true)}
                  />
                  <SMSButton
                    testID="branch-details-edit-button"
                    title="Edit Profile"
                    size="sm"
                    variant="primary"
                    leftIcon={<Edit size={14} color="#FFFFFF" />}
                    onPress={handleNavigateToEdit}
                  />
                </>
              ) : null}

              {canDeleteBranch ? (
                <SMSButton
                  testID="branch-details-delete-button"
                  title="Delete / Close"
                  size="sm"
                  variant="danger"
                  leftIcon={<Trash2 size={14} color="#FFFFFF" />}
                  onPress={() => setIsDeleteModalOpen(true)}
                />
              ) : null}
            </View>
          </View>
        </SMSCard>

        {/* Location & Contact */}
        <SMSCard variant="elevated">
          <View style={styles.cardTitleRow}>
            <MapPin size={17} color={theme.colors.primary} />
            <Text style={{ color: theme.colors.textPrimary, fontSize: 15, fontWeight: '700' }}>
              Location & Contact Details
            </Text>
          </View>

          <View style={styles.infoGrid}>
            <View
              style={[
                styles.infoTile,
                {
                  backgroundColor: theme.colors.input,
                  borderColor: theme.colors.borderSubtle,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>Street Address</Text>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 13, fontWeight: '600', marginTop: 3 }}>
                {branch.branchAddress?.addressLine1 || 'Not configured'}
              </Text>
              {branch.branchAddress?.addressLine2 ? (
                <Text style={{ color: theme.colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                  {branch.branchAddress.addressLine2}
                </Text>
              ) : null}
              {branch.branchAddress?.landmark ? (
                <Text style={{ color: theme.colors.textMuted, fontSize: 11, marginTop: 2 }}>
                  Landmark: {branch.branchAddress.landmark}
                </Text>
              ) : null}
            </View>

            <View
              style={[
                styles.infoTile,
                {
                  backgroundColor: theme.colors.input,
                  borderColor: theme.colors.borderSubtle,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>City & Postal Code</Text>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 13, fontWeight: '600', marginTop: 3 }}>
                {branch.branchAddress?.city || 'City pending'}
                {branch.branchAddress?.postalCode ? ` - ${branch.branchAddress.postalCode}` : ''}
              </Text>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12, marginTop: 2 }}>
                {branch.branchAddress?.state || ''} ({branch.branchAddress?.countryCode || 'IN'})
              </Text>
            </View>

            <View
              style={[
                styles.infoTile,
                {
                  backgroundColor: theme.colors.input,
                  borderColor: theme.colors.borderSubtle,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>Front Desk Phone</Text>
              <View style={[styles.inlineRow, { marginTop: 4 }]}>
                <Phone size={13} color={theme.colors.success} />
                <Text style={{ color: theme.colors.textPrimary, fontSize: 13, fontWeight: '600' }}>
                  {branch.branchContact?.phoneCountryCode || '+91'}{' '}
                  {branch.branchContact?.phoneNumber || 'Not provided'}
                </Text>
              </View>
              {branch.branchContact?.whatsappNumber ? (
                <Text style={{ color: theme.colors.textMuted, fontSize: 12, marginTop: 3 }}>
                  WhatsApp: {branch.branchContact.whatsappNumber}
                </Text>
              ) : null}
            </View>

            <View
              style={[
                styles.infoTile,
                {
                  backgroundColor: theme.colors.input,
                  borderColor: theme.colors.borderSubtle,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>Public Branch Email</Text>
              <View style={[styles.inlineRow, { marginTop: 4 }]}>
                <Mail size={13} color={theme.colors.primary} />
                <Text numberOfLines={1} style={{ flex: 1, color: theme.colors.textPrimary, fontSize: 13, fontWeight: '600' }}>
                  {branch.branchContact?.email || 'Not configured'}
                </Text>
              </View>
            </View>

            {branch.branchAddress?.mapsUrl ? (
              <SMSButton
                title="View Location on Google Maps"
                variant="outline"
                size="sm"
                leftIcon={<Globe2 size={14} color={theme.colors.primary} />}
                onPress={() => {
                  void Linking.openURL(branch.branchAddress?.mapsUrl ?? '');
                }}
              />
            ) : null}
          </View>
        </SMSCard>

        {/* Weekly Business Hours */}
        <SMSCard variant="elevated">
          <View style={styles.cardTitleRow}>
            <Clock size={17} color={theme.colors.primary} />
            <Text style={{ color: theme.colors.textPrimary, fontSize: 15, fontWeight: '700' }}>
              Weekly Business Hours
            </Text>
          </View>
          <View style={styles.hoursStack}>
            {BRANCH_WEEKDAYS.map((day) => {
              const schedule = branch.businessHours?.find((h) => h.dayOfWeek === day.dayOfWeek);
              const isOpen = Boolean(schedule?.isOpen);
              return (
                <View
                  key={day.dayOfWeek}
                  style={[
                    styles.hourRow,
                    {
                      backgroundColor: isOpen ? theme.colors.input : 'transparent',
                      borderColor: theme.colors.borderSubtle,
                      borderRadius: theme.radius.md,
                      opacity: isOpen ? 1 : 0.65,
                    },
                  ]}
                >
                  <Text style={{ color: theme.colors.textPrimary, fontSize: 13, fontWeight: '600' }}>
                    {day.label}
                  </Text>
                  <Text
                    style={{
                      color: isOpen ? theme.colors.textSecondary : theme.colors.danger,
                      fontSize: 13,
                      fontWeight: '600',
                    }}
                  >
                    {isOpen
                      ? `${schedule?.openTime || '09:00'} - ${schedule?.closeTime || '19:00'}`
                      : 'Closed'}
                  </Text>
                </View>
              );
            })}
          </View>
        </SMSCard>

        {/* Primary Manager */}
        <SMSCard variant="elevated">
          <View style={styles.cardTitleRow}>
            <User size={17} color={theme.colors.primary} />
            <Text style={{ color: theme.colors.textPrimary, fontSize: 15, fontWeight: '700' }}>
              Primary Branch Manager
            </Text>
          </View>
          {managerName ? (
            <View
              style={[
                styles.infoTile,
                {
                  backgroundColor: theme.colors.input,
                  borderColor: theme.colors.borderSubtle,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={{ color: theme.colors.textPrimary, fontSize: 14, fontWeight: '700' }}>
                {managerName}
              </Text>
              {managerSubtitle ? (
                <Text style={{ color: theme.colors.textMuted, fontSize: 12, marginTop: 2 }}>
                  {managerSubtitle}
                </Text>
              ) : null}
            </View>
          ) : (
            <Text style={{ color: theme.colors.textMuted, fontSize: 13 }}>
              No primary manager assigned
            </Text>
          )}
        </SMSCard>

        {/* Operational Metrics */}
        <SMSCard variant="elevated">
          <View style={styles.cardTitleRow}>
            <Users size={17} color={theme.colors.success} />
            <Text style={{ color: theme.colors.textPrimary, fontSize: 15, fontWeight: '700' }}>
              Staff Deployment & Metrics
            </Text>
          </View>
          <View style={styles.metricsStack}>
            <View style={[styles.metricRow, { borderBottomColor: theme.colors.borderSubtle }]}>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
                Assigned Staff Members
              </Text>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 15, fontWeight: '700' }}>
                {branch._count?.staff ?? 0}
              </Text>
            </View>
            <View style={[styles.metricRow, { borderBottomColor: theme.colors.borderSubtle }]}>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
                Registered Customers
              </Text>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 15, fontWeight: '700' }}>
                {branch._count?.customers ?? 0}
              </Text>
            </View>
            <View style={[styles.metricRow, { borderBottomColor: theme.colors.borderSubtle }]}>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
                Branch Resources
              </Text>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 15, fontWeight: '700' }}>
                {branch._count?.resources ?? 0}
              </Text>
            </View>
            <View style={styles.metricRowNoBorder}>
              <Text style={{ color: theme.colors.textSecondary, fontSize: 13 }}>
                Launch Milestone
              </Text>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 13, fontWeight: '600' }}>
                {branch.launchedAt
                  ? new Date(branch.launchedAt).toLocaleDateString()
                  : 'Pending Launch'}
              </Text>
            </View>
          </View>
        </SMSCard>
      </View>

      <BranchDeleteModal
        visible={isDeleteModalOpen}
        branch={branch}
        onClose={() => setIsDeleteModalOpen(false)}
        onSuccess={() => {
          void handleDeleteSuccess();
        }}
      />

      <CopySettingsModal
        visible={isCopyModalOpen}
        targetBranch={branch}
        onClose={() => setIsCopyModalOpen(false)}
        onSuccess={() => {
          void handleCopySuccess();
        }}
      />
    </SMSScreen>
  );
}

const styles = StyleSheet.create({
  root: { gap: 14, paddingBottom: 24 },
  heroCover: { height: 170, width: '100%', overflow: 'hidden', justifyContent: 'center' },
  heroFallback: { alignItems: 'center', justifyContent: 'center', gap: 6 },
  heroBadges: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', gap: 6 },
  activePill: {
    position: 'absolute',
    bottom: 12,
    right: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  heroBody: { padding: 16 },
  heroCodeRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  codePill: { borderWidth: 1, paddingHorizontal: 8, paddingVertical: 2 },
  inlineRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  actionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  infoGrid: { gap: 10 },
  infoTile: { padding: 12, borderWidth: 1 },
  hoursStack: { gap: 8 },
  hourRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
  },
  metricsStack: { gap: 8 },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  metricRowNoBorder: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
