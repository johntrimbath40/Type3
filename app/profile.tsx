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
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Theme } from '@/constants/theme';
import { Icon, IconName, getIconFromEmoji } from '@/components/Icon';
import { useAuth } from '@/context/AuthContext';
import { getUserSubmissions, calculateLevel, xpForNextLevel, updateUserProfile, ADMIN_EMAIL } from '@/services/firestore';
import { uploadProfilePicture } from '@/services/storage';
import { Submission } from '@/types/firebase';
import ShareModal from '@/components/ShareModal';

const { width } = Dimensions.get('window');

interface PersonalRecord {
  id: string;
  name: string;
  icon: IconName;
  value: string;
  date: string;
  category: string;
}

interface Achievement {
  id: string;
  name: string;
  icon: IconName;
  description: string;
  unlocked: boolean;
  progress?: number;
  total?: number;
}

const personalRecords: PersonalRecord[] = [
  { id: '1', name: 'Bench Press', icon: 'dumbbell', value: '285 lbs', date: 'Dec 15', category: 'Strength' },
  { id: '2', name: 'Squat', icon: 'dumbbell', value: '365 lbs', date: 'Dec 10', category: 'Strength' },
  { id: '3', name: 'Deadlift', icon: 'dumbbell', value: '405 lbs', date: 'Nov 28', category: 'Strength' },
  { id: '4', name: '5K Run', icon: 'footprints', value: '21:32', date: 'Dec 8', category: 'Cardio' },
  { id: '5', name: 'Pull-ups', icon: 'flame', value: '18 reps', date: 'Dec 12', category: 'Bodyweight' },
  { id: '6', name: 'Push-ups', icon: 'activity', value: '62 reps', date: 'Dec 5', category: 'Bodyweight' },
];

const achievements: Achievement[] = [
  { id: '1', name: 'First Blood', icon: 'target', description: 'Complete your first challenge', unlocked: true },
  { id: '2', name: 'Week Warrior', icon: 'zap', description: '7 day streak', unlocked: true },
  { id: '3', name: 'Month Master', icon: 'calendar', description: '30 day streak', unlocked: false, progress: 12, total: 30 },
  { id: '4', name: 'Century Club', icon: 'award', description: 'Complete 100 challenges', unlocked: false, progress: 64, total: 100 },
  { id: '5', name: 'Iron Will', icon: 'dumbbell', description: 'Complete all strength challenges', unlocked: false, progress: 28, total: 40 },
  { id: '6', name: 'Marathon Mind', icon: 'footprints', description: 'Complete all cardio challenges', unlocked: false, progress: 20, total: 30 },
  { id: '7', name: 'Body Master', icon: 'activity', description: 'Complete all bodyweight challenges', unlocked: false, progress: 16, total: 30 },
  { id: '8', name: 'Elite Status', icon: 'crown', description: 'Reach top 10 on leaderboard', unlocked: true },
  { id: '9', name: 'Unstoppable', icon: 'flame', description: 'Complete 5 challenges in one day', unlocked: true },
  { id: '10', name: 'Early Bird', icon: 'sun', description: 'Complete a challenge before 6am', unlocked: false },
];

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

const testChallenge = {
  name: '315lb Bench Press',
  icon: '🏋️',
  category: 'Strength',
  difficulty: 'Elite' as const,
  metric: '315 lbs',
  completedValue: '320 lbs',
  completedAt: new Date(),
};

