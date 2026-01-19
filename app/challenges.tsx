import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View, ScrollView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
  FadeInDown,
} from 'react-native-reanimated';
import { CorduroyBackground, CorduroyCard } from '@/components/CorduroyBackground';
import { CorduroyTheme } from '@/constants/corduroy-theme';

type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced' | 'Elite';

interface Challenge {
  id: string;
  name: string;
  icon: string;
  category: string;
  difficulty: Difficulty;
  description: string;
  metric: string;
}

const challenges: Challenge[] = [
  {
    id: '1',
    name: '15 Pull-ups',
    icon: '💪',
    category: 'Upper Body',
    difficulty: 'Intermediate',
    description: 'Complete 15 strict pull-ups without dropping from the bar. No kipping allowed.',
    metric: '15 reps',
  },
  {
    id: '2',
    name: '75 Push-ups',
    icon: '🔥',
    category: 'Endurance',
    difficulty: 'Advanced',
    description: 'Complete 75 push-ups in a single set. Chest must touch the ground on each rep.',
    metric: '75 reps',
  },
  {
    id: '3',
    name: '315lb Bench Press',
    icon: '🏋️',
    category: 'Strength',
    difficulty: 'Elite',
    description: 'Bench press 315 pounds (3 plates per side) for one clean rep with a pause at the bottom.',
    metric: '315 lbs',
  },
  {
    id: '4',
    name: '405lb Squat',
    icon: '🦵',
    category: 'Strength',
    difficulty: 'Elite',
    description: 'Squat 405 pounds (4 plates per side) to parallel depth for one rep.',
    metric: '405 lbs',
  },
  {
    id: '5',
    name: 'Sub-20 Minute 5K',
    icon: '🏃',
    category: 'Cardio',
    difficulty: 'Advanced',
    description: 'Run 5 kilometers in under 20 minutes. Thats a pace of 6:26 per mile.',
    metric: '<20 min',
  },
];

const difficultyColors: Record<Difficulty, { bg: string; text: string; border: string }> = {
  Beginner: {
    bg: 'rgba(74, 159, 110, 0.2)',
    text: '#4a9f6e',
    border: 'rgba(74, 159, 110, 0.4)',
  },
  Intermediate: {
    bg: 'rgba(212, 175, 55, 0.2)',
    text: CorduroyTheme.colors.gold.primary,
    border: 'rgba(212, 175, 55, 0.4)',
  },
  Advanced: {
    bg: 'rgba(232, 135, 68, 0.2)',
    text: '#e88744',
    border: 'rgba(232, 135, 68, 0.4)',
  },
  Elite: {
    bg: 'rgba(196, 92, 92, 0.2)',
    text: '#c45c5c',
    border: 'rgba(196, 92, 92, 0.4)',
  },
};

const difficultyIcons: Record<Difficulty, string> = {
  Beginner: '⭐',
  Intermediate: '⭐⭐',
  Advanced: '⭐⭐⭐',
  Elite: '👑',
};

