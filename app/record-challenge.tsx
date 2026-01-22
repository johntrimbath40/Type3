import { useState, useRef, useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  Dimensions,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { CameraView, CameraType, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { Video, ResizeMode } from 'expo-av';
import * as ImagePicker from 'expo-image-picker';
import Animated, {
  FadeIn,
  FadeInDown,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated';
import { PercentileModal } from '@/components/PercentileModal';
import { isStrengthChallenge, isRunningChallenge } from '@/utils/percentile-calculator';
import { Theme } from '@/constants/theme';
import { Icon, getIconFromEmoji } from '@/components/Icon';
import { useAuth } from '@/context/AuthContext';
import { useAlert } from '@/context/AlertContext';
import { uploadVideo } from '@/services/storage';
import { createSubmission } from '@/services/firestore';

const { width, height } = Dimensions.get('window');

type RecordingState = 'ready' | 'recording' | 'preview' | 'submitting' | 'submitted';

export default function RecordChallengeScreen() {
  const params = useLocalSearchParams<{
    challengeId: string;
    challengeName: string;
    challengeIcon: string;
    challengeMetric: string;
    proofType: 'video' | 'screenshot';
  }>();

  const isVideoProof = params.proofType === 'video';

  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [recordingState, setRecordingState] = useState<RecordingState>('ready');
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const mediaUri = isVideoProof ? videoUri : imageUri;
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [resultValue, setResultValue] = useState('');
  const [notes, setNotes] = useState('');
  const [showPercentileModal, setShowPercentileModal] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const { user, userProfile } = useAuth();
  const { showError } = useAlert();
  const cameraRef = useRef<CameraView>(null);
  const insets = useSafeAreaInsets();

  const hasPercentileSupport = isStrengthChallenge(params.challengeName || '') !== null ||
    isRunningChallenge(params.challengeName || '') !== null;
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Pulse animation for recording indicator
  const pulseOpacity = useSharedValue(1);
  const pulseScale = useSharedValue(1);

  const pulseAnimatedStyle = useAnimatedStyle(() => ({
    opacity: pulseOpacity.value,
    transform: [{ scale: pulseScale.value }],
  }));

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // Start/stop pulse animation when recording state changes
  useEffect(() => {
    if (recordingState === 'recording') {
      pulseOpacity.value = withRepeat(
        withSequence(
          withTiming(0.5, { duration: 800, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
      pulseScale.value = withRepeat(
        withSequence(
          withTiming(1.05, { duration: 800, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
    } else {
      pulseOpacity.value = withTiming(1, { duration: 200 });
      pulseScale.value = withTiming(1, { duration: 200 });
    }
  }, [recordingState]);

  const requestPermissions = async () => {
    const camera = await requestCameraPermission();
    const mic = await requestMicPermission();
    return camera.granted && mic.granted;
  };

  const startRecording = async () => {
    if (!cameraRef.current) return;

    setRecordingState('recording');
    setRecordingDuration(0);

    timerRef.current = setInterval(() => {
      setRecordingDuration((prev) => prev + 1);
    }, 1000);

    try {
      const video = await cameraRef.current.recordAsync({
        maxDuration: 120,
      });
      if (video?.uri) {
        setVideoUri(video.uri);
        setRecordingState('preview');
      }
    } catch (error) {
      console.error('Recording error:', error);
      setRecordingState('ready');
    } finally {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
  };

  const stopRecording = () => {
    if (cameraRef.current) {
      cameraRef.current.stopRecording();
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
  };

  const pickVideo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      allowsEditing: true,
      quality: 1,
      videoMaxDuration: 120,
    });

    if (!result.canceled && result.assets[0]) {
      setVideoUri(result.assets[0].uri);
      setRecordingState('preview');
    }
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setRecordingState('preview');
    }
  };

  const takePhoto = async () => {
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
      setRecordingState('preview');
    }
  };

  const retakeMedia = () => {
    setVideoUri(null);
    setImageUri(null);
    setRecordingState('ready');
    setResultValue('');
    setNotes('');
  };

  const submitChallenge = async () => {
    if (!resultValue.trim()) {
      showError('Missing Result', 'Please enter your result (weight/time/reps)');
      return;
    }

    if (!user) {
      showError('Not Signed In', 'Please sign in to submit challenges');
      return;
    }

    if (!mediaUri) {
      showError(
        isVideoProof ? 'No Video' : 'No Screenshot',
        isVideoProof ? 'Please record or upload a video' : 'Please take or upload a screenshot'
      );
      return;
    }

    setRecordingState('submitting');
    setUploadProgress(0);

    try {
      const mediaUrl = await uploadVideo(
        user.uid,
        params.challengeId || 'unknown',
        mediaUri,
        (progress) => setUploadProgress(progress)
      );

      await createSubmission({
        userId: user.uid,
        challengeId: params.challengeId || 'unknown',
        challengeName: params.challengeName || 'Challenge',
        challengeIcon: params.challengeIcon || '🏆',
        videoUrl: mediaUrl,
        proofType: params.proofType || 'video',
        resultValue: resultValue.trim(),
        notes: notes.trim(),
        division: userProfile?.division,
      });

      setRecordingState('submitted');
    } catch (error: any) {
      console.error('Submission error:', error);
      showError('Upload Failed', error.message || 'Failed to submit challenge. Please try again.');
      setRecordingState('preview');
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Permission check - only needed for video proof with camera recording
  if (isVideoProof && (!cameraPermission || !micPermission)) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Theme.colors.accent} />
        </View>
      </View>
    );
  }

  if (isVideoProof && (!cameraPermission?.granted || !micPermission?.granted)) {
    return (
      <View style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.permissionContainer}>
            <Icon name="video" size={60} color={Theme.colors.text.muted} strokeWidth={1} />
            <Text style={styles.permissionTitle}>Camera Access Required</Text>
            <Text style={styles.permissionText}>
              To record video proof of your challenge, we need access to your camera and microphone.
            </Text>
            <Pressable
              style={({ pressed }) => [styles.permissionButton, pressed && { opacity: 0.8 }]}
              onPress={requestPermissions}>
              <Text style={styles.permissionButtonText}>GRANT ACCESS</Text>
            </Pressable>
            <Pressable style={styles.backLink} onPress={() => router.back()}>
              <Text style={styles.backLinkText}>Go Back</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  // Submitted state
  if (recordingState === 'submitted') {
    return (
      <View style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <Animated.View entering={FadeIn.duration(500)} style={styles.submittedContainer}>
            <View style={styles.submittedIcon}>
              <Icon name="clock" size={50} color={Theme.colors.text.primary} strokeWidth={1} />
            </View>
            <Text style={styles.submittedTitle}>Submitted!</Text>
            <Text style={styles.submittedSubtitle}>PENDING VERIFICATION</Text>

            <View style={styles.submittedCard}>
              <Icon
                name={getIconFromEmoji(params.challengeIcon || '')}
                size={40}
                color={Theme.colors.text.primary}
                strokeWidth={1.5}
              />
              <Text style={styles.submittedChallengeName}>{params.challengeName}</Text>
              <View style={styles.submittedResult}>
                <Text style={styles.submittedResultLabel}>YOUR RESULT</Text>
                <Text style={styles.submittedResultValue}>{resultValue}</Text>
              </View>
              <View style={styles.pendingBadge}>
                <Icon name="search" size={14} color={Theme.colors.text.primary} strokeWidth={1.5} />
                <Text style={styles.pendingBadgeText}>Under Review</Text>
              </View>
            </View>

            {hasPercentileSupport && (
              <Pressable
                style={({ pressed }) => [styles.percentileButton, pressed && styles.percentileButtonPressed]}
                onPress={() => setShowPercentileModal(true)}>
                <Icon name="trending-up" size={24} color={Theme.colors.text.primary} strokeWidth={1.5} />
                <Text style={styles.percentileButtonText}>See Your Percentile Ranking</Text>
                <Icon name="chevron-right" size={20} color={Theme.colors.text.secondary} strokeWidth={1.5} />
              </Pressable>
            )}

            <Text style={styles.submittedInfo}>
              Our team will verify your video within 24-48 hours. You'll be notified once approved!
            </Text>

            <Pressable
              style={({ pressed }) => [styles.doneButton, pressed && { opacity: 0.8 }]}
              onPress={() => router.back()}>
              <Text style={styles.doneButtonText}>DONE</Text>
            </Pressable>

            <PercentileModal
              visible={showPercentileModal}
              onClose={() => setShowPercentileModal(false)}
              challengeName={params.challengeName || ''}
              challengeMetric={params.challengeMetric || ''}
              performedValue={resultValue}
            />
          </Animated.View>
        </SafeAreaView>
      </View>
    );
  }

  // Preview/Submitting state
  if ((recordingState === 'preview' || recordingState === 'submitting') && mediaUri) {
    return (
      <View style={styles.container}>
        <SafeAreaView style={styles.safeArea} edges={['top']}>
          {/* Header */}
          <View style={styles.header}>
            <Pressable onPress={retakeMedia} style={({ pressed }) => [styles.headerButton, pressed && { opacity: 0.7 }]}>
              <Icon name="arrow-left" size={18} color={Theme.colors.text.primary} strokeWidth={1.5} />
              <Text style={styles.headerButtonText}>Retake</Text>
            </Pressable>
            <Text style={styles.headerTitle}>{isVideoProof ? 'Review Video' : 'Review Screenshot'}</Text>
            <View style={styles.headerPlaceholder} />
          </View>

          <ScrollView style={styles.previewScroll} showsVerticalScrollIndicator={false} keyboardDismissMode="on-drag">
            {/* Media Preview */}
            <View style={styles.videoPreviewContainer}>
              {isVideoProof ? (
                <Video
                  source={{ uri: mediaUri }}
                  style={styles.videoPreview}
                  useNativeControls
                  resizeMode={ResizeMode.CONTAIN}
                  isLooping
                />
              ) : (
                <Animated.Image
                  entering={FadeIn.duration(300)}
                  source={{ uri: mediaUri }}
                  style={styles.imagePreview}
                  resizeMode="contain"
                />
              )}
            </View>

            {/* Challenge Info */}
            <View style={styles.challengeInfo}>
              <Icon
                name={getIconFromEmoji(params.challengeIcon || '')}
                size={28}
                color={Theme.colors.text.primary}
                strokeWidth={1.5}
              />
              <Text style={styles.challengeInfoName}>{params.challengeName}</Text>
            </View>

            {/* Result Input */}
            <Animated.View entering={FadeInDown.delay(200)} style={styles.inputSection}>
              <Text style={styles.inputLabel}>YOUR RESULT *</Text>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder={params.challengeMetric || 'Enter result...'}
                  placeholderTextColor={Theme.colors.text.muted}
                  value={resultValue}
                  onChangeText={setResultValue}
                  keyboardType="default"
                />
              </View>
            </Animated.View>

            {/* Notes Input */}
            <Animated.View entering={FadeInDown.delay(300)} style={styles.inputSection}>
              <Text style={styles.inputLabel}>NOTES (OPTIONAL)</Text>
              <View style={styles.inputContainer}>
                <TextInput
                  style={[styles.input, styles.notesInput]}
                  placeholder="Any additional details..."
                  placeholderTextColor={Theme.colors.text.muted}
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                  numberOfLines={3}
                />
              </View>
            </Animated.View>

            {/* Submit Button */}
            <Animated.View entering={FadeInDown.delay(400)} style={styles.submitSection}>
              <Pressable
                style={({ pressed }) => [styles.submitButton, pressed && { opacity: 0.8 }]}
                onPress={submitChallenge}
                disabled={recordingState === 'submitting'}>
                {recordingState === 'submitting' ? (
                  <View style={styles.uploadingContainer}>
                    <ActivityIndicator color={Theme.colors.text.inverse} />
                    <Text style={styles.uploadingText}>Uploading... {uploadProgress}%</Text>
                  </View>
                ) : (
                  <>
                    <Icon name="upload" size={20} color={Theme.colors.text.inverse} strokeWidth={1.5} />
                    <Text style={styles.submitButtonText}>SUBMIT FOR VERIFICATION</Text>
                  </>
                )}
              </Pressable>
              <Text style={styles.submitDisclaimer}>
                By submitting, you confirm this {isVideoProof ? 'video' : 'screenshot'} is authentic and unedited.
              </Text>
            </Animated.View>

            <View style={{ height: 40 }} />
          </ScrollView>
        </SafeAreaView>
      </View>
    );
  }

  // Screenshot proof - show simple upload UI
  if (!isVideoProof) {
    return (
      <View style={styles.container}>
        <SafeAreaView style={styles.safeArea}>
          <View style={styles.screenshotContainer}>
            {/* Header */}
            <View style={styles.screenshotHeader}>
              <Pressable onPress={() => router.back()} style={styles.closeButton}>
                <Icon name="x" size={20} color={Theme.colors.text.primary} strokeWidth={1.5} />
              </Pressable>
              <Text style={styles.screenshotTitle}>Upload Screenshot</Text>
              <View style={{ width: 44 }} />
            </View>

            {/* Challenge Info */}
            <View style={styles.screenshotChallengeInfo}>
              <Icon
                name={getIconFromEmoji(params.challengeIcon || '')}
                size={56}
                color={Theme.colors.text.primary}
                strokeWidth={1}
              />
              <Text style={styles.screenshotChallengeName}>{params.challengeName}</Text>
              <View style={styles.proofTypeBadge}>
                <Icon name="camera" size={14} color={Theme.colors.text.primary} strokeWidth={1.5} />
                <Text style={styles.proofTypeBadgeText}>Screenshot Required</Text>
              </View>
            </View>

            {/* Instructions */}
            <View style={styles.screenshotInstructions}>
              <Text style={styles.screenshotInstructionsTitle}>How to submit</Text>
              <Text style={styles.screenshotInstructionsText}>
                Take a screenshot or photo showing your completed challenge result. Make sure the metric is clearly visible.
              </Text>
            </View>

            {/* Action Buttons */}
            <View style={styles.screenshotActions}>
              <Pressable
                style={({ pressed }) => [styles.screenshotActionPrimary, pressed && { opacity: 0.8 }]}
                onPress={takePhoto}>
                <Icon name="camera" size={24} color={Theme.colors.text.inverse} strokeWidth={1.5} />
                <Text style={styles.screenshotActionPrimaryText}>Take Photo</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [styles.screenshotActionSecondary, pressed && { opacity: 0.8 }]}
                onPress={pickImage}>
                <Icon name="upload" size={24} color={Theme.colors.text.primary} strokeWidth={1.5} />
                <Text style={styles.screenshotActionSecondaryText}>Upload from Gallery</Text>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  // Video proof - Recording / Camera state
  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing={facing}
        mode="video">

        <View style={[styles.cameraOverlay, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 20 }]}>
          {/* Top Controls */}
          <View style={styles.topControls}>
            <Pressable
              onPress={() => router.back()}
              style={({ pressed }) => [styles.closeButton, pressed && { opacity: 0.7 }]}>
              <Icon name="x" size={20} color="#FFFFFF" strokeWidth={1.5} />
            </Pressable>

            {recordingState === 'recording' ? (
              <Animated.View style={[styles.recordingIndicator, pulseAnimatedStyle]}>
                <View style={styles.recordingDot} />
                <Text style={styles.recordingTime}>{formatDuration(recordingDuration)}</Text>
              </Animated.View>
            ) : (
              <View style={styles.topCenterPlaceholder} />
            )}

            <View style={styles.topRightPlaceholder} />
          </View>

          {/* Challenge Badge - Centered */}
          <View style={styles.challengeBadgeContainer}>
            <View style={styles.challengeBadge}>
              <Icon
                name={getIconFromEmoji(params.challengeIcon || '')}
                size={20}
                color="#FFFFFF"
                strokeWidth={1.5}
              />
              <Text style={styles.challengeBadgeName}>{params.challengeName}</Text>
            </View>
          </View>

          {/* Bottom Section */}
          <View style={styles.bottomSection}>
            {/* Instructions */}
            {recordingState === 'ready' && (
              <Text style={styles.instructions}>
                Record yourself completing the challenge
              </Text>
            )}
            {recordingState === 'recording' && (
              <Text style={styles.instructions}>
                Tap to stop recording
              </Text>
            )}

            {/* Bottom Controls */}
            <View style={styles.bottomControls}>
              {/* Gallery Button */}
              <Pressable
                onPress={pickVideo}
                style={({ pressed }) => [
                  styles.controlButton,
                  pressed && { opacity: 0.7 },
                  recordingState === 'recording' && styles.controlButtonHidden,
                ]}
                disabled={recordingState === 'recording'}>
                <View style={styles.controlButtonInner}>
                  <Icon name="image" size={24} color="#FFFFFF" strokeWidth={1.5} />
                </View>
                <Text style={styles.controlButtonLabel}>Gallery</Text>
              </Pressable>

              {/* Record Button */}
              <Pressable
                onPress={recordingState === 'recording' ? stopRecording : startRecording}
                style={({ pressed }) => [
                  styles.recordButtonOuter,
                  pressed && { transform: [{ scale: 0.95 }] },
                ]}>
                <View style={[
                  styles.recordButtonInner,
                  recordingState === 'recording' && styles.recordButtonRecording,
                ]} />
              </Pressable>

              {/* Flip Camera Button */}
              <Pressable
                onPress={() => setFacing(facing === 'back' ? 'front' : 'back')}
                style={({ pressed }) => [
                  styles.controlButton,
                  pressed && { opacity: 0.7 },
                  recordingState === 'recording' && styles.controlButtonHidden,
                ]}
                disabled={recordingState === 'recording'}>
                <View style={styles.controlButtonInner}>
                  <Icon name="refresh" size={24} color="#FFFFFF" strokeWidth={1.5} />
                </View>
                <Text style={styles.controlButtonLabel}>Flip</Text>
              </Pressable>
            </View>

            {/* Max Duration Hint */}
            {recordingState === 'ready' && (
              <Text style={styles.durationHint}>Max 2 minutes</Text>
            )}
          </View>
        </View>
      </CameraView>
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
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
  },
  topControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  closeButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  topCenterPlaceholder: {
    width: 100,
    height: 40,
  },
  topRightPlaceholder: {
    width: 48,
    height: 48,
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 24,
    gap: 10,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF3B30',
  },
  recordingTime: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: Theme.typography.fontFamily.light,
    letterSpacing: 2,
  },
  challengeBadgeContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  challengeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 30,
    gap: 12,
  },
  challengeBadgeName: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: Theme.typography.fontFamily.light,
    letterSpacing: 1,
  },
  bottomSection: {
    alignItems: 'center',
    gap: 24,
  },
  bottomControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: 56,
  },
  controlButton: {
    alignItems: 'center',
    gap: 10,
    width: 70,
  },
  controlButtonHidden: {
    opacity: 0,
  },
  controlButtonInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  controlButtonLabel: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    fontFamily: Theme.typography.fontFamily.light,
    letterSpacing: 1,
  },
  recordButtonOuter: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  recordButtonInner: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FFFFFF',
  },
  recordButtonRecording: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#FF3B30',
  },
  instructions: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 15,
    fontFamily: Theme.typography.fontFamily.light,
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  durationHint: {
    color: 'rgba(255, 255, 255, 0.4)',
    fontSize: 12,
    fontFamily: Theme.typography.fontFamily.light,
    letterSpacing: 1,
  },

  // Permission styles
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    gap: 16,
  },
  permissionTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size['2xl'],
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.wider,
    textAlign: 'center',
    marginTop: 16,
  },
  permissionText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  permissionButton: {
    backgroundColor: Theme.colors.accent,
    paddingVertical: 16,
    paddingHorizontal: 40,
    borderRadius: Theme.radius.md,
    marginTop: 16,
  },
  permissionButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.inverse,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.widest,
  },
  backLink: {
    padding: 12,
  },
  backLinkText: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.muted,
    fontSize: Theme.typography.size.sm,
  },

  // Preview styles
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.sm,
  },
  headerTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.lg,
    letterSpacing: Theme.typography.tracking.wide,
  },
  headerPlaceholder: {
    width: 70,
  },
  previewScroll: {
    flex: 1,
  },
  videoPreviewContainer: {
    marginHorizontal: 20,
    borderRadius: Theme.radius.lg,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  videoPreview: {
    width: '100%',
    height: 300,
  },
  imagePreview: {
    width: '100%',
    height: 300,
    backgroundColor: '#000',
  },
  challengeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginVertical: 20,
  },
  challengeInfoName: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xl,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.wide,
  },
  inputSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  inputLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.muted,
    fontSize: Theme.typography.size.xs,
    letterSpacing: Theme.typography.tracking.widest,
    marginBottom: 8,
  },
  inputContainer: {
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.md,
    ...Theme.borders.thin,
  },
  input: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.base,
    padding: 16,
  },
  notesInput: {
    height: 100,
    textAlignVertical: 'top',
  },
  submitSection: {
    paddingHorizontal: 20,
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.accent,
    paddingVertical: 18,
    borderRadius: Theme.radius.md,
    gap: 10,
  },
  submitButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.inverse,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.widest,
  },
  uploadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  uploadingText: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.inverse,
    fontSize: Theme.typography.size.sm,
  },
  submitDisclaimer: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.muted,
    fontSize: Theme.typography.size.xs,
    textAlign: 'center',
    marginTop: 12,
  },

  // Submitted styles
  submittedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  submittedIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: Theme.colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    ...Theme.borders.thin,
  },
  submittedTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size['3xl'],
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.wider,
    marginBottom: 8,
  },
  submittedSubtitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    letterSpacing: Theme.typography.tracking.widest,
    marginBottom: 30,
  },
  submittedCard: {
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 24,
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
    ...Theme.borders.thin,
  },
  submittedChallengeName: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.xl,
    color: Theme.colors.text.primary,
    marginTop: 12,
    marginBottom: 16,
  },
  submittedResult: {
    alignItems: 'center',
    marginBottom: 16,
  },
  submittedResultLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.widest,
    marginBottom: 4,
  },
  submittedResultValue: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size['2xl'],
    color: Theme.colors.text.primary,
  },
  pendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.cardElevated,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: Theme.radius.full,
    gap: 8,
    ...Theme.borders.thin,
  },
  pendingBadgeText: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.wide,
  },
  submittedInfo: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.muted,
    fontSize: Theme.typography.size.sm,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  doneButton: {
    backgroundColor: Theme.colors.accent,
    paddingVertical: 16,
    paddingHorizontal: 60,
    borderRadius: Theme.radius.md,
  },
  doneButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.inverse,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.widest,
  },

  // Percentile button styles
  percentileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.card,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: Theme.radius.lg,
    marginBottom: 20,
    width: '100%',
    ...Theme.borders.thin,
  },
  percentileButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  percentileButtonText: {
    flex: 1,
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.sm,
    marginLeft: 12,
  },

  // Screenshot proof styles
  screenshotContainer: {
    flex: 1,
    paddingHorizontal: 24,
  },
  screenshotHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
  },
  screenshotTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.lg,
    letterSpacing: Theme.typography.tracking.wide,
  },
  screenshotChallengeInfo: {
    alignItems: 'center',
    paddingVertical: 40,
    gap: 16,
  },
  screenshotChallengeName: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size['2xl'],
    letterSpacing: Theme.typography.tracking.wider,
    textAlign: 'center',
  },
  proofTypeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.card,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: Theme.radius.full,
    gap: 8,
    ...Theme.borders.thin,
  },
  proofTypeBadgeText: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.wide,
  },
  proofTypeIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginLeft: 10,
    gap: 6,
  },
  proofTypeIndicatorText: {
    color: '#fff',
    fontSize: 12,
    fontFamily: Theme.typography.fontFamily.light,
  },
  screenshotInstructions: {
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 20,
    marginBottom: 30,
    ...Theme.borders.thin,
  },
  screenshotInstructionsTitle: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.base,
    marginBottom: 8,
  },
  screenshotInstructionsText: {
    fontFamily: Theme.typography.fontFamily.light,
    color: Theme.colors.text.secondary,
    fontSize: Theme.typography.size.sm,
    lineHeight: 22,
  },
  screenshotActions: {
    gap: 16,
  },
  screenshotActionPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.accent,
    paddingVertical: 18,
    borderRadius: Theme.radius.md,
    gap: 12,
  },
  screenshotActionPrimaryText: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.inverse,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.wide,
  },
  screenshotActionSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.card,
    paddingVertical: 18,
    borderRadius: Theme.radius.md,
    gap: 12,
    ...Theme.borders.thin,
  },
  screenshotActionSecondaryText: {
    fontFamily: Theme.typography.fontFamily.regular,
    color: Theme.colors.text.primary,
    fontSize: Theme.typography.size.sm,
    letterSpacing: Theme.typography.tracking.wide,
  },
});
