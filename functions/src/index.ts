/**
 * Type3 Cloud Functions
 *
 * - Welcome Email Function - Sends a welcome email when a new user signs up
 * - Approval Email Function - Sends email when submission is approved
 * - Push Notification Function - Sends push notification when submission is approved
 */

import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import sgMail from '@sendgrid/mail';

// Initialize Firebase Admin
admin.initializeApp();

// Expo Push Notification endpoint
const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

/**
 * Send an Expo push notification
 */
async function sendExpoPushNotification(
  pushToken: string,
  title: string,
  body: string,
  data?: Record<string, unknown>
): Promise<{ success: boolean; error?: string }> {
  // Validate Expo push token format
  if (!pushToken || !pushToken.startsWith('ExponentPushToken[')) {
    functions.logger.warn('Invalid Expo push token format:', pushToken);
    return { success: false, error: 'Invalid push token format' };
  }

  const message = {
    to: pushToken,
    sound: 'default',
    title,
    body,
    data: data || {},
    badge: 1,
  };

  try {
    const response = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-Encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });

    const result = await response.json();

    if (result.data && result.data.status === 'ok') {
      functions.logger.info('Push notification sent successfully');
      return { success: true };
    } else if (result.data && result.data.status === 'error') {
      functions.logger.error('Push notification error:', result.data.message);
      return { success: false, error: result.data.message };
    }

    return { success: true };
  } catch (error: any) {
    functions.logger.error('Error sending push notification:', error);
    return { success: false, error: error.message };
  }
}

// Initialize SendGrid with API key from environment config
const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY || '';
sgMail.setApiKey(SENDGRID_API_KEY);

// Email configuration
const FROM_EMAIL = 'noreply@type3app.com'; // Update with your verified sender email
const FROM_NAME = 'Type3';

/**
 * Generate the welcome email HTML template
 */
