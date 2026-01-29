import { useEffect, useState, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View, ScrollView, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
  FadeInDown,
} from 'react-native-reanimated';
import { Theme } from '@/constants/theme';
import { Icon, IconName, categoryIcons, getIconFromEmoji } from '@/components/Icon';
import { challenges, Challenge, Difficulty, Category, getChallengeTarget } from '@/constants/challenges-2';
import { useAuth } from '@/context/AuthContext';
import { subscribeToCompletedChallengesWithData } from '@/services/firestore';
import ShareModal, { ShareableChallenge } from '@/components/ShareModal';
import ChallengeModal from '@/components/ChallengeModal';
import { Submission } from '@/types/firebase';

type CategoryFilterType = 'All' | Category;
type DifficultyFilterType = 'All' | Difficulty;
type CompletionFilterType = 'All' | 'Completed' | 'Incomplete';

const categoryFilters: { key: CategoryFilterType; label: string; icon: IconName }[] = [
  { key: 'All', label: 'All', icon: 'target' },
  { key: 'Strength', label: 'Strength', icon: 'dumbbell' },
  { key: 'Endurance', label: 'Endurance', icon: 'footprints' },
  { key: 'Calisthenics', label: 'Calisthenics', icon: 'activity' },
  { key: 'Explosive', label: 'Explosive', icon: 'zap' },
  { key: 'Acrobatics', label: 'Acrobatics', icon: 'wind' },
];

const difficultyFilters: { key: DifficultyFilterType; label: string }[] = [
  { key: 'All', label: 'All' },
  { key: 'Beginner', label: 'Beginner' },
  { key: 'Intermediate', label: 'Intermediate' },
  { key: 'Advanced', label: 'Advanced' },
  { key: 'Elite', label: 'Elite' },
];

const completionFilters: { key: CompletionFilterType; label: string; icon: IconName }[] = [
  { key: 'All', label: 'All', icon: 'list' },
  { key: 'Completed', label: 'Done', icon: 'check-circle' },
  { key: 'Incomplete', label: 'To Do', icon: 'circle' },
];

const difficultyColors: Record<Difficulty, string> = {
  Beginner: Theme.colors.difficulty.beginner,
  Intermediate: Theme.colors.difficulty.intermediate,
  Advanced: Theme.colors.difficulty.advanced,
  Elite: Theme.colors.difficulty.elite,
};

