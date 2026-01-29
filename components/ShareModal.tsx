import { useRef, useState, useEffect } from 'react';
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
  ScrollView,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Image,
} from 'react-native';
// Video import removed - using static thumbnails for ViewShot compatibility
import * as VideoThumbnails from 'expo-video-thumbnails';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import * as Clipboard from 'expo-clipboard';
import * as MediaLibrary from 'expo-media-library';
import Animated, { FadeIn, FadeInDown, FadeInUp } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Theme } from '@/constants/theme';
import { Icon, getIconFromEmoji } from '@/components/Icon';
import { useAlert } from '@/context/AlertContext';
import { ProofType } from '@/types/firebase';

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
  mediaUrl?: string;
  proofType?: ProofType;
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

        </View>
      </View>
    </View>
  );
}

// Media card - submission video/image as background with minimal text overlay
// Uses a static image (or video thumbnail) for ViewShot capture compatibility
function MediaCard({ challenge, thumbnailUri }: { challenge: ShareableChallenge; thumbnailUri?: string }) {
  const isVideo = challenge.proofType === 'video';
  // Use thumbnail for videos (for ViewShot capture), otherwise use the direct media URL
  // Fallback to mediaUrl if thumbnail not yet generated (better than nothing)
  const backgroundUri = isVideo ? (thumbnailUri || challenge.mediaUrl) : challenge.mediaUrl;
  const isLoading = isVideo && !thumbnailUri && !challenge.mediaUrl;

  return (
    <View style={mediaStyles.cardContainer}>
      {/* Media Background - use static image for capture compatibility */}
      {backgroundUri ? (
        <Image
          source={{ uri: backgroundUri }}
          style={mediaStyles.mediaBackground}
          resizeMode="cover"
        />
      ) : (
        <View style={mediaStyles.loadingBackground}>
          <ActivityIndicator color="rgba(255,255,255,0.5)" size="large" />
        </View>
      )}

      {/* Dark overlay for text readability */}
      <View style={mediaStyles.overlay} />

      {/* Content overlay */}
      <View style={mediaStyles.contentContainer}>
        {/* Top Section - Logo */}
        <View style={mediaStyles.logoSection}>
          <Text style={mediaStyles.logoText}>TYPE3</Text>
          <View style={mediaStyles.logoAccent} />
        </View>

        {/* Verified Badge */}
        <View style={mediaStyles.verifiedBadge}>
          <Icon name="check-circle" size={16} color="#22c55e" strokeWidth={2} />
          <Text style={mediaStyles.verifiedText}>VERIFIED</Text>
        </View>

        {/* Spacer */}
        <View style={mediaStyles.spacer} />

        {/* Challenge Name at bottom */}
        <View style={mediaStyles.challengeSection}>
          <Text style={mediaStyles.challengeName}>{challenge.name.toUpperCase()}</Text>
        </View>
      </View>
    </View>
  );
}

// Card style names
const CARD_STYLES = ['classic', 'media'] as const;
type CardStyleType = typeof CARD_STYLES[number];

