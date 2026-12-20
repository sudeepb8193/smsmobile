import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import {
  Building,
  CheckCircle2,
  Copy,
  Edit,
  Eye,
  MapPin,
  MoreVertical,
  Trash2,
  Users,
} from 'lucide-react-native';
import { useSmsTheme } from '@/theme';
import { useResolvedImageSource } from '@/lib/media/mediaService';
import { SMSBottomSheet, SMSButton, SMSCard, SMSIconButton, SMSMenuItem } from '@/components/ui';
import type { BranchItem } from '../types';
import { BranchStatusBadge } from './BranchStatusBadge';
import { BranchTypeBadge } from './BranchTypeBadge';

export interface BranchCardProps {
  branch: BranchItem;
  isCurrentActive: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onPressDetails: (branch: BranchItem) => void;
  onPressEdit: (branch: BranchItem) => void;
  onPressSetActive: (branch: BranchItem) => void;
  onOpenCopyModal: (branch: BranchItem) => void;
  onOpenDeleteModal: (branch: BranchItem) => void;
}

export function BranchCard({
  branch,
  isCurrentActive,
  canEdit,
  canDelete,
  onPressDetails,
  onPressEdit,
  onPressSetActive,
  onOpenCopyModal,
  onOpenDeleteModal,
}: BranchCardProps) {
  const theme = useSmsTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const coverSource = useResolvedImageSource(branch.coverImageUrl);

  const address = branch.branchAddress;
  const locationText = address?.city
    ? `${address.city}${address.state ? `, ${address.state}` : ''}`
    : 'Address pending setup';
  const staffCount = branch._count?.staff ?? 0;
  const launchDateText = branch.launchedAt
    ? new Date(branch.launchedAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Not launched yet';

  const actionSheet = (
    <SMSBottomSheet
      visible={menuOpen}
      onClose={() => setMenuOpen(false)}
      title={`${branch.name} (${branch.code})`}
    >
      <View style={styles.sheetList}>
        <SMSMenuItem
          testID={`branch-action-view-${branch.code}`}
          title="View Details"
          icon={({ color, size }) => <Eye size={size} color={color} />}
          onPress={() => {
            setMenuOpen(false);
            onPressDetails(branch);
          }}
        />
        {!isCurrentActive && branch.status === 'active' ? (
          <SMSMenuItem
            testID={`branch-action-activate-${branch.code}`}
            title="Set as Active Context"
            icon={({ color, size }) => <CheckCircle2 size={size} color={color} />}
            onPress={() => {
              setMenuOpen(false);
              onPressSetActive(branch);
            }}
          />
        ) : null}
        {canEdit ? (
          <>
            <SMSMenuItem
              testID={`branch-action-edit-${branch.code}`}
              title="Edit Profile"
              icon={({ color, size }) => <Edit size={size} color={color} />}
              onPress={() => {
                setMenuOpen(false);
                onPressEdit(branch);
              }}
            />
            <SMSMenuItem
              testID={`branch-action-copy-${branch.code}`}
              title="Copy Settings From..."
              icon={({ color, size }) => <Copy size={size} color={color} />}
              onPress={() => {
                setMenuOpen(false);
                onOpenCopyModal(branch);
              }}
            />
          </>
        ) : null}
        {canDelete ? (
          <SMSMenuItem
            testID={`branch-action-delete-${branch.code}`}
            title="Delete or Close Branch"
            tone="danger"
            icon={({ color, size }) => <Trash2 size={size} color={color} />}
            onPress={() => {
              setMenuOpen(false);
              onOpenDeleteModal(branch);
            }}
          />
        ) : null}
      </View>
    </SMSBottomSheet>
  );

  return (
    <>
      <SMSCard
        testID={`branch-card-${branch.code}`}
        variant="elevated"
        padded={false}
        style={isCurrentActive ? { borderColor: theme.colors.primary, borderWidth: 1.5 } : undefined}
      >
        {/* Cover Header */}
        <Pressable
          onPress={() => onPressDetails(branch)}
          style={[
            styles.coverBox,
            { backgroundColor: theme.colors.primaryScale[950] },
          ]}
        >
          {coverSource ? (
            <Image
              source={coverSource}
              contentFit="cover"
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <View style={styles.coverFallback}>
              <Building size={38} color={theme.colors.primaryScale[300]} />
              <Text style={{ color: theme.colors.primaryScale[200], fontSize: 11, fontWeight: '700' }}>
                {(branch.branchType || 'standard').toUpperCase()} SALON FACILITY
              </Text>
            </View>
          )}

          <View style={styles.coverTopOverlay}>
            <View style={styles.badgesWrap}>
              <BranchStatusBadge status={branch.status} />
              <BranchTypeBadge type={branch.branchType} />
            </View>
            <SMSIconButton
              testID={`branch-menu-trigger-${branch.code}`}
              size="sm"
              accessibilityLabel={`Branch actions for ${branch.name}`}
              icon={<MoreVertical size={17} color="#FFFFFF" />}
              style={styles.menuOverlayBtn}
              onPress={() => setMenuOpen(true)}
            />
          </View>

          {isCurrentActive ? (
            <View
              style={[
                styles.activeContextPill,
                { backgroundColor: theme.colors.primary, borderRadius: theme.radius.pill },
              ]}
            >
              <CheckCircle2 size={12} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>
                Active Context
              </Text>
            </View>
          ) : null}
        </Pressable>

        {/* Body */}
        <View style={styles.body}>
          <Pressable onPress={() => onPressDetails(branch)}>
            <View
              style={[
                styles.codePill,
                {
                  backgroundColor: theme.colors.primarySoft,
                  borderColor: theme.colors.primaryBorder,
                  borderRadius: theme.radius.xs,
                  alignSelf: 'flex-start',
                },
              ]}
            >
              <Text style={{ color: theme.colors.primary, fontSize: 11, fontWeight: '700' }}>
                {branch.code}
              </Text>
            </View>
            <Text
              numberOfLines={1}
              style={{
                color: theme.colors.textPrimary,
                fontSize: theme.typography.fontSizes.lg,
                fontWeight: theme.typography.fontWeights.bold,
                marginTop: 6,
              }}
            >
              {branch.name}
            </Text>
          </Pressable>

          <View style={styles.locationRow}>
            <MapPin size={14} color={theme.colors.primary} />
            <Text numberOfLines={1} style={{ flex: 1, color: theme.colors.textSecondary, fontSize: 12 }}>
              {locationText}
            </Text>
          </View>

          <View style={[styles.metaRow, { borderTopColor: theme.colors.borderSubtle }]}>
            <View style={styles.staffCountRow}>
              <Users size={14} color={theme.colors.primary} />
              <Text style={{ color: theme.colors.textSecondary, fontSize: 12 }}>
                <Text style={{ color: theme.colors.textPrimary, fontWeight: '700' }}>
                  {staffCount}
                </Text>{' '}
                Staff Members
              </Text>
            </View>
            <Text style={{ color: theme.colors.textMuted, fontSize: 11 }}>{launchDateText}</Text>
          </View>

          <View style={[styles.footerActions, { borderTopColor: theme.colors.borderSubtle }]}>
            {!isCurrentActive && branch.status === 'active' ? (
              <SMSButton
                testID={`branch-set-active-${branch.code}`}
                title="Set Active"
                size="sm"
                variant="outline"
                onPress={() => onPressSetActive(branch)}
              />
            ) : null}
            <SMSButton
              testID={`branch-open-${branch.code}`}
              title="Details"
              size="sm"
              variant="secondary"
              onPress={() => onPressDetails(branch)}
            />
          </View>
        </View>
      </SMSCard>
      {actionSheet}
    </>
  );
}

const styles = StyleSheet.create({
  sheetList: { gap: 10 },
  coverBox: { height: 142, width: '100%', overflow: 'hidden', justifyContent: 'center' },
  coverFallback: { alignItems: 'center', justifyContent: 'center', gap: 6 },
  coverTopOverlay: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  badgesWrap: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  menuOverlayBtn: { backgroundColor: 'rgba(0,0,0,0.45)', borderRadius: 18 },
  activeContextPill: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  body: { padding: 14 },
  codePill: { borderWidth: 1, paddingHorizontal: 8, paddingVertical: 2 },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  staffCountRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  footerActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
