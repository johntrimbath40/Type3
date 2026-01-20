import { useState, useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  ScrollView,
  Dimensions,
  Alert,
  ActivityIndicator,
  Image,
  TextInput,
  Linking,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Theme } from '@/constants/theme';
import { Icon, IconName, getIconFromEmoji } from '@/components/Icon';
import { useAuth } from '@/context/AuthContext';
import { getUserSubmissions, updateUserProfile, ADMIN_EMAIL, getUserRank, getUserProfile } from '@/services/firestore';
import { uploadProfilePicture } from '@/services/storage';
import { Submission, UserProfile } from '@/types/firebase';
import ShareModal, { ShareableChallenge } from '@/components/ShareModal';

const { width } = Dimensions.get('window');


interface Achievement {
  id: string;
  name: string;
  icon: IconName;
  description: string;
  unlocked: boolean;
  progress?: number;
  total?: number;
}


// Generate achievements based on actual user data
function getAchievements(
  completedChallenges: number,
  approvedSubmissions: Submission[],
  rank: number
): Achievement[] {
  // Count challenges by category from approved submissions
  const categoryCounts: Record<string, number> = {};
  approvedSubmissions.forEach(sub => {
    // Extract category from challenge name or use a default
    // For now, we'll use simple counting
  });

  return [
    {
      id: '1',
      name: 'First Blood',
      icon: 'target',
      description: 'Complete your first challenge',
      unlocked: completedChallenges >= 1,
    },
    {
      id: '2',
      name: 'Getting Started',
      icon: 'zap',
      description: 'Complete 5 challenges',
      unlocked: completedChallenges >= 5,
      progress: completedChallenges < 5 ? completedChallenges : undefined,
      total: completedChallenges < 5 ? 5 : undefined,
    },
    {
      id: '3',
      name: 'Dedicated',
      icon: 'flame',
      description: 'Complete 25 challenges',
      unlocked: completedChallenges >= 25,
      progress: completedChallenges < 25 ? completedChallenges : undefined,
      total: completedChallenges < 25 ? 25 : undefined,
    },
    {
      id: '4',
      name: 'Half Century',
      icon: 'medal',
      description: 'Complete 50 challenges',
      unlocked: completedChallenges >= 50,
      progress: completedChallenges < 50 ? completedChallenges : undefined,
      total: completedChallenges < 50 ? 50 : undefined,
    },
    {
      id: '5',
      name: 'Century Club',
      icon: 'award',
      description: 'Complete 100 challenges',
      unlocked: completedChallenges >= 100,
      progress: completedChallenges < 100 ? completedChallenges : undefined,
      total: completedChallenges < 100 ? 100 : undefined,
    },
    {
      id: '6',
      name: 'Elite Status',
      icon: 'crown',
      description: 'Reach top 10 on leaderboard',
      unlocked: rank > 0 && rank <= 10,
      progress: rank > 10 ? Math.max(0, 11 - Math.min(rank, 20)) : undefined,
      total: rank > 10 ? 10 : undefined,
    },
    {
      id: '7',
      name: 'Podium Finish',
      icon: 'trophy',
      description: 'Reach top 3 on leaderboard',
      unlocked: rank > 0 && rank <= 3,
    },
  ];
}

