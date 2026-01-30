// Firebase TypeScript Types

import { Timestamp } from 'firebase/firestore';

// Division type for users
export type Division = 'open' | 'womens';

// Onboarding data collected during signup
export interface OnboardingData {
  experienceLevel: 'beginner' | 'intermediate' | 'advanced' | 'elite';
  categories: string[]; // e.g., ['strength', 'endurance', 'calisthenics']
  goals: string[]; // e.g., ['build_muscle', 'get_stronger', 'compete']
  country: string; // e.g., 'United States', 'Canada'
  state?: string; // US state, e.g., 'Texas', 'California'
  completedAt: string; // ISO date string
}

// Legal agreement record
export interface LegalAgreement {
  agreedAt: string; // ISO date string
  version: string; // Version of the agreement (e.g., "1.0")
  ipAddress?: string; // Optional IP address for extra verification
}

// User profile stored in Firestore
export interface UserProfile {
  id: string;
  email: string;
  username?: string; // Unique username (lowercase, alphanumeric + underscores)
  displayName: string;
  avatar: string; // Emoji for fallback
  photoURL?: string; // Profile picture URL from Firebase Storage
  pushToken?: string; // Expo push notification token
  instagramHandle?: string; // Instagram username
  height?: string; // User's height (e.g., "5'10\"" or "178 cm")
  weight?: string; // User's weight (e.g., "175 lbs" or "79 kg")
  division?: Division; // User's competition division
  onboardingData?: OnboardingData; // Onboarding survey responses
  createdAt: Timestamp;
  completedChallenges: number;
  streak: number;
  lastActiveAt?: Timestamp;
  // Legal agreements
  waiverAgreement?: LegalAgreement; // Liability waiver agreement
  termsAgreement?: LegalAgreement; // Terms of service agreement
  privacyAgreement?: LegalAgreement; // Privacy policy agreement
}

// Submission status
export type SubmissionStatus = 'pending' | 'approved' | 'rejected';

// Proof type for challenge submissions
export type ProofType = 'video' | 'screenshot';

// Challenge submission record
export interface Submission {
  id: string;
  userId: string;
  challengeId: string;
  challengeName: string;
  challengeIcon: string;
  videoUrl: string; // URL for video or image
  proofType: ProofType; // Type of proof submitted
  resultValue: string; // "315 lbs" or "19:45"
  notes: string;
  status: SubmissionStatus;
  isPublic: boolean; // Whether the submission video is publicly viewable (default true for approved)
  division?: Division; // Division at time of submission (for historical data)
  createdAt: Timestamp;
  reviewedAt?: Timestamp;
  reviewedBy?: string;
  rejectionReason?: string;
  autoCompleted?: boolean; // Flag for auto-completed progression challenges
}

// Leaderboard entry
export interface LeaderboardEntry {
  id: string;
  displayName: string;
  username?: string; // Unique username
  avatar: string;
  photoURL?: string; // Profile picture URL
  completedChallenges: number;
  rank: number;
  streak: number;
  division?: Division; // User's competition division
}

// Create submission input (without auto-generated fields)
export interface CreateSubmissionInput {
  userId: string;
  challengeId: string;
  challengeName: string;
  challengeIcon: string;
  videoUrl: string;
  proofType: ProofType;
  resultValue: string;
  notes: string;
  division?: Division; // Division at time of submission
}

// Create user profile input
export interface CreateUserProfileInput {
  email: string;
  displayName: string;
  avatar?: string;
  division?: Division;
}

// Update user profile input
export interface UpdateUserProfileInput {
  username?: string;
  displayName?: string;
  avatar?: string;
  photoURL?: string;
  pushToken?: string;
  instagramHandle?: string;
  height?: string;
  weight?: string;
  division?: Division;
  onboardingData?: OnboardingData;
  completedChallenges?: number;
  streak?: number;
  waiverAgreement?: LegalAgreement;
  termsAgreement?: LegalAgreement;
  privacyAgreement?: LegalAgreement;
}