export default function ShareModal({ visible, onClose, challenge, fullScreen = false }: ShareModalProps) {
  const classicCardRef = useRef<ViewShot>(null);
  const mediaCardRef = useRef<ViewShot>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [sharingPlatform, setSharingPlatform] = useState<string | null>(null);
  const [selectedCardIndex, setSelectedCardIndex] = useState(0);
  const [videoThumbnail, setVideoThumbnail] = useState<string | undefined>(undefined);
  const { showAlert, showError, showSuccess } = useAlert();

  // Generate thumbnail for video when modal opens
  useEffect(() => {
    const generateThumbnail = async () => {
      if (!visible || !challenge?.mediaUrl || challenge.proofType !== 'video') {
        return;
      }

      try {
        console.log('Generating thumbnail for video:', challenge.mediaUrl);
        const { uri } = await VideoThumbnails.getThumbnailAsync(challenge.mediaUrl, {
          time: 1000, // Get frame at 1 second
        });
        console.log('Generated thumbnail:', uri);
        setVideoThumbnail(uri);
      } catch (error) {
        console.error('Error generating video thumbnail:', error);
        // Fallback to using the video URL directly (might not capture properly but better than nothing)
        setVideoThumbnail(challenge.mediaUrl);
      }
    };

    generateThumbnail();
  }, [visible, challenge?.mediaUrl, challenge?.proofType]);

  // Reset thumbnail when modal closes
  useEffect(() => {
    if (!visible) {
      setVideoThumbnail(undefined);
      setSelectedCardIndex(0);
    }
  }, [visible]);

  // Only show media option if we have a mediaUrl
  const hasMedia = challenge?.mediaUrl;
  const availableStyles = hasMedia ? CARD_STYLES : ['classic'] as const;

  // Get the correct ref based on selected card
  const getActiveRef = () => {
    return selectedCardIndex === 0 ? classicCardRef : mediaCardRef;
  };

  const handleCardScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const cardWidth = SCREEN_WIDTH - 32;
    const index = Math.round(contentOffsetX / cardWidth);
    if (index >= 0 && index < availableStyles.length) {
      setSelectedCardIndex(index);
    }
  };

  const handleFullScreenCardScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const contentOffsetX = event.nativeEvent.contentOffset.x;
    const cardWidth = SCREEN_WIDTH;
    const index = Math.round(contentOffsetX / cardWidth);
    if (index >= 0 && index < availableStyles.length) {
      setSelectedCardIndex(index);
    }
  };

  const captureImage = async (): Promise<string | null> => {
    const activeRef = getActiveRef();
    console.log('captureImage called, activeRef.current:', !!activeRef.current);
    console.log('activeRef.current?.capture:', !!activeRef.current?.capture);
    if (!activeRef.current?.capture) {
      console.log('No capture function available');
      return null;
    }
    try {
      const uri = await activeRef.current.capture();
      console.log('Captured URI:', uri);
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
    console.log('handleInstagramStories called, challenge:', challenge?.name);
    if (!challenge) {
      console.log('No challenge, returning');
      return;
    }
    setSharingPlatform('instagram');
    setIsSharing(true);

    try {
      console.log('Capturing image...');
      const imageUri = await captureImage();
      console.log('Image URI:', imageUri);
      if (!imageUri) {
        showError('Error', 'Failed to create share image');
        setIsSharing(false);
        setSharingPlatform(null);
        return;
      }

      console.log('Saving to media library...');
      const savedUri = await saveToMediaLibrary(imageUri);
      console.log('Saved URI:', savedUri);
      if (!savedUri) {
        setIsSharing(false);
        setSharingPlatform(null);
        return;
      }

      console.log('Copying message to clipboard...');
      await copyMessageToClipboard();
      console.log('Message copied');

      const instagramUrl = 'instagram-stories://share';
      console.log('Checking if can open Instagram...');
      const canOpen = await Linking.canOpenURL(instagramUrl);
      console.log('Can open Instagram:', canOpen);

      if (canOpen) {
        console.log('Opening Instagram...');
        await Linking.openURL(instagramUrl);
        console.log('Instagram opened, showing success');
        showSuccess('Image Saved!', 'Your achievement has been saved to your photos. The caption has been copied to your clipboard!');
      } else {
        console.log('Instagram not available, showing success alert');
        showSuccess('Image Saved!', 'Your achievement has been saved to your photos. Open Instagram manually to share!');
      }
    } catch (error) {
      console.error('Instagram share error:', error);
      showError('Error', 'Failed to share to Instagram Stories');
    } finally {
      console.log('Finally block - resetting state');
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
            {hasMedia ? (
              <>
                <ScrollView
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onMomentumScrollEnd={handleFullScreenCardScroll}
                  contentContainerStyle={styles.fullScreenCarouselContent}
                  decelerationRate="fast"
                  snapToInterval={SCREEN_WIDTH}>
                  {/* Classic Card */}
                  <View style={styles.fullScreenCarouselItem}>
                    <View style={styles.fullScreenCardWrapper}>
                      <ViewShot
                        ref={classicCardRef}
                        options={{ format: 'png', quality: 1 }}
                        style={styles.viewShot}>
                        <AchievementCard challenge={challenge} />
                      </ViewShot>
                    </View>
                  </View>
                  {/* Media Card */}
                  <View style={styles.fullScreenCarouselItem}>
                    <View style={styles.fullScreenCardWrapper}>
                      <ViewShot
                        ref={mediaCardRef}
                        options={{ format: 'png', quality: 1 }}
                        style={styles.viewShot}>
                        <MediaCard challenge={challenge} thumbnailUri={videoThumbnail} />
                      </ViewShot>
                    </View>
                  </View>
                </ScrollView>
                {/* Pagination dots */}
                <View style={styles.paginationContainer}>
                  {availableStyles.map((_, index) => (
                    <View
                      key={index}
                      style={[
                        styles.paginationDot,
                        index === selectedCardIndex && styles.paginationDotActive,
                      ]}
                    />
                  ))}
                </View>
              </>
            ) : (
              <View style={styles.fullScreenCardWrapper}>
                <ViewShot
                  ref={classicCardRef}
                  options={{ format: 'png', quality: 1 }}
                  style={styles.viewShot}>
                  <AchievementCard challenge={challenge} />
                </ViewShot>
              </View>
            )}
          </Animated.View>

          {/* Share Section */}
          <Animated.View entering={FadeInUp.delay(400).duration(500)} style={styles.fullScreenShareSection}>
            <Text style={styles.sharePromptText}>{hasMedia ? 'Swipe to change style' : 'Share your achievement'}</Text>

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

          {/* Card Preview */}
          <View style={styles.previewContainer}>
            {hasMedia ? (
              <>
                <ScrollView
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  onMomentumScrollEnd={handleCardScroll}
                  contentContainerStyle={styles.carouselContent}
                  decelerationRate="fast"
                  snapToInterval={SCREEN_WIDTH - 32}>
                  {/* Classic Card */}
                  <View style={styles.carouselItem}>
                    <View style={styles.previewWrapper}>
                      <ViewShot
                        ref={classicCardRef}
                        options={{ format: 'png', quality: 1 }}
                        style={styles.viewShot}>
                        <AchievementCard challenge={challenge} />
                      </ViewShot>
                    </View>
                  </View>
                  {/* Media Card */}
                  <View style={styles.carouselItem}>
                    <View style={styles.previewWrapper}>
                      <ViewShot
                        ref={mediaCardRef}
                        options={{ format: 'png', quality: 1 }}
                        style={styles.viewShot}>
                        <MediaCard challenge={challenge} thumbnailUri={videoThumbnail} />
                      </ViewShot>
                    </View>
                  </View>
                </ScrollView>
                {/* Pagination dots */}
                <View style={styles.paginationContainer}>
                  {availableStyles.map((_, index) => (
                    <View
                      key={index}
                      style={[
                        styles.paginationDot,
                        index === selectedCardIndex && styles.paginationDotActive,
                      ]}
                    />
                  ))}
                </View>
                <Text style={styles.swipeHint}>Swipe to change style</Text>
              </>
            ) : (
              <View style={styles.previewWrapper}>
                <ViewShot
                  ref={classicCardRef}
                  options={{ format: 'png', quality: 1 }}
                  style={styles.viewShot}>
                  <AchievementCard challenge={challenge} />
                </ViewShot>
              </View>
            )}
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

// Media card styles (video/image background)
const mediaStyles = StyleSheet.create({
  cardContainer: {
    width: STORY_WIDTH,
    height: STORY_HEIGHT,
    backgroundColor: '#000000',
    overflow: 'hidden',
  },
  mediaBackground: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  loadingBackground: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  contentContainer: {
    flex: 1,
    paddingVertical: 48,
    paddingHorizontal: 32,
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  logoText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 32,
    color: '#FFFFFF',
    letterSpacing: 12,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  logoAccent: {
    width: 40,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
    marginTop: 12,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.4)',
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
  spacer: {
    flex: 1,
  },
  challengeSection: {
    alignItems: 'center',
    paddingBottom: 60, // Space for Instagram reply box
  },
  challengeName: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: 18,
    color: '#FFFFFF',
    letterSpacing: 4,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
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
    width: SCREEN_WIDTH - 32,
    overflow: 'hidden',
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

  // Carousel styles
  hiddenCapture: {
    position: 'absolute',
    left: 0,
    top: 0,
    opacity: 0,
    pointerEvents: 'none',
  },
  carouselContent: {
    alignItems: 'center',
  },
  carouselItem: {
    width: SCREEN_WIDTH - 32,
    alignItems: 'center',
  },
  paginationContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  paginationDotActive: {
    backgroundColor: Theme.colors.accent,
    width: 20,
  },
  swipeHint: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    marginTop: 8,
    letterSpacing: Theme.typography.tracking.wide,
  },
  fullScreenCarouselContent: {
    alignItems: 'center',
  },
  fullScreenCarouselItem: {
    width: SCREEN_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
