import { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  TextInput,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  FadeIn,
  FadeInUp,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Theme } from '@/constants/theme';
import {
  calculateStrengthPercentile,
  calculateRunningPercentile,
  isStrengthChallenge,
  isRunningChallenge,
  extractNumericValue,
  PercentileResult,
} from '@/utils/percentile-calculator';
import { LiftType } from '@/constants/strength-standards';
import { Icon } from '@/components/Icon';

const { width } = Dimensions.get('window');

interface PercentileModalProps {
  visible: boolean;
  onClose: () => void;
  challengeName: string;
  challengeMetric: string;
  performedValue: string;
}

type ModalStage = 'input' | 'result';

function PercentileRing({ percentile, size = 180 }: { percentile: number; size?: number }) {
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (percentile / 100) * circumference;

  const animatedProgress = useSharedValue(0);

  useEffect(() => {
    animatedProgress.value = withTiming(percentile / 100, { duration: 1500 });
  }, [percentile]);

  return (
    <View style={{ width: size, height: size, position: 'relative' }}>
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
          stroke={Theme.colors.text.primary}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
      </Svg>
      <View style={styles.ringCenter}>
        <Text style={styles.percentileNumber}>{Math.round(percentile)}</Text>
        <Text style={styles.percentileLabel}>PERCENTILE</Text>
      </View>
    </View>
  );
}

