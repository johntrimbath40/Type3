import { useRef, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  Dimensions,
  ActivityIndicator,
  Linking,
  Platform,
} from 'react-native';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import * as MediaLibrary from 'expo-media-library';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from '@/constants/theme';
import { Icon, getIconFromEmoji } from '@/components/Icon';
import { useAlert } from '@/context/AlertContext';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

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
  userLevel?: number;
  difficulty?: string;
}

interface ShareModalProps {
  visible: boolean;
  onClose: () => void;
  challenge: ShareableChallenge | null;
  fullScreen?: boolean;
}

const getBrandedMessage = (challengeName: string, userName: string) => {
  return `${userName} just completed ${challengeName} on Type3! 💪🔥 #Type3 #FitnessChallenge #ChallengeAccepted`;
};

function AchievementCard({ challenge }: { challenge: ShareableChallenge }) {
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).toUpperCase();
  };

  const iconName = getIconFromEmoji(challenge.icon);
  const userLevel = challenge.userLevel || 1;

  return (
    <View style={cardStyles.cardContainer}>
      {/* Pure black background with subtle gradient overlay */}
      <View style={cardStyles.cardBackground}>
        {/* Subtle corner accents */}
        <View style={cardStyles.cornerTL} />
        <View style={cardStyles.cornerTR} />
        <View style={cardStyles.cornerBL} />
        <View style={cardStyles.cornerBR} />

        {/* Content container */}
        <View style={cardStyles.contentContainer}>
          {/* Top Section - Logo */}
          <View style={cardStyles.logoSection}>
            <Text style={cardStyles.logoText}>TYPE3</Text>
            <View style={cardStyles.logoAccent} />
          </View>

          {/* Verified Badge */}
          <View style={cardStyles.verifiedSection}>
            <View style={cardStyles.verifiedBadge}>
              <Icon name="check-circle" size={16} color="#22c55e" strokeWidth={2} />
              <Text style={cardStyles.verifiedText}>VERIFIED</Text>
            </View>
          </View>

          {/* Challenge Icon */}
          <View style={cardStyles.iconSection}>
            <View style={cardStyles.iconOuterRing}>
              <View style={cardStyles.iconInnerRing}>
                <Icon
                  name={iconName}
                  size={48}
                  color="#FFFFFF"
                  strokeWidth={1.5}
                />
              </View>
            </View>
          </View>

          {/* Result Section */}
          <View style={cardStyles.resultSection}>
            <Text style={cardStyles.resultValue}>{challenge.resultValue}</Text>
            <View style={cardStyles.challengeNameContainer}>
              <View style={cardStyles.challengeNameLine} />
              <Text style={cardStyles.challengeName}>{challenge.name.toUpperCase()}</Text>
              <View style={cardStyles.challengeNameLine} />
            </View>
          </View>

          {/* Category Badge */}
          <View style={cardStyles.categorySection}>
            <View style={cardStyles.categoryBadge}>
              <Text style={cardStyles.categoryText}>{challenge.category.toUpperCase()}</Text>
              {challenge.difficulty && (
                <>
                  <View style={cardStyles.categoryDivider} />
                  <Text style={cardStyles.difficultyText}>{challenge.difficulty.toUpperCase()}</Text>
                </>
              )}
            </View>
          </View>

          {/* User Section */}
          <View style={cardStyles.userSection}>
            <View style={cardStyles.userDivider} />
            <View style={cardStyles.userInfo}>
              <Text style={cardStyles.completedByLabel}>ACHIEVED BY</Text>
              <Text style={cardStyles.userName}>{challenge.userName}</Text>
              <View style={cardStyles.levelBadge}>
                <Text style={cardStyles.levelText}>LEVEL {userLevel}</Text>
              </View>
            </View>
            <Text style={cardStyles.dateText}>{formatDate(challenge.completedAt)}</Text>
          </View>

          {/* Bottom CTA Section */}
          <View style={cardStyles.ctaSection}>
            <View style={cardStyles.ctaDividerContainer}>
              <View style={cardStyles.ctaDividerLine} />
              <View style={cardStyles.ctaDividerDot} />
              <View style={cardStyles.ctaDividerLine} />
            </View>
            <Text style={cardStyles.ctaText}>100 CHALLENGES • PROVE YOURSELF</Text>
            <Text style={cardStyles.downloadText}>TYPE3 APP</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

export default function ShareModal({ visible, onClose, challenge, fullScreen = false }: ShareModalProps) {
  const viewShotRef = useRef<ViewShot>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [sharingPlatform, setSharingPlatform] = useState<string | null>(null);
  const { showAlert, showError, showSuccess } = useAlert();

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
        showError('Permission Required', 'Please allow access to save images to your photo library.');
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
        showError('Error', 'Failed to create share image');
        return;
      }

      const savedUri = await saveToMediaLibrary(imageUri);
      if (!savedUri) {
        return;
      }

      await copyMessageToClipboard();

      const instagramUrl = 'instagram-stories://share';
      const canOpen = await Linking.canOpenURL(instagramUrl);

      if (canOpen) {
        await Linking.openURL(instagramUrl);
        showSuccess('Image Saved!', 'Your achievement has been saved to your photos. The caption has been copied to your clipboard!');
      } else {
        showAlert({
          title: 'Instagram Not Found',
          message: 'Your achievement has been saved to your photos. Install Instagram to share it to your Stories!',
          type: 'info',
          buttons: [
            { text: 'OK', style: 'cancel' },
            {
              text: 'Get Instagram',
              onPress: () => {
                const storeUrl = Platform.OS === 'ios'
                  ? 'https://apps.apple.com/app/instagram/id389801252'
                  : 'https://play.google.com/store/apps/details?id=com.instagram.android';
                Linking.openURL(storeUrl);
              },
            },
          ],
        });
      }
    } catch (error) {
      console.error('Instagram share error:', error);
      showError('Error', 'Failed to share to Instagram Stories');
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
        showError('Error', 'Failed to create image');
        return;
      }

      const savedUri = await saveToMediaLibrary(imageUri);
      if (savedUri) {
        await copyMessageToClipboard();
        showSuccess('Saved!', 'Your achievement has been saved to your photos. Caption copied to clipboard!');
      }
    } catch (error) {
      console.error('Save error:', error);
      showError('Error', 'Failed to save image');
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
        showError('Error', 'Failed to create share image');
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
        showError('Error', 'Sharing is not available on this device');
      }
    } catch (error) {
      console.error('General share error:', error);
      showError('Error', 'Failed to share');
    } finally {
      setIsSharing(false);
      setSharingPlatform(null);
    }
  };

  if (!challenge) return null;

  // Full screen celebration mode
  if (fullScreen) {
    return (
      <Modal
        visible={visible}
        animationType="fade"
        transparent={false}
        onRequestClose={onClose}>
        <View style={styles.fullScreenContainer}>
          {/* Background */}
          <View style={styles.fullScreenBackground} />

          {/* Close Button */}
          <Animated.View entering={FadeIn.delay(300)} style={styles.fullScreenCloseContainer}>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.fullScreenCloseButton, pressed && { opacity: 0.7 }]}>
              <Icon name="x" size={24} color={Theme.colors.text.primary} strokeWidth={1.5} />
            </Pressable>
          </Animated.View>

          {/* Title */}
          <Animated.View entering={FadeInDown.delay(100).duration(500)} style={styles.fullScreenTitleSection}>
            <Text style={styles.fullScreenCelebrate}>ACHIEVEMENT UNLOCKED</Text>
            <View style={styles.fullScreenTitleUnderline} />
          </Animated.View>

          {/* Achievement Card */}
          <Animated.View entering={FadeInUp.delay(200).duration(600)} style={styles.fullScreenCardContainer}>
            <View style={styles.fullScreenCardWrapper}>
              <ViewShot
                ref={viewShotRef}
                options={{ format: 'png', quality: 1 }}
                style={styles.viewShot}>
                <AchievementCard challenge={challenge} />
              </ViewShot>
            </View>
          </Animated.View>

          {/* Share Section */}
          <Animated.View entering={FadeInUp.delay(400).duration(500)} style={styles.fullScreenShareSection}>
            <Text style={styles.sharePromptText}>Share your achievement</Text>

            {/* Share Buttons */}
            <View style={styles.shareButtonsRow}>
              <Pressable
                style={({ pressed }) => [
                  styles.shareButtonLarge,
                  pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
                  isSharing && sharingPlatform === 'instagram' && { opacity: 0.5 },
                ]}
                onPress={handleInstagramStories}
                disabled={isSharing}>
                {isSharing && sharingPlatform === 'instagram' ? (
                  <ActivityIndicator color={Theme.colors.text.primary} size="small" />
                ) : (
                  <>
                    <View style={styles.shareButtonIconBg}>
                      <Icon name="instagram" size={24} color={Theme.colors.text.primary} strokeWidth={1.5} />
                    </View>
                    <Text style={styles.shareButtonLargeText}>Instagram</Text>
                  </>
                )}
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.shareButtonLarge,
                  pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
                  isSharing && sharingPlatform === 'general' && { opacity: 0.5 },
                ]}
                onPress={handleGeneralShare}
                disabled={isSharing}>
                {isSharing && sharingPlatform === 'general' ? (
                  <ActivityIndicator color={Theme.colors.text.primary} size="small" />
                ) : (
                  <>
                    <View style={styles.shareButtonIconBg}>
                      <Icon name="share" size={24} color={Theme.colors.text.primary} strokeWidth={1.5} />
                    </View>
                    <Text style={styles.shareButtonLargeText}>Share</Text>
                  </>
                )}
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.shareButtonLarge,
                  pressed && { opacity: 0.8, transform: [{ scale: 0.98 }] },
                  isSharing && sharingPlatform === 'save' && { opacity: 0.5 },
                ]}
                onPress={handleSaveToPhotos}
                disabled={isSharing}>
                {isSharing && sharingPlatform === 'save' ? (
                  <ActivityIndicator color={Theme.colors.text.primary} size="small" />
                ) : (
                  <>
                    <View style={styles.shareButtonIconBg}>
                      <Icon name="download" size={24} color={Theme.colors.text.primary} strokeWidth={1.5} />
                    </View>
                    <Text style={styles.shareButtonLargeText}>Save</Text>
                  </>
                )}
              </Pressable>
            </View>

            {/* Skip Button */}
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.skipButton, pressed && { opacity: 0.6 }]}>
              <Text style={styles.skipButtonText}>Maybe Later</Text>
            </Pressable>
          </Animated.View>
        </View>
      </Modal>
    );
  }

  // Regular modal mode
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

