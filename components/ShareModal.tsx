import { useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  Dimensions,
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BADGE_WIDTH = SCREEN_WIDTH - 48;

type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced' | 'Elite';

interface CompletedChallenge {
  name: string;
  icon: string;
  category: string;
  difficulty: Difficulty;
  metric: string;
  completedValue: string;
  completedAt: Date;
  videoUrl?: string;
}

interface ShareModalProps {
  visible: boolean;
  onClose: () => void;
  challenge: CompletedChallenge | null;
}

const getBrandedMessage = (challengeName: string) => {
  return `I just completed ${challengeName} on Type3! 🔥💪 #Type3 #FitnessChallenge #ChallengeAccepted`;
};

const difficultyGradients: Record<Difficulty, [string, string, string]> = {
  Beginner: ['#22c55e', '#16a34a', '#15803d'],
  Intermediate: ['#3b82f6', '#2563eb', '#1d4ed8'],
  Advanced: ['#f97316', '#ea580c', '#c2410c'],
  Elite: ['#ef4444', '#dc2626', '#b91c1c'],
};

function AchievementBadge({ challenge }: { challenge: CompletedChallenge }) {
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <View style={styles.badgeContainer}>
      <LinearGradient
        colors={['#0a1628', '#0d1f3c', '#050d18']}
        style={styles.badgeBackground}>

        {/* Decorative elements */}
        <View style={styles.decorTop} />
        <View style={styles.decorBottom} />

        {/* Header */}
        <View style={styles.badgeHeader}>
          <Text style={styles.achievementLabel}>CHALLENGE COMPLETED</Text>
          <View style={styles.starRow}>
            <Text style={styles.star}>★</Text>
            <Text style={styles.star}>★</Text>
            <Text style={styles.star}>★</Text>
          </View>
        </View>

        {/* Main Icon */}
        <View style={styles.iconWrapper}>
          <LinearGradient
            colors={difficultyGradients[challenge.difficulty]}
            style={styles.iconGradient}>
            <Text style={styles.mainIcon}>{challenge.icon}</Text>
          </LinearGradient>
          <View style={styles.iconGlow} />
        </View>

        {/* Challenge Name */}
        <Text style={styles.challengeName}>{challenge.name}</Text>

        {/* Result */}
        <View style={styles.resultContainer}>
          <LinearGradient
            colors={['rgba(255,68,68,0.2)', 'rgba(255,68,68,0.1)']}
            style={styles.resultGradient}>
            <Text style={styles.resultLabel}>RESULT</Text>
            <Text style={styles.resultValue}>{challenge.completedValue}</Text>
          </LinearGradient>
        </View>

        {/* Difficulty Badge */}
        <LinearGradient
          colors={difficultyGradients[challenge.difficulty]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.difficultyBadge}>
          <Text style={styles.difficultyText}>{challenge.difficulty.toUpperCase()} LEVEL</Text>
        </LinearGradient>

        {/* Date */}
        <Text style={styles.dateText}>{formatDate(challenge.completedAt)}</Text>

        {/* Footer */}
        <View style={styles.badgeFooter}>
          <View style={styles.divider} />
          <View style={styles.appBranding}>
            <Text style={styles.completedOn}>Completed on</Text>
            <Text style={styles.appName}>TYPE3</Text>
            <Text style={styles.tagline}>100 Challenges • Climb The Leaderboard</Text>
          </View>
          <View style={styles.ctaContainer}>
            <Text style={styles.ctaText}>Download now & start your journey</Text>
          </View>
        </View>
      </LinearGradient>
    </View>
  );
}

