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
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { CorduroyBackground, CorduroyCard } from '@/components/CorduroyBackground';
import { CorduroyTheme } from '@/constants/corduroy-theme';
import { useAuth } from '@/context/AuthContext';
import { getUserSubmissions, calculateLevel, xpForNextLevel, updateUserProfile } from '@/services/firestore';
import { uploadProfilePicture } from '@/services/storage';
import { Submission } from '@/types/firebase';

const { width } = Dimensions.get('window');

interface PersonalRecord {
  id: string;
  name: string;
  icon: string;
  value: string;
  date: string;
  category: string;
}

interface Achievement {
  id: string;
  name: string;
  icon: string;
  description: string;
  unlocked: boolean;
  progress?: number;
  total?: number;
}

const userProfile = {
  username: 'JohnT',
  avatar: '💪',
  level: 24,
  xp: 7450,
  xpToNextLevel: 10000,
  totalCompleted: 64,
  totalChallenges: 100,
  rank: 6,
  totalUsers: 1247,
  streak: 12,
  longestStreak: 28,
  joinDate: 'Jan 2024',
  stats: {
    strength: 28,
    cardio: 20,
    bodyweight: 16,
  },
};

const personalRecords: PersonalRecord[] = [
  { id: '1', name: 'Bench Press', icon: '🏋️', value: '285 lbs', date: 'Dec 15', category: 'Strength' },
  { id: '2', name: 'Squat', icon: '🦵', value: '365 lbs', date: 'Dec 10', category: 'Strength' },
  { id: '3', name: 'Deadlift', icon: '💪', value: '405 lbs', date: 'Nov 28', category: 'Strength' },
  { id: '4', name: '5K Run', icon: '🏃', value: '21:32', date: 'Dec 8', category: 'Cardio' },
  { id: '5', name: 'Pull-ups', icon: '🔥', value: '18 reps', date: 'Dec 12', category: 'Bodyweight' },
  { id: '6', name: 'Push-ups', icon: '✊', value: '62 reps', date: 'Dec 5', category: 'Bodyweight' },
];

const achievements: Achievement[] = [
  { id: '1', name: 'First Blood', icon: '🩸', description: 'Complete your first challenge', unlocked: true },
  { id: '2', name: 'Week Warrior', icon: '⚔️', description: '7 day streak', unlocked: true },
  { id: '3', name: 'Month Master', icon: '📅', description: '30 day streak', unlocked: false, progress: 12, total: 30 },
  { id: '4', name: 'Century Club', icon: '💯', description: 'Complete 100 challenges', unlocked: false, progress: 64, total: 100 },
  { id: '5', name: 'Iron Will', icon: '🔩', description: 'Complete all strength challenges', unlocked: false, progress: 28, total: 40 },
  { id: '6', name: 'Marathon Mind', icon: '🏃', description: 'Complete all cardio challenges', unlocked: false, progress: 20, total: 30 },
  { id: '7', name: 'Body Master', icon: '🧘', description: 'Complete all bodyweight challenges', unlocked: false, progress: 16, total: 30 },
  { id: '8', name: 'Elite Status', icon: '👑', description: 'Reach top 10 on leaderboard', unlocked: true },
  { id: '9', name: 'Unstoppable', icon: '🚀', description: 'Complete 5 challenges in one day', unlocked: true },
  { id: '10', name: 'Early Bird', icon: '🌅', description: 'Complete a challenge before 6am', unlocked: false },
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
        stroke={CorduroyTheme.colors.navy.light}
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
  icon: string;
  color: string;
  delay: number;
}) {
  return (
    <Animated.View entering={FadeInUp.delay(delay).duration(400)} style={styles.statCard}>
      <View style={[styles.statCardInner, { borderColor: `${color}40` }]}>
        <Text style={styles.statCardIcon}>{icon}</Text>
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
          <Text style={[styles.achievementEmoji, !achievement.unlocked && styles.achievementEmojiLocked]}>
            {achievement.icon}
          </Text>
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
            <Text style={styles.unlockedText}>✓</Text>
          </View>
        )}
      </View>
    </Animated.View>
  );
}

