import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Calendar,
  Check,
  CheckCircle2,
  Layers,
  MapPin,
  RefreshCw,
  Sparkles,
  Trash2,
  User,
  UserPlus,
  X,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { queryKeys } from '@/lib/query/queryKeys';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import {
  SMSBadge,
  SMSButton,
  SMSModal,
  SMSSkeletonCard,
  SMSTextarea,
} from '@/components/ui';
import { SMSEmptyState } from '@/components/feedback';
import { QuickAddCustomerModal } from '@/features/customers';
import { appointmentsApi } from '../api/appointments.api';
import {
  useAppointmentFilterLookups,
  useAppointmentMutations,
  useBookingAddons,
  useBookingCustomers,
  useBookingResources,
  useBookingServices,
  useBookingStaff,
  usePortalBranches,
} from '../hooks/useAppointments';
import type {
  AppointmentRecord,
  AvailableSlotOption,
  BookingAddonOption,
  BookingCustomerOption,
  BookingRequiredResourceRef,
  BookingStaffOption,
} from '../types';
import {
  STAFF_BOOKING_SOURCE_OPTIONS,
  extractAppointmentErrMsg,
  formatDurationLabel,
  formatMoney,
  toIsoDateOnly,
} from '../utils/appointmentConstants';
import { NoShowRiskBadge } from './AppointmentBadges';

interface SelectedAddonDraft {
  addonId: string;
  name: string;
  addonType: 'service_addon' | 'product_addon';
  priceAmount: number;
  durationMinutes: number;
  quantity: number;
}

interface SelectedServiceDraft {
  serviceId: string;
  serviceName: string;
  priceAmount: number;
  baseDurationMinutes: number;
  requiredResources: BookingRequiredResourceRef[];
  staffId: string;
  staffName: string;
  staffDurationOverride: number | null;
  preferredResourceId: string;
  addons: SelectedAddonDraft[];
}

function parseIsoToDate(iso?: string): Date {
  if (!iso) return new Date();
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.slice(0, 10));
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  return new Date();
}