export default function ShareModal({ visible, onClose, challenge }: ShareModalProps) {
  const viewShotRef = useRef<ViewShot>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [sharingPlatform, setSharingPlatform] = useState<string | null>(null);

  const captureImage = async (): Promise<string | null> => {
    if (!viewShotRef.current?.capture) return null;
    try {
      const uri = await viewShotRef.current.capture();
      return uri;
    } catch (error) {
      console.error('Error capturing image:', error);
      return null;
    }
  };

  const saveToMediaLibrary = async (uri: string): Promise<string | null> => {
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please allow access to save images to your photo library.');
        return null;
      }

      const asset = await MediaLibrary.createAssetAsync(uri);
      return asset.uri;
    } catch (error) {
      console.error('Error saving to library:', error);
      return null;
    }
  };

  const copyMessageToClipboard = async () => {
    if (!challenge) return;
    const message = getBrandedMessage(challenge.name);
    await Clipboard.setStringAsync(message);
  };

  const handleInstagramStories = async () => {
    if (!challenge) return;
    setSharingPlatform('instagram');
    setIsSharing(true);

    try {
      const imageUri = await captureImage();
      if (!imageUri) {
        Alert.alert('Error', 'Failed to create share image');
        return;
      }

      // Save image to camera roll first (required for Instagram)
      const savedUri = await saveToMediaLibrary(imageUri);
      if (!savedUri) {
        return;
      }

      // Copy message to clipboard
      await copyMessageToClipboard();

      // Try to open Instagram Stories
      const instagramUrl = 'instagram-stories://share';
      const canOpen = await Linking.canOpenURL(instagramUrl);

      if (canOpen) {
        // On iOS, we can pass the image via the URL scheme
        if (Platform.OS === 'ios') {
          await Linking.openURL(instagramUrl);
        } else {
          await Linking.openURL(instagramUrl);
        }
        Alert.alert(
          'Image Saved!',
          'Your achievement badge has been saved to your photos. The caption has been copied to your clipboard - paste it in your story!',
          [{ text: 'OK' }]
        );
      } else {
        // Instagram not installed, offer to open App Store
        Alert.alert(
          'Instagram Not Found',
          'Your achievement badge has been saved to your photos. Install Instagram to share it to your Stories!',
          [
            { text: 'OK' },
            {
              text: 'Get Instagram',
              onPress: () => {
                const storeUrl = Platform.OS === 'ios'
                  ? 'https://apps.apple.com/app/instagram/id389801252'
                  : 'https://play.google.com/store/apps/details?id=com.instagram.android';
                Linking.openURL(storeUrl);
              },
            },
          ]
        );
      }
    } catch (error) {
      console.error('Instagram share error:', error);
      Alert.alert('Error', 'Failed to share to Instagram Stories');
    } finally {
      setIsSharing(false);
      setSharingPlatform(null);
    }
  };

  const handleTikTok = async () => {
    if (!challenge) return;
    setSharingPlatform('tiktok');
    setIsSharing(true);

    try {
      const imageUri = await captureImage();
      if (!imageUri) {
        Alert.alert('Error', 'Failed to create share image');
        return;
      }

      // Save image to camera roll
      const savedUri = await saveToMediaLibrary(imageUri);
      if (!savedUri) {
        return;
      }

      // Copy message to clipboard
      await copyMessageToClipboard();

      // Try to open TikTok
      const tiktokUrl = 'tiktok://';
      const canOpen = await Linking.canOpenURL(tiktokUrl);

      if (canOpen) {
        await Linking.openURL(tiktokUrl);
        Alert.alert(
          'Image Saved!',
          'Your achievement badge has been saved to your photos. The caption has been copied to your clipboard - paste it when posting!',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert(
          'TikTok Not Found',
          'Your achievement badge has been saved to your photos. Install TikTok to share your achievement!',
          [
            { text: 'OK' },
            {
              text: 'Get TikTok',
              onPress: () => {
                const storeUrl = Platform.OS === 'ios'
                  ? 'https://apps.apple.com/app/tiktok/id835599320'
                  : 'https://play.google.com/store/apps/details?id=com.zhiliaoapp.musically';
                Linking.openURL(storeUrl);
              },
            },
          ]
        );
      }
    } catch (error) {
      console.error('TikTok share error:', error);
      Alert.alert('Error', 'Failed to share to TikTok');
    } finally {
      setIsSharing(false);
      setSharingPlatform(null);
    }
  };

  const handleGeneralShare = async () => {
    if (!challenge) return;
    setSharingPlatform('general');
    setIsSharing(true);

    try {
      const imageUri = await captureImage();
      if (!imageUri) {
        Alert.alert('Error', 'Failed to create share image');
        return;
      }

      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        // Copy message to clipboard before sharing
        await copyMessageToClipboard();

        await Sharing.shareAsync(imageUri, {
          mimeType: 'image/png',
          dialogTitle: getBrandedMessage(challenge.name),
          UTI: 'public.png',
        });
      } else {
        Alert.alert('Error', 'Sharing is not available on this device');
      }
    } catch (error) {
      console.error('General share error:', error);
      Alert.alert('Error', 'Failed to share');
    } finally {
      setIsSharing(false);
      setSharingPlatform(null);
    }
  };

  if (!challenge) return null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <LinearGradient
            colors={['#1a1a2e', '#16213e', '#0f0f1a']}
            style={styles.modalGradient}>

            {/* Close Button */}
            <Pressable onPress={onClose} style={styles.closeButton}>
              <Text style={styles.closeText}>✕</Text>
            </Pressable>

            {/* Title */}
            <Text style={styles.modalTitle}>Share Your Achievement</Text>
            <Text style={styles.modalSubtitle}>Let the world know you crushed it</Text>

            {/* Achievement Badge Preview */}
            <View style={styles.previewContainer}>
              <ViewShot
                ref={viewShotRef}
                options={{ format: 'png', quality: 1 }}
                style={styles.viewShot}>
                <AchievementBadge challenge={challenge} />
              </ViewShot>
            </View>

            {/* Share Buttons */}
            <View style={styles.shareButtons}>
              <Pressable
                style={({ pressed }) => [
                  styles.shareButton,
                  styles.instagramButton,
                  pressed && styles.shareButtonPressed,
                  isSharing && sharingPlatform === 'instagram' && styles.shareButtonLoading,
                ]}
                onPress={handleInstagramStories}
                disabled={isSharing}>
                {isSharing && sharingPlatform === 'instagram' ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <Text style={styles.shareButtonIcon}>📸</Text>
                    <Text style={styles.shareButtonText}>Stories</Text>
                  </>
                )}
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.shareButton,
                  styles.tiktokButton,
                  pressed && styles.shareButtonPressed,
                  isSharing && sharingPlatform === 'tiktok' && styles.shareButtonLoading,
                ]}
                onPress={handleTikTok}
                disabled={isSharing}>
                {isSharing && sharingPlatform === 'tiktok' ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <>
                    <Text style={styles.shareButtonIcon}>🎵</Text>
                    <Text style={styles.shareButtonText}>TikTok</Text>
                  </>
                )}
              </Pressable>
            </View>

            {/* General Share */}
            <Pressable
              style={({ pressed }) => [
                styles.generalShareButton,
                pressed && styles.shareButtonPressed,
              ]}
              onPress={handleGeneralShare}
              disabled={isSharing}>
              {isSharing && sharingPlatform === 'general' ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Text style={styles.generalShareIcon}>↗</Text>
                  <Text style={styles.generalShareText}>More Options</Text>
                </>
              )}
            </Pressable>

            {/* Caption hint */}
            <Text style={styles.captionHint}>
              Caption will be copied to clipboard automatically
            </Text>
          </LinearGradient>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  modalGradient: {
    padding: 24,
    paddingBottom: 40,
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  closeText: {
    color: '#fff',
    fontSize: 18,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginTop: 8,
  },
  modalSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.5)',
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 20,
  },
  previewContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  viewShot: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  shareButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 16,
  },
  shareButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 70,
  },
  shareButtonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  shareButtonLoading: {
    opacity: 0.7,
  },
  instagramButton: {
    backgroundColor: '#E4405F',
    borderWidth: 0,
  },
  tiktokButton: {
    backgroundColor: '#000000',
    borderWidth: 1,
    borderColor: '#69C9D0',
  },
  shareButtonIcon: {
    fontSize: 24,
    marginBottom: 6,
  },
  shareButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  generalShareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  generalShareIcon: {
    fontSize: 18,
    color: '#fff',
  },
  generalShareText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },

  // Achievement Badge Styles
  badgeContainer: {
    width: BADGE_WIDTH,
    borderRadius: 20,
    overflow: 'hidden',
  },
  badgeBackground: {
    padding: 24,
    alignItems: 'center',
  },
  decorTop: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,68,68,0.15)',
  },
  decorBottom: {
    position: 'absolute',
    bottom: -30,
    left: -30,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(68,136,255,0.1)',
  },
  badgeHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  achievementLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FF4444',
    letterSpacing: 3,
    marginBottom: 8,
  },
  starRow: {
    flexDirection: 'row',
    gap: 4,
  },
  star: {
    fontSize: 16,
    color: '#FFD700',
  },
  iconWrapper: {
    position: 'relative',
    marginBottom: 16,
  },
  iconGradient: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconGlow: {
    position: 'absolute',
    top: -10,
    left: -10,
    right: -10,
    bottom: -10,
    borderRadius: 60,
    backgroundColor: 'rgba(255,68,68,0.2)',
    zIndex: -1,
  },
  mainIcon: {
    fontSize: 48,
  },
  challengeName: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 16,
  },
  resultContainer: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
  },
  resultGradient: {
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,68,68,0.3)',
    borderRadius: 16,
  },
  resultLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: 2,
    marginBottom: 4,
  },
  resultValue: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FF6666',
  },
  difficultyBadge: {
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20,
    marginBottom: 12,
  },
  difficultyText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 2,
  },
  dateText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.4)',
    marginBottom: 20,
  },
  badgeFooter: {
    width: '100%',
    alignItems: 'center',
  },
  divider: {
    width: '80%',
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginBottom: 16,
  },
  appBranding: {
    alignItems: 'center',
    marginBottom: 12,
  },
  completedOn: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.4)',
    marginBottom: 4,
  },
  appName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 4,
  },
  tagline: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.4)',
    marginTop: 4,
  },
  ctaContainer: {
    backgroundColor: 'rgba(255,68,68,0.2)',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,68,68,0.3)',
  },
  ctaText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FF6666',
    letterSpacing: 0.5,
  },
  captionHint: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.4)',
    textAlign: 'center',
    marginTop: 12,
  },
});
