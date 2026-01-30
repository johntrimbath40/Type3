import { useState, useRef, useCallback } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  Dimensions,
  ActivityIndicator,
  Image,
} from 'react-native';
import { Video, ResizeMode, AVPlaybackStatus } from 'expo-av';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Theme } from '@/constants/theme';
import { Icon, getIconFromEmoji } from '@/components/Icon';
import { Submission } from '@/types/firebase';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface VideoPlayerModalProps {
  visible: boolean;
  onClose: () => void;
  submission: Submission | null;
  userName?: string;
  onShare?: (submission: Submission) => void;
  showShareButton?: boolean;
}

export default function VideoPlayerModal({
  visible,
  onClose,
  submission,
  userName,
  onShare,
  showShareButton = true,
}: VideoPlayerModalProps) {
  const insets = useSafeAreaInsets();
  const videoRef = useRef<Video>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handlePlaybackStatusUpdate = useCallback((status: AVPlaybackStatus) => {
    if (status.isLoaded) {
      setIsLoading(false);
      setIsPlaying(status.isPlaying);
      setError(null);
    } else if (status.error) {
      setError('Failed to load video');
      setIsLoading(false);
    }
  }, []);

  const togglePlayPause = useCallback(async () => {
    if (!videoRef.current) return;

    if (isPlaying) {
      await videoRef.current.pauseAsync();
    } else {
      await videoRef.current.playAsync();
    }
  }, [isPlaying]);

  const handleClose = useCallback(() => {
    videoRef.current?.pauseAsync();
    setIsLoading(true);
    setError(null);
    onClose();
  }, [onClose]);

  const formatDate = (date: Date | undefined) => {
    if (!date) return '';
    return date.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (!submission) return null;

  const reviewDate = submission.reviewedAt?.toDate?.() || submission.createdAt?.toDate?.();

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={handleClose}
      statusBarTranslucent>
      <View style={styles.modalContainer}>
        {/* Background overlay */}
        <Pressable style={styles.backdrop} onPress={handleClose} />

        {/* Video Container */}
        <View style={[styles.videoContainer, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
          {/* Close Button */}
          <Pressable
            onPress={handleClose}
            style={({ pressed }) => [
              styles.closeButton,
              { top: insets.top + 16 },
              pressed && { opacity: 0.7 },
            ]}>
            <Icon name="x" size={24} color="#FFFFFF" strokeWidth={1.5} />
          </Pressable>

          {/* Media Player */}
          <Pressable
            style={styles.videoWrapper}
            onPress={submission.proofType === 'video' ? togglePlayPause : undefined}>
            {submission.videoUrl ? (
              submission.proofType === 'screenshot' ? (
                // Screenshot/Image display
                <>
                  <Image
                    source={{ uri: submission.videoUrl }}
                    style={styles.screenshot}
                    resizeMode="contain"
                    onLoadStart={() => setIsLoading(true)}
                    onLoadEnd={() => setIsLoading(false)}
                    onError={() => {
                      setError('Failed to load image');
                      setIsLoading(false);
                    }}
                  />

                  {/* Loading Indicator */}
                  {isLoading && (
                    <View style={styles.loadingOverlay}>
                      <ActivityIndicator size="large" color="#FFFFFF" />
                    </View>
                  )}

                  {/* Error State */}
                  {error && (
                    <View style={styles.errorOverlay}>
                      <Icon name="image" size={48} color="rgba(255,255,255,0.5)" strokeWidth={1} />
                      <Text style={styles.errorText}>{error}</Text>
                    </View>
                  )}
                </>
              ) : (
                // Video display
                <>
                  <Video
                    ref={videoRef}
                    source={{ uri: submission.videoUrl }}
                    style={styles.video}
                    resizeMode={ResizeMode.CONTAIN}
                    shouldPlay={true}
                    isLooping={true}
                    onPlaybackStatusUpdate={handlePlaybackStatusUpdate}
                    onError={(e) => {
                      console.error('Video error:', e);
                      setError('Failed to load video');
                      setIsLoading(false);
                    }}
                  />

                  {/* Loading Indicator */}
                  {isLoading && (
                    <View style={styles.loadingOverlay}>
                      <ActivityIndicator size="large" color="#FFFFFF" />
                    </View>
                  )}

                  {/* Play/Pause Indicator */}
                  {!isLoading && !isPlaying && (
                    <View style={styles.playOverlay}>
                      <View style={styles.playButton}>
                        <Icon name="play" size={40} color="#FFFFFF" strokeWidth={1.5} />
                      </View>
                    </View>
                  )}

                  {/* Error State */}
                  {error && (
                    <View style={styles.errorOverlay}>
                      <Icon name="video" size={48} color="rgba(255,255,255,0.5)" strokeWidth={1} />
                      <Text style={styles.errorText}>{error}</Text>
                    </View>
                  )}
                </>
              )
            ) : (
              <View style={styles.noVideoContainer}>
                <Icon name="image" size={64} color="rgba(255,255,255,0.3)" strokeWidth={1} />
                <Text style={styles.noVideoText}>No media available</Text>
                {submission.autoCompleted && (
                  <Text style={styles.autoCompletedText}>Auto-completed challenge</Text>
                )}
              </View>
            )}
          </Pressable>

          {/* Challenge Info */}
          <View style={[styles.infoContainer, { paddingBottom: insets.bottom + 20 }]}>
            <View style={styles.infoContent}>
              {/* Challenge Icon and Name */}
              <View style={styles.challengeHeader}>
                <View style={styles.challengeIconContainer}>
                  <Icon
                    name={getIconFromEmoji(submission.challengeIcon || '🏆')}
                    size={28}
                    color="#FFFFFF"
                    strokeWidth={1.5}
                  />
                </View>
                <View style={styles.challengeInfo}>
                  <Text style={styles.challengeName}>{submission.challengeName}</Text>
                  <Text style={styles.resultValue}>{submission.resultValue}</Text>
                </View>
              </View>

              {/* Meta Info */}
              <View style={styles.metaInfo}>
                {userName && (
                  <View style={styles.metaItem}>
                    <Icon name="user" size={14} color={Theme.colors.text.muted} strokeWidth={1.5} />
                    <Text style={styles.metaText}>{userName}</Text>
                  </View>
                )}
                <View style={styles.metaItem}>
                  <Icon name="calendar" size={14} color={Theme.colors.text.muted} strokeWidth={1.5} />
                  <Text style={styles.metaText}>{formatDate(reviewDate)}</Text>
                </View>
              </View>

              {/* Share Button */}
              {showShareButton && onShare && submission.status === 'approved' && (
                <Pressable
                  style={({ pressed }) => [
                    styles.shareButton,
                    pressed && styles.shareButtonPressed,
                  ]}
                  onPress={() => onShare(submission)}>
                  <Icon name="share" size={20} color={Theme.colors.text.inverse} strokeWidth={2} />
                  <Text style={styles.shareButtonText}>SHARE</Text>
                </Pressable>
              )}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  videoContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  closeButton: {
    position: 'absolute',
    right: 20,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  videoWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  video: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.6,
  },
  screenshot: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.6,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  playButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: 6,
  },
  errorOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  errorText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.base,
    color: 'rgba(255, 255, 255, 0.7)',
  },
  noVideoContainer: {
    alignItems: 'center',
    gap: 16,
  },
  noVideoText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.lg,
    color: 'rgba(255, 255, 255, 0.5)',
  },
  autoCompletedText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: 'rgba(255, 255, 255, 0.3)',
  },
  infoContainer: {
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  infoContent: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: Theme.radius.lg,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  challengeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 16,
  },
  challengeIconContainer: {
    width: 52,
    height: 52,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  challengeInfo: {
    flex: 1,
  },
  challengeName: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.lg,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  resultValue: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xl,
    color: Theme.colors.accent,
    letterSpacing: 1,
  },
  metaInfo: {
    flexDirection: 'row',
    gap: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  metaText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.accent,
    paddingVertical: 14,
    borderRadius: Theme.radius.md,
    marginTop: 16,
    gap: 10,
  },
  shareButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  shareButtonText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.inverse,
    letterSpacing: Theme.typography.tracking.widest,
  },
});