function ProgressRing({ progress, size, strokeWidth, color }: {
  progress: number;
  size: number;
  strokeWidth: number;
  color: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={Theme.colors.border}
        strokeWidth={strokeWidth}
        fill="none"
      />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={color}
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function StatCard({ label, value, icon, color, delay }: {
  label: string;
  value: number;
  icon: IconName;
  color: string;
  delay: number;
}) {
  return (
    <Animated.View entering={FadeInUp.delay(delay).duration(400)} style={styles.statCard}>
      <View style={[styles.statCardInner, { borderColor: `${color}40` }]}>
        <Icon name={icon} size={16} color={color} strokeWidth={1.5} />
        <Text style={[styles.statCardValue, { color }]}>{value}</Text>
        <Text style={styles.statCardLabel}>{label}</Text>
      </View>
    </Animated.View>
  );
}

function AchievementBadge({ achievement, index }: { achievement: Achievement; index: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(400 + index * 50).duration(400)}>
      <View style={[styles.achievementCard, !achievement.unlocked && styles.achievementLocked]}>
        <View style={[styles.achievementIcon, !achievement.unlocked && styles.achievementIconLocked]}>
          <Icon
            name={achievement.icon}
            size={24}
            color={achievement.unlocked ? Theme.colors.text.primary : Theme.colors.text.muted}
            strokeWidth={1.5}
          />
        </View>
        <View style={styles.achievementInfo}>
          <Text style={[styles.achievementName, !achievement.unlocked && styles.achievementNameLocked]}>
            {achievement.name}
          </Text>
          <Text style={styles.achievementDesc}>{achievement.description}</Text>
          {!achievement.unlocked && achievement.progress !== undefined && (
            <View style={styles.achievementProgress}>
              <View style={styles.achievementProgressBar}>
                <View
                  style={[
                    styles.achievementProgressFill,
                    { width: `${(achievement.progress / (achievement.total || 1)) * 100}%` },
                  ]}
                />
              </View>
              <Text style={styles.achievementProgressText}>
                {achievement.progress}/{achievement.total}
              </Text>
            </View>
          )}
        </View>
        {achievement.unlocked && (
          <View style={styles.unlockedBadge}>
            <Icon name="check" size={14} color={Theme.colors.text.inverse} strokeWidth={2} />
          </View>
        )}
      </View>
    </Animated.View>
  );
}


export default function ProfileScreen() {
  const { userId } = useLocalSearchParams<{ userId?: string }>();
  const [activeTab, setActiveTab] = useState<'records' | 'achievements'>('records');
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [challengeToShare, setChallengeToShare] = useState<ShareableChallenge | null>(null);
  const [editingInstagram, setEditingInstagram] = useState(false);
  const [instagramHandle, setInstagramHandle] = useState('');
  const [savingInstagram, setSavingInstagram] = useState(false);
  const [userRank, setUserRank] = useState<number>(0);
  const [viewedProfile, setViewedProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const { user, userProfile, signOut, loading, refreshUserProfile } = useAuth();

  // Determine if we're viewing another user's profile
  const isViewingOther = !!(userId && userId !== user?.uid);
  const displayProfile = isViewingOther ? viewedProfile : userProfile;

  // Fetch another user's profile if viewing someone else
  useEffect(() => {
    if (isViewingOther && userId) {
      setLoadingProfile(true);
      getUserProfile(userId)
        .then(setViewedProfile)
        .catch(console.error)
        .finally(() => setLoadingProfile(false));

      // Fetch their rank
      getUserRank(userId)
        .then((rank) => setUserRank(rank || 0))
        .catch(console.error);

      // Fetch their submissions
      getUserSubmissions(userId)
        .then(setSubmissions)
        .catch(console.error)
        .finally(() => setLoadingSubmissions(false));
    }
  }, [userId, isViewingOther]);

  // Initialize Instagram handle from user profile
  useEffect(() => {
    if (userProfile?.instagramHandle && !isViewingOther) {
      setInstagramHandle(userProfile.instagramHandle);
    }
  }, [userProfile?.instagramHandle, isViewingOther]);

  useEffect(() => {
    if (user && !isViewingOther) {
      // Fetch submissions for current user
      getUserSubmissions(user.uid)
        .then(setSubmissions)
        .catch(console.error)
        .finally(() => setLoadingSubmissions(false));

      // Fetch user rank
      getUserRank(user.uid)
        .then((rank) => setUserRank(rank || 0))
        .catch(console.error);
    }
  }, [user, isViewingOther]);

  const handleLogout = async () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
              router.replace('/login');
            } catch (error: any) {
              Alert.alert('Error', error.message);
            }
          },
        },
      ]
    );
  };

  const handleSaveInstagram = async () => {
    if (!user) return;

    setSavingInstagram(true);
    try {
      // Clean the handle - remove @ if user included it
      const cleanHandle = instagramHandle.replace(/^@/, '').trim();
      await updateUserProfile(user.uid, { instagramHandle: cleanHandle || undefined });
      await refreshUserProfile();
      setEditingInstagram(false);
    } catch (error: any) {
      Alert.alert('Error', 'Failed to save Instagram handle');
    } finally {
      setSavingInstagram(false);
    }
  };

  const handleChangeProfilePicture = async () => {
    if (!user) return;

    Alert.alert(
      'Change Profile Picture',
      'Choose a photo from your library',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Choose Photo',
          onPress: async () => {
            try {
              const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.8,
              });

              if (!result.canceled && result.assets[0]) {
                setUploadingPhoto(true);
                try {
                  const photoURL = await uploadProfilePicture(user.uid, result.assets[0].uri);
                  await updateUserProfile(user.uid, { photoURL });
                  await refreshUserProfile();
                  Alert.alert('Success', 'Profile picture updated!');
                } catch (error: any) {
                  Alert.alert('Upload Failed', error.message);
                } finally {
                  setUploadingPhoto(false);
                }
              }
            } catch (error: any) {
              Alert.alert('Error', 'Failed to pick image');
            }
          },
        },
      ]
    );
  };

  const handleShareSubmission = (submission: Submission) => {
    const shareData: ShareableChallenge = {
      name: submission.challengeName,
      icon: submission.challengeIcon || '🏆',
      category: 'Challenge',
      resultValue: submission.resultValue,
      completedAt: submission.reviewedAt?.toDate() || submission.createdAt?.toDate() || new Date(),
      userName: displayProfile?.displayName || 'User',
    };
    setChallengeToShare(shareData);
    setShowShareModal(true);
  };

  const profile = {
    username: displayProfile?.displayName || 'User',
    avatar: displayProfile?.avatar || '💪',
    photoURL: displayProfile?.photoURL || null,
    totalCompleted: displayProfile?.completedChallenges || 0,
    totalChallenges: 100,
    rank: userRank,
    instagramHandle: displayProfile?.instagramHandle || null,
  };

  // Generate achievements based on actual user data
  const approvedSubmissions = submissions.filter(s => s.status === 'approved');
  const achievements = getAchievements(profile.totalCompleted, approvedSubmissions, userRank);

  const completionPercent = (profile.totalCompleted / profile.totalChallenges) * 100;

  if (loading || loadingProfile) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Theme.colors.accent} />
        </View>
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
            <Text style={styles.headerTitle}>{isViewingOther ? 'USER PROFILE' : 'PROFILE'}</Text>
            <View style={styles.headerUnderline} />
          </View>
          {isViewingOther ? (
            <View style={{ width: 48 }} />
          ) : (
            <Pressable
              onPress={handleLogout}
              style={({ pressed }) => [styles.headerButton, pressed && styles.headerButtonPressed]}>
              <Icon name="arrow-right" size={20} color={Theme.colors.error} strokeWidth={1.5} />
            </Pressable>
          )}
        </Animated.View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} keyboardDismissMode="on-drag">
          {/* Profile Card */}
          <Animated.View entering={FadeInDown.delay(100).duration(500)} style={styles.profileCardWrapper}>
            <View style={styles.profileCard}>
              {/* Avatar */}
              <View style={styles.avatarSection}>
                <Pressable
                  onPress={isViewingOther ? undefined : handleChangeProfilePicture}
                  disabled={uploadingPhoto || isViewingOther}
                  style={({ pressed }) => [pressed && !isViewingOther && { opacity: 0.8 }]}>
                  <View style={styles.avatarWrapper}>
                    <ProgressRing progress={completionPercent} size={100} strokeWidth={2} color={Theme.colors.accent} />
                    <View style={styles.avatarInner}>
                      {uploadingPhoto ? (
                        <ActivityIndicator size="small" color={Theme.colors.accent} />
                      ) : profile.photoURL ? (
                        <Image source={{ uri: profile.photoURL }} style={styles.avatarImage} />
                      ) : (
                        <Icon name="user" size={36} color={Theme.colors.text.primary} strokeWidth={1.5} />
                      )}
                    </View>
                    {!isViewingOther && (
                      <View style={styles.editBadge}>
                        <Icon name="camera" size={12} color={Theme.colors.text.primary} strokeWidth={1.5} />
                      </View>
                    )}
                  </View>
                </Pressable>
                <Text style={styles.username}>{profile.username}</Text>

                {/* Instagram Handle */}
                {isViewingOther ? (
                  // Viewing another user - just show their Instagram if they have one
                  profile.instagramHandle ? (
                    <Pressable
                      style={({ pressed }) => [styles.instagramContainer, pressed && { opacity: 0.7 }]}
                      onPress={() => Linking.openURL(`https://instagram.com/${profile.instagramHandle}`)}>
                      <Icon name="instagram" size={14} color={Theme.colors.text.secondary} strokeWidth={1.5} />
                      <Text style={styles.instagramText}>@{profile.instagramHandle}</Text>
                      <Icon name="external-link" size={12} color={Theme.colors.text.muted} strokeWidth={1.5} />
                    </Pressable>
                  ) : null
                ) : editingInstagram ? (
                  <View style={styles.instagramEditContainer}>
                    <View style={styles.instagramInputWrapper}>
                      <Text style={styles.instagramAt}>@</Text>
                      <TextInput
                        style={styles.instagramInput}
                        value={instagramHandle}
                        onChangeText={setInstagramHandle}
                        placeholder="username"
                        placeholderTextColor={Theme.colors.text.muted}
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoFocus
                      />
                    </View>
                    <View style={styles.instagramButtons}>
                      <Pressable
                        style={({ pressed }) => [styles.instagramCancelButton, pressed && { opacity: 0.7 }]}
                        onPress={() => {
                          setInstagramHandle(userProfile?.instagramHandle || '');
                          setEditingInstagram(false);
                        }}>
                        <Icon name="x" size={16} color={Theme.colors.text.muted} strokeWidth={1.5} />
                      </Pressable>
                      <Pressable
                        style={({ pressed }) => [styles.instagramSaveButton, pressed && { opacity: 0.7 }]}
                        onPress={handleSaveInstagram}
                        disabled={savingInstagram}>
                        {savingInstagram ? (
                          <ActivityIndicator size="small" color={Theme.colors.text.inverse} />
                        ) : (
                          <Icon name="check" size={16} color={Theme.colors.text.inverse} strokeWidth={1.5} />
                        )}
                      </Pressable>
                    </View>
                  </View>
                ) : profile.instagramHandle ? (
                  <View style={styles.instagramRow}>
                    <Pressable
                      style={({ pressed }) => [styles.instagramContainerLinked, pressed && { opacity: 0.7 }]}
                      onPress={() => Linking.openURL(`https://instagram.com/${profile.instagramHandle}`)}>
                      <Icon name="instagram" size={14} color={Theme.colors.text.secondary} strokeWidth={1.5} />
                      <Text style={styles.instagramText}>@{profile.instagramHandle}</Text>
                      <Icon name="external-link" size={12} color={Theme.colors.text.muted} strokeWidth={1.5} />
                    </Pressable>
                    <Pressable
                      style={({ pressed }) => [styles.instagramEditButton, pressed && { opacity: 0.7 }]}
                      onPress={() => setEditingInstagram(true)}>
                      <Icon name="edit" size={12} color={Theme.colors.text.muted} strokeWidth={1.5} />
                    </Pressable>
                  </View>
                ) : (
                  <Pressable
                    style={({ pressed }) => [styles.instagramContainer, pressed && { opacity: 0.7 }]}
                    onPress={() => setEditingInstagram(true)}>
                    <Icon name="instagram" size={14} color={Theme.colors.text.secondary} strokeWidth={1.5} />
                    <Text style={styles.instagramText}>Add Instagram</Text>
                    <Icon name="plus" size={12} color={Theme.colors.text.muted} strokeWidth={1.5} />
                  </Pressable>
                )}

                <Text style={styles.completionText}>{profile.totalCompleted} / {profile.totalChallenges} Challenges</Text>
              </View>

              {/* Quick Stats */}
              <View style={styles.quickStats}>
                <View style={styles.quickStat}>
                  <Text style={styles.quickStatValue}>{profile.rank > 0 ? `#${profile.rank}` : '-'}</Text>
                  <Text style={styles.quickStatLabel}>GLOBAL RANK</Text>
                </View>
                <View style={styles.quickStatDivider} />
                <View style={styles.quickStat}>
                  <Text style={styles.quickStatValue}>{profile.totalCompleted}</Text>
                  <Text style={styles.quickStatLabel}>COMPLETED</Text>
                </View>
              </View>
            </View>
          </Animated.View>

          {/* Completion Progress */}
          <Animated.View entering={FadeInDown.delay(200).duration(500)} style={styles.progressSection}>
            <Text style={styles.sectionTitle}>CHALLENGE PROGRESS</Text>
            <View style={styles.progressCard}>
              <View style={styles.progressCardContent}>
                <View style={styles.progressRingContainer}>
                  <ProgressRing progress={completionPercent} size={120} strokeWidth={3} color={Theme.colors.accent} />
                  <View style={styles.progressRingInner}>
                    <Text style={styles.progressPercent}>{Math.round(completionPercent)}%</Text>
                    <Text style={styles.progressLabel}>COMPLETE</Text>
                  </View>
                </View>
                <View style={styles.progressStats}>
                  <StatCard label="Approved" value={submissions.filter(s => s.status === 'approved').length} icon="check" color={Theme.colors.success} delay={300} />
                  <StatCard label="Pending" value={submissions.filter(s => s.status === 'pending').length} icon="clock" color={Theme.colors.warning} delay={350} />
                  <StatCard label="Rejected" value={submissions.filter(s => s.status === 'rejected').length} icon="x" color={Theme.colors.error} delay={400} />
                </View>
              </View>
            </View>
          </Animated.View>

          {/* Tabs */}
          <View style={styles.tabsContainer}>
            <Pressable
              style={[styles.tab, activeTab === 'records' && styles.tabActive]}
              onPress={() => setActiveTab('records')}>
              <Text style={[styles.tabText, activeTab === 'records' && styles.tabTextActive]}>
                Personal Records
              </Text>
            </Pressable>
            <Pressable
              style={[styles.tab, activeTab === 'achievements' && styles.tabActive]}
              onPress={() => setActiveTab('achievements')}>
              <Text style={[styles.tabText, activeTab === 'achievements' && styles.tabTextActive]}>
                Achievements
              </Text>
            </Pressable>
          </View>

          {/* Personal Records / Completed Challenges */}
          {activeTab === 'records' && (
            <View style={styles.recordsContainer}>
              {loadingSubmissions ? (
                <View style={styles.recordsLoading}>
                  <ActivityIndicator size="small" color={Theme.colors.accent} />
                  <Text style={styles.recordsLoadingText}>Loading records...</Text>
                </View>
              ) : approvedSubmissions.length === 0 ? (
                <View style={styles.recordsEmpty}>
                  <Icon name="target" size={48} color={Theme.colors.text.muted} strokeWidth={1} />
                  <Text style={styles.recordsEmptyTitle}>No Completed Challenges</Text>
                  <Text style={styles.recordsEmptyText}>Complete challenges to see them here!</Text>
                </View>
              ) : (
                approvedSubmissions.map((submission, index) => (
                  <Animated.View
                    key={submission.id}
                    entering={FadeInDown.delay(300 + index * 50).duration(400)}
                    style={styles.recordCard}>
                    <View style={styles.recordLeft}>
                      <View style={styles.recordIcon}>
                        <Text style={styles.recordEmoji}>{submission.challengeIcon || '🏆'}</Text>
                      </View>
                      <View style={styles.recordInfo}>
                        <Text style={styles.recordName}>{submission.challengeName}</Text>
                        <Text style={styles.recordCategory}>{submission.resultValue}</Text>
                      </View>
                    </View>
                    <View style={styles.recordRight}>
                      <Text style={styles.recordDate}>
                        {submission.reviewedAt?.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) || ''}
                      </Text>
                      {!isViewingOther && (
                        <Pressable
                          onPress={() => handleShareSubmission(submission)}
                          style={({ pressed }) => [styles.shareRecordButton, pressed && { opacity: 0.7 }]}>
                          <Icon name="share" size={16} color={Theme.colors.accent} strokeWidth={1.5} />
                        </Pressable>
                      )}
                    </View>
                  </Animated.View>
                ))
              )}
            </View>
          )}

          {/* Achievements */}
          {activeTab === 'achievements' && (
            <View style={styles.achievementsContainer}>
              <View style={styles.achievementsSummary}>
                <Text style={styles.achievementsSummaryText}>
                  {achievements.filter(a => a.unlocked).length} / {achievements.length} Unlocked
                </Text>
              </View>
              {achievements.map((achievement, index) => (
                <AchievementBadge key={achievement.id} achievement={achievement} index={index} />
              ))}
            </View>
          )}

          {/* Admin Panel Link - only show on own profile */}
          {!isViewingOther && user?.email === ADMIN_EMAIL && (
            <View style={styles.adminContainer}>
              <Pressable
                style={({ pressed }) => [styles.adminButton, pressed && { opacity: 0.8 }]}
                onPress={() => router.push('/admin')}>
                <Icon name="shield" size={24} color={Theme.colors.error} strokeWidth={1.5} />
                <View style={styles.adminTextContainer}>
                  <Text style={styles.adminText}>Admin Panel</Text>
                  <Text style={styles.adminSubtext}>Review pending submissions</Text>
                </View>
                <Icon name="chevron-right" size={20} color={Theme.colors.error} strokeWidth={1.5} />
              </Pressable>
            </View>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Share Modal */}
        <ShareModal
          visible={showShareModal}
          onClose={() => {
            setShowShareModal(false);
            setChallengeToShare(null);
          }}
          challenge={challengeToShare}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  safeArea: {
    flex: 1,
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
    marginTop: 8,
  },
  scrollView: {
    flex: 1,
  },
  profileCardWrapper: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  profileCard: {
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 24,
    ...Theme.borders.thin,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: 12,
  },
  avatarInner: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  editBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  username: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size['3xl'],
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.wider,
    marginBottom: 4,
  },
  completionText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.secondary,
    letterSpacing: Theme.typography.tracking.wide,
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.lg,
    padding: 16,
    ...Theme.borders.thin,
  },
  quickStat: {
    alignItems: 'center',
  },
  quickStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  quickStatValue: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xl,
    color: Theme.colors.text.primary,
    marginBottom: 4,
  },
  quickStatLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.wider,
  },
  quickStatDivider: {
    width: 1,
    height: 40,
    backgroundColor: Theme.colors.border,
  },
  progressSection: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.widest,
    marginBottom: 16,
  },
  progressCard: {
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    ...Theme.borders.thin,
  },
  progressCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  progressRingContainer: {
    position: 'relative',
    marginRight: 20,
  },
  progressRingInner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressPercent: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size['2xl'],
    color: Theme.colors.text.primary,
  },
  progressLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.wider,
  },
  progressStats: {
    flex: 1,
    gap: 8,
  },
  statCard: {
    borderRadius: Theme.radius.md,
    overflow: 'hidden',
  },
  statCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.cardElevated,
    borderWidth: 1,
    gap: 8,
  },
  statCardValue: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.lg,
  },
  statCardLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.wide,
  },
  tabsContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 16,
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 4,
    ...Theme.borders.thin,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: Theme.radius.md,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: Theme.colors.accent,
  },
  tabText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    letterSpacing: Theme.typography.tracking.wide,
  },
  tabTextActive: {
    color: Theme.colors.text.inverse,
  },
  recordsContainer: {
    paddingHorizontal: 20,
    gap: 12,
  },
  recordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 16,
    ...Theme.borders.thin,
  },
  recordLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recordIcon: {
    width: 48,
    height: 48,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    ...Theme.borders.thin,
  },
  recordInfo: {},
  recordName: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.primary,
    marginBottom: 2,
  },
  recordCategory: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.wide,
  },
  recordRight: {
    alignItems: 'flex-end',
  },
  recordValue: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.lg,
    color: Theme.colors.text.primary,
    marginBottom: 2,
  },
  recordDate: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
  },
  achievementsContainer: {
    paddingHorizontal: 20,
    gap: 12,
  },
  achievementsSummary: {
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.lg,
    padding: 12,
    alignItems: 'center',
    ...Theme.borders.thin,
    marginBottom: 8,
  },
  achievementsSummaryText: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.wide,
  },
  achievementCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 16,
    ...Theme.borders.thin,
  },
  achievementLocked: {
    opacity: 0.6,
  },
  achievementIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    ...Theme.borders.thin,
  },
  achievementIconLocked: {
    backgroundColor: Theme.colors.card,
    borderColor: Theme.colors.border,
  },
  achievementInfo: {
    flex: 1,
  },
  achievementName: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.primary,
    marginBottom: 2,
  },
  achievementNameLocked: {
    color: Theme.colors.text.secondary,
  },
  achievementDesc: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
  },
  achievementProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 8,
  },
  achievementProgressBar: {
    flex: 1,
    height: 2,
    backgroundColor: Theme.colors.border,
    borderRadius: 1,
    overflow: 'hidden',
  },
  achievementProgressFill: {
    height: '100%',
    backgroundColor: Theme.colors.accent,
    borderRadius: 1,
  },
  achievementProgressText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
  },
  unlockedBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.colors.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordsLoading: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  recordsLoadingText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
  },
  recordsEmpty: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 12,
  },
  recordsEmptyTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.lg,
    color: Theme.colors.text.secondary,
    marginTop: 8,
  },
  recordsEmptyText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
    textAlign: 'center',
  },
  recordEmoji: {
    fontSize: 20,
  },
  shareRecordButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
    ...Theme.borders.thin,
  },
  adminContainer: {
    paddingHorizontal: 20,
    marginTop: 16,
  },
  adminButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.card,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.error,
    gap: 14,
  },
  adminTextContainer: {
    flex: 1,
  },
  adminText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.primary,
  },
  adminSubtext: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    marginTop: 2,
  },
  instagramRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    marginBottom: 4,
  },
  instagramContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    marginBottom: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.full,
    ...Theme.borders.thin,
  },
  instagramContainerLinked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.full,
    ...Theme.borders.thin,
  },
  instagramEditButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  instagramText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    letterSpacing: Theme.typography.tracking.wide,
  },
  instagramEditContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    marginBottom: 4,
  },
  instagramInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    ...Theme.borders.thin,
  },
  instagramAt: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
  },
  instagramInput: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.primary,
    minWidth: 120,
    paddingLeft: 4,
  },
  instagramButtons: {
    flexDirection: 'row',
    gap: 6,
  },
  instagramCancelButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  instagramSaveButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Theme.colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
