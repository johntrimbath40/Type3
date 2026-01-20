# Type3 Cloud Functions

Firebase Cloud Functions for the Type3 app.

## Functions

### `sendWelcomeEmail`
Triggers when a new user signs up via Firebase Authentication. Sends a branded welcome email using SendGrid.

### `sendApprovalEmail`
Triggers when a submission is approved. Sends a congratulations email with the challenge details.

## Setup

### 1. Install Firebase CLI

```bash
npm install -g firebase-tools
firebase login
```

### 2. Install Dependencies

```bash
cd functions
npm install
```

### 3. Set Up SendGrid

1. Create a SendGrid account at https://sendgrid.com
2. Create an API key at https://app.sendgrid.com/settings/api_keys
3. Verify a sender email address at https://app.sendgrid.com/settings/sender_auth

### 4. Configure Environment Variables

For local development, create a `.env` file in the `functions` directory:

```bash
cp .env.example .env
# Edit .env and add your SendGrid API key
```

For production, set the secret using Firebase:

```bash
firebase functions:secrets:set SENDGRID_API_KEY
# Paste your API key when prompted
```

### 5. Update Email Configuration

In `src/index.ts`, update the `FROM_EMAIL` constant to your verified sender email:

```typescript
const FROM_EMAIL = 'noreply@yourdomain.com';
```

## Deployment

### Deploy Functions Only

```bash
npm run deploy
# or
firebase deploy --only functions
```

### Deploy Everything

```bash
firebase deploy
```

## Local Development

### Run Emulators

```bash
npm run serve
```

This starts the Firebase emulators with functions, Firestore, Auth, and Storage.

### View Logs

```bash
npm run logs
# or
firebase functions:log
```

## Email Templates

Both emails use a dark, minimal design matching the Type3 app aesthetic:
- Black background (#000000)
- TYPE3 logo with letter-spacing
- Clean typography
- Subtle borders and dividers

## Troubleshooting

### "SendGrid API key not configured"
Make sure you've set the `SENDGRID_API_KEY` environment variable or Firebase secret.

### "Unauthorized sender"
Verify your sender email address in SendGrid's Sender Authentication settings.

### Emails not sending
1. Check the Firebase Functions logs: `firebase functions:log`
2. Verify the SendGrid API key is valid
3. Check SendGrid's Activity Feed for delivery status
