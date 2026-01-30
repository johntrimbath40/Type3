import { useState, useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, Text, View, Modal, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Theme } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { Icon, getIconFromEmoji, IconName } from '@/components/Icon';
import { challenges, Challenge, getChallengeTarget, Difficulty } from '@/constants/challenges-2';
import { subscribeToCompletedChallengesWithData } from '@/services/firestore';
import ChallengeModal from '@/components/ChallengeModal';
import ShareModal, { ShareableChallenge } from '@/components/ShareModal';
import { Submission } from '@/types/firebase';
import { useStoreReview } from '@/hooks/useStoreReview';

const TOTAL_CHALLENGES = 100;

// Get challenges eligible for Challenge of the Week (Beginner + Intermediate only)
const weeklyEligibleChallenges = challenges.filter(
  (c) => c.difficulty === 'Beginner' || c.difficulty === 'Intermediate'
);

// Get the current week number of the year
function getWeekNumber(): number {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const diff = now.getTime() - start.getTime();
  const oneWeek = 604800000; // milliseconds in a week
  return Math.floor(diff / oneWeek);
}

// Get the challenge of the week (deterministic based on week number)
function getChallengeOfTheWeek(): Challenge {
  const weekNum = getWeekNumber();
  const index = weekNum % weeklyEligibleChallenges.length;
  return weeklyEligibleChallenges[index];
}

// Calculate days remaining in the week (until Sunday)
function getDaysRemaining(): number {
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0 = Sunday
  return dayOfWeek === 0 ? 7 : 7 - dayOfWeek;
}

const difficultyColors: Record<Difficulty, string> = {
  Beginner: Theme.colors.difficulty.beginner,
  Intermediate: Theme.colors.difficulty.intermediate,
  Advanced: Theme.colors.difficulty.advanced,
  Elite: Theme.colors.difficulty.elite,
};

const categoryIcons: Record<string, IconName> = {
  Strength: 'dumbbell',
  Endurance: 'footprints',
  Calisthenics: 'activity',
  Explosive: 'zap',
  Acrobatics: 'wind',
};

