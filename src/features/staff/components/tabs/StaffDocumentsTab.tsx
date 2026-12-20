import { useMemo, useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';
import { ExternalLink, FileText, Trash2, UploadCloud } from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { usePermission } from '@/hooks';
import { resolveMediaUri } from '@/lib/media/mediaService';
import { SMSDropdown } from '@/components/forms';
import { SMSEmptyState } from '@/components/feedback';
import { SMSBadge, SMSButton, SMSCard, SMSIconButton } from '@/components/ui';
import { UploadDocumentModal } from '../modals/UploadDocumentModal';
import type { CreateDocumentPayload, StaffDocumentRecord } from '../../types';

const CATEGORY_FILTERS = [
  { value: '', label: 'All Categories' },
  { value: 'id_proof', label: 'ID Proof' },
  { value: 'employment_contract', label: 'Employment Contract' },
  { value: 'offer_letter', label: 'Offer Letter' },
  { value: 'background_check', label: 'Background Check' },
  { value: 'other', label: 'Other Documents' },
];

const STATUS_FILTERS = [
  { value: '', label: 'All Statuses' },
  { value: 'active', label: 'Active' },
  { value: 'superseded', label: 'Superseded' },
  { value: 'expired', label: 'Expired' },
];

function formatBytes(bytes?: number | null): string {
  if (!bytes) return 'Unknown size';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export interface StaffDocumentsTabProps {
  branchId?: string | null;
  documents?: StaffDocumentRecord[];
  onUploadDocument: (payload: CreateDocumentPayload) => Promise<void>;
  onDeleteDocument: (docId: string) => Promise<void>;
  loading?: boolean;
}

export function StaffDocumentsTab({
  branchId,
  documents = [],
  onUploadDocument,
  onDeleteDocument,
  loading = false,
}: StaffDocumentsTabProps) {
  const theme = useSmsTheme();
  const { can } = usePermission(branchId);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [uploadOpen, setUploadOpen] = useState(false);

  const canUpload =
    can('staff_document.create') ||
    can('staff_document.upload') ||
    can('staff_document.manage');
  const canDownload =
    can('staff_document.view') || can('staff_document.download');
  const canDelete =
    can('staff_document.delete') || can('staff_document.manage');

  const filteredDocs = useMemo(
    () =>
      documents.filter((doc) => {
        if (selectedCategory && doc.category !== selectedCategory) return false;
        if (selectedStatus && doc.status !== selectedStatus) return false;
        return true;
      }),
    [documents, selectedCategory, selectedStatus],
  );

  return (
    <View style={styles.container}>
      <SMSCard style={styles.card}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.sm,
                fontWeight: theme.typography.fontWeights.bold,
              }}
            >
              Employee HR Documents & Contracts
            </Text>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
              Secure storage for identity proof, compliance, and agreements.
            </Text>
          </View>
          {canUpload ? (
            <SMSButton
              testID="upload-staff-document-btn"
              title="Upload"
              variant="primary"
              size="sm"
              leftIcon={<UploadCloud size={14} color={theme.colors.onPrimary} />}
              onPress={() => setUploadOpen(true)}
            />
          ) : null}
        </View>

        <SMSDropdown
          options={CATEGORY_FILTERS}
          value={selectedCategory}
          onChange={setSelectedCategory}
        />
        <SMSDropdown
          options={STATUS_FILTERS}
          value={selectedStatus}
          onChange={setSelectedStatus}
        />

        {filteredDocs.length === 0 ? (
          <SMSEmptyState
            icon={<FileText size={26} color={theme.colors.primary} />}
            title="No documents found"
            description="Upload compliance documents, identity proof, or employment agreements."
            actionLabel={canUpload ? 'Upload First Document' : undefined}
            onAction={canUpload ? () => setUploadOpen(true) : undefined}
          />
        ) : (
          <View style={styles.list}>
            {filteredDocs.map((doc) => (
              <View
                key={doc.id}
                style={[
                  styles.docCard,
                  {
                    borderColor: theme.colors.borderSubtle,
                    borderRadius: theme.radius.md,
                  },
                ]}
              >
                <View style={styles.docInfo}>
                  <View style={styles.docTop}>
                    <Text
                      numberOfLines={1}
                      style={{
                        color: theme.colors.textPrimary,
                        fontSize: 13,
                        fontWeight: theme.typography.fontWeights.bold,
                        flex: 1,
                      }}
                    >
                      {doc.fileName}
                    </Text>
                    <SMSBadge
                      label={doc.status}
                      variant={
                        doc.status === 'active'
                          ? 'success'
                          : doc.status === 'superseded'
                            ? 'warning'
                            : 'danger'
                      }
                      size="sm"
                    />
                  </View>
                  <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>
                    {doc.category.replace(/_/g, ' ')} • {formatBytes(doc.fileSizeBytes)}{' '}
                    • {new Date(doc.createdAt).toLocaleDateString()}
                  </Text>
                </View>

                <View style={styles.actions}>
                  {canDownload ? (
                    <SMSIconButton
                      accessibilityLabel={`Open ${doc.fileName}`}
                      icon={<ExternalLink size={15} color={theme.colors.primary} />}
                      onPress={() => {
                        const uri = resolveMediaUri(doc.fileUrl);
                        if (uri) void Linking.openURL(uri);
                      }}
                    />
                  ) : null}
                  {canDelete ? (
                    <SMSIconButton
                      accessibilityLabel={`Delete ${doc.fileName}`}
                      icon={<Trash2 size={15} color={theme.colors.danger} />}
                      onPress={() => void onDeleteDocument(doc.id)}
                    />
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        )}
      </SMSCard>

      <UploadDocumentModal
        visible={uploadOpen}
        onClose={() => setUploadOpen(false)}
        existingDocuments={documents}
        loading={loading}
        onUpload={async (payload) => {
          await onUploadDocument(payload);
          setUploadOpen(false);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  card: { gap: 10 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerText: { flex: 1, gap: 2 },
  list: { gap: 8 },
  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    padding: 10,
  },
  docInfo: { flex: 1, gap: 3 },
  docTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  actions: { flexDirection: 'row', gap: 2 },
});