export default function ProfileScreen() {
  const [activeTab, setActiveTab] = useState<'records' | 'achievements'>('records');
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const { user, userProfile, signOut, loading, refreshUserProfile } = useAuth();

  useEffect(() => {
    if (user) {
      getUserSubmissions(user.uid)
        .then(setSubmissions)
        .catch(console.error)
        .finally(() => setLoadingSubmissions(false));
    }
  }, [user]);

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

  const profile = {
    username: userProfile?.displayName || 'User',
    avatar: userProfile?.avatar || '💪',
    photoURL: userProfile?.photoURL || null,
    level: userProfile?.level || calculateLevel(userProfile?.totalXP || 0),
    xp: userProfile?.totalXP || 0,
    xpToNextLevel: xpForNextLevel(userProfile?.level || 1),
    totalCompleted: userProfile?.completedChallenges || 0,
    totalChallenges: 100,
    rank: 0,
    streak: userProfile?.streak || 0,
  };

  const completionPercent = (profile.totalCompleted / profile.totalChallenges) * 100;
  const xpPercent = profile.xpToNextLevel > 0 ? (profile.xp / profile.xpToNextLevel) * 100 : 0;

  if (loading) {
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
            <Text style={styles.headerTitle}>PROFILE</Text>
            <View style={styles.headerUnderline} />
          </View>
          <Pressable
            onPress={handleLogout}
            style={({ pressed }) => [styles.headerButton, pressed && styles.headerButtonPressed]}>
            <Icon name="arrow-right" size={20} color={Theme.colors.error} strokeWidth={1.5} />
          </Pressable>
        </Animated.View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} keyboardDismissMode="on-drag">
          {/* Profile Card */}
          <Animated.View entering={FadeInDown.delay(100).duration(500)} style={styles.profileCardWrapper}>
            <View style={styles.profileCard}>
              {/* Avatar & Level */}
              <View style={styles.avatarSection}>
                <Pressable
                  onPress={handleChangeProfilePicture}
                  disabled={uploadingPhoto}
                  style={({ pressed }) => [pressed && { opacity: 0.8 }]}>
                  <View style={styles.avatarWrapper}>
                    <ProgressRing progress={xpPercent} size={100} strokeWidth={2} color={Theme.colors.accent} />
                    <View style={styles.avatarInner}>
                      {uploadingPhoto ? (
                        <ActivityIndicator size="small" color={Theme.colors.accent} />
                      ) : profile.photoURL ? (
                        <Image source={{ uri: profile.photoURL }} style={styles.avatarImage} />
                      ) : (
                        <Icon name="user" size={36} color={Theme.colors.text.primary} strokeWidth={1.5} />
                      )}
                    </View>
                    <View style={styles.levelBadge}>
                      <Text style={styles.levelText}>{profile.level}</Text>
                    </View>
                    <View style={styles.editBadge}>
                      <Icon name="camera" size={12} color={Theme.colors.text.primary} strokeWidth={1.5} />
                    </View>
                  </View>
                </Pressable>
                <Text style={styles.username}>{profile.username}</Text>
                <Text style={styles.xpText}>{profile.xp.toLocaleString()} / {profile.xpToNextLevel.toLocaleString()} XP</Text>
              </View>

              {/* Quick Stats */}
              <View style={styles.quickStats}>
                <View style={styles.quickStat}>
                  <Text style={styles.quickStatValue}>{profile.rank > 0 ? `#${profile.rank}` : '-'}</Text>
                  <Text style={styles.quickStatLabel}>GLOBAL RANK</Text>
                </View>
                <View style={styles.quickStatDivider} />
                <View style={styles.quickStat}>
                  <View style={styles.quickStatRow}>
                    <Icon name="flame" size={16} color={Theme.colors.text.primary} strokeWidth={1.5} />
                    <Text style={styles.quickStatValue}>{profile.streak}</Text>
                  </View>
                  <Text style={styles.quickStatLabel}>DAY STREAK</Text>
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

          {/* Personal Records */}
          {activeTab === 'records' && (
            <View style={styles.recordsContainer}>
              {personalRecords.map((record, index) => (
                <Animated.View
                  key={record.id}
                  entering={FadeInDown.delay(300 + index * 50).duration(400)}
                  style={styles.recordCard}>
                  <View style={styles.recordLeft}>
                    <View style={styles.recordIcon}>
                      <Icon name={record.icon} size={20} color={Theme.colors.text.primary} strokeWidth={1.5} />
                    </View>
                    <View style={styles.recordInfo}>
                      <Text style={styles.recordName}>{record.name}</Text>
                      <Text style={styles.recordCategory}>{record.category}</Text>
                    </View>
                  </View>
                  <View style={styles.recordRight}>
                    <Text style={styles.recordValue}>{record.value}</Text>
                    <Text style={styles.recordDate}>{record.date}</Text>
                  </View>
                </Animated.View>
              ))}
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

          {/* Test Share Button */}
          <View style={styles.testShareContainer}>
            <Pressable
              style={({ pressed }) => [styles.testShareButton, pressed && { opacity: 0.8 }]}
              onPress={() => setShowShareModal(true)}>
              <Icon name="share" size={20} color={Theme.colors.text.inverse} strokeWidth={1.5} />
              <Text style={styles.testShareText}>Test Share Modal</Text>
            </Pressable>
          </View>

          {/* Admin Panel Link */}
          {user?.email === ADMIN_EMAIL && (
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
          onClose={() => setShowShareModal(false)}
          challenge={testChallenge}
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
  levelBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Theme.colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  levelText: {
    fontFamily: Theme.typography.fontFamily.medium,
    color: Theme.colors.text.inverse,
    fontSize: Theme.typography.size.sm,
  },
  username: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size['3xl'],
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.wider,
    marginBottom: 4,
  },
  xpText: {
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
  testShareContainer: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  testShareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.accent,
    paddingVertical: 16,
    borderRadius: Theme.radius.md,
    gap: 10,
  },
  testShareText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.inverse,
    letterSpacing: Theme.typography.tracking.wide,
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
});
