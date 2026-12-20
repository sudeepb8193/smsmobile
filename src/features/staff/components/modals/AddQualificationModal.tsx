import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { UploadCloud } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { uploadMedia } from '@/lib/media/mediaService';
import { SMSDatePicker, SMSDropdown } from '@/components/forms';
import { SMSButton, SMSInput, SMSModal } from '@/components/ui';
import type {
  CreateQualificationPayload,
  QualificationRecordType,
} from '../../types';

const RECORD_TYPE_OPTIONS: { value: QualificationRecordType; label: string }[] = [
  { value: 'formal_qualification', label: 'Formal Qualification / Certificate' },
  { value: 'skill_tag', label: 'Skill Tag / Capability' },
];

function toYmd(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface AddQualificationModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (payload: CreateQualificationPayload) => Promise<void> | void;
  loading?: boolean;
  initialType?: QualificationRecordType;
}

export function AddQualificationModal(props: AddQualificationModalProps) {
  if (!props.visible) return null;
  return (
    <AddQualificationModalBody
      key={props.initialType ?? 'formal_qualification'}
      {...props}
    />
  );
}

function AddQualificationModalBody({
  visible,
  onClose,
  onSave,
  loading = false,
  initialType = 'formal_qualification',
}: AddQualificationModalProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const [recordType, setRecordType] =
    useState<QualificationRecordType>(initialType);
  const [title, setTitle] = useState('');
  const [issuingInstitution, setIssuingInstitution] = useState('');
  const [certificateNumber, setCertificateNumber] = useState('');
  const [issueDate, setIssueDate] = useState<Date | null>(null);
  const [expiryDate, setExpiryDate] = useState<Date | null>(null);
  const [documentUrl, setDocumentUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handlePickDocument = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.85,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      setUploading(true);
      const uploaded = await uploadMedia(
        {
          uri: asset.uri,
          name: asset.fileName ?? `certificate-${Date.now()}.jpg`,
          type: asset.mimeType ?? 'image/jpeg',
        },
        'staff-qualifications',
      );
      setDocumentUrl(uploaded.url || uploaded.fileUrl);
      showToast({ variant: 'success', message: 'Certificate image attached.' });
    } catch {
      showToast({ variant: 'error', message: 'Failed to upload certificate.' });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    const errs: Record<string, string> = {};
    if (!title.trim()) {
      errs.title =
        recordType === 'formal_qualification'
          ? 'Qualification title is required'
          : 'Skill name is required';
    }
    const issueStr = issueDate ? toYmd(issueDate) : undefined;
    const expiryStr = expiryDate ? toYmd(expiryDate) : undefined;
    if (issueStr && expiryStr && expiryStr < issueStr) {
      errs.expiryDate = 'Expiry date cannot be earlier than issue date';
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setErrors({});
    await onSave({
      recordType,
      title: title.trim(),
      issuingInstitution:
        recordType === 'formal_qualification' && issuingInstitution.trim()
          ? issuingInstitution.trim()
          : undefined,
      certificateNumber:
        recordType === 'formal_qualification' && certificateNumber.trim()
          ? certificateNumber.trim()
          : undefined,
      issueDate: recordType === 'formal_qualification' ? issueStr : undefined,
      expiryDate: recordType === 'formal_qualification' ? expiryStr : undefined,
      documentUrl:
        recordType === 'formal_qualification' && documentUrl
          ? documentUrl
          : undefined,
    });
  };

  return (
    <SMSModal
      testID="qualification-modal"
      visible={visible}
      onClose={loading || uploading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading && !uploading}
      title={
        recordType === 'formal_qualification'
          ? 'Add Formal Qualification'
          : 'Add Skill Tag'
      }
      footer={
        <View style={styles.footer}>
          <SMSButton
            title="Cancel"
            variant="outline"
            onPress={onClose}
            disabled={loading || uploading}
            style={styles.btn}
          />
          <SMSButton
            testID="qualification-submit-btn"
            title={
              recordType === 'formal_qualification'
                ? 'Save Qualification'
                : 'Add Skill Tag'
            }
            variant="primary"
            loading={loading}
            disabled={uploading}
            onPress={() => void handleSubmit()}
            style={styles.btn}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <SMSDropdown
          label="Record Type"
          options={RECORD_TYPE_OPTIONS}
          value={recordType}
          onChange={setRecordType}
        />

        <SMSInput
          testID="qualification-title-input"
          label={
            recordType === 'formal_qualification'
              ? 'Qualification Title'
              : 'Skill Name'
          }
          required
          value={title}
          maxLength={150}
          error={errors.title}
          placeholder={
            recordType === 'formal_qualification'
              ? 'e.g. Cosmetology Diploma, Hair Styling Certification'
              : 'e.g. Balayage, Bridal Makeup, Keratin Treatment'
          }
          onChangeText={(txt) => {
            setTitle(txt.slice(0, 150));
            if (errors.title) setErrors((p) => ({ ...p, title: '' }));
          }}
        />

        {recordType === 'formal_qualification' ? (
          <>
            <SMSInput
              label="Issuing Institution"
              value={issuingInstitution}
              maxLength={150}
              placeholder="e.g. L'Oréal Professional Academy"
              onChangeText={(t) => setIssuingInstitution(t.slice(0, 150))}
            />
            <SMSInput
              label="Certificate / License Number"
              value={certificateNumber}
              maxLength={80}
              placeholder="e.g. CERT-2024-9981"
              onChangeText={(t) => setCertificateNumber(t.slice(0, 80))}
            />
            <SMSDatePicker
              label="Issue Date"
              value={issueDate}
              onChange={setIssueDate}
            />
            <SMSDatePicker
              label="Expiry Date (For renewal tracking)"
              value={expiryDate}
              error={errors.expiryDate}
              onChange={(d) => {
                setExpiryDate(d);
                if (errors.expiryDate) setErrors((p) => ({ ...p, expiryDate: '' }));
              }}
            />
            <View style={styles.attachBox}>
              <SMSButton
                title={
                  documentUrl
                    ? 'Replace Certificate Image'
                    : 'Attach Certificate Image (Optional)'
                }
                variant="outline"
                size="sm"
                leftIcon={<UploadCloud size={14} color={theme.colors.primary} />}
                loading={uploading}
                onPress={() => void handlePickDocument()}
              />
              {documentUrl ? (
                <Text style={{ color: theme.colors.success, fontSize: 11 }}>
                  Certificate attachment ready
                </Text>
              ) : null}
            </View>
          </>
        ) : null}
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  attachBox: { gap: 6 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
});