function AddonChipsForLine({
  orgId,
  branchId,
  serviceId,
  selectedAddons,
  onToggleAddon,
  onQtyChange,
  isPortal,
  currencyCode,
}: {
  orgId?: string | null;
  branchId: string;
  serviceId: string;
  selectedAddons: SelectedAddonDraft[];
  onToggleAddon: (addon: BookingAddonOption) => void;
  onQtyChange: (addonId: string, qty: number) => void;
  isPortal: boolean;
  currencyCode: string;
}) {
  const theme = useSmsTheme();
  const { data, isLoading } = useBookingAddons(
    { branchId, serviceId },
    orgId,
    isPortal,
    Boolean(branchId && serviceId),
  );

  const items = data?.items ?? [];

  if (isLoading) {
    return <SMSSkeletonCard style={{ marginTop: 6 }} />;
  }

  if (items.length === 0) return null;

  return (
    <View style={[styles.addonWrap, { borderTopColor: theme.colors.borderSubtle }]}>
      <Text style={[styles.addonHeading, { color: theme.colors.textMuted }]}>
        Compatible Add-ons (optional)
      </Text>
      <View style={styles.chipsRow}>
        {items.map((addon) => {
          const picked = selectedAddons.find((a) => a.addonId === addon.id);
          const isSelected = Boolean(picked);
          const extMins =
            addon.addonType === 'service_addon' ? addon.durationMinutes || 0 : 0;

          return (
            <View
              key={addon.id}
              style={[
                styles.addonChip,
                {
                  backgroundColor: isSelected
                    ? theme.colors.primarySoft
                    : theme.colors.card,
                  borderColor: isSelected
                    ? theme.colors.primary
                    : theme.colors.border,
                },
              ]}
            >
              <Pressable
                onPress={() => onToggleAddon(addon)}
                style={styles.addonTap}
              >
                {addon.isRecommended ? (
                  <Sparkles size={12} color={theme.colors.warning} />
                ) : null}
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: isSelected ? '700' : '500',
                    color: isSelected ? theme.colors.primary : theme.colors.textPrimary,
                  }}
                >
                  {addon.name}
                </Text>
                <Text style={{ fontSize: 11, color: theme.colors.textMuted }}>
                  ({formatMoney(addon.priceAmount, currencyCode)}
                  {extMins > 0 ? `, +${extMins}m` : ''})
                </Text>
              </Pressable>

              {isSelected && picked ? (
                <View style={[styles.qtyBox, { borderLeftColor: theme.colors.primaryBorder }]}>
                  <Pressable
                    onPress={() =>
                      onQtyChange(addon.id, Math.max(1, (picked.quantity || 1) - 1))
                    }
                    style={styles.qtyBtn}
                    accessibilityLabel="Decrease quantity"
                  >
                    <Text style={{ fontWeight: '700', color: theme.colors.primary }}>-</Text>
                  </Pressable>
                  <Text
                    style={{
                      width: 16,
                      textAlign: 'center',
                      fontSize: 12,
                      fontWeight: '700',
                      color: theme.colors.textPrimary,
                    }}
                  >
                    {picked.quantity || 1}
                  </Text>
                  <Pressable
                    onPress={() =>
                      onQtyChange(addon.id, Math.min(20, (picked.quantity || 1) + 1))
                    }
                    style={styles.qtyBtn}
                    accessibilityLabel="Increase quantity"
                  >
                    <Text style={{ fontWeight: '700', color: theme.colors.primary }}>+</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>
    </View>
  );
}

function ServiceConfigurationCard({
  orgId,
  branchId,
  line,
  index,
  totalLines,
  onChangeStaff,
  onChangeResource,
  onToggleAddon,
  onQtyChange,
  onMoveUp,
  onMoveDown,
  onRemove,
  isPortal,
  currencyCode,
}: {
  orgId?: string | null;
  branchId: string;
  line: SelectedServiceDraft;
  index: number;
  totalLines: number;
  onChangeStaff: (staffId: string, staffObj?: BookingStaffOption) => void;
  onChangeResource: (resourceId: string) => void;
  onToggleAddon: (addon: BookingAddonOption) => void;
  onQtyChange: (addonId: string, qty: number) => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onRemove: () => void;
  isPortal: boolean;
  currencyCode: string;
}) {
  const theme = useSmsTheme();
  const { data: eligibleStaff = [], isLoading: loadingStaff } = useBookingStaff(
    { branchId, serviceId: line.serviceId },
    orgId,
    isPortal,
    Boolean(branchId && line.serviceId),
  );

  const { data: resourceInfo } = useBookingResources(
    { branchId, serviceId: line.serviceId },
    orgId,
    Boolean(branchId && line.serviceId && !isPortal),
  );

  const staffOptions = [
    { value: '', label: 'Any Available Eligible Staff' },
    ...eligibleStaff.map((s) => ({
      value: s.id,
      label: `${s.fullName} (${s.primaryDesignation ?? 'Staff'} • ${s.effectiveDurationMinutes ?? line.baseDurationMinutes}m)`,
    })),
  ];

  const selectedStaffObj = eligibleStaff.find((s) => s.id === line.staffId);
  const serviceDuration =
    selectedStaffObj?.effectiveServiceDurationMinutes ??
    selectedStaffObj?.effectiveDurationMinutes ??
    line.baseDurationMinutes;

  const resourceOptions = [
    { value: '', label: 'Auto-assign available resource' },
    ...(resourceInfo?.resources ?? []).map((r) => ({
      value: r.id,
      label: `${r.label} (${r.resourceType?.name || 'Resource'})`,
    })),
  ];

  return (
    <View
      style={[
        styles.serviceCard,
        { backgroundColor: theme.colors.input, borderColor: theme.colors.border },
      ]}
    >
      <View style={styles.serviceCardHeader}>
        <View style={[styles.seqBadge, { backgroundColor: theme.colors.primarySoft }]}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: theme.colors.primary }}>
            {index + 1}
          </Text>
        </View>
        <View style={styles.flexOneMin0}>
          <Text
            numberOfLines={1}
            style={{ fontSize: 14, fontWeight: '700', color: theme.colors.textPrimary }}
          >
            {line.serviceName}
          </Text>
          <Text
            numberOfLines={2}
            style={{ fontSize: 12, color: theme.colors.textMuted, marginTop: 2 }}
          >
            {formatMoney(line.priceAmount, currencyCode)} •{' '}
            {formatDurationLabel(serviceDuration)}
            {line.requiredResources.length > 0
              ? ` • Requires: ${line.requiredResources
                  .map((r) => r.resourceTypeName)
                  .join(', ')}`
              : ''}
          </Text>
        </View>

        <View style={styles.seqControls}>
          {totalLines > 1 ? (
            <>
              <Pressable
                disabled={index === 0}
                onPress={onMoveUp}
                style={[styles.iconBtn, { opacity: index === 0 ? 0.35 : 1 }]}
                accessibilityLabel="Move service earlier"
              >
                <ArrowUp size={15} color={theme.colors.textSecondary} />
              </Pressable>
              <Pressable
                disabled={index === totalLines - 1}
                onPress={onMoveDown}
                style={[styles.iconBtn, { opacity: index === totalLines - 1 ? 0.35 : 1 }]}
                accessibilityLabel="Move service later"
              >
                <ArrowDown size={15} color={theme.colors.textSecondary} />
              </Pressable>
            </>
          ) : null}
          <Pressable
            onPress={onRemove}
            style={styles.iconBtn}
            accessibilityLabel={`Remove ${line.serviceName}`}
          >
            <Trash2 size={15} color={theme.colors.danger} />
          </Pressable>
        </View>
      </View>

      <SMSDropdown
        label="Assigned Staff"
        options={staffOptions}
        value={line.staffId || ''}
        onChange={(val) => {
          const found = eligibleStaff.find((s) => s.id === val);
          onChangeStaff(val || '', found);
        }}
        disabled={loadingStaff}
        placeholder={loadingStaff ? 'Loading eligible staff...' : 'Any eligible staff'}
      />

      {!isPortal && resourceInfo?.requiresResource ? (
        <SMSDropdown
          label="Specific Resource (Optional)"
          options={resourceOptions}
          value={line.preferredResourceId || ''}
          onChange={(val) => onChangeResource(val || '')}
          placeholder="Auto-assign available resource"
        />
      ) : null}

      {!loadingStaff && eligibleStaff.length === 0 ? (
        <View style={styles.warnInline}>
          <AlertTriangle size={14} color={theme.colors.danger} />
          <Text style={{ fontSize: 12, color: theme.colors.danger, flex: 1 }}>
            No eligible active staff assigned to perform this service at the selected branch.
          </Text>
        </View>
      ) : null}

      <AddonChipsForLine
        orgId={orgId}
        branchId={branchId}
        serviceId={line.serviceId}
        selectedAddons={line.addons}
        onToggleAddon={onToggleAddon}
        onQtyChange={onQtyChange}
        isPortal={isPortal}
        currencyCode={currencyCode}
      />
    </View>
  );
}

export interface CreateAppointmentFormBodyProps {
  visible: boolean;
  onClose: () => void;
  orgId?: string | null;
  defaultBranchId?: string;
  mode?: 'staff' | 'portal';
  onBooked?: (created: AppointmentRecord) => void;
  onFooterStateChange?: (state: {
    summaryText: string;
    canSubmit: boolean;
    isPending: boolean;
    onSubmit: () => void;
  }) => void;
}

export function CreateAppointmentFormBody({
  visible,
  onClose,
  orgId,
  defaultBranchId = '',
  mode = 'staff',
  onBooked,
  onFooterStateChange,
}: CreateAppointmentFormBodyProps) {
  const theme = useSmsTheme();
  const isPortal = mode === 'portal';

  const [customerSearch, setCustomerSearch] = useState('');
  const [debouncedCustomerSearch, setDebouncedCustomerSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] =
    useState<BookingCustomerOption | null>(null);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const [selectedBranchId, setSelectedBranchId] = useState(defaultBranchId || '');
  const [serviceSearch, setServiceSearch] = useState('');
  const [debouncedServiceSearch, setDebouncedServiceSearch] = useState('');
  const [selectedServices, setSelectedServices] = useState<SelectedServiceDraft[]>([]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedCustomerSearch(customerSearch), 250);
    return () => clearTimeout(t);
  }, [customerSearch]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedServiceSearch(serviceSearch), 250);
    return () => clearTimeout(t);
  }, [serviceSearch]);

  const todayStr = useMemo(() => toIsoDateOnly(new Date()), []);
  const [appointmentDate, setAppointmentDate] = useState(todayStr);
  const [selectedSlot, setSelectedSlot] = useState<AvailableSlotOption | null>(null);
  const [bookingSource, setBookingSource] = useState<
    'staff_booked' | 'walk_in' | 'phone'
  >('staff_booked');
  const [notes, setNotes] = useState('');
  const [submitConflict, setSubmitConflict] = useState<{
    message: string;
    alternatives?: { sameStaffNextSlots?: AvailableSlotOption[] } | null;
  } | null>(null);

  const { branches: staffBranches } = useAppointmentFilterLookups(
    selectedBranchId || undefined,
    orgId,
    visible && !isPortal,
  );
  const { data: portalBranches = [] } = usePortalBranches(
    orgId,
    Boolean(visible && isPortal),
  );
  const branchList = isPortal ? portalBranches : staffBranches;
  const branchId = selectedBranchId || defaultBranchId || branchList[0]?.id || '';

  const { data: customers = [], isFetching: loadingCustomers } = useBookingCustomers(
    debouncedCustomerSearch,
    orgId,
    Boolean(visible && !isPortal),
  );

  const { data: catalogServices = [], isFetching: loadingServices } = useBookingServices(
    { branchId, search: debouncedServiceSearch, date: appointmentDate },
    orgId,
    isPortal,
    Boolean(visible && branchId),
  );

  const { create } = useAppointmentMutations(orgId);

  const branchOptions = useMemo(
    () =>
      branchList.map((b) => ({
        value: b.id,
        label: b.code ? `${b.name} (${b.code})` : b.name,
      })),
    [branchList],
  );

  const selectedBranchObj = branchList.find((b) => b.id === branchId);

  const handleSyncServicesFromDropdown = (nextIds: string[]) => {
    const idSet = new Set(nextIds);
    setSelectedServices((prev) => {
      const kept = prev.filter((item) => idSet.has(item.serviceId));
      const keptIds = new Set(kept.map((item) => item.serviceId));
      const newlyAdded: SelectedServiceDraft[] = [];
      for (const id of nextIds) {
        if (keptIds.has(id)) continue;
        const svc = catalogServices.find((s) => s.id === id);
        if (!svc) continue;
        newlyAdded.push({
          serviceId: svc.id,
          serviceName: svc.name,
          priceAmount: svc.effectivePriceAmount ?? svc.basePriceAmount,
          baseDurationMinutes:
            svc.effectiveDurationMinutes ?? svc.baseDurationMinutes,
          requiredResources: svc.requiredResources ?? [],
          staffId: '',
          staffName: '',
          staffDurationOverride: null,
          preferredResourceId: '',
          addons: [],
        });
      }
      return [...kept, ...newlyAdded];
    });
    setSelectedSlot(null);
  };

  const customerDropdownOptions = useMemo(() => {
    const map = new Map<string, BookingCustomerOption>();
    if (selectedCustomer) {
      map.set(selectedCustomer.id, selectedCustomer);
    }
    for (const c of customers) {
      map.set(c.id, c);
    }
    return Array.from(map.values()).map((c) => ({
      value: c.id,
      label: c.fullName,
      description: `${c.customerCode} • ${c.phoneNumber || c.email || 'No contact'}`,
      badge: c.isBlocked
        ? 'Blocked'
        : c.noShowRisk?.hasNoShowRisk
          ? `Risk (${c.noShowRisk.recentNoShowCount})`
          : null,
      badgeVariant: c.isBlocked
        ? ('danger' as const)
        : c.noShowRisk?.hasNoShowRisk
          ? ('warning' as const)
          : ('neutral' as const),
    }));
  }, [customers, selectedCustomer]);

  const handleToggleAddon = (lineIdx: number, addon: BookingAddonOption) => {
    setSelectedServices((prev) =>
      prev.map((line, idx) => {
        if (idx !== lineIdx) return line;
        const exists = line.addons.some((a) => a.addonId === addon.id);
        const nextAddons: SelectedAddonDraft[] = exists
          ? line.addons.filter((a) => a.addonId !== addon.id)
          : [
              ...line.addons,
              {
                addonId: addon.id,
                name: addon.name,
                addonType: addon.addonType,
                priceAmount: addon.priceAmount,
                durationMinutes:
                  addon.addonType === 'service_addon' ? addon.durationMinutes || 0 : 0,
                quantity: 1,
              },
            ];
        return { ...line, addons: nextAddons };
      }),
    );
    setSelectedSlot(null);
  };

  const handleAddonQtyChange = (lineIdx: number, addonId: string, qty: number) => {
    setSelectedServices((prev) =>
      prev.map((line, idx) => {
        if (idx !== lineIdx) return line;
        return {
          ...line,
          addons: line.addons.map((a) =>
            a.addonId === addonId ? { ...a, quantity: qty } : a,
          ),
        };
      }),
    );
    setSelectedSlot(null);
  };

  const totals = useMemo(() => {
    let totalDuration = 0;
    let totalAmount = 0;
    let addonExtMinutes = 0;

    for (const line of selectedServices) {
      const svcDur = line.staffDurationOverride ?? line.baseDurationMinutes ?? 0;
      const lineAddonDur = line.addons.reduce(
        (s, a) => s + (a.durationMinutes || 0) * (a.quantity || 1),
        0,
      );
      const lineAddonPrice = line.addons.reduce(
        (s, a) => s + (a.priceAmount || 0) * (a.quantity || 1),
        0,
      );
      addonExtMinutes += lineAddonDur;
      totalDuration += svcDur + lineAddonDur;
      totalAmount += (line.priceAmount || 0) + lineAddonPrice;
    }

    return { totalDuration, totalAmount, addonExtMinutes };
  }, [selectedServices]);

  const slotsPayload = useMemo(
    () => ({
      branchId,
      date: appointmentDate,
      channel: isPortal ? 'online_portal' : 'staff_desk',
      services: selectedServices.map((s) => ({
        serviceId: s.serviceId,
        staffId: s.staffId || undefined,
        preferredResourceId: s.preferredResourceId || undefined,
        addons: s.addons.map((a) => ({
          addonId: a.addonId,
          quantity: a.quantity || 1,
        })),
      })),
    }),
    [branchId, appointmentDate, isPortal, selectedServices],
  );

  const slotsQuery = useQuery({
    queryKey: queryKeys.appointments.wizardSlots(orgId, slotsPayload),
    queryFn: () =>
      isPortal
        ? appointmentsApi.checkPortalAvailableSlots(slotsPayload, orgId)
        : appointmentsApi.checkAvailableSlots(slotsPayload, orgId),
    enabled: Boolean(
      visible && branchId && selectedServices.length > 0 && appointmentDate,
    ),
    retry: false,
  });

  const availabilityData = slotsQuery.data ?? null;
  const currencyCode = availabilityData?.currencyCode || 'INR';
  const availabilityError = slotsQuery.isError
    ? extractAppointmentErrMsg(slotsQuery.error, 'Unable to compute available slots.')
    : '';

  const serviceDropdownOptions = useMemo(() => {
    const map = new Map<
      string,
      {
        value: string;
        label: string;
        description?: string;
        badge?: string | null;
      }
    >();
    for (const s of selectedServices) {
      map.set(s.serviceId, {
        value: s.serviceId,
        label: s.serviceName,
        description: `${formatDurationLabel(s.baseDurationMinutes)} • ${formatMoney(s.priceAmount, currencyCode)}`,
      });
    }
    for (const svc of catalogServices) {
      map.set(svc.id, {
        value: svc.id,
        label: svc.name,
        description: `${svc.category?.name || 'Service'} • ${formatDurationLabel(
          svc.effectiveDurationMinutes ?? svc.baseDurationMinutes,
        )} • ${formatMoney(
          svc.effectivePriceAmount ?? svc.basePriceAmount,
          currencyCode,
        )}`,
        badge: svc.requiredResources?.length ? 'Resource' : null,
      });
    }
    return Array.from(map.values());
  }, [catalogServices, selectedServices, currencyCode]);

  const groupedSlots = useMemo(() => {
    const slots = availabilityData?.slots ?? [];
    const groups: Record<'morning' | 'afternoon' | 'evening', AvailableSlotOption[]> = {
      morning: [],
      afternoon: [],
      evening: [],
    };
    for (const s of slots) {
      const hour = Number((s.startTime || '00:00').split(':')[0]);
      if (hour < 12) groups.morning.push(s);
      else if (hour < 17) groups.afternoon.push(s);
      else groups.evening.push(s);
    }
    return [
      { key: 'morning', label: 'Morning (Before 12:00)', items: groups.morning },
      { key: 'afternoon', label: 'Afternoon (12:00 – 16:59)', items: groups.afternoon },
      { key: 'evening', label: 'Evening (17:00+)', items: groups.evening },
    ].filter((g) => g.items.length > 0);
  }, [availabilityData?.slots]);

  const canSubmit = Boolean(
    (isPortal || (selectedCustomer && !selectedCustomer.isBlocked)) &&
      branchId &&
      selectedServices.length > 0 &&
      selectedSlot,
  );

  const handleSubmitBooking = async () => {
    if (!canSubmit || !selectedSlot) return;
    setSubmitConflict(null);

    try {
      const created = await create.mutateAsync({
        isPortal,
        payload: {
          customerId: isPortal ? undefined : selectedCustomer?.id,
          branchId,
          appointmentDate,
          startTime: selectedSlot.startTime,
          bookingSource: isPortal ? 'online_portal' : bookingSource,
          notes: notes.trim() || undefined,
          services: selectedServices.map((s, idx) => ({
            serviceId: s.serviceId,
            staffId: s.staffId || selectedSlot.lineItems?.[idx]?.staffId || undefined,
            preferredResourceId: s.preferredResourceId || undefined,
            sequenceOrder: idx + 1,
            addons: s.addons.map((a) => ({
              addonId: a.addonId,
              quantity: a.quantity || 1,
            })),
          })),
        },
      });
      onBooked?.(created);
      onClose();
    } catch (err: unknown) {
      const statusCode = (err as { statusCode?: number })?.statusCode;
      const alts = (
        err as { details?: { alternatives?: { sameStaffNextSlots?: AvailableSlotOption[] } } }
      )?.details?.alternatives;
      if (statusCode === 409) {
        setSubmitConflict({
          message: extractAppointmentErrMsg(err, 'This slot was just taken.'),
          alternatives: alts ?? null,
        });
        setSelectedSlot(null);
        void slotsQuery.refetch();
      }
    }
  };

  const summaryText =
    selectedServices.length > 0
      ? `${selectedServices.length} service${selectedServices.length > 1 ? 's' : ''} • ${formatDurationLabel(
          selectedSlot?.totalDurationMinutes || totals.totalDuration,
        )} • ${formatMoney(
          availabilityData?.estimatedTotalAmount ?? totals.totalAmount,
          currencyCode,
        )}`
      : 'Select services & time slot to book';

  const submitRef = useRef(handleSubmitBooking);

  useEffect(() => {
    submitRef.current = handleSubmitBooking;
  });

  useEffect(() => {
    onFooterStateChange?.({
      summaryText,
      canSubmit,
      isPending: create.isPending,
      onSubmit: () => {
        void submitRef.current();
      },
    });
  }, [summaryText, canSubmit, create.isPending, onFooterStateChange]);

  const bookingSourceLabel = isPortal
    ? 'Online Portal'
    : STAFF_BOOKING_SOURCE_OPTIONS.find((o) => o.value === bookingSource)?.label ||
      'Staff Booked';

  const maxDate = useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 2);
    return d;
  }, []);

  return (
    <>
      <View style={styles.formStack}>
        {/* SECTION 1: Client, Branch & Source */}
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: theme.colors.card, borderColor: theme.colors.border },
          ]}
        >
          <View style={styles.sectionHeaderRow}>
            <User size={14} color={theme.colors.primary} />
            <Text style={[styles.sectionHeaderText, { color: theme.colors.textMuted }]}>
              {isPortal ? '1. Branch Selection' : '1. Client & Branch'}
            </Text>
          </View>

          {!isPortal ? (
            <View style={styles.customerPickerWrap}>
              <SMSDropdown
                label="Customer"
                required
                searchable
                options={customerDropdownOptions}
                value={selectedCustomer?.id || ''}
                onChange={(val) => {
                  if (!val) {
                    setSelectedCustomer(null);
                    return;
                  }
                  const found =
                    customers.find((c) => c.id === val) ??
                    (selectedCustomer?.id === val ? selectedCustomer : null);
                  if (found) setSelectedCustomer(found);
                }}
                onSearchChange={setCustomerSearch}
                disableClientFilter
                isLoading={loadingCustomers}
                placeholder="Select customer (latest 5 shown) or search..."
                searchPlaceholder="Search customer by name, phone, email, or code..."
              />
              <SMSButton
                title="Quick-Add Customer"
                variant="secondary"
                size="sm"
                leftIcon={<UserPlus size={14} color={theme.colors.primary} />}
                onPress={() => setQuickAddOpen(true)}
                fullWidth
              />
            </View>
          ) : null}

          {selectedCustomer?.isBlocked ? (
            <View
              style={[
                styles.alertBox,
                { backgroundColor: theme.colors.dangerSoft, borderColor: theme.colors.danger },
              ]}
            >
              <AlertTriangle size={15} color={theme.colors.danger} />
              <Text style={{ fontSize: 12, color: theme.colors.danger, flex: 1 }}>
                <Text style={{ fontWeight: '700' }}>{selectedCustomer.fullName}</Text> is blocked and cannot book new appointments.
              </Text>
              <Pressable onPress={() => setSelectedCustomer(null)} style={{ padding: 4 }}>
                <X size={14} color={theme.colors.danger} />
              </Pressable>
            </View>
          ) : null}

          {selectedCustomer &&
          !selectedCustomer.isBlocked &&
          selectedCustomer.noShowRisk?.hasNoShowRisk ? (
            <View
              style={[
                styles.alertBox,
                { backgroundColor: theme.colors.warningSoft, borderColor: theme.colors.warning },
              ]}
            >
              <AlertTriangle size={15} color={theme.colors.warning} />
              <Text style={{ fontSize: 12, color: theme.colors.warning, flex: 1 }}>
                Advisory: {selectedCustomer.noShowRisk.recentNoShowCount} no-show(s) in the last{' '}
                {selectedCustomer.noShowRisk.windowDays} days.
              </Text>
              <NoShowRiskBadge risk={selectedCustomer.noShowRisk} size="sm" />
            </View>
          ) : null}

          <SMSDropdown
            label="Branch"
            required
            options={branchOptions}
            value={branchId}
            onChange={(val) => {
              setSelectedBranchId(val);
              setSelectedServices([]);
              setSelectedSlot(null);
              setServiceSearch('');
            }}
            placeholder="Select branch"
          />

          {!isPortal ? (
            <SMSDropdown
              label="Booking Source"
              options={STAFF_BOOKING_SOURCE_OPTIONS}
              value={bookingSource}
              onChange={(val) =>
                setBookingSource(val as 'staff_booked' | 'walk_in' | 'phone')
              }
            />
          ) : null}

          {isPortal &&
          selectedBranchObj &&
          selectedBranchObj.onlineBookingEnabled === false ? (
            <View
              style={[
                styles.alertBox,
                { backgroundColor: theme.colors.warningSoft, borderColor: theme.colors.warning },
              ]}
            >
              <Text style={{ fontSize: 12, color: theme.colors.warning, flex: 1 }}>
                Online booking is currently paused for {selectedBranchObj.name}. Please contact the branch directly
                {selectedBranchObj.branchContact?.phoneNumber
                  ? ` at ${selectedBranchObj.branchContact.phoneCountryCode || ''} ${selectedBranchObj.branchContact.phoneNumber}`
                  : ''}
                .
              </Text>
            </View>
          ) : null}
        </View>

        {/* SECTION 2: Services, Staff, Resources & Add-ons */}
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: theme.colors.card, borderColor: theme.colors.border },
          ]}
        >
          <View style={styles.sectionHeaderBetween}>
            <View style={styles.sectionHeaderRow}>
              <Layers size={14} color={theme.colors.primary} />
              <Text style={[styles.sectionHeaderText, { color: theme.colors.textMuted }]}>
                2. Services, Staff &amp; Add-ons
              </Text>
            </View>
            {totals.addonExtMinutes > 0 ? (
              <SMSBadge
                label={`+${totals.addonExtMinutes}m add-ons`}
                variant="info"
                size="sm"
              />
            ) : null}
          </View>

          <SMSDropdown
            label="Services"
            required
            isMulti
            searchable
            options={serviceDropdownOptions}
            selectedValues={selectedServices.map((s) => s.serviceId)}
            onMultiChange={handleSyncServicesFromDropdown}
            onSearchChange={setServiceSearch}
            disableClientFilter
            isLoading={loadingServices}
            placeholder="Select services (latest 5 shown) or search..."
            searchPlaceholder="Search service by name..."
            disabled={!branchId}
          />

          {selectedServices.length > 0 ? (
            <View style={{ gap: 10 }}>
              {selectedServices.map((line, idx) => (
                <ServiceConfigurationCard
                  key={`${line.serviceId}-${idx}`}
                  orgId={orgId}
                  branchId={branchId}
                  line={line}
                  index={idx}
                  totalLines={selectedServices.length}
                  isPortal={isPortal}
                  currencyCode={currencyCode}
                  onChangeStaff={(staffId, staffObj) => {
                    setSelectedServices((prev) =>
                      prev.map((item, i) =>
                        i === idx
                          ? {
                              ...item,
                              staffId,
                              staffName: staffObj?.fullName || '',
                              staffDurationOverride:
                                staffObj?.durationOverrideMinutes ?? null,
                            }
                          : item,
                      ),
                    );
                    setSelectedSlot(null);
                  }}
                  onChangeResource={(resId) => {
                    setSelectedServices((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, preferredResourceId: resId } : item,
                      ),
                    );
                    setSelectedSlot(null);
                  }}
                  onToggleAddon={(addon) => handleToggleAddon(idx, addon)}
                  onQtyChange={(addonId, qty) =>
                    handleAddonQtyChange(idx, addonId, qty)
                  }
                  onMoveUp={() => {
                    if (idx === 0) return;
                    setSelectedServices((prev) => {
                      const next = [...prev];
                      [next[idx - 1], next[idx]] = [next[idx]!, next[idx - 1]!];
                      return next;
                    });
                    setSelectedSlot(null);
                  }}
                  onMoveDown={() => {
                    if (idx >= selectedServices.length - 1) return;
                    setSelectedServices((prev) => {
                      const next = [...prev];
                      [next[idx], next[idx + 1]] = [next[idx + 1]!, next[idx]!];
                      return next;
                    });
                    setSelectedSlot(null);
                  }}
                  onRemove={() => {
                    setSelectedServices((prev) => prev.filter((_, i) => i !== idx));
                    setSelectedSlot(null);
                  }}
                />
              ))}
            </View>
          ) : null}
        </View>

        {/* SECTION 3: Date, Available Slots & Notes */}
        <View
          style={[
            styles.sectionCard,
            { backgroundColor: theme.colors.card, borderColor: theme.colors.border },
          ]}
        >
          <View style={styles.sectionHeaderBetween}>
            <View style={styles.sectionHeaderRow}>
              <Calendar size={14} color={theme.colors.primary} />
              <Text style={[styles.sectionHeaderText, { color: theme.colors.textMuted }]}>
                3. Date, Available Slots &amp; Notes
              </Text>
            </View>
            <SMSButton
              title="Refresh"
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw size={13} color={theme.colors.textPrimary} />}
              disabled={selectedServices.length === 0 || !branchId}
              loading={slotsQuery.isFetching}
              onPress={() => void slotsQuery.refetch()}
            />
          </View>

          <SMSDatePicker
            label="Appointment Date"
            value={parseIsoToDate(appointmentDate)}
            minDate={new Date()}
            maxDate={maxDate}
            onChange={(d) => {
              setAppointmentDate(toIsoDateOnly(d));
              setSelectedSlot(null);
            }}
          />

          {selectedServices.length === 0 ? (
            <Text style={{ fontSize: 12, color: theme.colors.textMuted }}>
              Add at least one service above to view real-time available time slots.
            </Text>
          ) : availabilityError ? (
            <View
              style={[
                styles.alertBox,
                { backgroundColor: theme.colors.dangerSoft, borderColor: theme.colors.danger },
              ]}
            >
              <Text style={{ fontSize: 12, color: theme.colors.danger, flex: 1 }}>
                {availabilityError}
              </Text>
            </View>
          ) : slotsQuery.isFetching ? (
            <SMSSkeletonCard />
          ) : availabilityData?.onlineBookingPaused ? (
            <View
              style={[
                styles.alertBox,
                { backgroundColor: theme.colors.warningSoft, borderColor: theme.colors.warning },
              ]}
            >
              <Text style={{ fontSize: 12, color: theme.colors.warning, flex: 1 }}>
                {availabilityData.message}
              </Text>
            </View>
          ) : !availabilityData?.slots?.length ? (
            <SMSEmptyState
              title="No available time slots"
              description={
                availabilityData?.message ||
                'No open slots satisfy staff schedules, leave, operating hours, and required resources on this date.'
              }
            />
          ) : (
            <View style={{ gap: 10 }}>
              <Text style={{ fontSize: 12, color: theme.colors.textMuted }}>
                {availabilityData.slots.length} available slot(s) in{' '}
                <Text style={{ fontWeight: '700', color: theme.colors.textPrimary }}>
                  {availabilityData.timezone}
                </Text>
              </Text>

              {groupedSlots.map((group) => (
                <View key={group.key} style={{ gap: 6 }}>
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '700',
                      textTransform: 'uppercase',
                      color: theme.colors.textMuted,
                    }}
                  >
                    {group.label}
                  </Text>
                  <View style={styles.slotsGrid}>
                    {group.items.map((slot) => {
                      const active = selectedSlot?.startTime === slot.startTime;
                      return (
                        <Pressable
                          key={slot.startTime}
                          onPress={() => setSelectedSlot(slot)}
                          style={[
                            styles.slotTile,
                            {
                              borderColor: active
                                ? theme.colors.primary
                                : theme.colors.border,
                              backgroundColor: active
                                ? theme.colors.primary
                                : theme.colors.input,
                            },
                          ]}
                        >
                          <Text
                            style={{
                              fontSize: 13,
                              fontWeight: '700',
                              color: active
                                ? theme.colors.onPrimary
                                : theme.colors.textPrimary,
                            }}
                          >
                            {slot.startTime}
                          </Text>
                          <Text
                            style={{
                              fontSize: 11,
                              color: active
                                ? theme.colors.onPrimary
                                : theme.colors.textMuted,
                            }}
                          >
                            to {slot.endTime}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ))}
            </View>
          )}

          <SMSTextarea
            label="Appointment Notes (Optional)"
            placeholder="e.g. Customer requested extra gentle scalp massage..."
            minHeight={72}
            maxLength={500}
            showCharCount
            value={notes}
            onChangeText={setNotes}
          />
        </View>

        {/* SECTION 4: Live Booking Preview (Bottom Panel) */}
        <View
          style={[
            styles.previewCard,
            {
              backgroundColor: theme.colors.primarySoft,
              borderColor: theme.colors.primaryBorder,
            },
          ]}
        >
          <View style={styles.sectionHeaderBetween}>
            <View style={styles.sectionHeaderRow}>
              <CheckCircle2 size={15} color={theme.colors.primary} />
              <Text style={[styles.sectionHeaderText, { color: theme.colors.primary }]}>
                Booking Preview
              </Text>
            </View>
            <SMSBadge
              label={canSubmit ? 'Ready to Confirm' : 'Incomplete Details'}
              variant={canSubmit ? 'success' : 'neutral'}
              size="sm"
            />
          </View>

          {submitConflict ? (
            <View
              style={[
                styles.alertBox,
                {
                  flexDirection: 'column',
                  alignItems: 'stretch',
                  backgroundColor: theme.colors.dangerSoft,
                  borderColor: theme.colors.danger,
                },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.colors.danger }}>
                {submitConflict.message}
              </Text>
              {submitConflict.alternatives?.sameStaffNextSlots?.length ? (
                <View style={styles.slotsGrid}>
                  {submitConflict.alternatives.sameStaffNextSlots.map((alt) => (
                    <Pressable
                      key={alt.startTime}
                      onPress={() => {
                        setSelectedSlot(alt);
                        setSubmitConflict(null);
                      }}
                      style={[
                        styles.altChip,
                        { backgroundColor: theme.colors.card, borderColor: theme.colors.primary },
                      ]}
                    >
                      <Text style={{ fontSize: 12, fontWeight: '600', color: theme.colors.primary }}>
                        {alt.startTime} – {alt.endTime}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}

          <View style={styles.previewGrid}>
            {!isPortal ? (
              <View style={styles.previewCell}>
                <Text style={[styles.previewLabel, { color: theme.colors.textMuted }]}>
                  Customer
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.previewValue, { color: theme.colors.textPrimary }]}
                >
                  {selectedCustomer?.fullName || 'Not selected'}
                </Text>
                {selectedCustomer ? (
                  <Text
                    numberOfLines={1}
                    style={[styles.previewSub, { color: theme.colors.textMuted }]}
                  >
                    {selectedCustomer.phoneNumber ||
                      selectedCustomer.email ||
                      selectedCustomer.customerCode}
                  </Text>
                ) : null}
              </View>
            ) : null}

            <View style={styles.previewCell}>
              <Text style={[styles.previewLabel, { color: theme.colors.textMuted }]}>
                Branch &amp; Channel
              </Text>
              <View style={styles.inlineIconText}>
                <MapPin size={12} color={theme.colors.primary} />
                <Text
                  numberOfLines={1}
                  style={[styles.previewValue, { color: theme.colors.textPrimary, flex: 1 }]}
                >
                  {selectedBranchObj?.name || 'Not selected'}
                </Text>
              </View>
              <Text numberOfLines={1} style={[styles.previewSub, { color: theme.colors.textMuted }]}>
                {bookingSourceLabel}
              </Text>
            </View>

            <View style={styles.previewCell}>
              <Text style={[styles.previewLabel, { color: theme.colors.textMuted }]}>
                Date &amp; Time
              </Text>
              <Text style={[styles.previewValue, { color: theme.colors.textPrimary }]}>
                {appointmentDate}
              </Text>
              <Text style={[styles.previewSub, { color: theme.colors.textMuted }]}>
                {selectedSlot
                  ? `${selectedSlot.startTime} – ${selectedSlot.endTime}`
                  : 'Select a slot above'}
              </Text>
            </View>

            <View style={styles.previewCell}>
              <Text style={[styles.previewLabel, { color: theme.colors.textMuted }]}>
                Estimated Total
              </Text>
              <Text style={[styles.previewValue, { color: theme.colors.textPrimary }]}>
                {formatMoney(
                  availabilityData?.estimatedTotalAmount ?? totals.totalAmount,
                  currencyCode,
                )}
              </Text>
              <Text style={[styles.previewSub, { color: theme.colors.textMuted }]}>
                {selectedServices.length} service(s) •{' '}
                {formatDurationLabel(
                  selectedSlot?.totalDurationMinutes || totals.totalDuration,
                )}
              </Text>
            </View>
          </View>

          {selectedSlot?.lineItems?.length ? (
            <View style={[styles.timelineBox, { borderTopColor: theme.colors.primaryBorder }]}>
              <Text style={[styles.previewLabel, { color: theme.colors.textMuted }]}>
                Scheduled Timeline &amp; Auto-Allocated Resources
              </Text>
              {selectedSlot.lineItems.map((li) => (
                <View
                  key={li.sequenceOrder}
                  style={[styles.timelineRow, { borderBottomColor: theme.colors.borderSubtle }]}
                >
                  <View style={styles.flexOneMin0}>
                    <Text
                      numberOfLines={1}
                      style={{ fontSize: 12, fontWeight: '600', color: theme.colors.textPrimary }}
                    >
                      {li.sequenceOrder}. {li.serviceName}
                    </Text>
                    <Text numberOfLines={1} style={{ fontSize: 11, color: theme.colors.textMuted }}>
                      with {li.staffName || 'Eligible staff'}
                    </Text>
                  </View>
                  <View style={styles.timelineRight}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: theme.colors.textPrimary }}>
                      {li.startTime} – {li.endTime}
                    </Text>
                    {li.resources?.map((r) => (
                      <SMSBadge
                        key={r.resourceId}
                        label={r.resourceLabel}
                        variant="info"
                        size="sm"
                      />
                    ))}
                  </View>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </View>

      {!isPortal ? (
        <QuickAddCustomerModal
          visible={quickAddOpen}
          onClose={() => setQuickAddOpen(false)}
          branches={branchList.map((b) => ({ id: b.id, name: b.name, code: b.code }))}
          defaultBranchId={branchId}
          orgId={orgId}
          onCreated={(created) => {
            setSelectedCustomer({
              id: created.id,
              customerCode: created.customerCode,
              fullName: created.fullName,
              phoneCountryCode: created.phoneCountryCode,
              phoneNumber: created.phoneNumber,
              email: created.email,
              status: created.status,
              isBlocked: false,
              noShowRisk: {
                recentNoShowCount: 0,
                windowDays: 90,
                threshold: 2,
                hasNoShowRisk: false,
              },
            });
          }}
        />
      ) : null}
    </>
  );
}

export interface CreateAppointmentModalProps {
  visible: boolean;
  onClose: () => void;
  orgId?: string | null;
  defaultBranchId?: string;
  mode?: 'staff' | 'portal';
  onBooked?: (created: AppointmentRecord) => void;
}

export function CreateAppointmentModal({
  visible,
  onClose,
  orgId,
  defaultBranchId = '',
  mode = 'staff',
  onBooked,
}: CreateAppointmentModalProps) {
  const theme = useSmsTheme();
  const [footerState, setFooterState] = useState<{
    summaryText: string;
    canSubmit: boolean;
    isPending: boolean;
    onSubmit: () => void;
  }>({
    summaryText: 'Select services & time slot to book',
    canSubmit: false,
    isPending: false,
    onSubmit: () => undefined,
  });

  if (!visible) return null;

  return (
    <SMSModal
      visible={visible}
      onClose={onClose}
      title={mode === 'portal' ? 'Book an Appointment' : 'Create Appointment'}
      dismissOnBackdropPress={!footerState.isPending}
      footer={
        <View style={styles.modalFooterWrap}>
          <Text
            numberOfLines={1}
            style={{ fontSize: 12, color: theme.colors.textMuted }}
          >
            {footerState.summaryText}
          </Text>
          <View style={styles.modalFooterBtns}>
            <SMSButton
              title="Cancel"
              variant="outline"
              size="sm"
              onPress={onClose}
              disabled={footerState.isPending}
            />
            <SMSButton
              title="Confirm Booking"
              variant="primary"
              size="sm"
              leftIcon={<Check size={14} color={theme.colors.onPrimary} />}
              loading={footerState.isPending}
              disabled={!footerState.canSubmit}
              onPress={footerState.onSubmit}
            />
          </View>
        </View>
      }
    >
      <CreateAppointmentFormBody
        key={`${mode}-${defaultBranchId || 'auto'}`}
        visible={visible}
        onClose={onClose}
        orgId={orgId}
        defaultBranchId={defaultBranchId}
        mode={mode}
        onBooked={onBooked}
        onFooterStateChange={setFooterState}
      />
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  formStack: { gap: 14 },
  sectionCard: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 12 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  sectionHeaderBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionHeaderText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  customerPickerWrap: { gap: 8 },
  alertBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  serviceCard: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 10 },
  serviceCardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  seqBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flexOneMin0: { flex: 1, minWidth: 0 },
  seqControls: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  iconBtn: { padding: 6 },
  warnInline: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  addonWrap: { borderTopWidth: 1, paddingTop: 8, gap: 6 },
  addonHeading: { fontSize: 11, fontWeight: '600' },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  addonChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 6,
  },
  addonTap: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderLeftWidth: 1,
    paddingLeft: 6,
    gap: 4,
  },
  qtyBtn: { paddingHorizontal: 4, paddingVertical: 2 },
  slotsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  slotTile: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minWidth: '30%',
    alignItems: 'center',
  },
  altChip: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  previewCard: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 12 },
  previewGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  previewCell: { width: '47%', minWidth: 130, gap: 2 },
  previewLabel: { fontSize: 11, fontWeight: '600' },
  previewValue: { fontSize: 13, fontWeight: '700' },
  previewSub: { fontSize: 11 },
  inlineIconText: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  timelineBox: { borderTopWidth: 1, paddingTop: 10, gap: 6 },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 4,
    borderBottomWidth: 1,
  },
  timelineRight: { alignItems: 'flex-end', gap: 4 },
  modalFooterWrap: { gap: 8 },
  modalFooterBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
});
