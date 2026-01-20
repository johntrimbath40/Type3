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
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import * as MediaLibrary from 'expo-media-library';
import { Theme } from '@/constants/theme';
import { Icon } from '@/components/Icon';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Instagram story ratio is 9:16
const STORY_WIDTH = SCREEN_WIDTH - 48;
const STORY_HEIGHT = (STORY_WIDTH * 16) / 9;

export interface ShareableChallenge {
  name: string;
  icon: string;
  category: string;
  resultValue: string;
  completedAt: Date;
  userName: string;
}

interface ShareModalProps {
  visible: boolean;
  onClose: () => void;
  challenge: ShareableChallenge | null;
}

const getBrandedMessage = (challengeName: string, userName: string) => {
  return `${userName} just completed ${challengeName} on Type3! 💪🔥 #Type3 #FitnessChallenge #ChallengeAccepted`;
};

function AchievementCard({ challenge }: { challenge: ShareableChallenge }) {
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  };

  return (
    <View style={styles.cardContainer}>
      {/* Pure black background */}
      <View style={styles.cardBackground}>
        {/* Subtle border accent */}
        <View style={styles.cardBorder}>
          {/* Top Section - Logo */}
          <View style={styles.logoSection}>
            <Text style={styles.logoText}>TYPE3</Text>
            <View style={styles.logoUnderline} />
          </View>

          {/* Middle Section - Challenge Info */}
          <View style={styles.challengeSection}>
            <View style={styles.completedBadge}>
              <Text style={styles.completedText}>CHALLENGE COMPLETED</Text>
            </View>

            <Text style={styles.challengeName}>
              {challenge.resultValue}
            </Text>
            <Text style={styles.challengeSubtitle}>
              {challenge.name.toUpperCase()}
            </Text>

            <View style={styles.dividerLine} />

            <View style={styles.userSection}>
              <Text style={styles.completedByLabel}>COMPLETED BY</Text>
              <Text style={styles.userName}>{challenge.userName}</Text>
            </View>

            <Text style={styles.dateText}>{formatDate(challenge.completedAt)}</Text>
          </View>

          {/* Bottom Section - CTA */}
          <View style={styles.ctaSection}>
            <View style={styles.ctaDivider} />
            <Text style={styles.ctaText}>DOWNLOAD TYPE3</Text>
            <Text style={styles.tagline}>100 Challenges • Prove Yourself</Text>
          </View>
        </View>
      </View>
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
    const message = getBrandedMessage(challenge.name, challenge.userName);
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
        await Linking.openURL(instagramUrl);
        Alert.alert(
          'Image Saved!',
          'Your achievement has been saved to your photos. The caption has been copied to your clipboard!',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert(
          'Instagram Not Found',
          'Your achievement has been saved to your photos. Install Instagram to share it to your Stories!',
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

  const handleSaveToPhotos = async () => {
    if (!challenge) return;
    setSharingPlatform('save');
    setIsSharing(true);

    try {
      const imageUri = await captureImage();
      if (!imageUri) {
        Alert.alert('Error', 'Failed to create image');
        return;
      }

      const savedUri = await saveToMediaLibrary(imageUri);
      if (savedUri) {
        await copyMessageToClipboard();
        Alert.alert(
          'Saved!',
          'Your achievement has been saved to your photos. Caption copied to clipboard!',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Save error:', error);
      Alert.alert('Error', 'Failed to save image');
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
        await copyMessageToClipboard();
        await Sharing.shareAsync(imageUri, {
          mimeType: 'image/png',
          dialogTitle: 'Share Achievement',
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
      animationType="fade"
      transparent={true}
      onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View style={styles.modalContent}>
          {/* Close Button */}
          <Pressable
            onPress={onClose}
            style={({ pressed }) => [styles.closeButton, pressed && { opacity: 0.7 }]}>
            <Icon name="x" size={20} color={Theme.colors.text.primary} strokeWidth={1.5} />
          </Pressable>

          {/* Title */}
          <Text style={styles.modalTitle}>SHARE ACHIEVEMENT</Text>
          <View style={styles.titleUnderline} />

          {/* Achievement Card Preview (scaled down for preview) */}
          <View style={styles.previewContainer}>
            <View style={styles.previewWrapper}>
              <ViewShot
                ref={viewShotRef}
                options={{ format: 'png', quality: 1 }}
                style={styles.viewShot}>
                <AchievementCard challenge={challenge} />
              </ViewShot>
            </View>
          </View>

          {/* Share Buttons */}
          <View style={styles.shareButtons}>
            <Pressable
              style={({ pressed }) => [
                styles.shareButton,
                pressed && { opacity: 0.8 },
                isSharing && sharingPlatform === 'instagram' && { opacity: 0.5 },
              ]}
              onPress={handleInstagramStories}
              disabled={isSharing}>
              {isSharing && sharingPlatform === 'instagram' ? (
                <ActivityIndicator color={Theme.colors.text.primary} size="small" />
              ) : (
                <>
                  <Icon name="instagram" size={20} color={Theme.colors.text.primary} strokeWidth={1.5} />
                  <Text style={styles.shareButtonText}>Instagram</Text>
                </>
              )}
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.shareButton,
                pressed && { opacity: 0.8 },
                isSharing && sharingPlatform === 'save' && { opacity: 0.5 },
              ]}
              onPress={handleSaveToPhotos}
              disabled={isSharing}>
              {isSharing && sharingPlatform === 'save' ? (
                <ActivityIndicator color={Theme.colors.text.primary} size="small" />
              ) : (
                <>
                  <Icon name="download" size={20} color={Theme.colors.text.primary} strokeWidth={1.5} />
                  <Text style={styles.shareButtonText}>Save</Text>
                </>
              )}
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.shareButton,
                pressed && { opacity: 0.8 },
                isSharing && sharingPlatform === 'general' && { opacity: 0.5 },
              ]}
              onPress={handleGeneralShare}
              disabled={isSharing}>
              {isSharing && sharingPlatform === 'general' ? (
                <ActivityIndicator color={Theme.colors.text.primary} size="small" />
              ) : (
                <>
                  <Icon name="share" size={20} color={Theme.colors.text.primary} strokeWidth={1.5} />
                  <Text style={styles.shareButtonText}>More</Text>
                </>
              )}
            </Pressable>
          </View>

          <Text style={styles.captionHint}>Caption will be copied to clipboard</Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
  },
  modalContent: {
    width: SCREEN_WIDTH - 32,
    maxWidth: 400,
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 24,
    alignItems: 'center',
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
  modalTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.lg,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.widest,
    marginTop: 8,
  },
  titleUnderline: {
    width: 40,
    height: 1,
    backgroundColor: Theme.colors.accent,
    marginVertical: 16,
  },
  previewContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  previewWrapper: {
    transform: [{ scale: 0.45 }],
    marginVertical: -STORY_HEIGHT * 0.275,
  },
  viewShot: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  shareButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  shareButton: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Theme.colors.cardElevated,
    paddingVertical: 16,
    borderRadius: Theme.radius.md,
    gap: 8,
    ...Theme.borders.thin,
  },
  shareButtonText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.secondary,
    letterSpacing: Theme.typography.tracking.wide,
  },
  captionHint: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    marginTop: 16,
  },

  // Achievement Card Styles (9:16 ratio for Instagram stories)
  cardContainer: {
    width: STORY_WIDTH,
    height: STORY_HEIGHT,
  },
  cardBackground: {
    flex: 1,
    backgroundColor: '#000000',
  },
  cardBorder: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    margin: 16,
    justifyContent: 'space-between',
    paddingVertical: 40,
    paddingHorizontal: 24,
  },
  logoSection: {
    alignItems: 'center',
  },
  logoText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 48,
    color: '#FFFFFF',
    letterSpacing: 12,
  },
  logoUnderline: {
    width: 60,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    marginTop: 16,
  },
  challengeSection: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  completedBadge: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20,
    marginBottom: 32,
  },
  completedText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    letterSpacing: 4,
  },
  challengeName: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 56,
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 2,
    marginBottom: 8,
  },
  challengeSubtitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.5)',
    textAlign: 'center',
    letterSpacing: 6,
    marginBottom: 40,
  },
  dividerLine: {
    width: 40,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginBottom: 40,
  },
  userSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  completedByLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.4)',
    letterSpacing: 4,
    marginBottom: 8,
  },
  userName: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: 24,
    color: '#FFFFFF',
    letterSpacing: 2,
  },
  dateText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.3)',
    letterSpacing: 2,
  },
  ctaSection: {
    alignItems: 'center',
  },
  ctaDivider: {
    width: 40,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 24,
  },
  ctaText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    letterSpacing: 6,
    marginBottom: 8,
  },
  tagline: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.3)',
    letterSpacing: 2,
  },
});