function getWelcomeEmailHtml(displayName: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to Type3</title>
</head>
<body style="margin: 0; padding: 0; background-color: #000000; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <table role="presentation" style="width: 100%; border-collapse: collapse;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" style="max-width: 600px; width: 100%; border-collapse: collapse;">

          <!-- Logo Section -->
          <tr>
            <td align="center" style="padding: 40px 0;">
              <h1 style="margin: 0; font-size: 48px; font-weight: 300; color: #FFFFFF; letter-spacing: 12px;">TYPE3</h1>
              <div style="width: 60px; height: 1px; background-color: rgba(255, 255, 255, 0.3); margin: 20px auto;"></div>
            </td>
          </tr>

          <!-- Welcome Message -->
          <tr>
            <td align="center" style="padding: 20px 40px;">
              <h2 style="margin: 0 0 20px 0; font-size: 24px; font-weight: 300; color: #FFFFFF; letter-spacing: 4px;">WELCOME, ${displayName.toUpperCase()}</h2>
              <p style="margin: 0 0 30px 0; font-size: 16px; line-height: 1.6; color: rgba(255, 255, 255, 0.7);">
                You've just joined a community of people who believe in pushing their limits and proving what they're capable of.
              </p>
            </td>
          </tr>

          <!-- Challenge Stats -->
          <tr>
            <td align="center" style="padding: 30px 40px;">
              <table role="presentation" style="border-collapse: collapse;">
                <tr>
                  <td align="center" style="padding: 20px 30px; border: 1px solid rgba(255, 255, 255, 0.1);">
                    <div style="font-size: 48px; font-weight: 300; color: #FFFFFF;">100</div>
                    <div style="font-size: 12px; color: rgba(255, 255, 255, 0.5); letter-spacing: 4px; margin-top: 8px;">CHALLENGES</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Call to Action -->
          <tr>
            <td align="center" style="padding: 30px 40px;">
              <p style="margin: 0 0 30px 0; font-size: 14px; color: rgba(255, 255, 255, 0.6); letter-spacing: 2px;">
                100 challenges await you. Each one is a chance to prove yourself.
              </p>
              <a href="https://type3app.com" style="display: inline-block; padding: 16px 40px; background-color: #FFFFFF; color: #000000; text-decoration: none; font-size: 14px; font-weight: 500; letter-spacing: 4px; border-radius: 4px;">
                START NOW
              </a>
            </td>
          </tr>

          <!-- Divider -->
          <tr>
            <td align="center" style="padding: 40px 0;">
              <div style="width: 40px; height: 1px; background-color: rgba(255, 255, 255, 0.1);"></div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding: 20px 40px;">
              <p style="margin: 0 0 10px 0; font-size: 12px; color: rgba(255, 255, 255, 0.4); letter-spacing: 2px;">
                CHALLENGE YOURSELF
              </p>
              <p style="margin: 0; font-size: 11px; color: rgba(255, 255, 255, 0.3);">
                Type3 • 100 Challenges • Prove Yourself
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

/**
 * Generate plain text version of the welcome email
 */
function getWelcomeEmailText(displayName: string): string {
  return `
TYPE3
━━━━━━

WELCOME, ${displayName.toUpperCase()}

You've just joined a community of people who believe in pushing their limits and proving what they're capable of.

100 CHALLENGES AWAIT YOU

Each one is a chance to prove yourself.

Start now at: https://type3app.com

━━━━━━
CHALLENGE YOURSELF
Type3 • 100 Challenges • Prove Yourself
  `.trim();
}

/**
 * Cloud Function: Send welcome email when a new user is created
 * Triggers on Firebase Authentication user creation
 */
export const sendWelcomeEmail = functions.auth.user().onCreate(async (user) => {
  const email = user.email;
  const displayName = user.displayName || 'Challenger';

  // Skip if no email (shouldn't happen with email/password auth)
  if (!email) {
    functions.logger.warn('New user has no email address, skipping welcome email');
    return null;
  }

  // Check if SendGrid API key is configured
  if (!SENDGRID_API_KEY) {
    functions.logger.error('SendGrid API key not configured. Set SENDGRID_API_KEY environment variable.');
    return null;
  }

  const msg = {
    to: email,
    from: {
      email: FROM_EMAIL,
      name: FROM_NAME,
    },
    subject: 'Welcome to Type3 - Challenge Yourself',
    text: getWelcomeEmailText(displayName),
    html: getWelcomeEmailHtml(displayName),
  };

  try {
    await sgMail.send(msg);
    functions.logger.info(`Welcome email sent successfully to ${email}`);
    return { success: true, email };
  } catch (error: any) {
    functions.logger.error('Error sending welcome email:', error);

    // Log more details if available
    if (error.response) {
      functions.logger.error('SendGrid error response:', error.response.body);
    }

    // Don't throw - we don't want to fail user creation if email fails
    return { success: false, error: error.message };
  }
});

/**
 * Cloud Function: Send submission approved notifications (email + push)
 * Triggers when a submission document is updated with status 'approved'
 */
export const sendApprovalEmail = functions.firestore
  .document('submissions/{submissionId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data();
    const after = change.after.data();

    // Only send notifications if status changed to 'approved'
    if (before.status === 'approved' || after.status !== 'approved') {
      return null;
    }

    // Get user profile to get email and push token
    const userId = after.userId;
    const userDoc = await admin.firestore().collection('users').doc(userId).get();

    if (!userDoc.exists) {
      functions.logger.warn(`User ${userId} not found for approval notifications`);
      return null;
    }

    const userData = userDoc.data();
    const email = userData?.email;
    const displayName = userData?.displayName || 'Challenger';
    const challengeName = after.challengeName;
    const resultValue = after.resultValue;
    const pushToken = userData?.pushToken;

    // Send push notification (works even if app is closed)
    if (pushToken) {
      const pushResult = await sendExpoPushNotification(
        pushToken,
        'Challenge Approved! 🎉',
        `Your "${challengeName}" submission (${resultValue}) has been approved!`,
        {
          type: 'approval',
          submissionId: context.params.submissionId,
          challengeName,
          resultValue,
        }
      );

      if (pushResult.success) {
        functions.logger.info(`Push notification sent to user ${userId}`);
      } else {
        functions.logger.warn(`Failed to send push to user ${userId}: ${pushResult.error}`);
      }
    } else {
      functions.logger.info(`User ${userId} has no push token, skipping push notification`);
    }

    // Check if SendGrid API key is configured for email
    if (!SENDGRID_API_KEY) {
      functions.logger.warn('SendGrid API key not configured, skipping email');
      return { pushSent: !!pushToken };
    }

    if (!email) {
      functions.logger.warn('User has no email address');
      return null;
    }

    const msg = {
      to: email,
      from: {
        email: FROM_EMAIL,
        name: FROM_NAME,
      },
      subject: `Challenge Approved: ${challengeName}`,
      text: `
TYPE3
━━━━━━

CHALLENGE APPROVED!

Congratulations ${displayName}!

Your submission for "${challengeName}" has been approved.

Result: ${resultValue}

This achievement has been added to your profile. Share it with your friends!

━━━━━━
Type3 • 100 Challenges • Prove Yourself
      `.trim(),
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; background-color: #000000; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
  <table role="presentation" style="width: 100%; border-collapse: collapse;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" style="max-width: 600px; width: 100%; border-collapse: collapse;">
          <tr>
            <td align="center" style="padding: 40px 0;">
              <h1 style="margin: 0; font-size: 48px; font-weight: 300; color: #FFFFFF; letter-spacing: 12px;">TYPE3</h1>
              <div style="width: 60px; height: 1px; background-color: rgba(255, 255, 255, 0.3); margin: 20px auto;"></div>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding: 20px 40px;">
              <div style="border: 1px solid rgba(255, 255, 255, 0.2); padding: 8px 20px; border-radius: 20px; display: inline-block; margin-bottom: 20px;">
                <span style="font-size: 12px; color: rgba(255, 255, 255, 0.6); letter-spacing: 4px;">CHALLENGE APPROVED</span>
              </div>
              <h2 style="margin: 20px 0; font-size: 36px; font-weight: 300; color: #FFFFFF;">${resultValue}</h2>
              <p style="margin: 0; font-size: 14px; color: rgba(255, 255, 255, 0.5); letter-spacing: 4px;">${challengeName.toUpperCase()}</p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding: 30px 40px;">
              <p style="margin: 0; font-size: 16px; color: rgba(255, 255, 255, 0.7); line-height: 1.6;">
                Congratulations ${displayName}! This achievement has been added to your profile.
              </p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding: 20px 40px 40px;">
              <a href="https://type3app.com" style="display: inline-block; padding: 16px 40px; background-color: #FFFFFF; color: #000000; text-decoration: none; font-size: 14px; font-weight: 500; letter-spacing: 4px; border-radius: 4px;">
                VIEW PROFILE
              </a>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding: 20px 40px;">
              <p style="margin: 0; font-size: 11px; color: rgba(255, 255, 255, 0.3);">
                Type3 • 100 Challenges • Prove Yourself
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
      `.trim(),
    };

    try {
      await sgMail.send(msg);
      functions.logger.info(`Approval email sent to ${email} for ${challengeName}`);
      return { emailSent: true, pushSent: !!pushToken };
    } catch (error: any) {
      functions.logger.error('Error sending approval email:', error);
      return { emailSent: false, pushSent: !!pushToken, error: error.message };
    }
  });
