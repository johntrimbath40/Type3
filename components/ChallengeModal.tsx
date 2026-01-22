import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Theme } from '@/constants/theme';
import { Icon, getIconFromEmoji, IconName } from '@/components/Icon';
import { Challenge, Difficulty } from '@/constants/challenges-2';
import { Submission } from '@/types/firebase';

interface ChallengeModalProps {
  visible: boolean;
  challenge: Challenge | null;
  isCompleted: boolean;
  submission?: Submission;
  target?: string; // Division-specific target
  onClose: () => void;
  onAttempt: () => void;
  onShare?: () => void;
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

export default function ChallengeModal({
  visible,
  challenge,
  isCompleted,
  submission,
  target,
  onClose,
  onAttempt,
  onShare,
}: ChallengeModalProps) {
  if (!challenge) return null;

  // Use the provided target or fall back to the open division target
  const displayTarget = target || challenge.targetOpen;

  const iconName = getIconFromEmoji(challenge.icon);
  const difficultyColor = difficultyColors[challenge.difficulty];
  const categoryIcon = categoryIcons[challenge.category] || 'target';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.container} onPress={(e) => e.stopPropagation()}>
          {/* Header with Icon */}
          <View style={styles.header}>
            <View style={[styles.iconContainer, isCompleted && styles.iconContainerCompleted]}>
              <Icon
                name={iconName}
                size={32}
                color={isCompleted ? Theme.colors.success : Theme.colors.text.primary}
                strokeWidth={1.5}
              />
              {isCompleted && (
                <View style={styles.checkBadge}>
                  <Icon name="check" size={10} color="#000000" strokeWidth={3} />
                </View>
              )}
            </View>
          </View>

          {/* Challenge Name */}
          <Text style={styles.title}>{challenge.name}</Text>

          {/* Description */}
          <Text style={styles.description}>{challenge.description}</Text>

          {/* Details Grid */}
          <View style={styles.detailsContainer}>
            {isCompleted && submission?.resultValue ? (
              <View style={styles.resultRow}>
                <Text style={styles.resultLabel}>Your Result</Text>
                <Text style={styles.resultValue}>{submission.resultValue}</Text>
              </View>
            ) : (
              <>
                {/* Target */}
                <View style={styles.detailRow}>
                  <View style={styles.detailIcon}>
                    <Icon name="target" size={16} color={Theme.colors.text.secondary} strokeWidth={1.5} />
                  </View>
                  <Text style={styles.detailLabel}>Target</Text>
                  <Text style={styles.detailValue}>{displayTarget}</Text>
                </View>

                {/* Category */}
                <View style={styles.detailRow}>
                  <View style={styles.detailIcon}>
                    <Icon name={categoryIcon} size={16} color={Theme.colors.text.secondary} strokeWidth={1.5} />
                  </View>
                  <Text style={styles.detailLabel}>Category</Text>
                  <Text style={styles.detailValue}>{challenge.category}</Text>
                </View>

                {/* Difficulty */}
                <View style={styles.detailRow}>
                  <View style={styles.detailIcon}>
                    <Icon name="flame" size={16} color={difficultyColor} strokeWidth={1.5} />
                  </View>
                  <Text style={styles.detailLabel}>Difficulty</Text>
                  <Text style={[styles.detailValue, { color: difficultyColor }]}>
                    {challenge.difficulty}
                  </Text>
                </View>
              </>
            )}
          </View>

          {/* Buttons */}
          <View style={styles.buttonContainer}>
            <Pressable
              style={({ pressed }) => [styles.cancelButton, pressed && styles.buttonPressed]}
              onPress={onClose}
            >
              <Text style={styles.cancelButtonText}>
                {isCompleted ? 'Close' : 'Cancel'}
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [styles.actionButton, pressed && styles.actionButtonPressed]}
              onPress={isCompleted ? onShare : onAttempt}
            >
              <Icon
                name={isCompleted ? 'share' : 'play'}
                size={18}
                color={Theme.colors.text.inverse}
                strokeWidth={2}
              />
              <Text style={styles.actionButtonText}>
                {isCompleted ? 'Share' : 'Attempt'}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Theme.spacing.lg,
  },
  container: {
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.xl,
    padding: Theme.spacing.xl,
    width: '100%',
    maxWidth: 340,
    ...Theme.borders.thin,
  },
  header: {
    alignItems: 'center',
    marginBottom: Theme.spacing.lg,
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: Theme.radius.lg,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  iconContainerCompleted: {
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderColor: Theme.colors.success,
  },
  checkBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Theme.colors.success,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontFamily: Theme.typography.fontFamily.semibold,
    fontSize: Theme.typography.size.lg,
    color: Theme.colors.text.primary,
    textAlign: 'center',
    marginBottom: Theme.spacing.sm,
  },
  description: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: Theme.spacing.lg,
  },
  detailsContainer: {
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.lg,
    padding: Theme.spacing.base,
    marginBottom: Theme.spacing.lg,
    ...Theme.borders.thin,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Theme.spacing.sm,
  },
  detailIcon: {
    width: 28,
    alignItems: 'center',
  },
  detailLabel: {
    flex: 1,
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
  },
  detailValue: {
    fontFamily: Theme.typography.fontFamily.medium,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.primary,
  },
  resultRow: {
    alignItems: 'center',
    paddingVertical: Theme.spacing.sm,
  },
  resultLabel: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
    marginBottom: Theme.spacing.xs,
  },
  resultValue: {
    fontFamily: Theme.typography.fontFamily.semibold,
    fontSize: Theme.typography.size.xl,
    color: Theme.colors.success,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: Theme.spacing.md,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: Theme.spacing.md,
    borderRadius: Theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  cancelButtonText: {
    fontFamily: Theme.typography.fontFamily.medium,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.muted,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  actionButton: {
    flex: 1.5,
    flexDirection: 'row',
    paddingVertical: Theme.spacing.md,
    borderRadius: Theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.accent,
    gap: Theme.spacing.sm,
  },
  actionButtonPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  actionButtonText: {
    fontFamily: Theme.typography.fontFamily.semibold,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.inverse,
  },
});
