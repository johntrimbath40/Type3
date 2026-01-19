// Firebase TypeScript Types

import { Timestamp } from 'firebase/firestore';

// User profile stored in Firestore
export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  avatar: string; // Emoji for fallback
  photoURL?: string; // Profile picture URL from Firebase Storage
  createdAt: Timestamp;
  completedChallenges: number;
  totalXP: number;
  streak: number;
  level: number;
  lastActiveAt?: Timestamp;
}

// Submission status
export type SubmissionStatus = 'pending' | 'approved' | 'rejected';

// Challenge submission record
export interface Submission {
  id: string;
  userId: string;
  challengeId: string;
  challengeName: string;
  challengeIcon: string;
  videoUrl: string;
  resultValue: string; // "315 lbs" or "19:45"
  notes: string;
  status: SubmissionStatus;
  createdAt: Timestamp;
  reviewedAt?: Timestamp;
  reviewedBy?: string;
  rejectionReason?: string;
  xpAwarded?: boolean; // Tracks if XP was already credited to prevent double-counting
}

// Leaderboard entry
export interface LeaderboardEntry {
  id: string;
  displayName: string;
  avatar: string;
  completedChallenges: number;
  totalXP: number;
  rank: number;
  streak: number;
  level: number;
}

// Create submission input (without auto-generated fields)
export interface CreateSubmissionInput {
  userId: string;
  challengeId: string;
  challengeName: string;
  challengeIcon: string;
  videoUrl: string;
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
  completedChallenges?: number;
  totalXP?: number;
  streak?: number;
  level?: number;
}