export default function ProfileScreen() {
  const [activeTab, setActiveTab] = useState<'records' | 'achievements'>('records');
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const { user, userProfile, signOut, loading, refreshUserProfile } = useAuth();

  // Fetch user submissions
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

  // Use userProfile data or defaults
  const profile = {
    username: userProfile?.displayName || 'User',
    avatar: userProfile?.avatar || '💪',
    photoURL: userProfile?.photoURL || null,
    level: userProfile?.level || calculateLevel(userProfile?.totalXP || 0),
    xp: userProfile?.totalXP || 0,
    xpToNextLevel: xpForNextLevel(userProfile?.level || 1),
    totalCompleted: userProfile?.completedChallenges || 0,
    totalChallenges: 100,
    rank: 0, // Would need to fetch from leaderboard
    streak: userProfile?.streak || 0,
  };

  const completionPercent = (profile.totalCompleted / profile.totalChallenges) * 100;
  const xpPercent = profile.xpToNextLevel > 0 ? (profile.xp / profile.xpToNextLevel) * 100 : 0;

  if (loading) {
    return (
      <CorduroyBackground>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={CorduroyTheme.colors.gold.primary} />
        </View>
      </CorduroyBackground>
    );
  }

  return (
    <CorduroyBackground>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <Animated.View entering={FadeInDown.duration(400)} style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}>
            <View style={styles.backButtonInner}>
              <Text style={styles.backText}>←</Text>
            </View>
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>PROFILE</Text>
            <View style={styles.headerUnderline} />
          </View>
          <Pressable
            onPress={handleLogout}
            style={({ pressed }) => [styles.logoutButton, pressed && styles.backButtonPressed]}>
            <View style={styles.logoutButtonInner}>
              <Text style={styles.logoutText}>↪</Text>
            </View>
          </Pressable>
        </Animated.View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Profile Card */}
          <Animated.View entering={FadeInDown.delay(100).duration(500)} style={styles.profileCardWrapper}>
            <CorduroyCard style={styles.profileCard} featured>
              {/* Avatar & Level */}
              <View style={styles.avatarSection}>
                <Pressable
                  onPress={handleChangeProfilePicture}
                  disabled={uploadingPhoto}
                  style={({ pressed }) => [pressed && { opacity: 0.8 }]}>
                  <View style={styles.avatarWrapper}>
                    <ProgressRing progress={xpPercent} size={100} strokeWidth={4} color={CorduroyTheme.colors.gold.primary} />
                    <View style={styles.avatarInner}>
                      {uploadingPhoto ? (
                        <ActivityIndicator size="small" color={CorduroyTheme.colors.gold.primary} />
                      ) : profile.photoURL ? (
                        <Image source={{ uri: profile.photoURL }} style={styles.avatarImage} />
                      ) : (
                        <Text style={styles.avatarText}>{profile.avatar}</Text>
                      )}
                    </View>
                    <View style={styles.levelBadge}>
                      <Text style={styles.levelText}>{profile.level}</Text>
                    </View>
                    <View style={styles.editBadge}>
                      <Text style={styles.editBadgeText}>📷</Text>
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
                  <Text style={styles.quickStatLabel}>Global Rank</Text>
                </View>
                <View style={styles.quickStatDivider} />
                <View style={styles.quickStat}>
                  <Text style={styles.quickStatValue}>🔥 {profile.streak}</Text>
                  <Text style={styles.quickStatLabel}>Day Streak</Text>
                </View>
                <View style={styles.quickStatDivider} />
                <View style={styles.quickStat}>
                  <Text style={styles.quickStatValue}>{profile.totalCompleted}</Text>
                  <Text style={styles.quickStatLabel}>Completed</Text>
                </View>
              </View>
            </CorduroyCard>
          </Animated.View>

          {/* Completion Progress */}
          <Animated.View entering={FadeInDown.delay(200).duration(500)} style={styles.progressSection}>
            <Text style={styles.sectionTitle}>CHALLENGE PROGRESS</Text>
            <CorduroyCard style={styles.progressCard}>
              <View style={styles.progressCardContent}>
                <View style={styles.progressRingContainer}>
                  <ProgressRing progress={completionPercent} size={120} strokeWidth={10} color={CorduroyTheme.colors.gold.primary} />
                  <View style={styles.progressRingInner}>
                    <Text style={styles.progressPercent}>{Math.round(completionPercent)}%</Text>
                    <Text style={styles.progressLabel}>Complete</Text>
                  </View>
                </View>
                <View style={styles.progressStats}>
                  <StatCard label="Approved" value={submissions.filter(s => s.status === 'approved').length} icon="✓" color="#4a9f6e" delay={300} />
                  <StatCard label="Pending" value={submissions.filter(s => s.status === 'pending').length} icon="⏳" color="#d4af37" delay={350} />
                  <StatCard label="Rejected" value={submissions.filter(s => s.status === 'rejected').length} icon="✗" color="#c45c5c" delay={400} />
                </View>
              </View>
            </CorduroyCard>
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
                      <Text style={styles.recordEmoji}>{record.icon}</Text>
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

          <View style={{ height: 100 }} />
        </ScrollView>
      </SafeAreaView>
    </CorduroyBackground>
  );
}

