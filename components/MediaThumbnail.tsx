import { useState, useEffect } from 'react';
import { View, Image, StyleSheet, ActivityIndicator } from 'react-native';
import * as VideoThumbnails from 'expo-video-thumbnails';
import { Theme } from '@/constants/theme';
import { Icon, IconName } from '@/components/Icon';

interface MediaThumbnailProps {
  videoUrl: string | null;
  proofType: 'video' | 'screenshot';
  size?: number;
  fallbackIcon?: IconName;
  showPlayIcon?: boolean;
}

// Simple in-memory cache for thumbnails
const thumbnailCache: Record<string, string> = {};

export default function MediaThumbnail({
  videoUrl,
  proofType,
  size = 52,
  fallbackIcon = 'trophy',
  showPlayIcon = true,
}: MediaThumbnailProps) {
  const [thumbnailUri, setThumbnailUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadThumbnail = async () => {
      if (!videoUrl) {
        setLoading(false);
        setError(true);
        return;
      }

      // For screenshots, use the URL directly
      if (proofType === 'screenshot') {
        setThumbnailUri(videoUrl);
        setLoading(false);
        return;
      }

      // For videos, check cache first
      if (thumbnailCache[videoUrl]) {
        setThumbnailUri(thumbnailCache[videoUrl]);
        setLoading(false);
        return;
      }

      // Generate thumbnail from video
      try {
        const { uri } = await VideoThumbnails.getThumbnailAsync(videoUrl, {
          time: 1000, // Get frame at 1 second
          quality: 0.5,
        });

        if (mounted) {
          thumbnailCache[videoUrl] = uri;
          setThumbnailUri(uri);
          setLoading(false);
        }
      } catch (e) {
        console.log('Failed to generate thumbnail:', e);
        if (mounted) {
          setError(true);
          setLoading(false);
        }
      }
    };

    loadThumbnail();

    return () => {
      mounted = false;
    };
  }, [videoUrl, proofType]);

  const containerStyle = {
    width: size,
    height: size,
    borderRadius: Theme.radius.md,
  };

  // Loading state
  if (loading) {
    return (
      <View style={[styles.container, containerStyle]}>
        <ActivityIndicator size="small" color={Theme.colors.text.muted} />
      </View>
    );
  }

  // Error or no URL - show fallback icon
  if (error || !thumbnailUri) {
    return (
      <View style={[styles.container, containerStyle]}>
        <Icon
          name={fallbackIcon}
          size={size * 0.4}
          color={Theme.colors.text.muted}
          strokeWidth={1.5}
        />
      </View>
    );
  }

  // Show thumbnail
  return (
    <View style={[styles.container, containerStyle]}>
      <Image
        source={{ uri: thumbnailUri }}
        style={styles.thumbnail}
        resizeMode="cover"
      />
      {showPlayIcon && (
        <View style={styles.overlay}>
          <View style={styles.playIconContainer}>
            <Icon
              name={proofType === 'screenshot' ? 'image' : 'play'}
              size={size * 0.3}
              color="#FFFFFF"
              strokeWidth={2}
            />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
