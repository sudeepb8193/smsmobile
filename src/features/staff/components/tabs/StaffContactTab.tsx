import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  Edit2,
  Eye,
  EyeOff,
  Heart,
  Mail,
  MapPin,
  Phone,
  Plus,
  Shield,
  Trash2,
  UserCheck,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { SMSDropdown } from '@/components/forms';
import { SMSEmptyState } from '@/components/feedback';
import {
  SMSBadge,
  SMSButton,
  SMSCard,
  SMSIconButton,
  SMSInput,
  SMSModal,
} from '@/components/ui';
import { AddEmergencyContactModal } from '../modals/AddEmergencyContactModal';
import type {
  CreateEmergencyContactPayload,
  StaffContactsRecord,
  StaffEmergencyContactRecord,
  StaffRecord,
  UpsertContactsPayload,
} from '../../types';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(
  (bg) => ({ value: bg, label: bg }),
);

const MARITAL_OPTIONS = [
  { value: 'single', label: 'Single' },
  { value: 'married', label: 'Married' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

export interface StaffContactTabProps {
  staff: StaffRecord;
  contacts?: StaffContactsRecord | null;
  emergencyContacts?: StaffEmergencyContactRecord[];
  onUpdateContacts: (payload: UpsertContactsPayload) => Promise<void>;
  onRevealNationalId: () => Promise<{ nationalIdNumber?: string | null } | null>;
  onCreateEmergencyContact: (
    payload: CreateEmergencyContactPayload,
  ) => Promise<void>;
  onUpdateEmergencyContact: (
    contactId: string,
    payload: CreateEmergencyContactPayload,
  ) => Promise<void>;
  onDeleteEmergencyContact: (contactId: string) => Promise<void>;
  savingContacts?: boolean;
  revealingNationalId?: boolean;
}

function EditContactsModal({
  visible,
  onClose,
  contacts,
  onSave,
  loading,
}: {
  visible: boolean;
  onClose: () => void;
  contacts?: StaffContactsRecord | null;
  onSave: (payload: UpsertContactsPayload) => Promise<void>;
  loading?: boolean;
}) {
  if (!visible) return null;
  return (
    <EditContactsModalBody
      key={contacts?.id ?? 'contacts'}
      visible={visible}
      onClose={onClose}
      contacts={contacts}
      onSave={onSave}
      loading={loading}
    />
  );
}

function EditContactsModalBody({
  visible,
  onClose,
  contacts,
  onSave,
  loading,
}: {
  visible: boolean;
  onClose: () => void;
  contacts?: StaffContactsRecord | null;
  onSave: (payload: UpsertContactsPayload) => Promise<void>;
  loading?: boolean;
}) {
  const [formData, setFormData] = useState<UpsertContactsPayload>({
    personalPhone: contacts?.personalPhone ?? '',
    personalEmail: contacts?.personalEmail ?? '',
    addressLine1: contacts?.addressLine1 ?? '',
    addressLine2: contacts?.addressLine2 ?? '',
    city: contacts?.city ?? '',
    state: contacts?.state ?? '',
    postalCode: contacts?.postalCode ?? '',
    countryCode: contacts?.countryCode ?? 'IN',
    bloodGroup: contacts?.bloodGroup ?? '',
    maritalStatus: contacts?.maritalStatus ?? 'single',
    nationalIdNumber: '',
  });

  const handleSave = async () => {
    await onSave({
      ...formData,
      personalPhone: formData.personalPhone?.trim() || undefined,
      personalEmail: formData.personalEmail?.trim() || undefined,
      nationalIdNumber: formData.nationalIdNumber?.trim() || undefined,
      bloodGroup: formData.bloodGroup || undefined,
    });
    onClose();
  };

  return (
    <SMSModal
      testID="edit-staff-contacts-modal"
      visible={visible}
      onClose={loading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading}
      title="Edit Contact Information"
      footer={
        <View style={styles.modalFooter}>
          <SMSButton
            title="Cancel"
            variant="outline"
            onPress={onClose}
            disabled={loading}
            style={styles.modalBtn}
          />
          <SMSButton
            testID="save-staff-contacts-btn"
            title="Save Details"
            variant="primary"
            loading={loading}
            onPress={() => void handleSave()}
            style={styles.modalBtn}
          />
        </View>
      }
    >
      <View style={styles.modalBody}>
        <SMSInput
          label="Personal Phone"
          keyboardType="phone-pad"
          value={formData.personalPhone ?? ''}
          maxLength={20}
          onChangeText={(t) =>
            setFormData((p) => ({ ...p, personalPhone: t.slice(0, 20) }))
          }
        />
        <SMSInput
          label="Personal Email"
          keyboardType="email-address"
          autoCapitalize="none"
          value={formData.personalEmail ?? ''}
          maxLength={150}
          onChangeText={(t) =>
            setFormData((p) => ({ ...p, personalEmail: t.slice(0, 150) }))
          }
        />
        <SMSInput
          label="Address Line 1"
          value={formData.addressLine1 ?? ''}
          maxLength={200}
          onChangeText={(t) =>
            setFormData((p) => ({ ...p, addressLine1: t.slice(0, 200) }))
          }
        />
        <SMSInput
          label="Address Line 2"
          value={formData.addressLine2 ?? ''}
          maxLength={200}
          onChangeText={(t) =>
            setFormData((p) => ({ ...p, addressLine2: t.slice(0, 200) }))
          }
        />
        <SMSInput
          label="City"
          value={formData.city ?? ''}
          maxLength={80}
          onChangeText={(t) =>
            setFormData((p) => ({ ...p, city: t.slice(0, 80) }))
          }
        />
        <SMSInput
          label="State"
          value={formData.state ?? ''}
          maxLength={80}
          onChangeText={(t) =>
            setFormData((p) => ({ ...p, state: t.slice(0, 80) }))
          }
        />
        <SMSInput
          label="Postal Code"
          value={formData.postalCode ?? ''}
          maxLength={20}
          onChangeText={(t) =>
            setFormData((p) => ({ ...p, postalCode: t.slice(0, 20) }))
          }
        />
        <SMSDropdown
          label="Blood Group"
          placeholder="Select blood group..."
          options={BLOOD_GROUPS}
          value={formData.bloodGroup ?? ''}
          onChange={(v) => setFormData((p) => ({ ...p, bloodGroup: v }))}
        />
        <SMSDropdown
          label="Marital Status"
          options={MARITAL_OPTIONS}
          value={String(formData.maritalStatus ?? 'single')}
          onChange={(v) => setFormData((p) => ({ ...p, maritalStatus: v }))}
        />
        <SMSInput
          label="Update National ID (Optional)"
          placeholder="Leave blank to preserve encrypted ID"
          value={formData.nationalIdNumber ?? ''}
          maxLength={100}
          onChangeText={(t) =>
            setFormData((p) => ({ ...p, nationalIdNumber: t.slice(0, 100) }))
          }
        />
      </View>
    </SMSModal>
  );
}

export function StaffContactTab({
  staff,
  contacts,
  emergencyContacts = [],
  onUpdateContacts,
  onRevealNationalId,
  onCreateEmergencyContact,
  onUpdateEmergencyContact,
  onDeleteEmergencyContact,
  savingContacts = false,
  revealingNationalId = false,
}: StaffContactTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission(staff.homeBranchId);

  const [revealedNationalId, setRevealedNationalId] = useState<string | null>(
    null,
  );
  const [editContactOpen, setEditContactOpen] = useState(false);
  const [addEmergencyOpen, setAddEmergencyOpen] = useState(false);
  const [editingEmergency, setEditingEmergency] =
    useState<StaffEmergencyContactRecord | null>(null);
  const [emergencySaving, setEmergencySaving] = useState(false);

  const canEditContacts =
    can('staff_contact.update') || can('staff_contact.create');
  const canRevealNationalId =
    can('staff_contact.manage') || can('staff_contact.reveal_sensitive');
  const canCreateEmergency =
    can('staff_emergency.create') || can('staff_emergency.manage');
  const canUpdateEmergency =
    can('staff_emergency.update') || can('staff_emergency.manage');
  const canDeleteEmergency =
    can('staff_emergency.delete') || can('staff_emergency.manage');

  const handleReveal = async () => {
    if (revealedNationalId) {
      setRevealedNationalId(null);
      return;
    }
    const res = await onRevealNationalId();
    if (res?.nationalIdNumber) {
      setRevealedNationalId(res.nationalIdNumber);
    }
  };

  const fullAddress =
    [
      contacts?.addressLine1,
      contacts?.addressLine2,
      contacts?.city,
      contacts?.state,
      contacts?.postalCode,
      contacts?.countryCode,
    ]
      .filter(Boolean)
      .join(', ') || 'No address registered';

  return (
    <View style={styles.container}>
      <SMSCard style={styles.card}>
        <View style={styles.sectionHeader}>
          <View style={styles.headerText}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Personal & Contact Information
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Stored securely and separate from system login credentials.
            </Text>
          </View>
          {canEditContacts ? (
            <SMSButton
              testID="edit-staff-contacts-btn"
              title="Edit"
              variant="outline"
              size="sm"
              leftIcon={<Edit2 size={13} color={theme.colors.textPrimary} />}
              onPress={() => setEditContactOpen(true)}
            />
          ) : null}
        </View>

        <View style={styles.infoList}>
          <View style={styles.infoRow}>
            <Phone size={15} color={theme.colors.textMuted} />
            <View style={styles.infoText}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                Personal Phone
              </Text>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 13 }}>
                {contacts?.personalPhone || 'Not provided'}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Mail size={15} color={theme.colors.textMuted} />
            <View style={styles.infoText}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                Personal Email
              </Text>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 13 }}>
                {contacts?.personalEmail || 'Not provided'}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Heart size={15} color={theme.colors.textMuted} />
            <View style={styles.infoText}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                Blood Group
              </Text>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 13 }}>
                {contacts?.bloodGroup || 'Not specified'}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <UserCheck size={15} color={theme.colors.textMuted} />
            <View style={styles.infoText}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                Marital Status
              </Text>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 13 }}>
                {contacts?.maritalStatus
                  ? String(contacts.maritalStatus).replace('_', ' ')
                  : 'Not specified'}
              </Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <MapPin size={15} color={theme.colors.textMuted} />
            <View style={styles.infoText}>
              <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                Residential Address
              </Text>
              <Text style={{ color: theme.colors.textPrimary, fontSize: 13 }}>
                {fullAddress}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={[
            styles.nationalIdBox,
            {
              backgroundColor: theme.colors.cardHover,
              borderColor: theme.colors.borderSubtle,
              borderRadius: theme.radius.lg,
            },
          ]}
        >
          <View style={styles.nidTop}>
            <Shield size={16} color={theme.colors.primary} />
            <View style={styles.infoText}>
              <Text
                style={{
                  color: theme.colors.textPrimary,
                  fontSize: 12,
                  fontWeight: theme.typography.fontWeights.bold,
                }}
              >
                National ID (Encrypted at Rest)
              </Text>
              <Text
                testID="staff-national-id-value"
                style={{
                  color: revealedNationalId
                    ? theme.colors.success
                    : theme.colors.textSecondary,
                  fontSize: 13,
                  fontWeight: revealedNationalId
                    ? theme.typography.fontWeights.bold
                    : theme.typography.fontWeights.regular,
                }}
              >
                {revealedNationalId ||
                  contacts?.nationalIdNumberMasked ||
                  'No National ID recorded'}
              </Text>
            </View>
            {contacts?.hasNationalId ? (
              <SMSBadge label="AES-256" variant="neutral" size="sm" />
            ) : null}
          </View>

          {contacts?.hasNationalId && canRevealNationalId ? (
            <SMSButton
              testID="reveal-national-id-btn"
              title={revealedNationalId ? 'Hide Number' : 'Reveal ID (Audited)'}
              variant="outline"
              size="sm"
              leftIcon={
                revealedNationalId ? (
                  <EyeOff size={13} color={theme.colors.textPrimary} />
                ) : (
                  <Eye size={13} color={theme.colors.textPrimary} />
                )
              }
              loading={revealingNationalId}
              onPress={() => void handleReveal()}
            />
          ) : null}
        </View>
      </SMSCard>

      {/* Emergency Contacts */}
      <SMSCard style={styles.card}>
        <View style={styles.sectionHeader}>
          <View style={styles.headerText}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Emergency Contacts
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Primary contact is notified first in workplace emergencies.
            </Text>
          </View>
          {canCreateEmergency ? (
            <SMSButton
              testID="add-emergency-contact-btn"
              title="Add"
              variant="primary"
              size="sm"
              leftIcon={<Plus size={14} color={theme.colors.onPrimary} />}
              onPress={() => setAddEmergencyOpen(true)}
            />
          ) : null}
        </View>

        {emergencyContacts.length > 0 ? (
          <View style={styles.emergList}>
            {emergencyContacts.map((ec) => (
              <View
                key={ec.id}
                testID={`emergency-contact-row-${ec.id}`}
                style={[
                  styles.emergRow,
                  {
                    borderColor: theme.colors.borderSubtle,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <View style={styles.infoText}>
                  <View style={styles.nameRow}>
                    <Text
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 13,
                        fontWeight: theme.typography.fontWeights.bold,
                      }}
                    >
                      {ec.contactName}
                    </Text>
                    <SMSBadge
                      label={ec.priority === 'primary' ? 'Primary' : 'Secondary'}
                      variant={ec.priority === 'primary' ? 'primary' : 'neutral'}
                      size="sm"
                    />
                  </View>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 12 }}>
                    {ec.relationship || 'Contact'} • {ec.phoneNumber}
                  </Text>
                </View>

                <View style={styles.iconActions}>
                  {canUpdateEmergency ? (
                    <SMSIconButton
                      accessibilityLabel={`Edit ${ec.contactName}`}
                      icon={<Edit2 size={14} color={theme.colors.textSecondary} />}
                      onPress={() => setEditingEmergency(ec)}
                    />
                  ) : null}
                  {canDeleteEmergency ? (
                    <SMSIconButton
                      accessibilityLabel={`Delete ${ec.contactName}`}
                      icon={<Trash2 size={14} color={theme.colors.danger} />}
                      onPress={() => void onDeleteEmergencyContact(ec.id)}
                    />
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        ) : (
          <SMSEmptyState
            icon={<Phone size={24} color={theme.colors.primary} />}
            title="No Emergency Contacts"
            description="Add at least one emergency contact for active salon staff."
          />
        )}
      </SMSCard>

      <EditContactsModal
        visible={editContactOpen}
        onClose={() => setEditContactOpen(false)}
        contacts={contacts}
        onSave={onUpdateContacts}
        loading={savingContacts}
      />

      <AddEmergencyContactModal
        visible={addEmergencyOpen || Boolean(editingEmergency)}
        onClose={() => {
          setAddEmergencyOpen(false);
          setEditingEmergency(null);
        }}
        initialData={editingEmergency}
        loading={emergencySaving}
        onSave={async (payload) => {
          try {
            setEmergencySaving(true);
            if (editingEmergency) {
              await onUpdateEmergencyContact(editingEmergency.id, payload);
              setEditingEmergency(null);
            } else {
              await onCreateEmergencyContact(payload);
              setAddEmergencyOpen(false);
            }
          } finally {
            setEmergencySaving(false);
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  card: { gap: 12 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerText: { flex: 1, gap: 2 },
  infoList: { gap: 10 },
  infoRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  infoText: { flex: 1, gap: 2 },
  nationalIdBox: { borderWidth: 1, padding: 12, gap: 10 },
  nidTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  emergList: { gap: 8 },
  emergRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    padding: 10,
  },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  iconActions: { flexDirection: 'row', gap: 2 },
  modalBody: { gap: 10 },
  modalFooter: { flexDirection: 'row', gap: 10 },
  modalBtn: { flex: 1 },
});
