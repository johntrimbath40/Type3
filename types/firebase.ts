// Firebase TypeScript Types

import { Timestamp } from 'firebase/firestore';

// User profile stored in Firestore
export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  avatar: string; // Emoji for fallback
  photoURL?: string; // Profile picture URL from Firebase Storage
  pushToken?: string; // Expo push notification token
  instagramHandle?: string; // Instagram username
  height?: string; // User's height (e.g., "5'10\"" or "178 cm")
  weight?: string; // User's weight (e.g., "175 lbs" or "79 kg")
  createdAt: Timestamp;
  completedChallenges: number;
  streak: number;
  lastActiveAt?: Timestamp;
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
  avatar: string;
  photoURL?: string; // Profile picture URL
  completedChallenges: number;
  rank: number;
  streak: number;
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
}

// Create user profile input
export interface CreateUserProfileInput {
  email: string;
  displayName: string;
  avatar?: string;
}

// Update user profile input
export interface UpdateUserProfileInput {
  displayName?: string;
  avatar?: string;
  photoURL?: string;
  pushToken?: string;
  instagramHandle?: string;
  height?: string;
  weight?: string;
  completedChallenges?: number;
  streak?: number;
}
