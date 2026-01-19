// Admin Screen for reviewing submissions
// Only accessible to admin users

import { useState, useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  ScrollView,
  Alert,
  ActivityIndicator,
  TextInput,
  Modal,
  Dimensions,
  Image,
  Keyboard,
  TouchableWithoutFeedback,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Video, ResizeMode } from 'expo-av';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { Theme } from '@/constants/theme';
import { Icon, getIconFromEmoji } from '@/components/Icon';
import { useAuth } from '@/context/AuthContext';
import {
  subscribeToAllPendingSubmissions,
  approveSubmission,
  rejectSubmission,
  getUserDisplayName,
  syncUserProgressions,
  ADMIN_EMAIL,
} from '@/services/firestore';
import { Submission } from '@/types/firebase';

const { width, height } = Dimensions.get('window');

interface SubmissionWithUser extends Submission {
  userName?: string;
}

export default function AdminScreen() {
  const { user, loading } = useAuth();
  const [submissions, setSubmissions] = useState<SubmissionWithUser[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [selectedSubmission, setSelectedSubmission] = useState<SubmissionWithUser | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectingSubmission, setRejectingSubmission] = useState<SubmissionWithUser | null>(null);
  const [syncUserId, setSyncUserId] = useState('');
  const [syncingProgressions, setSyncingProgressions] = useState(false);

  const isAdmin = user?.email === ADMIN_EMAIL;

  useEffect(() => {
    if (!isAdmin) {
      setLoadingSubmissions(false);
      return;
    }

    const unsubscribe = subscribeToAllPendingSubmissions(
      async (subs) => {
        try {
          const subsWithUsers = await Promise.all(
            subs.map(async (sub) => {
              const userName = await getUserDisplayName(sub.userId);
              return { ...sub, userName };
            })
          );
          setSubmissions(subsWithUsers);
        } catch (error) {
          console.error('Error fetching user names:', error);
          setSubmissions(subs.map(sub => ({ ...sub, userName: 'Unknown' })));
        } finally {
          setLoadingSubmissions(false);
        }
      },
      (error) => {
        console.error('Subscription error:', error);
        setLoadingSubmissions(false);
      }
    );

    return unsubscribe;
  }, [isAdmin]);

  const handleApprove = async (submission: SubmissionWithUser) => {
    if (!user) return;

    Alert.alert(
      'Approve Submission',
      `Approve ${submission.userName}'s ${submission.challengeName} submission?\n\nResult: ${submission.resultValue}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve',
          style: 'default',
          onPress: async () => {
            setProcessingId(submission.id);
            try {
              await approveSubmission(submission.id, user.uid);
              Alert.alert('Success', 'Submission approved! User has been awarded XP.');
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to approve submission');
            } finally {
              setProcessingId(null);
              setSelectedSubmission(null);
            }
          },
        },
      ]
    );
  };

  const handleRejectPress = (submission: SubmissionWithUser) => {
    setRejectingSubmission(submission);
    setRejectionReason('');
    setSelectedSubmission(null); // Close the review modal first
    // Small delay to let the first modal close before opening the rejection modal
    setTimeout(() => {
      setShowRejectModal(true);
    }, 300);
  };

  const handleRejectConfirm = async () => {
    if (!user || !rejectingSubmission) return;

    setShowRejectModal(false);
    setProcessingId(rejectingSubmission.id);

    try {
      await rejectSubmission(
        rejectingSubmission.id,
        user.uid,
        rejectionReason.trim() || undefined
      );
      Alert.alert('Rejected', 'Submission has been rejected.');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to reject submission');
    } finally {
      setProcessingId(null);
      setSelectedSubmission(null);
      setRejectingSubmission(null);
    }
  };

  const handleSyncProgressions = async (userIdOverride?: string) => {
    const targetUserId = userIdOverride || syncUserId.trim();

    if (!targetUserId) {
      Alert.alert('Error', 'Please enter a user ID');
      return;
    }

    setSyncingProgressions(true);

    try {
      const count = await syncUserProgressions(targetUserId);
      if (count > 0) {
        Alert.alert('Success', `Synced ${count} missing progression${count > 1 ? 's' : ''} for user.`);
      } else {
        Alert.alert('Complete', 'No missing progressions found. User is up to date.');
      }
      setSyncUserId('');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to sync progressions');
    } finally {
      setSyncingProgressions(false);
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'Unknown';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  };

  // Not authorized
  if (!loading && !isAdmin) {
    return (
      <View style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.unauthorizedContainer}>
            <Icon name="lock" size={64} color={Theme.colors.text.muted} strokeWidth={1} />
            <Text style={styles.unauthorizedTitle}>Access Denied</Text>
            <Text style={styles.unauthorizedText}>
              This area is restricted to administrators only.
            </Text>
            <Pressable
              style={({ pressed }) => [styles.backHomeButton, pressed && { opacity: 0.8 }]}
              onPress={() => router.back()}>
              <Text style={styles.backHomeButtonText}>Go Back</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  // Loading
  if (loading || loadingSubmissions) {
    return (
      <View style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Theme.colors.accent} />
            <Text style={styles.loadingText}>Loading submissions...</Text>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <Animated.View entering={FadeInDown.duration(400)} style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.headerButton, pressed && styles.headerButtonPressed]}>
            <Icon name="arrow-left" size={20} color={Theme.colors.text.primary} strokeWidth={1.5} />
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>ADMIN PANEL</Text>
            <View style={styles.headerUnderline} />
            <Text style={styles.headerSubtitle}>REVIEW SUBMISSIONS</Text>
          </View>
          <View style={styles.headerRight} />
        </Animated.View>

        {/* Stats Bar */}
        <Animated.View entering={FadeInDown.delay(100).duration(400)} style={styles.statsBar}>
          <View style={styles.statPill}>
            <Icon name="clock" size={14} color={Theme.colors.text.primary} strokeWidth={1.5} />
            <Text style={styles.statPillText}>{submissions.length} Pending</Text>
          </View>
        </Animated.View>

        {/* Submissions List */}
        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} keyboardDismissMode="on-drag">
          {submissions.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Icon name="check" size={64} color={Theme.colors.success} strokeWidth={1} />
              <Text style={styles.emptyTitle}>All Caught Up!</Text>
              <Text style={styles.emptyText}>No pending submissions to review.</Text>
            </View>
          ) : (
            submissions.map((submission, index) => (
              <Animated.View
                key={submission.id}
                entering={FadeInDown.delay(150 + index * 50).duration(400)}>
                <Pressable
                  onPress={() => setSelectedSubmission(submission)}
                  style={({ pressed }) => [pressed && { opacity: 0.9 }]}>
                  <View style={styles.submissionCard}>
                    <View style={styles.submissionHeader}>
                      <View style={styles.submissionIcon}>
                        <Icon
                          name={getIconFromEmoji(submission.challengeIcon)}
                          size={24}
                          color={Theme.colors.text.primary}
                          strokeWidth={1.5}
                        />
                      </View>
                      <View style={styles.submissionInfo}>
                        <Text style={styles.submissionChallenge}>{submission.challengeName}</Text>
                        <Text style={styles.submissionUser}>by {submission.userName}</Text>
                        <Text style={styles.submissionDate}>{formatDate(submission.createdAt)}</Text>
                      </View>
                      <View style={styles.submissionResult}>
                        <Text style={styles.submissionResultValue}>{submission.resultValue}</Text>
                      </View>
                    </View>

                    {submission.notes && (
                      <View style={styles.notesContainer}>
                        <Text style={styles.notesLabel}>NOTES</Text>
                        <Text style={styles.notesText}>{submission.notes}</Text>
                      </View>
                    )}

                    <View style={styles.actionButtons}>
                      <Pressable
                        style={({ pressed }) => [
                          styles.actionButton,
                          styles.viewButton,
                          pressed && { opacity: 0.8 },
                        ]}
                        onPress={() => setSelectedSubmission(submission)}>
                        <Icon
                          name={submission.proofType === 'screenshot' ? 'image' : 'play'}
                          size={16}
                          color={Theme.colors.text.primary}
                          strokeWidth={1.5}
                        />
                        <Text style={styles.viewButtonText}>
                          {submission.proofType === 'screenshot' ? 'View Screenshot' : 'View Video'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </Pressable>
              </Animated.View>
            ))
          )}

          {/* Admin Tools Section */}
          <Animated.View entering={FadeInDown.delay(300).duration(400)} style={styles.toolsSection}>
            <View style={styles.toolsSectionHeader}>
              <View style={styles.toolsSectionLine} />
              <Text style={styles.toolsSectionTitle}>ADMIN TOOLS</Text>
              <View style={styles.toolsSectionLine} />
            </View>

            {/* Sync Progressions Tool */}
            <View style={styles.toolCard}>
              <View style={styles.toolHeader}>
                <Icon name="refresh" size={20} color={Theme.colors.accent} strokeWidth={1.5} />
                <Text style={styles.toolTitle}>Sync Progressions</Text>
              </View>
              <Text style={styles.toolDescription}>
                Auto-complete missing challenge progressions for a user. Use this when challenges were approved before progressions were added.
              </Text>
              <Pressable
                style={({ pressed }) => [
                  styles.syncMeButton,
                  pressed && { opacity: 0.8 },
                  syncingProgressions && { opacity: 0.5 },
                ]}
                onPress={() => {
                  if (user?.uid) {
                    handleSyncProgressions(user.uid);
                  }
                }}
                disabled={syncingProgressions}>
                {syncingProgressions ? (
                  <ActivityIndicator size="small" color={Theme.colors.text.inverse} />
                ) : (
                  <>
                    <Icon name="user" size={18} color={Theme.colors.text.inverse} strokeWidth={1.5} />
                    <Text style={styles.syncMeButtonText}>Sync My Progressions</Text>
                  </>
                )}
              </Pressable>

              <View style={styles.toolDivider}>
                <View style={styles.toolDividerLine} />
                <Text style={styles.toolDividerText}>OR</Text>
                <View style={styles.toolDividerLine} />
              </View>

              <Text style={styles.toolSubLabel}>Sync another user:</Text>
              <View style={styles.toolInputRow}>
                <TextInput
                  style={styles.toolInput}
                  placeholder="Enter User ID"
                  placeholderTextColor={Theme.colors.text.muted}
                  value={syncUserId}
                  onChangeText={setSyncUserId}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <Pressable
                  style={({ pressed }) => [
                    styles.toolButton,
                    pressed && { opacity: 0.8 },
                    syncingProgressions && { opacity: 0.5 },
                  ]}
                  onPress={handleSyncProgressions}
                  disabled={syncingProgressions}>
                  {syncingProgressions ? (
                    <ActivityIndicator size="small" color={Theme.colors.text.inverse} />
                  ) : (
                    <Text style={styles.toolButtonText}>Sync</Text>
                  )}
                </Pressable>
              </View>
            </View>
          </Animated.View>

          <View style={{ height: 40 }} />
        </ScrollView>

        {/* Video Review Modal */}
        <Modal
          visible={selectedSubmission !== null}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setSelectedSubmission(null)}>
          {selectedSubmission && (
            <View style={styles.modalContainer}>
              <SafeAreaView style={styles.modalSafeArea}>
                {/* Modal Header */}
                <View style={styles.modalHeader}>
                  <Pressable
                    onPress={() => setSelectedSubmission(null)}
                    style={({ pressed }) => [styles.modalCloseButton, pressed && { opacity: 0.7 }]}>
                    <Icon name="x" size={20} color={Theme.colors.text.primary} strokeWidth={1.5} />
                  </Pressable>
                  <View style={styles.modalTitleContainer}>
                    <Text style={styles.modalTitle}>{selectedSubmission.challengeName}</Text>
                    <Text style={styles.modalSubtitle}>by {selectedSubmission.userName}</Text>
                  </View>
                  <View style={{ width: 44 }} />
                </View>

                {/* Media Player - Video or Image based on proofType */}
                <View style={styles.videoContainer}>
                  {selectedSubmission.proofType === 'screenshot' ? (
                    <Image
                      source={{ uri: selectedSubmission.videoUrl }}
                      style={styles.screenshotImage}
                      resizeMode="contain"
                    />
                  ) : (
                    <Video
                      source={{ uri: selectedSubmission.videoUrl }}
                      style={styles.video}
                      useNativeControls
                      resizeMode={ResizeMode.CONTAIN}
                      shouldPlay
                    />
                  )}
                </View>

                {/* Submission Details */}
                <View style={styles.modalDetails}>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Result:</Text>
                    <Text style={styles.detailValue}>{selectedSubmission.resultValue}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Text style={styles.detailLabel}>Submitted:</Text>
                    <Text style={styles.detailValue}>{formatDate(selectedSubmission.createdAt)}</Text>
                  </View>
                  {selectedSubmission.notes && (
                    <View style={styles.detailRow}>
                      <Text style={styles.detailLabel}>Notes:</Text>
                      <Text style={styles.detailValue}>{selectedSubmission.notes}</Text>
                    </View>
                  )}
                </View>

                {/* Action Buttons */}
                <View style={styles.modalActions}>
                  {processingId === selectedSubmission.id ? (
                    <ActivityIndicator size="large" color={Theme.colors.accent} />
                  ) : (
                    <>
                      <Pressable
                        style={({ pressed }) => [
                          styles.modalActionButton,
                          styles.approveButton,
                          pressed && { opacity: 0.8 },
                        ]}
                        onPress={() => handleApprove(selectedSubmission)}>
                        <Icon name="check" size={18} color={Theme.colors.text.inverse} strokeWidth={2} />
                        <Text style={styles.approveButtonText}>Approve</Text>
                      </Pressable>

                      <Pressable
                        style={({ pressed }) => [
                          styles.modalActionButton,
                          styles.rejectButton,
                          pressed && { opacity: 0.8 },
                        ]}
                        onPress={() => handleRejectPress(selectedSubmission)}>
                        <Icon name="x" size={18} color="#fff" strokeWidth={2} />
                        <Text style={styles.rejectButtonText}>Reject</Text>
                      </Pressable>
                    </>
                  )}
                </View>
              </SafeAreaView>
            </View>
          )}
        </Modal>

        {/* Rejection Reason Modal */}
        <Modal
          visible={showRejectModal}
          animationType="fade"
          transparent
          onRequestClose={() => setShowRejectModal(false)}>
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <View style={styles.rejectModalOverlay}>
            <Pressable onPress={(e) => e.stopPropagation()}>
            <Animated.View entering={FadeIn.duration(200)} style={styles.rejectModalContent}>
              <Text style={styles.rejectModalTitle}>Reject Submission</Text>
              {rejectingSubmission && (
                <Text style={styles.rejectModalChallenge}>
                  {rejectingSubmission.challengeName} by {rejectingSubmission.userName}
                </Text>
              )}
              <Text style={styles.rejectModalSubtitle}>
                Optionally provide a reason for rejection (visible to user)
              </Text>

              <TextInput
                style={styles.rejectInput}
                placeholder="e.g., Video doesn't show full rep, unclear form..."
                placeholderTextColor={Theme.colors.text.muted}
                value={rejectionReason}
                onChangeText={setRejectionReason}
                multiline
                numberOfLines={3}
              />

              <View style={styles.rejectModalButtons}>
                <Pressable
                  style={({ pressed }) => [
                    styles.rejectModalButton,
                    styles.rejectModalCancel,
                    pressed && { opacity: 0.8 },
                  ]}
                  onPress={() => setShowRejectModal(false)}>
                  <Text style={styles.rejectModalCancelText}>Cancel</Text>
                </Pressable>

                <Pressable
                  style={({ pressed }) => [
                    styles.rejectModalButton,
                    styles.rejectModalConfirm,
                    pressed && { opacity: 0.8 },
                  ]}
                  onPress={handleRejectConfirm}>
                  <Text style={styles.rejectModalConfirmText}>Reject</Text>
                </Pressable>
              </View>
            </Animated.View>
            </Pressable>
          </View>
          </TouchableWithoutFeedback>
        </Modal>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  safeArea: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.secondary,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.wide,
  },
  unauthorizedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
    gap: 16,
  },
  unauthorizedTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size['2xl'],
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.wider,
    marginTop: 8,
  },
  unauthorizedText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
    textAlign: 'center',
  },
  backHomeButton: {
    backgroundColor: Theme.colors.accent,
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: Theme.radius.md,
    marginTop: 16,
  },
  backHomeButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.inverse,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.wide,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Theme.colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  headerButtonPressed: {
    opacity: 0.7,
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xl,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.widest,
  },
  headerUnderline: {
    width: 40,
    height: 1,
    backgroundColor: Theme.colors.accent,
    marginVertical: 8,
  },
  headerSubtitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.secondary,
    letterSpacing: Theme.typography.tracking.wider,
  },
  headerRight: {
    width: 48,
  },
  statsBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.cardElevated,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: Theme.radius.full,
    gap: 8,
    ...Theme.borders.thin,
  },
  statPillText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.wide,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
    gap: 16,
  },
  emptyTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size['2xl'],
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.wider,
    marginTop: 8,
  },
  emptyText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
  },
  submissionCard: {
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 16,
    marginBottom: 16,
    ...Theme.borders.thin,
  },
  submissionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  submissionIcon: {
    width: 52,
    height: 52,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    ...Theme.borders.thin,
  },
  submissionInfo: {
    flex: 1,
  },
  submissionChallenge: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.primary,
    marginBottom: 2,
  },
  submissionUser: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    marginBottom: 2,
  },
  submissionDate: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
  },
  submissionResult: {
    backgroundColor: Theme.colors.cardElevated,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: Theme.radius.md,
  },
  submissionResultValue: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.primary,
  },
  notesContainer: {
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.md,
    padding: 12,
    marginTop: 12,
  },
  notesLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    marginBottom: 4,
    letterSpacing: Theme.typography.tracking.widest,
  },
  notesText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    lineHeight: 18,
  },
  actionButtons: {
    marginTop: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: Theme.radius.md,
    gap: 8,
  },
  viewButton: {
    backgroundColor: Theme.colors.cardElevated,
    ...Theme.borders.thin,
  },
  viewButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.wide,
  },

  // Modal styles
  modalContainer: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  modalSafeArea: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  modalCloseButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Theme.colors.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitleContainer: {
    alignItems: 'center',
  },
  modalTitle: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.lg,
    color: Theme.colors.text.primary,
  },
  modalSubtitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    marginTop: 2,
  },
  videoContainer: {
    backgroundColor: '#000',
    aspectRatio: 16 / 9,
    width: '100%',
  },
  video: {
    flex: 1,
  },
  screenshotImage: {
    flex: 1,
    width: '100%',
  },
  modalDetails: {
    padding: 20,
    gap: 12,
  },
  detailRow: {
    flexDirection: 'row',
  },
  detailLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
    width: 80,
  },
  detailValue: {
    flex: 1,
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.primary,
  },
  modalActions: {
    flexDirection: 'row',
    padding: 20,
    gap: 12,
    marginTop: 'auto',
  },
  modalActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: Theme.radius.md,
    gap: 8,
  },
  approveButton: {
    backgroundColor: Theme.colors.success,
  },
  approveButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.inverse,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.wide,
  },
  rejectButton: {
    backgroundColor: Theme.colors.error,
  },
  rejectButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: '#fff',
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.wide,
  },

  // Rejection modal
  rejectModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  rejectModalContent: {
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 24,
    width: '100%',
    maxWidth: 400,
    ...Theme.borders.thin,
  },
  rejectModalTitle: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.xl,
    color: Theme.colors.text.primary,
    marginBottom: 8,
    textAlign: 'center',
  },
  rejectModalChallenge: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    marginBottom: 8,
  },
  rejectModalSubtitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
    textAlign: 'center',
    marginBottom: 20,
  },
  rejectInput: {
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.md,
    padding: 16,
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.sm,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 20,
    ...Theme.borders.thin,
  },
  rejectModalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  rejectModalButton: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: Theme.radius.md,
    alignItems: 'center',
  },
  rejectModalCancel: {
    backgroundColor: Theme.colors.cardElevated,
  },
  rejectModalCancelText: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.secondary,
    fontSize: Theme.typography.size.sm,
  },
  rejectModalConfirm: {
    backgroundColor: Theme.colors.error,
  },
  rejectModalConfirmText: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: '#fff',
    fontSize: Theme.typography.size.sm,
  },

  // Admin Tools Section
  toolsSection: {
    marginTop: 32,
  },
  toolsSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  toolsSectionLine: {
    flex: 1,
    height: 1,
    backgroundColor: Theme.colors.border,
  },
  toolsSectionTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.widest,
    paddingHorizontal: 16,
  },
  toolCard: {
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 20,
    ...Theme.borders.thin,
  },
  toolHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  toolTitle: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.primary,
  },
  toolDescription: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    lineHeight: 20,
    marginBottom: 16,
  },
  toolInputRow: {
    flexDirection: 'row',
    gap: 12,
  },
  toolInput: {
    flex: 1,
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.md,
    paddingVertical: 12,
    paddingHorizontal: 16,
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.sm,
    ...Theme.borders.thin,
  },
  toolButton: {
    backgroundColor: Theme.colors.accent,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: Theme.radius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toolButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.inverse,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.wide,
  },
  syncMeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.accent,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: Theme.radius.md,
    gap: 10,
  },
  syncMeButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.inverse,
    fontSize: Theme.typography.size.base,
    letterSpacing: Theme.typography.tracking.wide,
  },
  toolDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
  },
  toolDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: Theme.colors.border,
  },
  toolDividerText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    paddingHorizontal: 12,
  },
  toolSubLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    marginBottom: 10,
  },
});
