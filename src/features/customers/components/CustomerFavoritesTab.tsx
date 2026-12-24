import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import {
  Check,
  Plus,
  Scissors,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { normalizeApiError } from '@/lib/api/errors';
import { queryKeys } from '@/lib/query/queryKeys';
import { SMSDropdown } from '@/components/forms';
import { SMSEmptyState, SMSErrorState } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSConfirmationDialog,
  SMSIconButton,
  SMSModal,
  SMSSkeletonCard,
} from '@/components/ui';
import { customersApi } from '../api/customers.api';
import {
  useCrmMutations,
  useCustomerFavorites,
  useCustomerServicesLookup,
  useCustomerStaffLookup,
  usePortalCrm,
} from '../hooks/useCustomers';

export interface CustomerFavoritesTabProps {
  mode?: 'staff' | 'portal';
  customerId?: string;
  orgId?: string | null;
  canManage?: boolean;
}

export function CustomerFavoritesTab({
  mode = 'staff',
  customerId,
  orgId,
  canManage = false,
}: CustomerFavoritesTabProps) {
  const theme = useSmsTheme();
  const isPortal = mode === 'portal';
  const staffFavsQuery = useCustomerFavorites(
    customerId,
    orgId,
    !isPortal,
  );
  const staffMutations = useCrmMutations(orgId);
  const portalCrm = usePortalCrm(isPortal, orgId);

  const favData = isPortal
    ? portalCrm.favoritesQuery.data
    : staffFavsQuery.data;
  const isLoading = isPortal
    ? portalCrm.favoritesQuery.isLoading
    : staffFavsQuery.isLoading;
  const isError = isPortal
    ? portalCrm.favoritesQuery.isError
    : staffFavsQuery.isError;
  const error = isPortal ? portalCrm.favoritesQuery.error : staffFavsQuery.error;
  const refetch = isPortal
    ? portalCrm.favoritesQuery.refetch
    : staffFavsQuery.refetch;

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [favoriteType, setFavoriteType] = useState<'service' | 'staff'>(
    'service',
  );
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedStaffId, setSelectedStaffId] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{
    id: string;
    name: string;
  } | null>(null);

  const portalTargetsQuery = useQuery({
    queryKey: queryKeys.customers.portalFavoriteTargets(orgId),
    queryFn: customersApi.getPortalFavoriteTargets,
    enabled: Boolean(isPortal && addModalOpen),
  });

  const staffServicesQuery = useCustomerServicesLookup(orgId, {
    enabled: Boolean(!isPortal && addModalOpen && orgId),
  });
  const staffStylistsQuery = useCustomerStaffLookup(null, orgId);

  const serviceOptions = (
    isPortal
      ? portalTargetsQuery.data?.services ?? []
      : staffServicesQuery.data ?? []
  ).map((s) => ({
    value: s.id,
    label: `${s.name} (${s.baseDurationMinutes || 30} min)`,
  }));

  const staffOptions = (
    isPortal ? portalTargetsQuery.data?.staff ?? [] : staffStylistsQuery.data ?? []
  ).map((st) => ({
    value: st.id,
    label: st.fullName,
  }));

  const handleOpenAdd = () => {
    setFavoriteType('service');
    setSelectedServiceId('');
    setSelectedStaffId('');
    setFormErrors({});
    setServerError('');
    setAddModalOpen(true);
  };

  const handleSaveFavorite = async () => {
    setServerError('');
    const nextErr: Record<string, string> = {};
    if (favoriteType === 'service' && !selectedServiceId) {
      nextErr.serviceId = 'Please select an active service';
    }
    if (favoriteType === 'staff' && !selectedStaffId) {
      nextErr.staffId = 'Please select an active stylist or staff member';
    }
    if (Object.keys(nextErr).length > 0) {
      setFormErrors(nextErr);
      return;
    }

    const payload =
      favoriteType === 'service'
        ? { favoriteType: 'service' as const, serviceId: selectedServiceId }
        : { favoriteType: 'staff' as const, staffId: selectedStaffId };

    try {
      if (isPortal) {
        await portalCrm.addFavorite.mutateAsync(payload);
      } else if (customerId) {
        await staffMutations.addFavorite.mutateAsync({ customerId, payload });
      }
      setAddModalOpen(false);
    } catch (err) {
      setServerError(normalizeApiError(err).message);
    }
  };

  const handleConfirmSuggestion = async (favoriteId: string) => {
    if (isPortal) {
      await portalCrm.confirmSuggestion.mutateAsync(favoriteId);
    } else if (customerId) {
      await staffMutations.confirmSuggestion.mutateAsync({
        customerId,
        favoriteId,
      });
    }
  };

  const handleDismissSuggestion = async (favoriteId: string) => {
    if (isPortal) {
      await portalCrm.dismissSuggestion.mutateAsync(favoriteId);
    } else if (customerId) {
      await staffMutations.dismissSuggestion.mutateAsync({
        customerId,
        favoriteId,
      });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    if (isPortal) {
      await portalCrm.removeFavorite.mutateAsync(deleteTarget.id);
    } else if (customerId) {
      await staffMutations.removeFavorite.mutateAsync({
        customerId,
        favoriteId: deleteTarget.id,
      });
    }
    setDeleteTarget(null);
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <SMSSkeletonCard />
        <SMSSkeletonCard />
      </View>
    );
  }

  if (isError) {
    return (
      <SMSErrorState
        title="Unable to load favorites"
        message={normalizeApiError(error).message}
        retryLabel="Retry"
        onRetry={() => void refetch()}
      />
    );
  }

  const services = favData?.services ?? [];
  const staff = favData?.staff ?? [];
  const suggestions = favData?.suggestions ?? [];

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text
            style={{
              color: theme.colors.textPrimary,
              fontWeight: '700',
              fontSize: 14,
            }}
          >
            Preferred Services & Stylists
          </Text>
          <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
            Confirmed favorites guide quick counter bookings and portal tips.
          </Text>
        </View>
        {canManage ? (
          <SMSButton
            title="Add Favorite"
            size="sm"
            leftIcon={<Plus size={14} color="#FFFFFF" />}
            onPress={handleOpenAdd}
          />
        ) : null}
      </View>

      {suggestions.length > 0 ? (
        <SMSCard
          variant="outlined"
          style={{
            borderColor: theme.colors.primary,
            backgroundColor: theme.colors.primarySoft,
            gap: 8,
          }}
        >
          <View style={styles.rowGap}>
            <Sparkles size={15} color={theme.colors.primary} />
            <Text
              style={{
                color: theme.colors.primary,
                fontWeight: '700',
                fontSize: 12,
              }}
            >
              Suggested Favorites from Frequent Visits ({suggestions.length})
            </Text>
          </View>
          {suggestions.map((item) => {
            const title =
              item.favoriteType === 'service'
                ? item.service?.name
                : item.staff?.fullName;
            return (
              <View
                key={item.id}
                style={[
                  styles.itemRow,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontWeight: '700',
                      fontSize: 12,
                    }}
                  >
                    {title || 'Recommendation'}
                  </Text>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    Booked {item.bookingFrequencyCount ?? 0} time(s) • Pending
                  </Text>
                </View>
                {canManage ? (
                  <View style={styles.rowGap}>
                    <SMSButton
                      title="Confirm"
                      size="sm"
                      variant="outline"
                      leftIcon={<Check size={12} color={theme.colors.primary} />}
                      onPress={() => void handleConfirmSuggestion(item.id)}
                    />
                    <SMSIconButton
                      accessibilityLabel="Dismiss suggestion"
                      icon={<X size={15} color={theme.colors.textMuted} />}
                      onPress={() => void handleDismissSuggestion(item.id)}
                    />
                  </View>
                ) : null}
              </View>
            );
          })}
        </SMSCard>
      ) : null}

      <SMSCard variant="outlined" style={{ gap: 10 }}>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontWeight: '700',
            fontSize: 14,
          }}
        >
          Favorite Services ({services.length})
        </Text>
        {services.length === 0 ? (
          <SMSEmptyState
            icon={<Scissors size={22} color={theme.colors.textMuted} />}
            title="No favorite services saved"
            description="Pin preferred salon treatments for faster reception booking."
          />
        ) : (
          services.map((item) => (
            <View
              key={item.id}
              style={[
                styles.itemRow,
                {
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <View style={{ flex: 1, gap: 4 }}>
                <View style={styles.rowGap}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontWeight: '700',
                      fontSize: 13,
                    }}
                  >
                    {item.service?.name || 'Service'}
                  </Text>
                  {item.isDiscontinued ? (
                    <SMSBadge label="Discontinued" variant="danger" size="sm" />
                  ) : item.isUnavailable ? (
                    <SMSBadge label="Inactive" variant="warning" size="sm" />
                  ) : null}
                </View>
                <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                  {item.service?.baseDurationMinutes || 0} min •{' '}
                  {item.source === 'auto_suggested'
                    ? 'Confirmed Suggestion'
                    : 'Manual Favorite'}
                </Text>
              </View>
              {canManage ? (
                <SMSIconButton
                  accessibilityLabel={`Remove ${item.service?.name || 'favorite'}`}
                  icon={<Trash2 size={16} color={theme.colors.danger} />}
                  onPress={() =>
                    setDeleteTarget({
                      id: item.id,
                      name: item.service?.name || 'favorite service',
                    })
                  }
                />
              ) : null}
            </View>
          ))
        )}
      </SMSCard>

      <SMSCard variant="outlined" style={{ gap: 10 }}>
        <Text
          style={{
            color: theme.colors.textPrimary,
            fontWeight: '700',
            fontSize: 14,
          }}
        >
          Favorite Stylists & Staff ({staff.length})
        </Text>
        {staff.length === 0 ? (
          <SMSEmptyState
            icon={<UserCheck size={22} color={theme.colors.textMuted} />}
            title="No favorite staff saved"
            description="Pin preferred stylists or therapists to honor client preferences."
          />
        ) : (
          staff.map((item) => (
            <View
              key={item.id}
              style={[
                styles.itemRow,
                {
                  borderColor: theme.colors.border,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <View style={{ flex: 1, gap: 4 }}>
                <View style={styles.rowGap}>
                  <Text
                    style={{
                      color: theme.colors.textPrimary,
                      fontWeight: '700',
                      fontSize: 13,
                    }}
                  >
                    {item.staff?.fullName || 'Stylist'}
                  </Text>
                  {item.isUnavailable ? (
                    <SMSBadge label="Unavailable" variant="warning" size="sm" />
                  ) : null}
                </View>
                <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                  {item.staff?.employeeCode || 'Staff'} •{' '}
                  {item.source === 'auto_suggested'
                    ? 'Confirmed Suggestion'
                    : 'Manual Favorite'}
                </Text>
              </View>
              {canManage ? (
                <SMSIconButton
                  accessibilityLabel={`Remove ${item.staff?.fullName || 'stylist'}`}
                  icon={<Trash2 size={16} color={theme.colors.danger} />}
                  onPress={() =>
                    setDeleteTarget({
                      id: item.id,
                      name: item.staff?.fullName || 'favorite stylist',
                    })
                  }
                />
              ) : null}
            </View>
          ))
        )}
      </SMSCard>

      <SMSModal
        visible={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Add Customer Favorite"
        footer={
          <View style={styles.footerActions}>
            <SMSButton
              title="Cancel"
              variant="outline"
              onPress={() => setAddModalOpen(false)}
              style={styles.footerBtn}
            />
            <SMSButton
              title="Save Favorite"
              loading={
                isPortal
                  ? portalCrm.addFavorite.isPending
                  : staffMutations.addFavorite.isPending
              }
              onPress={() => void handleSaveFavorite()}
              style={styles.footerBtn}
            />
          </View>
        }
      >
        <View style={styles.modalBody}>
          {serverError ? (
            <View
              style={[
                styles.errorBox,
                {
                  backgroundColor: theme.colors.dangerSoft,
                  borderColor: theme.colors.danger,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <Text style={{ color: theme.colors.danger, fontSize: 12 }}>
                {serverError}
              </Text>
            </View>
          ) : null}

          <SMSDropdown
            label="Favorite Type"
            value={favoriteType}
            onChange={(val) => {
              setFavoriteType(val as 'service' | 'staff');
              setFormErrors({});
            }}
            options={[
              { value: 'service', label: 'Service Treatment' },
              { value: 'staff', label: 'Stylist / Service Staff' },
            ]}
          />

          {favoriteType === 'service' ? (
            <SMSDropdown
              label="Select Service"
              required
              searchable
              placeholder="Choose a salon service..."
              value={selectedServiceId}
              options={serviceOptions}
              error={formErrors.serviceId}
              onChange={(val) => {
                setSelectedServiceId(val);
                setFormErrors({});
              }}
            />
          ) : (
            <SMSDropdown
              label="Select Stylist / Staff"
              required
              searchable
              placeholder="Choose a stylist..."
              value={selectedStaffId}
              options={staffOptions}
              error={formErrors.staffId}
              onChange={(val) => {
                setSelectedStaffId(val);
                setFormErrors({});
              }}
            />
          )}
        </View>
      </SMSModal>

      <SMSConfirmationDialog
        visible={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDeleteConfirm()}
        title="Remove Favorite"
        message={`Remove "${deleteTarget?.name ?? ''}" from saved favorites?`}
        confirmLabel="Remove Favorite"
        destructive
        loading={
          isPortal
            ? portalCrm.removeFavorite.isPending
            : staffMutations.removeFavorite.isPending
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rowGap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderWidth: 1,
    padding: 10,
  },
  modalBody: { gap: 12 },
  errorBox: { borderWidth: 1, padding: 10 },
  footerActions: { flexDirection: 'row', gap: 10 },
  footerBtn: { flex: 1 },
});
