import { useState, useRef, useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  Dimensions,
  Alert,
  TextInput,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { CameraView, CameraType, useCameraPermissions, useMicrophonePermissions } from 'expo-camera';
import { Video, ResizeMode } from 'expo-av';
import * as ImagePicker from 'expo-image-picker';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { PercentileModal } from '@/components/PercentileModal';
import { isStrengthChallenge, isRunningChallenge } from '@/utils/percentile-calculator';
import { CorduroyTheme } from '@/constants/corduroy-theme';
import { useAuth } from '@/context/AuthContext';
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
  }>();

  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const [facing, setFacing] = useState<CameraType>('back');
  const [recordingState, setRecordingState] = useState<RecordingState>('ready');
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [resultValue, setResultValue] = useState('');
  const [notes, setNotes] = useState('');
  const [showPercentileModal, setShowPercentileModal] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const { user } = useAuth();
  const cameraRef = useRef<CameraView>(null);
  const insets = useSafeAreaInsets();

  // Check if this challenge supports percentile calculation
  const hasPercentileSupport = isStrengthChallenge(params.challengeName || '') !== null ||
    isRunningChallenge(params.challengeName || '') !== null;
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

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
        maxDuration: 120, // 2 minutes max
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

  const retakeVideo = () => {
    setVideoUri(null);
    setRecordingState('ready');
    setResultValue('');
    setNotes('');
  };

  const submitChallenge = async () => {
    if (!resultValue.trim()) {
      Alert.alert('Missing Result', 'Please enter your result (weight/time/reps)');
      return;
    }

    if (!user) {
      Alert.alert('Not Signed In', 'Please sign in to submit challenges');
      return;
    }

    if (!videoUri) {
      Alert.alert('No Video', 'Please record or upload a video');
      return;
    }

    setRecordingState('submitting');
    setUploadProgress(0);

    try {
      // 1. Upload video to Firebase Storage
      const videoUrl = await uploadVideo(
        user.uid,
        params.challengeId || 'unknown',
        videoUri,
        (progress) => setUploadProgress(progress)
      );

      // 2. Create submission record in Firestore
      await createSubmission({
        userId: user.uid,
        challengeId: params.challengeId || 'unknown',
        challengeName: params.challengeName || 'Challenge',
        challengeIcon: params.challengeIcon || '🏆',
        videoUrl,
        resultValue: resultValue.trim(),
        notes: notes.trim(),
      });

      setRecordingState('submitted');
    } catch (error: any) {
      console.error('Submission error:', error);
      Alert.alert('Upload Failed', error.message || 'Failed to submit challenge. Please try again.');
      setRecordingState('preview');
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Permission check
  if (!cameraPermission || !micPermission) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={['#0a1628', '#000']} style={styles.gradient}>
          <ActivityIndicator size="large" color="#FF4444" />
        </LinearGradient>
      </View>
    );
  }

  if (!cameraPermission.granted || !micPermission.granted) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={['#0a1628', '#000']} style={styles.gradient}>
          <SafeAreaView style={styles.safeArea}>
            <View style={styles.permissionContainer}>
              <Text style={styles.permissionIcon}>📹</Text>
              <Text style={styles.permissionTitle}>Camera Access Required</Text>
              <Text style={styles.permissionText}>
                To record video proof of your challenge, we need access to your camera and microphone.
              </Text>
              <Pressable style={styles.permissionButton} onPress={requestPermissions}>
                <LinearGradient colors={['#FF4444', '#CC2222']} style={styles.permissionButtonGradient}>
                  <Text style={styles.permissionButtonText}>Grant Access</Text>
                </LinearGradient>
              </Pressable>
              <Pressable style={styles.backLink} onPress={() => router.back()}>
                <Text style={styles.backLinkText}>Go Back</Text>
              </Pressable>
            </View>
          </SafeAreaView>
        </LinearGradient>
      </View>
    );
  }

  // Submitted state
  if (recordingState === 'submitted') {
    return (
      <View style={styles.container}>
        <LinearGradient colors={[CorduroyTheme.colors.navy.darkest, CorduroyTheme.colors.navy.dark]} style={styles.gradient}>
          <SafeAreaView style={styles.safeArea}>
            <Animated.View entering={FadeIn.duration(500)} style={styles.submittedContainer}>
              <View style={styles.submittedIcon}>
                <Text style={styles.submittedEmoji}>⏳</Text>
              </View>
              <Text style={styles.submittedTitle}>Submitted!</Text>
              <Text style={styles.submittedSubtitle}>Pending Verification</Text>

              <View style={styles.submittedCard}>
                <Text style={styles.submittedChallengeIcon}>{params.challengeIcon}</Text>
                <Text style={styles.submittedChallengeName}>{params.challengeName}</Text>
                <View style={styles.submittedResult}>
                  <Text style={styles.submittedResultLabel}>Your Result</Text>
                  <Text style={styles.submittedResultValue}>{resultValue}</Text>
                </View>
                <View style={styles.pendingBadge}>
                  <Text style={styles.pendingBadgeText}>🔍 Under Review</Text>
                </View>
              </View>

              {/* Percentile Button */}
              {hasPercentileSupport && (
                <Pressable
                  style={({ pressed }) => [styles.percentileButton, pressed && styles.percentileButtonPressed]}
                  onPress={() => setShowPercentileModal(true)}>
                  <Text style={styles.percentileButtonIcon}>📊</Text>
                  <Text style={styles.percentileButtonText}>See Your Percentile Ranking</Text>
                  <Text style={styles.percentileButtonArrow}>→</Text>
                </Pressable>
              )}

              <Text style={styles.submittedInfo}>
                Our team will verify your video within 24-48 hours. You'll be notified once approved!
              </Text>

              <Pressable
                style={styles.doneButton}
                onPress={() => router.replace('/challenges')}>
                <LinearGradient
                  colors={CorduroyTheme.gradients.goldButton}
                  style={styles.doneButtonGradient}>
                  <Text style={styles.doneButtonText}>Done</Text>
                </LinearGradient>
              </Pressable>
            </Animated.View>

            {/* Percentile Modal */}
            <PercentileModal
              visible={showPercentileModal}
              onClose={() => setShowPercentileModal(false)}
              challengeName={params.challengeName || ''}
              challengeMetric={params.challengeMetric || ''}
              performedValue={resultValue}
            />
          </SafeAreaView>
        </LinearGradient>
      </View>
    );
  }

  // Preview/Submitting state
  if ((recordingState === 'preview' || recordingState === 'submitting') && videoUri) {
    return (
      <View style={styles.container}>
        <LinearGradient colors={['#0a1628', '#000']} style={styles.gradient}>
          <SafeAreaView style={styles.safeArea} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
              <Pressable onPress={retakeVideo} style={styles.headerButton}>
                <Text style={styles.headerButtonText}>← Retake</Text>
              </Pressable>
              <Text style={styles.headerTitle}>Review Video</Text>
              <View style={styles.headerPlaceholder} />
            </View>

            <ScrollView style={styles.previewScroll} showsVerticalScrollIndicator={false}>
              {/* Video Preview */}
              <View style={styles.videoPreviewContainer}>
                <Video
                  source={{ uri: videoUri }}
                  style={styles.videoPreview}
                  useNativeControls
                  resizeMode={ResizeMode.CONTAIN}
                  isLooping
                />
              </View>

              {/* Challenge Info */}
              <View style={styles.challengeInfo}>
                <Text style={styles.challengeInfoIcon}>{params.challengeIcon}</Text>
                <Text style={styles.challengeInfoName}>{params.challengeName}</Text>
              </View>

              {/* Result Input */}
              <Animated.View entering={FadeInDown.delay(200)} style={styles.inputSection}>
                <Text style={styles.inputLabel}>Your Result *</Text>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={styles.input}
                    placeholder={params.challengeMetric || 'Enter result...'}
                    placeholderTextColor="rgba(255,255,255,0.3)"
                    value={resultValue}
                    onChangeText={setResultValue}
                    keyboardType="default"
                  />
                </View>
              </Animated.View>

              {/* Notes Input */}
              <Animated.View entering={FadeInDown.delay(300)} style={styles.inputSection}>
                <Text style={styles.inputLabel}>Notes (optional)</Text>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={[styles.input, styles.notesInput]}
                    placeholder="Any additional details..."
                    placeholderTextColor="rgba(255,255,255,0.3)"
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
                  style={({ pressed }) => [pressed && { opacity: 0.8 }]}
                  onPress={submitChallenge}
                  disabled={recordingState === 'submitting'}>
                  <LinearGradient colors={['#FF4444', '#CC2222']} style={styles.submitButton}>
                    {recordingState === 'submitting' ? (
                      <View style={styles.uploadingContainer}>
                        <ActivityIndicator color="#fff" />
                        <Text style={styles.uploadingText}>
                          Uploading... {uploadProgress}%
                        </Text>
                      </View>
                    ) : (
                      <>
                        <Text style={styles.submitButtonIcon}>📤</Text>
                        <Text style={styles.submitButtonText}>Submit for Verification</Text>
                      </>
                    )}
                  </LinearGradient>
                </Pressable>
                <Text style={styles.submitDisclaimer}>
                  By submitting, you confirm this video is authentic and unedited.
                </Text>
              </Animated.View>

              <View style={{ height: 40 }} />
            </ScrollView>
          </SafeAreaView>
        </LinearGradient>
      </View>
    );
  }

  // Recording / Camera state
  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing={facing}
        mode="video">

        <View style={[styles.cameraOverlay, { paddingTop: insets.top + 10, paddingBottom: insets.bottom + 10 }]}>
          {/* Top Controls */}
          <View style={styles.topControls}>
            <Pressable onPress={() => router.back()} style={styles.closeButton}>
              <Text style={styles.closeButtonText}>✕</Text>
            </Pressable>

            {recordingState === 'recording' && (
              <View style={styles.recordingIndicator}>
                <View style={styles.recordingDot} />
                <Text style={styles.recordingTime}>{formatDuration(recordingDuration)}</Text>
              </View>
            )}

            <Pressable
              onPress={() => setFacing(facing === 'back' ? 'front' : 'back')}
              style={styles.flipButton}>
              <Text style={styles.flipButtonText}>🔄</Text>
            </Pressable>
          </View>

          {/* Challenge Badge */}
          <View style={styles.challengeBadge}>
            <Text style={styles.challengeBadgeIcon}>{params.challengeIcon}</Text>
            <Text style={styles.challengeBadgeName}>{params.challengeName}</Text>
          </View>

          {/* Bottom Controls */}
          <View style={styles.bottomControls}>
            {recordingState === 'ready' && (
              <Pressable onPress={pickVideo} style={styles.galleryButton}>
                <Text style={styles.galleryButtonText}>📁</Text>
                <Text style={styles.galleryLabel}>Upload</Text>
              </Pressable>
            )}

            <Pressable
              onPress={recordingState === 'recording' ? stopRecording : startRecording}
              style={styles.recordButtonOuter}>
              <View style={[
                styles.recordButtonInner,
                recordingState === 'recording' && styles.recordButtonRecording,
              ]} />
            </Pressable>

            {recordingState === 'ready' && (
              <View style={styles.placeholderButton} />
            )}
            {recordingState === 'recording' && (
              <View style={styles.recordingHint}>
                <Text style={styles.recordingHintText}>Tap to stop</Text>
              </View>
            )}
          </View>

          {recordingState === 'ready' && (
            <Text style={[styles.instructions, { marginBottom: 10 }]}>
              Record yourself completing the challenge. Max 2 minutes.
            </Text>
          )}
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  gradient: {
    flex: 1,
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
  },
  topControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 20,
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,0,0,0.8)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  recordingDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#fff',
  },
  recordingTime: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  flipButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  flipButtonText: {
    fontSize: 22,
  },
  challengeBadge: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 30,
    gap: 10,
  },
  challengeBadgeIcon: {
    fontSize: 24,
  },
  challengeBadgeName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  bottomControls: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 40,
  },
  galleryButton: {
    alignItems: 'center',
    gap: 4,
  },
  galleryButtonText: {
    fontSize: 28,
  },
  galleryLabel: {
    color: '#fff',
    fontSize: 12,
  },
  recordButtonOuter: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    borderColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordButtonInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FF4444',
  },
  recordButtonRecording: {
    width: 32,
    height: 32,
    borderRadius: 8,
  },
  placeholderButton: {
    width: 50,
  },
  recordingHint: {
    position: 'absolute',
    right: 40,
  },
  recordingHintText: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
  },
  instructions: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 40,
    paddingBottom: 20,
  },

  // Permission styles
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  permissionIcon: {
    fontSize: 60,
    marginBottom: 20,
  },
  permissionTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 12,
    textAlign: 'center',
  },
  permissionText: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.6)',
    textAlign: 'center',
    marginBottom: 30,
    lineHeight: 24,
  },
  permissionButton: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
  },
  permissionButtonGradient: {
    paddingVertical: 16,
    paddingHorizontal: 40,
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  backLink: {
    padding: 12,
  },
  backLinkText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 14,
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
    padding: 8,
  },
  headerButtonText: {
    color: '#FF4444',
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  headerPlaceholder: {
    width: 70,
  },
  previewScroll: {
    flex: 1,
  },
  videoPreviewContainer: {
    marginHorizontal: 20,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  videoPreview: {
    width: '100%',
    height: 300,
  },
  challengeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginVertical: 20,
  },
  challengeInfoIcon: {
    fontSize: 32,
  },
  challengeInfoName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#fff',
  },
  inputSection: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  inputLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  inputContainer: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  input: {
    color: '#fff',
    fontSize: 16,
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
    paddingVertical: 18,
    borderRadius: 14,
    gap: 10,
  },
  submitButtonIcon: {
    fontSize: 20,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  uploadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  uploadingText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  submitDisclaimer: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: 12,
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
    backgroundColor: CorduroyTheme.colors.gold.subtle,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    ...CorduroyTheme.borders.gold,
  },
  submittedEmoji: {
    fontSize: 50,
  },
  submittedTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: CorduroyTheme.colors.text.cream,
    marginBottom: 8,
  },
  submittedSubtitle: {
    fontSize: 18,
    color: CorduroyTheme.colors.gold.primary,
    fontWeight: '600',
    marginBottom: 30,
  },
  submittedCard: {
    backgroundColor: CorduroyTheme.colors.card.primary,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
    ...CorduroyTheme.borders.subtle,
  },
  submittedChallengeIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  submittedChallengeName: {
    fontSize: 20,
    fontWeight: '700',
    color: CorduroyTheme.colors.text.cream,
    marginBottom: 16,
  },
  submittedResult: {
    alignItems: 'center',
    marginBottom: 16,
  },
  submittedResultLabel: {
    fontSize: 12,
    color: CorduroyTheme.colors.text.muted,
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  submittedResultValue: {
    fontSize: 28,
    fontWeight: '800',
    color: CorduroyTheme.colors.gold.primary,
  },
  pendingBadge: {
    backgroundColor: CorduroyTheme.colors.gold.subtle,
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    ...CorduroyTheme.borders.gold,
  },
  pendingBadgeText: {
    color: CorduroyTheme.colors.gold.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  submittedInfo: {
    color: CorduroyTheme.colors.text.muted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  doneButton: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  doneButtonGradient: {
    paddingVertical: 16,
    paddingHorizontal: 60,
  },
  doneButtonText: {
    color: CorduroyTheme.colors.navy.darkest,
    fontSize: 16,
    fontWeight: '700',
  },

  // Percentile button styles
  percentileButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: CorduroyTheme.colors.gold.subtle,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 16,
    marginBottom: 20,
    width: '100%',
    ...CorduroyTheme.borders.gold,
  },
  percentileButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  percentileButtonIcon: {
    fontSize: 24,
    marginRight: 12,
  },
  percentileButtonText: {
    flex: 1,
    color: CorduroyTheme.colors.gold.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  percentileButtonArrow: {
    color: CorduroyTheme.colors.gold.primary,
    fontSize: 20,
    fontWeight: '600',
  },
});