// Card styles for the achievement card (separate for clarity)
const cardStyles = StyleSheet.create({
  cardContainer: {
    width: STORY_WIDTH,
    height: STORY_HEIGHT,
  },
  cardBackground: {
    flex: 1,
    backgroundColor: '#000000',
    position: 'relative',
  },
  // Corner accents
  cornerTL: {
    position: 'absolute',
    top: 20,
    left: 20,
    width: 40,
    height: 40,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  cornerTR: {
    position: 'absolute',
    top: 20,
    right: 20,
    width: 40,
    height: 40,
    borderTopWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  cornerBL: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    width: 40,
    height: 40,
    borderBottomWidth: 1,
    borderLeftWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  cornerBR: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 40,
    height: 40,
    borderBottomWidth: 1,
    borderRightWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  contentContainer: {
    flex: 1,
    paddingVertical: 48,
    paddingHorizontal: 32,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  // Logo section
  logoSection: {
    alignItems: 'center',
  },
  logoText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 32,
    color: '#FFFFFF',
    letterSpacing: 12,
  },
  logoAccent: {
    width: 40,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    marginTop: 12,
  },
  // Verified section
  verifiedSection: {
    alignItems: 'center',
    marginTop: -8,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(34, 197, 94, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.3)',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    gap: 8,
  },
  verifiedText: {
    fontFamily: Theme.typography.fontFamily.medium,
    fontSize: 12,
    color: '#22c55e',
    letterSpacing: 3,
  },
  // Icon section
  iconSection: {
    alignItems: 'center',
    marginVertical: 8,
  },
  iconOuterRing: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconInnerRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Result section
  resultSection: {
    alignItems: 'center',
    marginVertical: 8,
  },
  resultValue: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 52,
    color: '#FFFFFF',
    letterSpacing: 2,
    marginBottom: 12,
  },
  challengeNameContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  challengeNameLine: {
    width: 24,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  challengeName: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    letterSpacing: 4,
    textAlign: 'center',
  },
  // Category section
  categorySection: {
    alignItems: 'center',
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  categoryText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.4)',
    letterSpacing: 3,
  },
  categoryDivider: {
    width: 1,
    height: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  difficultyText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.4)',
    letterSpacing: 3,
  },
  // User section
  userSection: {
    alignItems: 'center',
    marginTop: 8,
  },
  userDivider: {
    width: 1,
    height: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 20,
  },
  userInfo: {
    alignItems: 'center',
    marginBottom: 12,
  },
  completedByLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.3)',
    letterSpacing: 4,
    marginBottom: 8,
  },
  userName: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: 22,
    color: '#FFFFFF',
    letterSpacing: 2,
    marginBottom: 10,
  },
  levelBadge: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderRadius: 12,
  },
  levelText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.5)',
    letterSpacing: 2,
  },
  dateText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.25)',
    letterSpacing: 2,
  },
  // CTA section
  ctaSection: {
    alignItems: 'center',
    marginTop: 8,
  },
  ctaDividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  ctaDividerLine: {
    width: 40,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  ctaDividerDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  ctaText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.3)',
    letterSpacing: 3,
    marginBottom: 6,
  },
  downloadText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.5)',
    letterSpacing: 6,
  },
});