function ChallengeCard({
  challenge,
  index,
}: {
  challenge: Challenge;
  index: number;
}) {
  const scale = useSharedValue(0.8);
  const opacity = useSharedValue(0);

  useEffect(() => {
    const delay = index * 100;
    scale.value = withDelay(delay, withSpring(1, { damping: 12 }));
    opacity.value = withDelay(delay, withTiming(1, { duration: 400 }));
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handlePress = () => {
    Alert.alert(
      `${challenge.icon} ${challenge.name}`,
      `${challenge.description}\n\n📊 Target: ${challenge.metric}\n🏷️ Category: ${challenge.category}\n⚡ Difficulty: ${challenge.difficulty}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: '📹 Attempt Challenge',
          style: 'default',
          onPress: () => {
            router.push({
              pathname: '/record-challenge',
              params: {
                challengeId: challenge.id,
                challengeName: challenge.name,
                challengeIcon: challenge.icon,
                challengeMetric: challenge.metric,
              },
            });
          },
        },
      ]
    );
  };

  const colors = difficultyColors[challenge.difficulty];
  const isElite = challenge.difficulty === 'Elite';

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={handlePress}
        style={({ pressed }) => [pressed && styles.cardPressed]}>
        <CorduroyCard style={styles.card} featured={isElite}>
          <View style={styles.cardContent}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconContainer, isElite && styles.iconContainerElite]}>
                <Text style={styles.cardIcon}>{challenge.icon}</Text>
              </View>
              <View style={styles.cardInfo}>
                <Text style={styles.cardTitle}>{challenge.name}</Text>
                <Text style={styles.cardCategory}>{challenge.category}</Text>
              </View>
              <View style={[styles.metricContainer, { backgroundColor: colors.bg, borderColor: colors.border }]}>
                <Text style={[styles.metricValue, { color: colors.text }]}>{challenge.metric}</Text>
              </View>
            </View>

            <View style={styles.cardFooter}>
              <View style={[styles.difficultyBadge, { backgroundColor: colors.bg, borderColor: colors.border }]}>
                <Text style={styles.difficultyIcon}>{difficultyIcons[challenge.difficulty]}</Text>
                <Text style={[styles.difficultyText, { color: colors.text }]}>{challenge.difficulty}</Text>
              </View>

              <View style={styles.startHint}>
                <Text style={styles.startHintText}>Tap to attempt</Text>
                <Text style={styles.startHintArrow}>→</Text>
              </View>
            </View>
          </View>
        </CorduroyCard>
      </Pressable>
    </Animated.View>
  );
}

export default function ChallengesScreen() {
  return (
    <CorduroyBackground>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <Animated.View
          entering={FadeInDown.duration(400)}
          style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}>
            <View style={styles.backButtonInner}>
              <Text style={styles.backText}>←</Text>
            </View>
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>100 CHALLENGES</Text>
            <View style={styles.headerUnderline} />
            <Text style={styles.headerSubtitle}>SELECT YOUR CONQUEST</Text>
          </View>
          <View style={styles.headerRight} />
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(200).duration(400)}
          style={styles.statsBar}>
          <View style={styles.statPill}>
            <Text style={styles.statPillIcon}>🔥</Text>
            <Text style={styles.statPillText}>5 Active</Text>
          </View>
          <View style={[styles.statPill, styles.statPillGold]}>
            <Text style={styles.statPillIcon}>✓</Text>
            <Text style={[styles.statPillText, styles.statPillTextGold]}>0 Complete</Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statPillIcon}>⚡</Text>
            <Text style={styles.statPillText}>95 Left</Text>
          </View>
        </Animated.View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}>
          {challenges.map((challenge, index) => (
            <ChallengeCard
              key={challenge.id}
              challenge={challenge}
              index={index}
            />
          ))}

          <View style={{ height: 40 }} />
        </ScrollView>
      </SafeAreaView>
    </CorduroyBackground>
  );
}

const styles = StyleSheet.create({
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
    color: CorduroyTheme.colors.text.secondary,
    fontWeight: '600',
    letterSpacing: 3,
  },
  headerRight: {
    width: 48,
  },
  statsBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CorduroyTheme.colors.card.primary,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
    gap: 6,
    ...CorduroyTheme.borders.subtle,
  },
  statPillGold: {
    ...CorduroyTheme.borders.gold,
  },
  statPillIcon: {
    fontSize: 12,
  },
  statPillText: {
    fontSize: 12,
    color: CorduroyTheme.colors.text.secondary,
    fontWeight: '600',
  },
  statPillTextGold: {
    color: CorduroyTheme.colors.gold.primary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    gap: 16,
  },
  card: {
    marginBottom: 0,
  },
  cardPressed: {
    transform: [{ scale: 0.98 }],
    opacity: 0.9,
  },
  cardContent: {
    padding: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  iconContainer: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: CorduroyTheme.colors.navy.light,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    ...CorduroyTheme.borders.subtle,
  },
  iconContainerElite: {
    backgroundColor: CorduroyTheme.colors.gold.subtle,
    ...CorduroyTheme.borders.gold,
  },
  cardIcon: {
    fontSize: 28,
  },
  cardInfo: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: CorduroyTheme.colors.text.cream,
    marginBottom: 4,
  },
  cardCategory: {
    fontSize: 13,
    color: CorduroyTheme.colors.text.secondary,
    fontWeight: '500',
    letterSpacing: 1,
  },
  metricContainer: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '800',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  difficultyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    gap: 6,
    borderWidth: 1,
  },
  difficultyIcon: {
    fontSize: 10,
  },
  difficultyText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  startHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  startHintText: {
    fontSize: 12,
    color: CorduroyTheme.colors.text.muted,
    fontWeight: '500',
  },
  startHintArrow: {
    fontSize: 14,
    color: CorduroyTheme.colors.gold.primary,
    fontWeight: '600',
  },
});