const styles = StyleSheet.create({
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
  backButton: {
    width: 48,
    height: 48,
  },
  backButtonPressed: {
    opacity: 0.7,
  },
  backButtonInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: CorduroyTheme.colors.card.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...CorduroyTheme.borders.subtle,
  },
  backText: {
    color: CorduroyTheme.colors.text.cream,
    fontSize: 22,
    fontWeight: '600',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: CorduroyTheme.colors.text.cream,
    letterSpacing: 4,
  },
  headerUnderline: {
    width: 40,
    height: 2,
    backgroundColor: CorduroyTheme.colors.gold.primary,
    marginTop: 8,
    borderRadius: 1,
  },
  headerRight: {
    width: 48,
  },
  logoutButton: {
    width: 48,
    height: 48,
  },
  logoutButtonInner: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: CorduroyTheme.colors.card.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...CorduroyTheme.borders.subtle,
  },
  logoutText: {
    color: CorduroyTheme.colors.error,
    fontSize: 22,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  profileCardWrapper: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  profileCard: {
    padding: 24,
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
    backgroundColor: CorduroyTheme.colors.gold.subtle,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 40,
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
    backgroundColor: CorduroyTheme.colors.card.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: CorduroyTheme.colors.gold.primary,
  },
  editBadgeText: {
    fontSize: 12,
  },
  levelBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: CorduroyTheme.colors.gold.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: CorduroyTheme.colors.navy.darkest,
  },
  levelText: {
    color: CorduroyTheme.colors.navy.darkest,
    fontSize: 14,
    fontWeight: '800',
  },
  username: {
    fontSize: 28,
    fontWeight: '800',
    color: CorduroyTheme.colors.text.cream,
    marginBottom: 4,
  },
  xpText: {
    fontSize: 12,
    color: CorduroyTheme.colors.text.secondary,
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: CorduroyTheme.colors.navy.dark,
    borderRadius: 16,
    padding: 16,
    ...CorduroyTheme.borders.subtle,
  },
  quickStat: {
    alignItems: 'center',
  },
  quickStatValue: {
    fontSize: 20,
    fontWeight: '800',
    color: CorduroyTheme.colors.text.cream,
    marginBottom: 4,
  },
  quickStatLabel: {
    fontSize: 11,
    color: CorduroyTheme.colors.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  quickStatDivider: {
    width: 1,
    height: 40,
    backgroundColor: CorduroyTheme.colors.gold.muted,
  },
  progressSection: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: CorduroyTheme.colors.text.muted,
    letterSpacing: 2,
    marginBottom: 16,
  },
  progressCard: {
    padding: 0,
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
    fontSize: 28,
    fontWeight: '800',
    color: CorduroyTheme.colors.gold.primary,
  },
  progressLabel: {
    fontSize: 10,
    color: CorduroyTheme.colors.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  progressStats: {
    flex: 1,
    gap: 8,
  },
  statCard: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  statCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    backgroundColor: CorduroyTheme.colors.navy.dark,
    borderWidth: 1,
  },
  statCardIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  statCardValue: {
    fontSize: 18,
    fontWeight: '800',
    marginRight: 8,
  },
  statCardLabel: {
    fontSize: 12,
    color: CorduroyTheme.colors.text.muted,
  },
  tabsContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    marginBottom: 16,
    backgroundColor: CorduroyTheme.colors.card.primary,
    borderRadius: 12,
    padding: 4,
    ...CorduroyTheme.borders.subtle,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: CorduroyTheme.colors.gold.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: CorduroyTheme.colors.text.secondary,
  },
  tabTextActive: {
    color: CorduroyTheme.colors.navy.darkest,
  },
  recordsContainer: {
    paddingHorizontal: 20,
    gap: 12,
  },
  recordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: CorduroyTheme.colors.card.primary,
    borderRadius: 16,
    padding: 16,
    ...CorduroyTheme.borders.subtle,
  },
  recordLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  recordIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: CorduroyTheme.colors.gold.subtle,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    ...CorduroyTheme.borders.gold,
  },
  recordEmoji: {
    fontSize: 24,
  },
  recordInfo: {},
  recordName: {
    fontSize: 16,
    fontWeight: '700',
    color: CorduroyTheme.colors.text.cream,
    marginBottom: 2,
  },
  recordCategory: {
    fontSize: 12,
    color: CorduroyTheme.colors.text.muted,
  },
  recordRight: {
    alignItems: 'flex-end',
  },
  recordValue: {
    fontSize: 18,
    fontWeight: '800',
    color: CorduroyTheme.colors.gold.primary,
    marginBottom: 2,
  },
  recordDate: {
    fontSize: 11,
    color: CorduroyTheme.colors.text.muted,
  },
  achievementsContainer: {
    paddingHorizontal: 20,
    gap: 12,
  },
  achievementsSummary: {
    backgroundColor: CorduroyTheme.colors.gold.subtle,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    ...CorduroyTheme.borders.gold,
    marginBottom: 8,
  },
  achievementsSummaryText: {
    color: CorduroyTheme.colors.gold.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  achievementCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CorduroyTheme.colors.card.primary,
    borderRadius: 16,
    padding: 16,
    ...CorduroyTheme.borders.subtle,
  },
  achievementLocked: {
    opacity: 0.6,
  },
  achievementIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: CorduroyTheme.colors.gold.subtle,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    ...CorduroyTheme.borders.gold,
  },
  achievementIconLocked: {
    backgroundColor: CorduroyTheme.colors.navy.light,
    borderColor: CorduroyTheme.colors.text.muted,
  },
  achievementEmoji: {
    fontSize: 26,
  },
  achievementEmojiLocked: {
    opacity: 0.4,
  },
  achievementInfo: {
    flex: 1,
  },
  achievementName: {
    fontSize: 16,
    fontWeight: '700',
    color: CorduroyTheme.colors.gold.primary,
    marginBottom: 2,
  },
  achievementNameLocked: {
    color: CorduroyTheme.colors.text.secondary,
  },
  achievementDesc: {
    fontSize: 12,
    color: CorduroyTheme.colors.text.muted,
  },
  achievementProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 8,
  },
  achievementProgressBar: {
    flex: 1,
    height: 4,
    backgroundColor: CorduroyTheme.colors.navy.light,
    borderRadius: 2,
    overflow: 'hidden',
  },
  achievementProgressFill: {
    height: '100%',
    backgroundColor: CorduroyTheme.colors.gold.primary,
    borderRadius: 2,
  },
  achievementProgressText: {
    fontSize: 10,
    color: CorduroyTheme.colors.text.muted,
  },
  unlockedBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: CorduroyTheme.colors.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  unlockedText: {
    color: CorduroyTheme.colors.text.cream,
    fontSize: 14,
    fontWeight: '800',
  },
});