export function PercentileModal({
  visible,
  onClose,
  challengeName,
  challengeMetric,
  performedValue,
}: PercentileModalProps) {
  const [stage, setStage] = useState<ModalStage>('input');
  const [bodyweight, setBodyweight] = useState('');
  const [result, setResult] = useState<PercentileResult | null>(null);

  const liftType = isStrengthChallenge(challengeName);
  const raceType = isRunningChallenge(challengeName);
  const needsBodyweight = liftType !== null && liftType !== 'pushups';

  const scale = useSharedValue(0.8);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setStage(needsBodyweight ? 'input' : 'result');
      setBodyweight('');

      if (raceType) {
        const runResult = calculateRunningPercentile(raceType, performedValue);
        setResult(runResult);
        setStage('result');
      }

      scale.value = withSpring(1, { damping: 15 });
      opacity.value = withTiming(1, { duration: 300 });
    } else {
      scale.value = 0.8;
      opacity.value = 0;
      setResult(null);
    }
  }, [visible]);

  const handleCalculate = () => {
    if (!bodyweight || isNaN(Number(bodyweight))) return;

    const bw = Number(bodyweight);
    const performedNumeric = extractNumericValue(performedValue);

    if (liftType) {
      const strengthResult = calculateStrengthPercentile(liftType, performedNumeric, bw);
      setResult(strengthResult);
      setStage('result');
    }
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const getLiftName = (lift: LiftType): string => {
    switch (lift) {
      case 'bench': return 'Bench Press';
      case 'squat': return 'Squat';
      case 'deadlift': return 'Deadlift';
      case 'pullups': return 'Pull-ups';
      case 'pushups': return 'Push-ups';
      default: return 'Lift';
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <Animated.View style={[styles.modalContainer, animatedStyle]}>
          <View style={styles.modalContent}>
            {/* Close Button */}
            <Pressable style={styles.closeButton} onPress={onClose}>
              <Icon name="x" size={20} color={Theme.colors.text.primary} strokeWidth={1.5} />
            </Pressable>

            {stage === 'input' && needsBodyweight && (
              <Animated.View entering={FadeIn.duration(300)} style={styles.inputStage}>
                <Text style={styles.modalTitle}>PERCENTILE</Text>
                <View style={styles.titleUnderline} />

                <Text style={styles.challengeLabel}>{challengeName}</Text>
                <Text style={styles.performedValue}>{performedValue}</Text>

                <Text style={styles.inputLabel}>ENTER YOUR BODYWEIGHT</Text>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.input}
                    value={bodyweight}
                    onChangeText={setBodyweight}
                    placeholder="180"
                    placeholderTextColor={Theme.colors.text.muted}
                    keyboardType="numeric"
                    autoFocus
                  />
                  <Text style={styles.inputUnit}>lbs</Text>
                </View>

                <Text style={styles.helpText}>
                  Compare your {liftType ? getLiftName(liftType) : 'lift'} to others at your bodyweight
                </Text>

                <Pressable
                  style={({ pressed }) => [
                    styles.calculateButton,
                    pressed && { opacity: 0.8 },
                    !bodyweight && styles.calculateButtonDisabled,
                  ]}
                  onPress={handleCalculate}
                  disabled={!bodyweight}>
                  <Text style={styles.calculateButtonText}>Calculate</Text>
                </Pressable>
              </Animated.View>
            )}

            {stage === 'result' && result && (
              <Animated.View entering={FadeInUp.duration(400)} style={styles.resultStage}>
                <Text style={styles.resultTitle}>YOUR PERFORMANCE</Text>
                <View style={styles.titleUnderline} />

                <PercentileRing percentile={result.percentile} />

                <View style={[styles.levelBadge, { borderColor: result.levelColor }]}>
                  <Text style={[styles.levelText, { color: result.levelColor }]}>
                    {result.level}
                  </Text>
                </View>

                <Text style={styles.resultMessage}>{result.message}</Text>

                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>CHALLENGE</Text>
                    <Text style={styles.statValue}>{challengeName}</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>YOUR RESULT</Text>
                    <Text style={styles.statValue}>{performedValue}</Text>
                  </View>
                </View>

                {bodyweight && (
                  <Text style={styles.bodyweightNote}>
                    Compared at {bodyweight} lbs bodyweight
                  </Text>
                )}

                <Text style={styles.motivationalText}>{result.description}</Text>

                <Pressable
                  style={({ pressed }) => [
                    styles.doneButton,
                    pressed && { opacity: 0.8 },
                  ]}
                  onPress={onClose}>
                  <Text style={styles.doneButtonText}>Done</Text>
                </Pressable>
              </Animated.View>
            )}
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.85)',
  },
  modalContainer: {
    width: width - 40,
    maxWidth: 400,
    borderRadius: Theme.radius.lg,
    overflow: 'hidden',
  },
  modalContent: {
    backgroundColor: Theme.colors.card,
    padding: 24,
    borderRadius: Theme.radius.lg,
    ...Theme.borders.thin,
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
    ...Theme.borders.thin,
  },
  inputStage: {
    alignItems: 'center',
    paddingTop: 20,
  },
  modalTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xl,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.widest,
  },
  titleUnderline: {
    width: 40,
    height: 1,
    backgroundColor: Theme.colors.text.primary,
    marginVertical: 16,
  },
  challengeLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    marginBottom: 4,
  },
  performedValue: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size['3xl'],
    color: Theme.colors.text.primary,
    marginBottom: 24,
    letterSpacing: Theme.typography.tracking.wide,
  },
  inputLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.widest,
    marginBottom: 12,
    alignSelf: 'flex-start',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 16,
  },
  input: {
    flex: 1,
    height: 56,
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 20,
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size['2xl'],
    color: Theme.colors.text.primary,
    textAlign: 'center',
    ...Theme.borders.thin,
  },
  inputUnit: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.secondary,
    marginLeft: 12,
  },
  helpText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  calculateButton: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.accent,
    alignItems: 'center',
  },
  calculateButtonDisabled: {
    opacity: 0.3,
  },
  calculateButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.inverse,
    letterSpacing: Theme.typography.tracking.wide,
  },
  resultStage: {
    alignItems: 'center',
    paddingTop: 20,
  },
  resultTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    letterSpacing: Theme.typography.tracking.widest,
  },
  ringCenter: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  percentileNumber: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 48,
    color: Theme.colors.text.primary,
  },
  percentileLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.widest,
    marginTop: 4,
  },
  levelBadge: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: Theme.radius.full,
    marginTop: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  levelText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.widest,
  },
  resultMessage: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.primary,
    textAlign: 'center',
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.md,
    padding: 16,
    marginBottom: 12,
    ...Theme.borders.thin,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: Theme.colors.border,
  },
  statLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.wide,
    marginBottom: 4,
  },
  statValue: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.primary,
    textAlign: 'center',
  },
  bodyweightNote: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
    marginBottom: 8,
  },
  motivationalText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    fontStyle: 'italic',
    textAlign: 'center',
    marginBottom: 20,
  },
  doneButton: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.cardElevated,
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  doneButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.wide,
  },
});