function ChallengeCard({
  challenge,
  index,
  isCompleted,
  submission,
  target,
  onPress,
  onShare,
}: {
  challenge: Challenge;
  index: number;
  isCompleted: boolean;
  submission?: Submission;
  target: string;
  onPress: () => void;
  onShare?: () => void;
}) {
  const scale = useSharedValue(0.95);
  const opacity = useSharedValue(0);

  useEffect(() => {
    const delay = Math.min(index * 50, 300);
    scale.value = withDelay(delay, withSpring(1, { damping: 15 }));
    opacity.value = withDelay(delay, withTiming(1, { duration: 300 }));
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const proofType = challenge.proofType === 'video' ? 'video' : 'camera';
  const iconName = getIconFromEmoji(challenge.icon);
  const difficultyColor = difficultyColors[challenge.difficulty];

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          pressed && styles.cardPressed,
          isCompleted && styles.cardCompleted,
        ]}>
        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            <View style={[styles.iconContainer, isCompleted && styles.iconContainerCompleted]}>
              <Icon
                name={iconName}
                size={24}
                color={isCompleted ? Theme.colors.success : Theme.colors.text.primary}
                strokeWidth={1.5}
              />
              <View style={styles.proofBadge}>
                <Icon name={proofType} size={10} color={Theme.colors.text.muted} strokeWidth={1.5} />
              </View>
            </View>
            <View style={styles.cardInfo}>
              <Text style={[styles.cardTitle, isCompleted && styles.cardTitleCompleted]}>
                {challenge.name}
              </Text>
              <Text style={styles.cardCategory}>{challenge.category}</Text>
            </View>
            {isCompleted ? (
              <View style={styles.completedBadge}>
                <Icon name="check" size={14} color={Theme.colors.success} strokeWidth={2} />
              </View>
            ) : (
              <View style={styles.metricContainer}>
                <Text style={styles.metricValue}>{target}</Text>
              </View>
            )}
          </View>

          <View style={styles.cardFooter}>
            <View style={[styles.difficultyBadge, { borderColor: difficultyColor }]}>
              <Text style={[styles.difficultyText, { color: difficultyColor }]}>
                {challenge.difficulty}
              </Text>
            </View>
            {isCompleted ? (
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  onShare?.();
                }}
                style={({ pressed }) => [styles.shareHintButton, pressed && { opacity: 0.7 }]}>
                <Icon name="share" size={14} color={Theme.colors.text.primary} strokeWidth={1.5} />
                <Text style={styles.shareHintText}>Share</Text>
              </Pressable>
            ) : (
              <View style={styles.startHint}>
                <Text style={styles.startHintText}>Tap to attempt</Text>
                <Icon name="chevron-right" size={14} color={Theme.colors.text.muted} strokeWidth={1.5} />
              </View>
            )}
          </View>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function ChallengesScreen() {
  const { user, userProfile } = useAuth();
  const [activeCategoryFilter, setActiveCategoryFilter] = useState<CategoryFilterType>('All');
  const [activeDifficultyFilter, setActiveDifficultyFilter] = useState<DifficultyFilterType>('All');
  const [activeCompletionFilter, setActiveCompletionFilter] = useState<CompletionFilterType>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [completedChallengesMap, setCompletedChallengesMap] = useState<Map<string, Submission>>(new Map());
  const [shareModalVisible, setShareModalVisible] = useState(false);
  const [selectedShareChallenge, setSelectedShareChallenge] = useState<ShareableChallenge | null>(null);
  const [challengeModalVisible, setChallengeModalVisible] = useState(false);
  const [selectedChallenge, setSelectedChallenge] = useState<Challenge | null>(null);

  // Derived set for quick lookup
  const completedChallengeIds = useMemo(() => {
    return new Set(completedChallengesMap.keys());
  }, [completedChallengesMap]);

  // Subscribe to user's completed challenges with full data
  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeToCompletedChallengesWithData(user.uid, (completedMap) => {
      setCompletedChallengesMap(completedMap);
    });

    return unsubscribe;
  }, [user]);

  // Handle opening the challenge detail modal
  const handleChallengePress = (challenge: Challenge) => {
    setSelectedChallenge(challenge);
    setChallengeModalVisible(true);
  };

  // Handle closing the challenge modal
  const handleChallengeModalClose = () => {
    setChallengeModalVisible(false);
  };

  // Handle attempt action from modal
  const handleAttempt = () => {
    if (!selectedChallenge) return;
    setChallengeModalVisible(false);
    const division = userProfile?.division || 'open';
    const challengeTarget = getChallengeTarget(selectedChallenge, division);
    router.push({
      pathname: '/record-challenge',
      params: {
        challengeId: selectedChallenge.id,
        challengeName: selectedChallenge.name,
        challengeIcon: selectedChallenge.icon,
        challengeMetric: challengeTarget,
        proofType: selectedChallenge.proofType,
      },
    });
  };

  // Handle share from modal
  const handleShareFromModal = () => {
    if (!selectedChallenge) return;
    const submission = completedChallengesMap.get(selectedChallenge.id);
    if (!submission) return;

    setChallengeModalVisible(false);
    handleShare(selectedChallenge, submission);
  };

  // Handle opening share modal for a challenge
  const handleShare = (challenge: Challenge, submission: Submission) => {
    const shareableChallenge: ShareableChallenge = {
      name: challenge.name,
      icon: challenge.icon,
      category: challenge.category,
      resultValue: submission.resultValue,
      completedAt: submission.createdAt?.toDate?.() || new Date(),
      userName: userProfile?.displayName || 'Type3 Athlete',
      userLevel: userProfile?.completedChallenges || 1,
      difficulty: challenge.difficulty,
      mediaUrl: submission.videoUrl,
      proofType: submission.proofType,
    };
    setSelectedShareChallenge(shareableChallenge);
    setShareModalVisible(true);
  };

  const filteredChallenges = useMemo(() => {
    let filtered = challenges;

    if (activeCategoryFilter !== 'All') {
      filtered = filtered.filter((c) => c.category === activeCategoryFilter);
    }

    if (activeDifficultyFilter !== 'All') {
      filtered = filtered.filter((c) => c.difficulty === activeDifficultyFilter);
    }

    if (activeCompletionFilter !== 'All') {
      if (activeCompletionFilter === 'Completed') {
        filtered = filtered.filter((c) => completedChallengeIds.has(c.id));
      } else {
        filtered = filtered.filter((c) => !completedChallengeIds.has(c.id));
      }
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      const division = userProfile?.division || 'open';
      filtered = filtered.filter((c) =>
        c.name.toLowerCase().includes(query) ||
        c.description.toLowerCase().includes(query) ||
        getChallengeTarget(c, division).toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [activeCategoryFilter, activeDifficultyFilter, activeCompletionFilter, searchQuery, completedChallengeIds]);

  // Calculate stats
  const completedCount = completedChallengeIds.size;
  const filteredCompletedCount = filteredChallenges.filter((c) => completedChallengeIds.has(c.id)).length;

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <Animated.View entering={FadeInDown.duration(300)} style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}>
            <Icon name="arrow-left" size={20} color={Theme.colors.text.primary} strokeWidth={1.5} />
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>100 CHALLENGES</Text>
            <View style={styles.headerUnderline} />
          </View>
          <View style={styles.headerRight} />
        </Animated.View>

        {/* Search Bar */}
        <Animated.View entering={FadeInDown.delay(50).duration(300)} style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Icon name="search" size={16} color={Theme.colors.text.muted} strokeWidth={1.5} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search challenges..."
              placeholderTextColor={Theme.colors.text.muted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
            />
            {searchQuery.length > 0 && (
              <Pressable
                onPress={() => setSearchQuery('')}
                style={({ pressed }) => [styles.clearButton, pressed && { opacity: 0.5 }]}>
                <Icon name="x" size={14} color={Theme.colors.text.muted} strokeWidth={1.5} />
              </Pressable>
            )}
          </View>
        </Animated.View>

        {/* Category Filters */}
        <Animated.View entering={FadeInDown.delay(100).duration(300)} style={styles.filtersContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersContent}>
            {categoryFilters.map((filter) => (
              <Pressable
                key={filter.key}
                onPress={() => setActiveCategoryFilter(filter.key)}
                style={({ pressed }) => [pressed && { opacity: 0.7 }]}>
                <View style={[
                  styles.filterPill,
                  activeCategoryFilter === filter.key && styles.filterPillActive,
                ]}>
                  <Icon
                    name={filter.icon}
                    size={14}
                    color={activeCategoryFilter === filter.key ? Theme.colors.text.inverse : Theme.colors.text.muted}
                    strokeWidth={1.5}
                  />
                  <Text style={[
                    styles.filterText,
                    activeCategoryFilter === filter.key && styles.filterTextActive,
                  ]}>
                    {filter.label}
                  </Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </Animated.View>

        {/* Difficulty Filters */}
        <Animated.View entering={FadeInDown.delay(150).duration(300)} style={styles.filtersContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersContent}>
            {difficultyFilters.map((filter) => {
              const isActive = activeDifficultyFilter === filter.key;
              const color = filter.key !== 'All' ? difficultyColors[filter.key as Difficulty] : null;

              return (
                <Pressable
                  key={filter.key}
                  onPress={() => setActiveDifficultyFilter(filter.key)}
                  style={({ pressed }) => [pressed && { opacity: 0.7 }]}>
                  <View style={[
                    styles.filterPill,
                    isActive && (color ? { borderColor: color, borderWidth: 1, backgroundColor: 'transparent' } : styles.filterPillActive),
                  ]}>
                    <Text style={[
                      styles.filterText,
                      isActive && (color ? { color } : styles.filterTextActive),
                    ]}>
                      {filter.label}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </Animated.View>

        {/* Completion Filter */}
        <Animated.View entering={FadeInDown.delay(200).duration(300)} style={styles.filtersContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersContent}>
            {completionFilters.map((filter) => {
              const isActive = activeCompletionFilter === filter.key;
              return (
                <Pressable
                  key={filter.key}
                  onPress={() => setActiveCompletionFilter(filter.key)}
                  style={({ pressed }) => [pressed && { opacity: 0.7 }]}>
                  <View style={[
                    styles.filterPill,
                    isActive && styles.filterPillActive,
                  ]}>
                    <Icon
                      name={filter.icon}
                      size={14}
                      color={isActive ? Theme.colors.text.inverse : Theme.colors.text.muted}
                      strokeWidth={1.5}
                    />
                    <Text style={[
                      styles.filterText,
                      isActive && styles.filterTextActive,
                    ]}>
                      {filter.label}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </Animated.View>

        {/* Stats Bar */}
        <Animated.View entering={FadeInDown.delay(250).duration(300)} style={styles.statsBar}>
          <Text style={styles.statsText}>
            {filteredChallenges.length} challenges
            {activeCompletionFilter === 'All' && ` · ${filteredCompletedCount} done`}
          </Text>
          <Text style={styles.statsProgress}>
            {completedCount}/100 total
          </Text>
        </Animated.View>

        {/* Challenges List */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag">
          {filteredChallenges.length === 0 ? (
            <View style={styles.noResults}>
              <Icon name="search" size={48} color={Theme.colors.text.muted} strokeWidth={1} />
              <Text style={styles.noResultsTitle}>No challenges found</Text>
              <Text style={styles.noResultsText}>
                {searchQuery ? `No results for "${searchQuery}"` : 'Try a different filter'}
              </Text>
              {searchQuery && (
                <Pressable
                  onPress={() => setSearchQuery('')}
                  style={({ pressed }) => [styles.clearSearchButton, pressed && { opacity: 0.7 }]}>
                  <Text style={styles.clearSearchButtonText}>Clear Search</Text>
                </Pressable>
              )}
            </View>
          ) : (
            filteredChallenges.map((challenge, index) => {
              const isCompleted = completedChallengeIds.has(challenge.id);
              const submission = completedChallengesMap.get(challenge.id);
              const division = userProfile?.division || 'open';
              const target = getChallengeTarget(challenge, division);
              return (
                <ChallengeCard
                  key={challenge.id}
                  challenge={challenge}
                  index={index}
                  isCompleted={isCompleted}
                  submission={submission}
                  target={target}
                  onPress={() => handleChallengePress(challenge)}
                  onShare={isCompleted && submission ? () => handleShare(challenge, submission) : undefined}
                />
              );
            })
          )}

          <View style={{ height: 40 }} />
        </ScrollView>

        {/* Challenge Detail Modal */}
        <ChallengeModal
          visible={challengeModalVisible}
          challenge={selectedChallenge}
          isCompleted={selectedChallenge ? completedChallengeIds.has(selectedChallenge.id) : false}
          submission={selectedChallenge ? completedChallengesMap.get(selectedChallenge.id) : undefined}
          target={selectedChallenge ? getChallengeTarget(selectedChallenge, userProfile?.division || 'open') : undefined}
          onClose={handleChallengeModalClose}
          onAttempt={handleAttempt}
          onShare={handleShareFromModal}
        />

        {/* Share Modal */}
        <ShareModal
          visible={shareModalVisible}
          onClose={() => setShareModalVisible(false)}
          challenge={selectedShareChallenge}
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
    width: 44,
    height: 44,
    borderRadius: 22,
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
    fontSize: Theme.typography.size.lg,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.widest,
  },
  headerUnderline: {
    width: 32,
    height: 1,
    backgroundColor: Theme.colors.accent,
    marginTop: 8,
  },
  headerRight: {
    width: 44,
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    ...Theme.borders.thin,
  },
  searchInput: {
    flex: 1,
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.primary,
    padding: 0,
  },
  clearButton: {
    padding: 4,
  },
  filtersContainer: {
    marginBottom: 8,
  },
  filtersContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: Theme.radius.full,
    gap: 6,
    backgroundColor: Theme.colors.card,
    ...Theme.borders.thin,
  },
  filterPillActive: {
    backgroundColor: Theme.colors.accent,
    borderColor: Theme.colors.accent,
  },
  filterText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
  },
  filterTextActive: {
    color: Theme.colors.text.inverse,
  },
  statsBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  statsText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
  },
  statsProgress: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.success,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    gap: 12,
  },
  noResults: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 20,
    gap: 12,
  },
  noResultsTitle: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.lg,
    color: Theme.colors.text.primary,
    marginTop: 8,
  },
  noResultsText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
    textAlign: 'center',
  },
  clearSearchButton: {
    backgroundColor: Theme.colors.accent,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: Theme.radius.md,
    marginTop: 8,
  },
  clearSearchButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.inverse,
  },
  card: {
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    ...Theme.borders.thin,
  },
  cardPressed: {
    opacity: 0.8,
  },
  cardCompleted: {
    opacity: 0.7,
    borderColor: Theme.colors.success,
  },
  cardContent: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    ...Theme.borders.thin,
  },
  iconContainerCompleted: {
    borderColor: Theme.colors.success,
  },
  proofBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Theme.colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  cardInfo: {
    flex: 1,
  },
  cardTitle: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.md,
    color: Theme.colors.text.primary,
    marginBottom: 2,
  },
  cardTitleCompleted: {
    color: Theme.colors.text.secondary,
  },
  cardCategory: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
  },
  metricContainer: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.cardElevated,
    ...Theme.borders.thin,
  },
  metricValue: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.primary,
  },
  completedBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.success,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  difficultyBadge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: Theme.radius.full,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  difficultyText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    textTransform: 'uppercase',
    letterSpacing: Theme.typography.tracking.wide,
  },
  startHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  startHintText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
  },
  completedHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  completedHintText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.success,
    letterSpacing: Theme.typography.tracking.wide,
  },
  shareHintButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Theme.colors.cardElevated,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: Theme.radius.full,
    ...Theme.borders.thin,
  },
  shareHintText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.wide,
  },
});
