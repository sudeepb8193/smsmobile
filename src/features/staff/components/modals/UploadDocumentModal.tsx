import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { UploadCloud } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useToast } from '@/hooks';
import { uploadMedia } from '@/lib/media/mediaService';
import { SMSDropdown } from '@/components/forms';
import { SMSButton, SMSInput, SMSModal, SMSSwitch } from '@/components/ui';
import type {
  CreateDocumentPayload,
  DocumentCategory,
  StaffDocumentRecord,
} from '../../types';

const CATEGORY_OPTIONS: { value: DocumentCategory; label: string }[] = [
  { value: 'id_proof', label: 'Government ID Proof' },
  { value: 'employment_contract', label: 'Employment Contract' },
  { value: 'offer_letter', label: 'Offer Letter' },
  { value: 'background_check', label: 'Background Check' },
  { value: 'other', label: 'Other Document' },
];

export interface UploadDocumentModalProps {
  visible: boolean;
  onClose: () => void;
  existingDocuments?: StaffDocumentRecord[];
  onUpload: (payload: CreateDocumentPayload) => Promise<void> | void;
  loading?: boolean;
}

export function UploadDocumentModal(props: UploadDocumentModalProps) {
  if (!props.visible) return null;
  return <UploadDocumentModalBody {...props} />;
}

function UploadDocumentModalBody({
  visible,
  onClose,
  existingDocuments = [],
  onUpload,
  loading = false,
}: UploadDocumentModalProps) {
  const theme = useSmsTheme();
  const { showToast } = useToast();
  const [category, setCategory] = useState<DocumentCategory>('id_proof');
  const [customFileName, setCustomFileName] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileSizeBytes, setFileSizeBytes] = useState<number>(1024 * 1024);
  const [isRenewal, setIsRenewal] = useState(false);
  const [supersedesDocumentId, setSupersedesDocumentId] = useState('');
  const [uploading, setUploading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const eligiblePredecessors = useMemo(
    () =>
      existingDocuments.filter(
        (d) => d.status === 'active' && d.category === category,
      ),
    [existingDocuments, category],
  );

  const handlePickDocument = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.9,
      });
      if (result.canceled || !result.assets[0]) return;
      const asset = result.assets[0];
      const derivedName = asset.fileName ?? `document-${Date.now()}.jpg`;
      setUploading(true);
      const uploaded = await uploadMedia(
        {
          uri: asset.uri,
          name: derivedName,
          type: asset.mimeType ?? 'image/jpeg',
        },
        'staff-documents',
      );
      setFileUrl(uploaded.url || uploaded.fileUrl);
      if (asset.fileSize) setFileSizeBytes(asset.fileSize);
      if (!customFileName.trim()) {
        setCustomFileName(derivedName);
      }
      if (errors.fileUrl) setErrors((p) => ({ ...p, fileUrl: '' }));
      showToast({ variant: 'success', message: 'Document image uploaded.' });
    } catch {
      showToast({ variant: 'error', message: 'Failed to upload document file.' });
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    const errs: Record<string, string> = {};
    if (!customFileName.trim()) errs.customFileName = 'File name is required';
    if (!fileUrl) errs.fileUrl = 'Please upload a document file';
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setErrors({});
    await onUpload({
      category,
      fileName: customFileName.trim(),
      fileUrl,
      fileSizeBytes,
      supersedesDocumentId:
        isRenewal && supersedesDocumentId ? supersedesDocumentId : undefined,
    });
  };

  return (
    <SMSModal
      testID="upload-document-modal"
      visible={visible}
      onClose={loading || uploading ? () => undefined : onClose}
      dismissOnBackdropPress={!loading && !uploading}
      title="Upload Employee Document"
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
            testID="upload-document-submit-btn"
            title="Upload Document"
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
          testID="document-category-select"
          label="Document Category"
          required
          options={CATEGORY_OPTIONS}
          value={category}
          onChange={(val) => {
            setCategory(val);
            setSupersedesDocumentId('');
          }}
        />

        <SMSInput
          testID="document-filename-input"
          label="Display File Name"
          required
          value={customFileName}
          maxLength={255}
          error={errors.customFileName}
          placeholder="e.g. Passport_Scan_2026.png or Contract_Signed.pdf"
          onChangeText={(txt) => {
            setCustomFileName(txt.slice(0, 255));
            if (errors.customFileName)
              setErrors((p) => ({ ...p, customFileName: '' }));
          }}
        />

        <View style={styles.uploadArea}>
          <SMSButton
            testID="document-pick-file-btn"
            title={
              fileUrl
                ? 'Replace Uploaded Document'
                : 'Select Document Scan (Max 10 MB)'
            }
            variant="outline"
            leftIcon={<UploadCloud size={15} color={theme.colors.primary} />}
            loading={uploading}
            onPress={() => void handlePickDocument()}
          />
          {fileUrl ? (
            <Text style={{ color: theme.colors.success, fontSize: 11 }}>
              Uploaded ready to attach
            </Text>
          ) : null}
          {errors.fileUrl ? (
            <Text style={{ color: theme.colors.danger, fontSize: 11 }}>
              {errors.fileUrl}
            </Text>
          ) : null}
        </View>

        <View
          style={[
            styles.renewalBox,
            {
              borderTopColor: theme.colors.borderSubtle,
            },
          ]}
        >
          <SMSSwitch
            value={isRenewal}
            onValueChange={setIsRenewal}
            label="Is this a renewal of an existing document?"
            description="Marks previous version as superseded while retaining historical records."
          />

          {isRenewal ? (
            <SMSDropdown
              label="Select Document to Supersede"
              placeholder="Choose active document to supersede..."
              options={eligiblePredecessors.map((d) => ({
                value: d.id,
                label: `${d.fileName} (${new Date(d.createdAt).toLocaleDateString()})`,
              }))}
              value={supersedesDocumentId}
              onChange={setSupersedesDocumentId}
            />
          ) : null}
        </View>
      </View>
    </SMSModal>
  );
}

const styles = StyleSheet.create({
  body: { gap: 12 },
  uploadArea: { gap: 6 },
  renewalBox: { borderTopWidth: 1, paddingTop: 10, gap: 10 },
  footer: { flexDirection: 'row', gap: 10 },
  btn: { flex: 1 },
});
