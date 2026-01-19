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
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withSequence,
  withTiming,
  FadeIn,
  FadeInUp,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { CorduroyTheme } from '@/constants/corduroy-theme';
import {
  calculateStrengthPercentile,
  calculateRunningPercentile,
  isStrengthChallenge,
  isRunningChallenge,
  extractNumericValue,
  PercentileResult,
} from '@/utils/percentile-calculator';
import { LiftType } from '@/constants/strength-standards';
import { RaceType, formatSecondsToTime } from '@/constants/running-standards';

const { width } = Dimensions.get('window');

interface PercentileModalProps {
  visible: boolean;
  onClose: () => void;
  challengeName: string;
  challengeMetric: string;
  performedValue: string; // The actual value the user achieved (e.g., "315 lbs" or "19:45")
}

type ModalStage = 'input' | 'result';

function PercentileRing({ percentile, size = 180 }: { percentile: number; size?: number }) {
  const strokeWidth = 12;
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
          stroke={CorduroyTheme.colors.navy.light}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={CorduroyTheme.colors.gold.primary}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
      </Svg>
      <View style={styles.ringCenter}>
        <Text style={styles.percentileNumber}>{Math.round(percentile)}</Text>
        <Text style={styles.percentileLabel}>percentile</Text>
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
  const needsBodyweight = liftType !== null && liftType !== 'pushups'; // Push-ups use bodyweight but don't need to ask

  // Animation values
  const scale = useSharedValue(0.8);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      // Reset state when modal opens
      setStage(needsBodyweight ? 'input' : 'result');
      setBodyweight('');

      // If it's a running challenge, calculate immediately
      if (raceType) {
        const runResult = calculateRunningPercentile(raceType, performedValue);
        setResult(runResult);
        setStage('result');
      }

      // Animation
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
          <LinearGradient
            colors={[CorduroyTheme.colors.navy.primary, CorduroyTheme.colors.navy.dark]}
            style={styles.modalContent}>

            {/* Close Button */}
            <Pressable style={styles.closeButton} onPress={onClose}>
              <Text style={styles.closeButtonText}>×</Text>
            </Pressable>

            {stage === 'input' && needsBodyweight && (
              <Animated.View entering={FadeIn.duration(300)} style={styles.inputStage}>
                <Text style={styles.modalTitle}>Calculate Your Percentile</Text>
                <View style={styles.titleUnderline} />

                <Text style={styles.challengeLabel}>{challengeName}</Text>
                <Text style={styles.performedValue}>{performedValue}</Text>

                <Text style={styles.inputLabel}>Enter your bodyweight (lbs)</Text>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.input}
                    value={bodyweight}
                    onChangeText={setBodyweight}
                    placeholder="180"
                    placeholderTextColor={CorduroyTheme.colors.text.muted}
                    keyboardType="numeric"
                    autoFocus
                  />
                  <Text style={styles.inputUnit}>lbs</Text>
                </View>

                <Text style={styles.helpText}>
                  We'll compare your {liftType ? getLiftName(liftType) : 'lift'} to others at your bodyweight
                </Text>

                <Pressable
                  style={({ pressed }) => [
                    styles.calculateButton,
                    pressed && styles.calculateButtonPressed,
                    !bodyweight && styles.calculateButtonDisabled,
                  ]}
                  onPress={handleCalculate}
                  disabled={!bodyweight}>
                  <LinearGradient
                    colors={CorduroyTheme.gradients.goldButton as unknown as string[]}
                    style={styles.calculateButtonGradient}>
                    <Text style={styles.calculateButtonText}>Calculate</Text>
                  </LinearGradient>
                </Pressable>
              </Animated.View>
            )}

            {stage === 'result' && result && (
              <Animated.View entering={FadeInUp.duration(400)} style={styles.resultStage}>
                <Text style={styles.resultTitle}>Your Performance</Text>
                <View style={styles.titleUnderline} />

                <PercentileRing percentile={result.percentile} />

                <View style={[styles.levelBadge, { backgroundColor: result.levelColor + '30' }]}>
                  <Text style={[styles.levelText, { color: result.levelColor }]}>
                    {result.level}
                  </Text>
                </View>

                <Text style={styles.resultMessage}>{result.message}</Text>

                <View style={styles.statsRow}>
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>Challenge</Text>
                    <Text style={styles.statValue}>{challengeName}</Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statBox}>
                    <Text style={styles.statLabel}>Your Result</Text>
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
                    pressed && styles.doneButtonPressed,
                  ]}
                  onPress={onClose}>
                  <Text style={styles.doneButtonText}>Done</Text>
                </Pressable>
              </Animated.View>
            )}
          </LinearGradient>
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
    backgroundColor: 'rgba(0,0,0,0.7)',
  },
  modalContainer: {
    width: width - 40,
    maxWidth: 400,
    borderRadius: 24,
    overflow: 'hidden',
    ...CorduroyTheme.shadows.elevated,
  },
  modalContent: {
    padding: 24,
    ...CorduroyTheme.borders.gold,
    borderRadius: 24,
  },
  closeButton: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: CorduroyTheme.colors.navy.light,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  closeButtonText: {
    color: CorduroyTheme.colors.text.cream,
    fontSize: 24,
    fontWeight: '300',
    marginTop: -2,
  },
  inputStage: {
    alignItems: 'center',
    paddingTop: 20,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: CorduroyTheme.colors.text.cream,
    letterSpacing: 2,
    textAlign: 'center',
  },
  titleUnderline: {
    width: 50,
    height: 3,
    backgroundColor: CorduroyTheme.colors.gold.primary,
    marginVertical: 16,
    borderRadius: 2,
  },
  challengeLabel: {
    fontSize: 16,
    color: CorduroyTheme.colors.text.secondary,
    marginBottom: 4,
  },
  performedValue: {
    fontSize: 32,
    fontWeight: '800',
    color: CorduroyTheme.colors.gold.primary,
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 14,
    color: CorduroyTheme.colors.text.secondary,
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
    backgroundColor: CorduroyTheme.colors.navy.light,
    borderRadius: 12,
    paddingHorizontal: 20,
    fontSize: 24,
    fontWeight: '700',
    color: CorduroyTheme.colors.text.cream,
    textAlign: 'center',
    ...CorduroyTheme.borders.subtle,
  },
  inputUnit: {
    fontSize: 18,
    color: CorduroyTheme.colors.text.secondary,
    marginLeft: 12,
    fontWeight: '600',
  },
  helpText: {
    fontSize: 13,
    color: CorduroyTheme.colors.text.muted,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  calculateButton: {
    width: '100%',
    borderRadius: 14,
    overflow: 'hidden',
  },
  calculateButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  calculateButtonDisabled: {
    opacity: 0.5,
  },
  calculateButtonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  calculateButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: CorduroyTheme.colors.navy.darkest,
    letterSpacing: 1,
  },
  resultStage: {
    alignItems: 'center',
    paddingTop: 20,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: CorduroyTheme.colors.text.cream,
    letterSpacing: 2,
    textTransform: 'uppercase',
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
    fontSize: 48,
    fontWeight: '800',
    color: CorduroyTheme.colors.gold.primary,
  },
  percentileLabel: {
    fontSize: 12,
    color: CorduroyTheme.colors.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  levelBadge: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20,
    marginTop: 16,
    marginBottom: 12,
  },
  levelText: {
    fontSize: 14,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  resultMessage: {
    fontSize: 18,
    fontWeight: '700',
    color: CorduroyTheme.colors.text.cream,
    textAlign: 'center',
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    backgroundColor: CorduroyTheme.colors.navy.dark,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    ...CorduroyTheme.borders.subtle,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: CorduroyTheme.colors.gold.muted,
  },
  statLabel: {
    fontSize: 11,
    color: CorduroyTheme.colors.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    color: CorduroyTheme.colors.text.cream,
    textAlign: 'center',
  },
  bodyweightNote: {
    fontSize: 12,
    color: CorduroyTheme.colors.text.muted,
    marginBottom: 8,
  },
  motivationalText: {
    fontSize: 14,
    color: CorduroyTheme.colors.text.secondary,
    fontStyle: 'italic',
    marginBottom: 20,
  },
  doneButton: {
    width: '100%',
    paddingVertical: 16,
    borderRadius: 14,
    backgroundColor: CorduroyTheme.colors.card.primary,
    alignItems: 'center',
    ...CorduroyTheme.borders.gold,
  },
  doneButtonPressed: {
    opacity: 0.9,
  },
  doneButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: CorduroyTheme.colors.gold.primary,
    letterSpacing: 1,
  },
});
