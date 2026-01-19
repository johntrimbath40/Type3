// Push Notifications Service
// Handles notification permissions, tokens, and local notifications

import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import { Submission } from '@/types/firebase';

// XP reward constant (should match firestore.ts)
const CHALLENGE_XP_REWARD = 100;

// Configure how notifications are handled when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// Request notification permissions
export async function requestNotificationPermissions(): Promise<boolean> {
  try {
    // Notifications don't work on simulators/emulators
    if (!Device.isDevice) {
      return false;
    }

    // Check existing permissions
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    // Request permission if not already granted
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return false;
    }

    // Configure Android notification channel
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Type3 Notifications',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#D4AF37', // Gold color
      });
    }

    return true;
  } catch {
    // Silently fail - push notifications will be set up properly before launch
    return false;
  }
}

// Get the Expo push token
export async function getExpoPushToken(): Promise<string | null> {
  if (!Device.isDevice) {
    return null;
  }

  try {
    // Get the token
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: 'type3-3c805', // Your Firebase project ID
    });
    return tokenData.data;
  } catch {
    // Silently fail - push notifications will be set up properly before launch
    return null;
  }
}

// Initialize push notifications and return the token
export async function initializePushNotifications(): Promise<string | null> {
  try {
    const hasPermission = await requestNotificationPermissions();

    if (!hasPermission) {
      return null;
    }

    const token = await getExpoPushToken();
    return token;
  } catch {
    // Silently fail - push notifications will be set up properly before launch
    return null;
  }
}

// Send a local notification for an approved submission
export async function sendApprovalNotification(submission: Submission): Promise<void> {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Challenge Approved!',
        body: `Your ${submission.challengeName} submission was approved!`,
        data: {
          type: 'submission_approved',
          submissionId: submission.id,
          challengeName: submission.challengeName,
          challengeIcon: submission.challengeIcon,
          screen: 'profile',
        },
        sound: 'default',
      },
      trigger: null, // Send immediately
    });
  } catch {
    // Silently fail - push notifications will be set up properly before launch
  }
}

// Set up notification response listener (when user taps notification)
export function setupNotificationResponseListener(): () => void {
  const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
    const data = response.notification.request.content.data;

    // Navigate based on notification type
    if (data?.screen === 'profile') {
      // Navigate to profile screen
      router.push('/profile');
    } else if (data?.type === 'submission_approved') {
      // Fallback: also navigate to profile for approval notifications
      router.push('/profile');
    }
  });

  return () => subscription.remove();
}

// Set up foreground notification listener (when notification arrives while app is open)
export function setupForegroundNotificationListener(
  callback?: (notification: Notifications.Notification) => void
): () => void {
  const subscription = Notifications.addNotificationReceivedListener((notification) => {
    console.log('Notification received in foreground:', notification);
    if (callback) {
      callback(notification);
    }
  });

  return () => subscription.remove();
}

// Get the last notification response (for handling notification that opened the app)
export async function getLastNotificationResponse(): Promise<Notifications.NotificationResponse | null> {
  return await Notifications.getLastNotificationResponseAsync();
}

// Clear all notifications
export async function clearAllNotifications(): Promise<void> {
  await Notifications.dismissAllNotificationsAsync();
}

// Get badge count
export async function getBadgeCount(): Promise<number> {
  return await Notifications.getBadgeCountAsync();
}

// Set badge count
export async function setBadgeCount(count: number): Promise<void> {
  await Notifications.setBadgeCountAsync(count);
}
