import { useState, useMemo, useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { CorduroyBackground, CorduroyCard } from '@/components/CorduroyBackground';
import { CorduroyTheme } from '@/constants/corduroy-theme';
import { useAuth } from '@/context/AuthContext';
import { subscribeToLeaderboard } from '@/services/firestore';
import { LeaderboardEntry } from '@/types/firebase';

const { width } = Dimensions.get('window');

type FilterType = 'all' | 'strength' | 'cardio' | 'bodyweight';

interface LeaderboardUser {
  id: string;
  username: string;
  avatar: string;
  totalCompleted: number;
  strengthCompleted: number;
  cardioCompleted: number;
  bodyweightCompleted: number;
  streak: number;
  isCurrentUser?: boolean;
}

const mockUsers: LeaderboardUser[] = [
  { id: '1', username: 'IronMike', avatar: '🦁', totalCompleted: 87, strengthCompleted: 45, cardioCompleted: 22, bodyweightCompleted: 20, streak: 45 },
  { id: '2', username: 'BeastMode', avatar: '🐺', totalCompleted: 82, strengthCompleted: 38, cardioCompleted: 28, bodyweightCompleted: 16, streak: 32 },
  { id: '3', username: 'FitQueen', avatar: '👑', totalCompleted: 79, strengthCompleted: 30, cardioCompleted: 35, bodyweightCompleted: 14, streak: 28 },
  { id: '4', username: 'GymRat', avatar: '🐀', totalCompleted: 71, strengthCompleted: 42, cardioCompleted: 12, bodyweightCompleted: 17, streak: 21 },
  { id: '5', username: 'CardioKing', avatar: '🏃', totalCompleted: 68, strengthCompleted: 15, cardioCompleted: 45, bodyweightCompleted: 8, streak: 55 },
  { id: '6', username: 'JohnT', avatar: '💪', totalCompleted: 64, strengthCompleted: 28, cardioCompleted: 20, bodyweightCompleted: 16, streak: 12, isCurrentUser: true },
  { id: '7', username: 'SwolePatrol', avatar: '🦍', totalCompleted: 58, strengthCompleted: 35, cardioCompleted: 10, bodyweightCompleted: 13, streak: 8 },
  { id: '8', username: 'RunnerHigh', avatar: '⚡', totalCompleted: 55, strengthCompleted: 12, cardioCompleted: 38, bodyweightCompleted: 5, streak: 42 },
  { id: '9', username: 'LiftHeavy', avatar: '🏋️', totalCompleted: 52, strengthCompleted: 40, cardioCompleted: 5, bodyweightCompleted: 7, streak: 15 },
  { id: '10', username: 'Warrior', avatar: '⚔️', totalCompleted: 48, strengthCompleted: 25, cardioCompleted: 15, bodyweightCompleted: 8, streak: 10 },
  { id: '11', username: 'NoPainNoGain', avatar: '🔥', totalCompleted: 45, strengthCompleted: 22, cardioCompleted: 13, bodyweightCompleted: 10, streak: 7 },
  { id: '12', username: 'Gains4Days', avatar: '💎', totalCompleted: 42, strengthCompleted: 30, cardioCompleted: 6, bodyweightCompleted: 6, streak: 5 },
];

const filters: { key: FilterType; label: string; icon: string }[] = [
  { key: 'all', label: 'All', icon: '🏆' },
  { key: 'strength', label: 'Strength', icon: '🏋️' },
  { key: 'cardio', label: 'Cardio', icon: '🏃' },
  { key: 'bodyweight', label: 'Bodyweight', icon: '💪' },
];

function PodiumUser({ user, rank, delay }: { user: LeaderboardUser; rank: 1 | 2 | 3; delay: number }) {
  const heights = { 1: 120, 2: 90, 3: 70 };
  const avatarSizes = { 1: 70, 2: 56, 3: 48 };
  const colors: Record<1 | 2 | 3, { primary: string; secondary: string }> = {
    1: { primary: CorduroyTheme.colors.gold.primary, secondary: CorduroyTheme.colors.gold.dark },
    2: { primary: '#C0C0C0', secondary: '#A0A0A0' },
    3: { primary: '#CD7F32', secondary: '#8B4513' },
  };

  return (
    <Animated.View
      entering={FadeInUp.delay(delay).duration(500).springify()}
      style={[styles.podiumItem, rank === 1 && styles.podiumFirst]}>
      <View style={[styles.avatarContainer, { width: avatarSizes[rank], height: avatarSizes[rank] }]}>
        <LinearGradient
          colors={[colors[rank].primary, colors[rank].secondary]}
          style={styles.avatarGradient}>
          <Text style={[styles.avatarText, { fontSize: avatarSizes[rank] * 0.5 }]}>{user.avatar}</Text>
        </LinearGradient>
        <View style={[styles.rankBadge, { backgroundColor: colors[rank].primary }]}>
          <Text style={styles.rankBadgeText}>{rank}</Text>
        </View>
      </View>
      <Text style={styles.podiumUsername} numberOfLines={1}>{user.username}</Text>
      <Text style={styles.podiumScore}>{user.totalCompleted}</Text>
      <LinearGradient
        colors={[colors[rank].primary, colors[rank].secondary]}
        style={[styles.podiumBar, { height: heights[rank] }]}>
        <Text style={styles.podiumBarText}>#{rank}</Text>
      </LinearGradient>
    </Animated.View>
  );
}

function LeaderboardRow({ user, rank, index }: { user: LeaderboardUser; rank: number; index: number }) {
  return (
    <Animated.View entering={FadeInDown.delay(300 + index * 50).duration(400)}>
      <Pressable
        style={({ pressed }) => [
          styles.leaderboardRow,
          user.isCurrentUser && styles.currentUserRow,
          pressed && styles.rowPressed,
        ]}
        onPress={() => router.push(`/profile?userId=${user.id}`)}>
        <View style={styles.rowLeft}>
          <View style={[styles.rankContainer, user.isCurrentUser && styles.currentUserRank]}>
            <Text style={[styles.rankText, user.isCurrentUser && styles.currentUserRankText]}>
              {rank}
            </Text>
          </View>
          <View style={styles.rowAvatar}>
            <Text style={styles.rowAvatarText}>{user.avatar}</Text>
          </View>
          <View style={styles.rowInfo}>
            <Text style={[styles.rowUsername, user.isCurrentUser && styles.currentUserUsername]}>
              {user.username} {user.isCurrentUser && '(You)'}
            </Text>
            <Text style={styles.rowStreak}>🔥 {user.streak} day streak</Text>
          </View>
        </View>
        <View style={styles.rowRight}>
          <Text style={[styles.rowScore, user.isCurrentUser && styles.currentUserScore]}>
            {user.totalCompleted}
          </Text>
          <Text style={styles.rowScoreLabel}>completed</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function LeaderboardScreen() {
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  // Subscribe to real-time leaderboard updates
  useEffect(() => {
    const unsubscribe = subscribeToLeaderboard((data) => {
      setLeaderboardData(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Convert Firebase data to local format with isCurrentUser flag
  const users: LeaderboardUser[] = useMemo(() => {
    return leaderboardData.map((entry) => ({
      id: entry.id,
      username: entry.displayName,
      avatar: entry.avatar,
      totalCompleted: entry.completedChallenges,
      strengthCompleted: 0, // Would need to track separately
      cardioCompleted: 0,
      bodyweightCompleted: 0,
      streak: entry.streak,
      isCurrentUser: entry.id === user?.uid,
    }));
  }, [leaderboardData, user]);

  const filteredAndSortedUsers = useMemo(() => {
    let filtered = [...users];

    if (searchQuery) {
      filtered = filtered.filter(u =>
        u.username.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Already sorted by totalXP from Firestore, but re-sort based on filter
    filtered.sort((a, b) => {
      switch (activeFilter) {
        case 'strength':
          return b.strengthCompleted - a.strengthCompleted;
        case 'cardio':
          return b.cardioCompleted - a.cardioCompleted;
        case 'bodyweight':
          return b.bodyweightCompleted - a.bodyweightCompleted;
        default:
          return b.totalCompleted - a.totalCompleted;
      }
    });

    return filtered;
  }, [users, activeFilter, searchQuery]);

  const top3 = filteredAndSortedUsers.slice(0, 3);
  const rest = filteredAndSortedUsers.slice(3);

  const currentUserRank = filteredAndSortedUsers.findIndex(u => u.isCurrentUser) + 1;

  if (loading) {
    return (
      <CorduroyBackground>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={CorduroyTheme.colors.gold.primary} />
          <Text style={styles.loadingText}>Loading leaderboard...</Text>
        </View>
      </CorduroyBackground>
    );
  }

  // Show empty state if no users
  if (users.length === 0) {
    return (
      <CorduroyBackground>
        <SafeAreaView style={styles.safeArea} edges={['top']}>
          <Animated.View entering={FadeInDown.duration(400)} style={styles.header}>
            <Pressable
              onPress={() => router.back()}
              style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}>
              <View style={styles.backButtonInner}>
                <Text style={styles.backText}>←</Text>
              </View>
            </Pressable>
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>LEADERBOARD</Text>
              <View style={styles.headerUnderline} />
            </View>
            <View style={{ width: 48 }} />
          </Animated.View>
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>🏆</Text>
            <Text style={styles.emptyTitle}>No Rankings Yet</Text>
            <Text style={styles.emptyText}>Complete challenges to appear on the leaderboard!</Text>
          </View>
        </SafeAreaView>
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
            <Text style={styles.headerTitle}>LEADERBOARD</Text>
            <View style={styles.headerUnderline} />
            <Text style={styles.headerSubtitle}>YOUR RANK: #{currentUserRank}</Text>
          </View>
          <Pressable
            onPress={() => router.push('/profile')}
            style={({ pressed }) => [styles.profileButton, pressed && styles.backButtonPressed]}>
            <View style={[styles.backButtonInner, styles.profileButtonInner]}>
              <Text style={styles.profileButtonText}>👤</Text>
            </View>
          </Pressable>
        </Animated.View>

        {/* Search */}
        <Animated.View entering={FadeInDown.delay(100).duration(400)} style={styles.searchContainer}>
          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>🔍</Text>
            <TextInput
              style={styles.searchInput}
              placeholder="Search users..."
              placeholderTextColor={CorduroyTheme.colors.text.muted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </Animated.View>

        {/* Filters */}
        <Animated.View entering={FadeInDown.delay(200).duration(400)} style={styles.filtersContainer}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            {filters.map((filter) => (
              <Pressable
                key={filter.key}
                onPress={() => setActiveFilter(filter.key)}
                style={({ pressed }) => [pressed && { opacity: 0.8 }]}>
                <View style={[styles.filterPill, activeFilter === filter.key && styles.filterPillActive]}>
                  <Text style={styles.filterIcon}>{filter.icon}</Text>
                  <Text style={[styles.filterText, activeFilter === filter.key && styles.filterTextActive]}>
                    {filter.label}
                  </Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </Animated.View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
          {/* Podium - only show when we have 3+ users */}
          {top3.length >= 3 && !searchQuery && (
            <View style={styles.podiumContainer}>
              <PodiumUser user={top3[1]} rank={2} delay={200} />
              <PodiumUser user={top3[0]} rank={1} delay={0} />
              <PodiumUser user={top3[2]} rank={3} delay={400} />
            </View>
          )}

          {/* Rest of leaderboard */}
          <View style={styles.listContainer}>
            {(() => {
              // Determine which users to show in the list
              let usersToShow: typeof filteredAndSortedUsers;
              let rankOffset: number;

              if (searchQuery) {
                // Search: show all filtered results
                usersToShow = filteredAndSortedUsers;
                rankOffset = 1;
              } else if (top3.length >= 3) {
                // Podium shown: only show users after top 3
                usersToShow = rest;
                rankOffset = 4;
              } else {
                // No podium: show all users in list
                usersToShow = filteredAndSortedUsers;
                rankOffset = 1;
              }

              return usersToShow.map((user, index) => (
                <LeaderboardRow
                  key={user.id}
                  user={user}
                  rank={index + rankOffset}
                  index={index}
                />
              ));
            })()}
          </View>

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
  loadingText: {
    color: CorduroyTheme.colors.text.secondary,
    marginTop: 12,
    fontSize: 14,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: CorduroyTheme.colors.text.cream,
    marginBottom: 12,
  },
  emptyText: {
    fontSize: 16,
    color: CorduroyTheme.colors.text.secondary,
    textAlign: 'center',
    lineHeight: 24,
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
    marginVertical: 8,
    borderRadius: 1,
  },
  headerSubtitle: {
    fontSize: 11,
    color: CorduroyTheme.colors.gold.primary,
    fontWeight: '700',
    letterSpacing: 2,
  },
  profileButton: {
    width: 48,
    height: 48,
  },
  profileButtonInner: {
    ...CorduroyTheme.borders.gold,
  },
  profileButtonText: {
    fontSize: 20,
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CorduroyTheme.colors.card.primary,
    borderRadius: 12,
    paddingHorizontal: 16,
    ...CorduroyTheme.borders.subtle,
  },
  searchIcon: {
    fontSize: 16,
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    height: 48,
    color: CorduroyTheme.colors.text.cream,
    fontSize: 16,
  },
  filtersContainer: {
    marginBottom: 20,
  },
  filters: {
    paddingHorizontal: 20,
    gap: 10,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
    gap: 6,
    backgroundColor: CorduroyTheme.colors.card.primary,
    ...CorduroyTheme.borders.subtle,
  },
  filterPillActive: {
    backgroundColor: CorduroyTheme.colors.gold.subtle,
    ...CorduroyTheme.borders.gold,
  },
  filterIcon: {
    fontSize: 14,
  },
  filterText: {
    color: CorduroyTheme.colors.text.secondary,
    fontSize: 14,
    fontWeight: '600',
  },
  filterTextActive: {
    color: CorduroyTheme.colors.gold.primary,
  },
  scrollView: {
    flex: 1,
  },
  podiumContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    marginBottom: 30,
    height: 220,
  },
  podiumItem: {
    alignItems: 'center',
    width: (width - 60) / 3,
  },
  podiumFirst: {
    marginBottom: 20,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 8,
  },
  avatarGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    textAlign: 'center',
  },
  rankBadge: {
    position: 'absolute',
    bottom: -5,
    right: -5,
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: CorduroyTheme.colors.navy.darkest,
  },
  rankBadgeText: {
    color: CorduroyTheme.colors.navy.darkest,
    fontSize: 12,
    fontWeight: '800',
  },
  podiumUsername: {
    color: CorduroyTheme.colors.text.cream,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  podiumScore: {
    color: CorduroyTheme.colors.gold.primary,
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
  },
  podiumBar: {
    width: '80%',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 8,
  },
  podiumBarText: {
    color: 'rgba(0,0,0,0.5)',
    fontSize: 14,
    fontWeight: '800',
  },
  listContainer: {
    paddingHorizontal: 20,
    gap: 12,
  },
  leaderboardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: CorduroyTheme.colors.card.primary,
    borderRadius: 16,
    padding: 16,
    ...CorduroyTheme.borders.subtle,
  },
  currentUserRow: {
    backgroundColor: CorduroyTheme.colors.gold.subtle,
    ...CorduroyTheme.borders.gold,
  },
  rowPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rankContainer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: CorduroyTheme.colors.navy.light,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  currentUserRank: {
    backgroundColor: CorduroyTheme.colors.gold.primary,
  },
  rankText: {
    color: CorduroyTheme.colors.text.secondary,
    fontSize: 14,
    fontWeight: '700',
  },
  currentUserRankText: {
    color: CorduroyTheme.colors.navy.darkest,
  },
  rowAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: CorduroyTheme.colors.navy.light,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  rowAvatarText: {
    fontSize: 22,
  },
  rowInfo: {
    flex: 1,
  },
  rowUsername: {
    color: CorduroyTheme.colors.text.cream,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  currentUserUsername: {
    color: CorduroyTheme.colors.gold.primary,
  },
  rowStreak: {
    color: CorduroyTheme.colors.text.muted,
    fontSize: 12,
  },
  rowRight: {
    alignItems: 'flex-end',
  },
  rowScore: {
    color: CorduroyTheme.colors.text.cream,
    fontSize: 24,
    fontWeight: '800',
  },
  currentUserScore: {
    color: CorduroyTheme.colors.gold.primary,
  },
  rowScoreLabel: {
    color: CorduroyTheme.colors.text.muted,
    fontSize: 10,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
});