// Modal styles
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
    transform: [{ scale: 0.42 }],
    marginVertical: -STORY_HEIGHT * 0.29,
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

  // Full screen styles
  fullScreenContainer: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  fullScreenBackground: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Theme.colors.background,
  },
  fullScreenCloseContainer: {
    position: 'absolute',
    top: 60,
    right: 24,
    zIndex: 10,
  },
  fullScreenCloseButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Theme.colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  fullScreenTitleSection: {
    alignItems: 'center',
    paddingTop: 80,
    marginBottom: 24,
  },
  fullScreenCelebrate: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.lg,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.widest,
  },
  fullScreenTitleUnderline: {
    width: 48,
    height: 1,
    backgroundColor: Theme.colors.success,
    marginTop: 12,
  },
  fullScreenCardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: -40,
  },
  fullScreenCardWrapper: {
    transform: [{ scale: 0.52 }],
  },
  fullScreenShareSection: {
    paddingHorizontal: 24,
    paddingBottom: 48,
    alignItems: 'center',
  },
  sharePromptText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    letterSpacing: Theme.typography.tracking.wide,
    marginBottom: 20,
  },
  shareButtonsRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  shareButtonLarge: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Theme.colors.card,
    paddingVertical: 20,
    borderRadius: Theme.radius.lg,
    gap: 10,
    ...Theme.borders.thin,
  },
  shareButtonIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  shareButtonLargeText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    letterSpacing: Theme.typography.tracking.wide,
  },
  skipButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  skipButtonText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.wide,
  },
});
