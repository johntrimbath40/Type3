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
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { Theme } from '@/constants/theme';
import { Icon } from '@/components/Icon';
import { useAuth } from '@/context/AuthContext';
import { subscribeToLeaderboard } from '@/services/firestore';
import { LeaderboardEntry, Division } from '@/types/firebase';

const { width } = Dimensions.get('window');

interface LeaderboardUser {
  id: string;
  displayName: string;
  username?: string;
  avatar: string;
  photoURL?: string;
  totalCompleted: number;
  streak: number;
  division?: Division;
  isCurrentUser?: boolean;
}

function PodiumUser({ user, rank, delay, onPress }: { user: LeaderboardUser; rank: 1 | 2 | 3; delay: number; onPress: () => void }) {
  const heights = { 1: 120, 2: 90, 3: 70 };
  const avatarSizes = { 1: 70, 2: 56, 3: 48 };

  return (
    <Animated.View
      entering={FadeInUp.delay(delay).duration(500).springify()}
      style={[styles.podiumItem, rank === 1 && styles.podiumFirst]}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [styles.podiumPressable, pressed && { opacity: 0.8 }]}>
        <View style={[styles.avatarContainer, { width: avatarSizes[rank], height: avatarSizes[rank] }]}>
          <View style={[styles.avatarCircle, rank === 1 && styles.avatarCircleFirst]}>
            {user.photoURL ? (
              <Image
                source={{ uri: user.photoURL }}
                style={{ width: avatarSizes[rank], height: avatarSizes[rank], borderRadius: avatarSizes[rank] / 2 }}
              />
            ) : (
              <Icon name="user" size={avatarSizes[rank] * 0.4} color={Theme.colors.text.primary} strokeWidth={1.5} />
            )}
          </View>
          <View style={[styles.rankBadge, rank === 1 && styles.rankBadgeFirst]}>
            <Text style={styles.rankBadgeText}>{rank}</Text>
          </View>
        </View>
        <Text style={styles.podiumDisplayName} numberOfLines={1}>{user.displayName}</Text>
        {user.username && (
          <Text style={styles.podiumUsername} numberOfLines={1}>@{user.username}</Text>
        )}
        <Text style={[styles.podiumScore, rank === 1 && styles.podiumScoreFirst]}>{user.totalCompleted}</Text>
      </Pressable>
      <View style={[styles.podiumBar, { height: heights[rank] }, rank === 1 && styles.podiumBarFirst]}>
        <Text style={styles.podiumBarText}>#{rank}</Text>
      </View>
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
        onPress={() => router.push({ pathname: '/profile', params: { userId: user.id } })}>
        <View style={styles.rowLeft}>
          <View style={[styles.rankContainer, user.isCurrentUser && styles.currentUserRank]}>
            <Text style={[styles.rankText, user.isCurrentUser && styles.currentUserRankText]}>
              {rank}
            </Text>
          </View>
          <View style={styles.rowAvatar}>
            {user.photoURL ? (
              <Image
                source={{ uri: user.photoURL }}
                style={styles.rowAvatarImage}
              />
            ) : (
              <Icon name="user" size={20} color={Theme.colors.text.secondary} strokeWidth={1.5} />
            )}
          </View>
          <View style={styles.rowInfo}>
            <View style={styles.rowNameContainer}>
              <Text style={[styles.rowDisplayName, user.isCurrentUser && styles.currentUserUsername]}>
                {user.displayName}
              </Text>
              {user.isCurrentUser && <Text style={styles.youBadge}>(You)</Text>}
            </View>
            <Text style={styles.rowSubtext}>
              {user.username ? `@${user.username}` : `${user.totalCompleted} challenges`}
            </Text>
          </View>
        </View>
        <View style={styles.rowRight}>
          <Text style={[styles.rowScore, user.isCurrentUser && styles.currentUserScore]}>
            {user.totalCompleted}
          </Text>
          <Text style={styles.rowScoreLabel}>COMPLETED</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function LeaderboardScreen() {
  const [activeDivision, setActiveDivision] = useState<Division | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, userProfile } = useAuth();

  useEffect(() => {
    const unsubscribe = subscribeToLeaderboard((data) => {
      setLeaderboardData(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const users: LeaderboardUser[] = useMemo(() => {
    return leaderboardData.map((entry) => ({
      id: entry.id,
      displayName: entry.displayName,
      username: entry.username,
      avatar: entry.avatar,
      photoURL: entry.photoURL,
      totalCompleted: entry.completedChallenges,
      streak: entry.streak,
      division: entry.division,
      isCurrentUser: entry.id === user?.uid,
    }));
  }, [leaderboardData, user]);

  const filteredAndSortedUsers = useMemo(() => {
    let filtered = [...users];

    // Filter by division
    if (activeDivision !== 'all') {
      filtered = filtered.filter(u => u.division === activeDivision);
    }

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(u =>
        u.displayName.toLowerCase().includes(query) ||
        (u.username && u.username.toLowerCase().includes(query))
      );
    }

    // Sort by total completed (descending)
    filtered.sort((a, b) => b.totalCompleted - a.totalCompleted);

    return filtered;
  }, [users, activeDivision, searchQuery]);

  const top3 = filteredAndSortedUsers.slice(0, 3);
  const rest = filteredAndSortedUsers.slice(3);

  const currentUserRank = filteredAndSortedUsers.findIndex(u => u.isCurrentUser) + 1;

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Theme.colors.accent} />
          <Text style={styles.loadingText}>Loading leaderboard...</Text>
        </View>
      </View>
    );
  }

  if (users.length === 0) {
    return (
      <View style={styles.container}>
        <SafeAreaView style={styles.safeArea} edges={['top']}>
          <Animated.View entering={FadeInDown.duration(400)} style={styles.header}>
            <Pressable
              onPress={() => router.back()}
              style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}>
              <Icon name="arrow-left" size={20} color={Theme.colors.text.primary} strokeWidth={1.5} />
            </Pressable>
            <View style={styles.headerCenter}>
              <Text style={styles.headerTitle}>LEADERBOARD</Text>
              <View style={styles.headerUnderline} />
            </View>
            <View style={{ width: 48 }} />
          </Animated.View>
          <View style={styles.emptyContainer}>
            <Icon name="trophy" size={64} color={Theme.colors.text.muted} strokeWidth={1} />
            <Text style={styles.emptyTitle}>No Rankings Yet</Text>
            <Text style={styles.emptyText}>Complete challenges to appear on the leaderboard!</Text>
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
            style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}>
            <Icon name="arrow-left" size={20} color={Theme.colors.text.primary} strokeWidth={1.5} />
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>LEADERBOARD</Text>
            <View style={styles.headerUnderline} />
            <Text style={styles.headerSubtitle}>YOUR RANK: #{currentUserRank}</Text>
          </View>
          <Pressable
            onPress={() => router.push('/profile')}
            style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}>
            <Icon name="user" size={20} color={Theme.colors.accent} strokeWidth={1.5} />
          </Pressable>
        </Animated.View>

        {/* Search */}
        <Animated.View entering={FadeInDown.delay(100).duration(400)} style={styles.searchContainer}>
          <View style={styles.searchBox}>
            <Icon name="search" size={16} color={Theme.colors.text.muted} strokeWidth={1.5} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search users..."
              placeholderTextColor={Theme.colors.text.muted}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </Animated.View>

        {/* Division Toggle */}
        <Animated.View entering={FadeInDown.delay(150).duration(400)} style={styles.divisionContainer}>
          <View style={styles.divisionToggle}>
            <Pressable
              onPress={() => setActiveDivision('all')}
              style={({ pressed }) => [styles.divisionPressable, pressed && { opacity: 0.8 }]}>
              <View style={[styles.divisionButton, activeDivision === 'all' && styles.divisionButtonActive]}>
                <Text style={[styles.divisionText, activeDivision === 'all' && styles.divisionTextActive]}>All</Text>
              </View>
            </Pressable>
            <Pressable
              onPress={() => setActiveDivision('open')}
              style={({ pressed }) => [styles.divisionPressable, pressed && { opacity: 0.8 }]}>
              <View style={[styles.divisionButton, activeDivision === 'open' && styles.divisionButtonActive]}>
                <Icon
                  name="users"
                  size={14}
                  color={activeDivision === 'open' ? Theme.colors.text.inverse : Theme.colors.text.secondary}
                  strokeWidth={1.5}
                />
                <Text style={[styles.divisionText, activeDivision === 'open' && styles.divisionTextActive]}>Open</Text>
              </View>
            </Pressable>
            <Pressable
              onPress={() => setActiveDivision('womens')}
              style={({ pressed }) => [styles.divisionPressable, pressed && { opacity: 0.8 }]}>
              <View style={[styles.divisionButton, activeDivision === 'womens' && styles.divisionButtonActive]}>
                <Icon
                  name="sparkles"
                  size={14}
                  color={activeDivision === 'womens' ? Theme.colors.text.inverse : Theme.colors.text.secondary}
                  strokeWidth={1.5}
                />
                <Text style={[styles.divisionText, activeDivision === 'womens' && styles.divisionTextActive]}>Women's</Text>
              </View>
            </Pressable>
          </View>
        </Animated.View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} keyboardDismissMode="on-drag">
          {/* Podium */}
          {top3.length >= 3 && !searchQuery && (
            <View style={styles.podiumContainer}>
              <PodiumUser user={top3[1]} rank={2} delay={200} onPress={() => router.push({ pathname: '/profile', params: { userId: top3[1].id } })} />
              <PodiumUser user={top3[0]} rank={1} delay={0} onPress={() => router.push({ pathname: '/profile', params: { userId: top3[0].id } })} />
              <PodiumUser user={top3[2]} rank={3} delay={400} onPress={() => router.push({ pathname: '/profile', params: { userId: top3[2].id } })} />
            </View>
          )}

          {/* Rest of leaderboard */}
          <View style={styles.listContainer}>
            {(() => {
              let usersToShow: typeof filteredAndSortedUsers;
              let rankOffset: number;

              if (searchQuery) {
                usersToShow = filteredAndSortedUsers;
                rankOffset = 1;
              } else if (top3.length >= 3) {
                usersToShow = rest;
                rankOffset = 4;
              } else {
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
  loadingText: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.secondary,
    marginTop: 12,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.wide,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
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
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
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
    borderRadius: 24,
    backgroundColor: Theme.colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  backButtonPressed: {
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
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    paddingHorizontal: 16,
    gap: 12,
    ...Theme.borders.thin,
  },
  searchInput: {
    flex: 1,
    height: 48,
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.base,
  },
  divisionContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  divisionToggle: {
    flexDirection: 'row',
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 4,
    ...Theme.borders.thin,
  },
  divisionPressable: {
    flex: 1,
  },
  divisionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: Theme.radius.md,
    gap: 6,
  },
  divisionButtonActive: {
    backgroundColor: Theme.colors.accent,
  },
  divisionText: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.secondary,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.wide,
  },
  divisionTextActive: {
    color: Theme.colors.text.inverse,
  },
  scrollView: {
    flex: 1,
  },
  podiumContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 20,
    paddingTop: 40,
    marginBottom: 30,
    height: 280,
  },
  podiumItem: {
    alignItems: 'center',
    width: (width - 60) / 3,
  },
  podiumPressable: {
    alignItems: 'center',
  },
  podiumFirst: {
    marginBottom: 20,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 8,
  },
  avatarCircle: {
    width: '100%',
    height: '100%',
    borderRadius: 100,
    backgroundColor: Theme.colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    ...Theme.borders.thin,
  },
  avatarCircleFirst: {
    borderColor: Theme.colors.accent,
  },
  rankBadge: {
    position: 'absolute',
    bottom: -5,
    right: -5,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Theme.colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  rankBadgeFirst: {
    backgroundColor: Theme.colors.accent,
    borderColor: Theme.colors.accent,
  },
  rankBadgeText: {
    fontFamily: Theme.typography.fontFamily.medium,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.xs,
  },
  podiumDisplayName: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.wide,
  },
  podiumUsername: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.secondary,
    fontSize: Theme.typography.size.xs,
    marginBottom: 4,
  },
  podiumScore: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.secondary,
    fontSize: Theme.typography.size.lg,
    marginBottom: 8,
  },
  podiumScoreFirst: {
    color: Theme.colors.text.primary,
  },
  podiumBar: {
    width: '80%',
    borderTopLeftRadius: Theme.radius.md,
    borderTopRightRadius: Theme.radius.md,
    backgroundColor: Theme.colors.card,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 8,
    ...Theme.borders.thin,
    borderBottomWidth: 0,
  },
  podiumBarFirst: {
    backgroundColor: Theme.colors.cardElevated,
    borderColor: Theme.colors.borderLight,
  },
  podiumBarText: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.muted,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.wide,
  },
  listContainer: {
    paddingHorizontal: 20,
    gap: 12,
  },
  leaderboardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 16,
    ...Theme.borders.thin,
  },
  currentUserRow: {
    borderColor: Theme.colors.accent,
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
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  currentUserRank: {
    backgroundColor: Theme.colors.accent,
  },
  rankText: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.secondary,
    fontSize: Theme.typography.size.sm,
  },
  currentUserRankText: {
    color: Theme.colors.text.inverse,
  },
  rowAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    overflow: 'hidden',
  },
  rowAvatarImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  rowInfo: {
    flex: 1,
  },
  rowNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowDisplayName: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.base,
  },
  youBadge: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.accent,
    fontSize: Theme.typography.size.xs,
  },
  currentUserUsername: {
    color: Theme.colors.accent,
  },
  rowSubtext: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.muted,
    fontSize: Theme.typography.size.xs,
    letterSpacing: Theme.typography.tracking.wide,
  },
  rowRight: {
    alignItems: 'flex-end',
  },
  rowScore: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size['2xl'],
  },
  currentUserScore: {
    color: Theme.colors.accent,
  },
  rowScoreLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.muted,
    fontSize: Theme.typography.size.xs,
    letterSpacing: Theme.typography.tracking.wider,
  },
});