function ProgressRing({ progress, size, strokeWidth }: {
  progress: number;
  size: number;
  strokeWidth: number;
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
        stroke={Theme.colors.accent}
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export default function HomeScreen() {
  const { user, userProfile } = useAuth();
  const [completedChallengesMap, setCompletedChallengesMap] = useState<Map<string, Submission>>(new Map());
  const [challengeModalVisible, setChallengeModalVisible] = useState(false);
  const [shareModalVisible, setShareModalVisible] = useState(false);
  const [selectedShareChallenge, setSelectedShareChallenge] = useState<ShareableChallenge | null>(null);
  const [bountyModalVisible, setBountyModalVisible] = useState(false);
  const { checkMilestoneAndPrompt } = useStoreReview();
  const previousCompletedRef = useRef<number>(0);

  const completedChallenges = userProfile?.completedChallenges || 0;
  const progressPercent = (completedChallenges / TOTAL_CHALLENGES) * 100;

  // Check for review prompt when completed challenges increases
  useEffect(() => {
    // Only check if the count actually increased (not on initial load)
    if (completedChallenges > previousCompletedRef.current && previousCompletedRef.current > 0) {
      // Small delay to let any celebration UI show first
      const timer = setTimeout(() => {
        checkMilestoneAndPrompt(completedChallenges);
      }, 2000);
      return () => clearTimeout(timer);
    }
    previousCompletedRef.current = completedChallenges;
  }, [completedChallenges, checkMilestoneAndPrompt]);

  // Challenge of the Week
  const weeklyChallenge = useMemo(() => getChallengeOfTheWeek(), []);
  const daysRemaining = useMemo(() => getDaysRemaining(), []);
  const isWeeklyChallengeCompleted = completedChallengesMap.has(weeklyChallenge.id);
  const weeklySubmission = completedChallengesMap.get(weeklyChallenge.id);

  // Subscribe to completed challenges
  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeToCompletedChallengesWithData(user.uid, (completedMap) => {
      setCompletedChallengesMap(completedMap);
    });
    return unsubscribe;
  }, [user]);

  // Handle attempting the weekly challenge
  const handleAttemptWeekly = () => {
    setChallengeModalVisible(false);
    const division = userProfile?.division || 'open';
    const challengeTarget = getChallengeTarget(weeklyChallenge, division);
    router.push({
      pathname: '/record-challenge',
      params: {
        challengeId: weeklyChallenge.id,
        challengeName: weeklyChallenge.name,
        challengeIcon: weeklyChallenge.icon,
        challengeMetric: challengeTarget,
        proofType: weeklyChallenge.proofType,
      },
    });
  };

  // Handle sharing the weekly challenge
  const handleShareWeekly = () => {
    if (!weeklySubmission) return;
    setChallengeModalVisible(false);
    const shareableChallenge: ShareableChallenge = {
      name: weeklyChallenge.name,
      icon: weeklyChallenge.icon,
      category: weeklyChallenge.category,
      resultValue: weeklySubmission.resultValue,
      completedAt: weeklySubmission.createdAt?.toDate?.() || new Date(),
      userName: userProfile?.displayName || 'Type3 Athlete',
      userLevel: userProfile?.completedChallenges || 1,
      difficulty: weeklyChallenge.difficulty,
      mediaUrl: weeklySubmission.videoUrl,
      proofType: weeklySubmission.proofType,
    };
    setSelectedShareChallenge(shareableChallenge);
    setShareModalVisible(true);
  };

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.content}>
          {/* Title Section */}
          <View style={styles.titleContainer}>
            <Text style={styles.title}>TYPE3</Text>
            <View style={styles.titleUnderline} />
            <Text style={styles.tagline}>CLIMB THE LEADERBOARD</Text>
          </View>

          {/* Main CTA Button */}
          <Pressable
            style={({ pressed }) => [styles.mainButton, pressed && styles.buttonPressed]}
            onPress={() => router.push('/challenges')}>
            <Text style={styles.buttonText}>START CHALLENGE</Text>
            <Icon name="arrow-right" size={18} color={Theme.colors.text.inverse} strokeWidth={2} />
          </Pressable>

          {/* Challenge of the Week */}
          <Pressable
            style={({ pressed }) => [
              styles.weeklyCard,
              pressed && styles.weeklyCardPressed,
              isWeeklyChallengeCompleted && styles.weeklyCardCompleted,
            ]}
            onPress={() => setChallengeModalVisible(true)}>
            <View style={styles.weeklyHeader}>
              <View style={styles.weeklyBadge}>
                <Icon name="flame" size={12} color={Theme.colors.text.inverse} strokeWidth={2} />
                <Text style={styles.weeklyBadgeText}>CHALLENGE OF THE WEEK</Text>
              </View>
              <View style={styles.weeklyTimer}>
                <Icon name="clock" size={12} color={Theme.colors.text.muted} strokeWidth={1.5} />
                <Text style={styles.weeklyTimerText}>{daysRemaining}d left</Text>
              </View>
            </View>
            <View style={styles.weeklyContent}>
              <View style={[styles.weeklyIconContainer, { backgroundColor: difficultyColors[weeklyChallenge.difficulty] + '20' }]}>
                <Icon
                  name={getIconFromEmoji(weeklyChallenge.icon)}
                  size={24}
                  color={difficultyColors[weeklyChallenge.difficulty]}
                  strokeWidth={1.5}
                />
              </View>
              <View style={styles.weeklyInfo}>
                <Text style={styles.weeklyName}>{weeklyChallenge.name}</Text>
                <View style={styles.weeklyMeta}>
                  <Icon name={categoryIcons[weeklyChallenge.category]} size={12} color={Theme.colors.text.muted} strokeWidth={1.5} />
                  <Text style={styles.weeklyCategory}>{weeklyChallenge.category}</Text>
                  <View style={[styles.weeklyDifficultyDot, { backgroundColor: difficultyColors[weeklyChallenge.difficulty] }]} />
                  <Text style={[styles.weeklyDifficulty, { color: difficultyColors[weeklyChallenge.difficulty] }]}>
                    {weeklyChallenge.difficulty}
                  </Text>
                </View>
              </View>
              {isWeeklyChallengeCompleted ? (
                <View style={styles.weeklyCompletedBadge}>
                  <Icon name="check" size={16} color={Theme.colors.success} strokeWidth={2} />
                </View>
              ) : (
                <Icon name="chevron-right" size={20} color={Theme.colors.text.muted} strokeWidth={1.5} />
              )}
            </View>
          </Pressable>

          {/* Bounty Card */}
          <Pressable
            style={({ pressed }) => [
              styles.bountyCard,
              pressed && styles.bountyCardPressed,
            ]}
            onPress={() => setBountyModalVisible(true)}
          >
            <View style={styles.bountyHeader}>
              <Text style={styles.bountyLabel}>THE BOUNTY</Text>
              <View style={styles.bountyBadge}>
                <Text style={styles.bountyBadgeText}>UNCLAIMED</Text>
              </View>
            </View>
            <Text style={styles.bountyAmount}>$1,000</Text>
            <Text style={styles.bountySubtext}>COMPLETE ALL 100 CHALLENGES TO CLAIM</Text>
            <View style={styles.bountyStats}>
              <Text style={styles.bountyStatText}>0 WINNERS</Text>
              <Text style={styles.bountyDot}>•</Text>
              <Text style={styles.bountyStatText}>TAP FOR RULES</Text>
            </View>
          </Pressable>

          {/* Progress Card - Compact */}
          <View style={styles.statsCard}>
            <View style={styles.progressContent}>
              <View style={styles.progressRingContainer}>
                <ProgressRing progress={progressPercent} size={48} strokeWidth={2} />
                <View style={styles.progressRingInner}>
                  <Text style={styles.progressPercent}>{Math.round(progressPercent)}%</Text>
                </View>
              </View>
              <View style={styles.progressInfo}>
                <Text style={styles.progressCount}>
                  <Text style={styles.progressCountHighlight}>{completedChallenges}</Text>
                  /{TOTAL_CHALLENGES}
                </Text>
                <Text style={styles.progressLabel}>COMPLETED</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Bottom branding */}
        <View style={styles.bottomBranding}>
          <View style={styles.brandLine} />
          <Text style={styles.brandText}>EST. 2026</Text>
          <View style={styles.brandLine} />
        </View>
      </SafeAreaView>

      {/* Challenge Modal */}
      <ChallengeModal
        visible={challengeModalVisible}
        challenge={weeklyChallenge}
        isCompleted={isWeeklyChallengeCompleted}
        submission={weeklySubmission}
        target={getChallengeTarget(weeklyChallenge, userProfile?.division || 'open')}
        onClose={() => setChallengeModalVisible(false)}
        onAttempt={handleAttemptWeekly}
        onShare={handleShareWeekly}
      />

      {/* Share Modal */}
      <ShareModal
        visible={shareModalVisible}
        challenge={selectedShareChallenge}
        onClose={() => setShareModalVisible(false)}
      />

      {/* Bounty Modal */}
      <Modal
        visible={bountyModalVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setBountyModalVisible(false)}
      >
        <View style={styles.bountyModalContainer}>
          <SafeAreaView style={styles.bountyModalSafeArea}>
            {/* Modal Header */}
            <View style={styles.bountyModalHeader}>
              <Text style={styles.bountyModalTitle}>THE BOUNTY</Text>
              <Pressable
                style={styles.bountyModalClose}
                onPress={() => setBountyModalVisible(false)}
              >
                <Icon name="x" size={24} color={Theme.colors.text.primary} strokeWidth={1.5} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.bountyModalScroll}
              contentContainerStyle={styles.bountyModalContent}
              showsVerticalScrollIndicator={false}
            >
              {/* Current Bounty Display */}
              <View style={styles.bountyModalAmountCard}>
                <Text style={styles.bountyModalAmountLabel}>CURRENT BOUNTY</Text>
                <Text style={styles.bountyModalAmount}>$1,000</Text>
                <View style={styles.bountyModalWinners}>
                  <Text style={styles.bountyModalWinnersText}>0 WINNERS TO DATE</Text>
                </View>
              </View>

              {/* Rules Sections */}
              <View style={styles.bountyRulesSection}>
                <Text style={styles.bountyRulesSectionTitle}>1. ELIGIBILITY</Text>
                <Text style={styles.bountyRulesText}>
                  • Open to all Type3 users with a verified account{'\n'}
                  • Must be 18 years or older{'\n'}
                  • Males must compete in the Open division{'\n'}
                  • Females may compete in either the Open or Women's division{'\n'}
                  • Must complete all 100 challenges with approved submissions{'\n'}
                  • Each challenge must meet the required standard for your division
                </Text>
              </View>

              <View style={styles.bountyRulesSection}>
                <Text style={styles.bountyRulesSectionTitle}>2. VERIFICATION</Text>
                <Text style={styles.bountyRulesText}>
                  • Video proof is required for most challenges{'\n'}
                  • Screenshots are accepted for events that cannot realistically be recorded (e.g., 100-mile races, multi-hour events){'\n'}
                  • Videos must clearly show the full attempt from start to finish{'\n'}
                  • Your face or identifiable features must be visible{'\n'}
                  • Type3 reserves the right to request additional verification{'\n'}
                  • Submissions may be reviewed by our verification team
                </Text>
              </View>

              <View style={styles.bountyRulesSection}>
                <Text style={styles.bountyRulesSectionTitle}>3. CLAIMING THE BOUNTY</Text>
                <Text style={styles.bountyRulesText}>
                  • Upon completing all 100 challenges, contact Type3 to initiate claim{'\n'}
                  • Final verification review will be conducted{'\n'}
                  • Payment processed within 30 days of verification{'\n'}
                  • Winner receives the full bounty amount at time of completion{'\n'}
                  • Payment via PayPal, Venmo, or bank transfer (US residents)
                </Text>
              </View>

              <View style={styles.bountyRulesSection}>
                <Text style={styles.bountyRulesSectionTitle}>4. BOUNTY GROWTH</Text>
                <Text style={styles.bountyRulesText}>
                  • The bounty may grow over time through sponsorships and promotions{'\n'}
                  • Bounty amount at time of your 100th completion is the amount you receive{'\n'}
                  • Type3 may add bonus bounties for specific achievements
                </Text>
              </View>

              <View style={styles.bountyRulesSection}>
                <Text style={styles.bountyRulesSectionTitle}>5. APP DISCONTINUATION</Text>
                <Text style={styles.bountyRulesText}>
                  • If Type3 is discontinued before anyone claims the bounty, the full amount will be donated to a charity of Type3's choice{'\n'}
                  • Users will be notified 90 days before any planned discontinuation
                </Text>
              </View>

              <View style={styles.bountyRulesSection}>
                <Text style={styles.bountyRulesSectionTitle}>6. OWNERSHIP TRANSFER</Text>
                <Text style={styles.bountyRulesText}>
                  • If Type3 is acquired or ownership transfers, the bounty obligation transfers to the new owner{'\n'}
                  • All existing progress and claims will be honored
                </Text>
              </View>

              <View style={styles.bountyRulesSection}>
                <Text style={styles.bountyRulesSectionTitle}>7. GENERAL</Text>
                <Text style={styles.bountyRulesText}>
                  • Type3 reserves the right to disqualify users for cheating or fraud{'\n'}
                  • Decisions by Type3 verification team are final{'\n'}
                  • Rules may be updated with 30 days notice to users{'\n'}
                  • By participating, you agree to these terms
                </Text>
              </View>

              {/* Footer */}
              <View style={styles.bountyModalFooter}>
                <Text style={styles.bountyModalFooterText}>
                  Questions? Contact us at climb@type3app.com
                </Text>
              </View>
            </ScrollView>
          </SafeAreaView>
        </View>
      </Modal>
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
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  titleContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 56,
    letterSpacing: Theme.typography.tracking.logo,
    color: Theme.colors.text.primary,
  },
  titleUnderline: {
    width: 48,
    height: 1,
    backgroundColor: Theme.colors.accent,
    marginVertical: 16,
  },
  tagline: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.widest,
  },
  statsCard: {
    width: '100%',
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.md,
    marginTop: 16,
    ...Theme.borders.thin,
  },
  // Bounty card styles
  bountyCard: {
    width: '100%',
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.md,
    marginTop: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  bountyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  bountyLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.widest,
  },
  bountyBadge: {
    backgroundColor: '#1a1a1a',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  bountyBadgeText: {
    fontFamily: Theme.typography.fontFamily.medium,
    fontSize: 8,
    color: Theme.colors.warning,
    letterSpacing: Theme.typography.tracking.wider,
  },
  bountyAmount: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 48,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.wide,
  },
  bountySubtext: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.wide,
    marginTop: 4,
    textAlign: 'center',
  },
  bountyStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
  },
  bountyStatText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 9,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.wide,
  },
  bountyDot: {
    fontSize: 9,
    color: Theme.colors.text.muted,
  },
  progressContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
  },
  progressRingContainer: {
    position: 'relative',
    width: 48,
    height: 48,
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
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.primary,
  },
  progressInfo: {
    flex: 1,
  },
  progressCount: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.lg,
    color: Theme.colors.text.muted,
  },
  progressCountHighlight: {
    color: Theme.colors.text.primary,
  },
  progressLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.wider,
  },
  mainButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.accent,
    paddingVertical: 18,
    paddingHorizontal: 48,
    borderRadius: Theme.radius.md,
    gap: 12,
  },
  buttonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  buttonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.inverse,
    letterSpacing: Theme.typography.tracking.widest,
  },
  bottomBranding: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 20,
    gap: 16,
  },
  brandLine: {
    width: 32,
    height: 1,
    backgroundColor: Theme.colors.border,
  },
  brandText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.widest,
  },
  // Challenge of the Week styles
  weeklyCard: {
    width: '100%',
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.md,
    marginTop: 32,
    marginBottom: 24,
    ...Theme.borders.thin,
    overflow: 'hidden',
  },
  weeklyCardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  weeklyCardCompleted: {
    borderColor: Theme.colors.success + '40',
  },
  weeklyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  weeklyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.accent,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    gap: 4,
  },
  weeklyBadgeText: {
    fontFamily: Theme.typography.fontFamily.medium,
    fontSize: 9,
    color: Theme.colors.text.inverse,
    letterSpacing: Theme.typography.tracking.wider,
  },
  weeklyTimer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  weeklyTimerText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
  },
  weeklyContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  weeklyIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  weeklyInfo: {
    flex: 1,
  },
  weeklyName: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.primary,
    marginBottom: 4,
  },
  weeklyMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  weeklyCategory: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
  },
  weeklyDifficultyDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
  weeklyDifficulty: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
  },
  weeklyCompletedBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.colors.success + '20',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bountyCardPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.99 }],
  },
  // Bounty Modal styles
  bountyModalContainer: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  bountyModalSafeArea: {
    flex: 1,
  },
  bountyModalHeader: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  bountyModalTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.lg,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.widest,
  },
  bountyModalClose: {
    position: 'absolute',
    right: 16,
    padding: 4,
  },
  bountyModalScroll: {
    flex: 1,
  },
  bountyModalContent: {
    padding: 20,
    paddingBottom: 40,
  },
  bountyModalAmountCard: {
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Theme.colors.accent + '40',
  },
  bountyModalAmountLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.widest,
    marginBottom: 8,
  },
  bountyModalAmount: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 56,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.wide,
  },
  bountyModalWinners: {
    backgroundColor: Theme.colors.cardElevated,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    marginTop: 12,
  },
  bountyModalWinnersText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.wide,
  },
  bountyRulesSection: {
    marginBottom: 20,
  },
  bountyRulesSectionTitle: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.wider,
    marginBottom: 8,
  },
  bountyRulesText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    lineHeight: 22,
  },
  bountyModalFooter: {
    marginTop: 16,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    alignItems: 'center',
  },
  bountyModalFooterText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
  },
});
