// Firebase Storage Service
// Handles video uploads and file management

import {
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
  UploadTaskSnapshot,
} from 'firebase/storage';
import { storage } from '@/config/firebase';

// Upload progress callback type
type ProgressCallback = (progress: number) => void;

/**
 * Upload a video to Firebase Storage
 * @param userId - The user's ID
 * @param challengeId - The challenge ID
 * @param videoUri - Local URI of the video file
 * @param onProgress - Optional callback for upload progress (0-100)
 * @returns Download URL of the uploaded video
 */
export async function uploadVideo(
  userId: string,
  challengeId: string,
  videoUri: string,
  onProgress?: ProgressCallback
): Promise<string> {
  // Generate unique filename with timestamp
  const timestamp = Date.now();
  const filename = `${challengeId}_${timestamp}.mp4`;
  const storagePath = `submissions/${userId}/${filename}`;

  // Create storage reference
  const storageRef = ref(storage, storagePath);

  // Convert URI to blob
  const response = await fetch(videoUri);
  const blob = await response.blob();

  // Upload with progress tracking
  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, blob, {
      contentType: 'video/mp4',
    });

    uploadTask.on(
      'state_changed',
      (snapshot: UploadTaskSnapshot) => {
        // Calculate and report progress
        const progress = Math.round(
          (snapshot.bytesTransferred / snapshot.totalBytes) * 100
        );
        if (onProgress) {
          onProgress(progress);
        }
      },
      (error) => {
        // Handle upload errors
        console.error('Upload error code:', error.code);
        console.error('Upload error message:', error.message);
        console.error('Upload error full:', JSON.stringify(error, null, 2));
        switch (error.code) {
          case 'storage/unauthorized':
            reject(new Error('Not authorized to upload. Please sign in again.'));
            break;
          case 'storage/canceled':
            reject(new Error('Upload was cancelled'));
            break;
          case 'storage/retry-limit-exceeded':
            reject(new Error('Upload failed. Please check your connection and try again.'));
            break;
          case 'storage/unknown':
            reject(new Error('Storage error. Check that Storage Rules allow writes.'));
            break;
          default:
            reject(new Error(`Upload failed: ${error.code || 'Unknown error'}`));
        }
      },
      async () => {
        // Upload completed successfully
        try {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(downloadURL);
        } catch (error) {
          reject(new Error('Failed to get download URL'));
        }
      }
    );
  });
}

/**
 * Delete a video from Firebase Storage
 * @param videoUrl - The download URL of the video to delete
 */
export async function deleteVideo(videoUrl: string): Promise<void> {
  try {
    // Extract the path from the URL
    const storageRef = ref(storage, videoUrl);
    await deleteObject(storageRef);
  } catch (error: any) {
    if (error.code === 'storage/object-not-found') {
      // File doesn't exist, which is fine
      console.log('Video already deleted or not found');
      return;
    }
    throw new Error('Failed to delete video');
  }
}

/**
 * Get the storage path from a video URL
 * Useful for admin operations
 */
export function getStoragePathFromUrl(videoUrl: string): string | null {
  try {
    const url = new URL(videoUrl);
    const pathMatch = url.pathname.match(/\/o\/(.+)\?/);
    if (pathMatch) {
      return decodeURIComponent(pathMatch[1]);
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Upload a profile picture to Firebase Storage
 * @param userId - The user's ID
 * @param imageUri - Local URI of the image file
 * @param onProgress - Optional callback for upload progress (0-100)
 * @returns Download URL of the uploaded image
 */
export async function uploadProfilePicture(
  userId: string,
  imageUri: string,
  onProgress?: ProgressCallback
): Promise<string> {
  const timestamp = Date.now();
  const storagePath = `profile-pictures/${userId}/profile_${timestamp}.jpg`;

  // Create storage reference
  const storageRef = ref(storage, storagePath);

  // Convert URI to blob
  const response = await fetch(imageUri);
  const blob = await response.blob();

  // Upload with progress tracking
  return new Promise((resolve, reject) => {
    const uploadTask = uploadBytesResumable(storageRef, blob, {
      contentType: 'image/jpeg',
    });

    uploadTask.on(
      'state_changed',
      (snapshot: UploadTaskSnapshot) => {
        const progress = Math.round(
          (snapshot.bytesTransferred / snapshot.totalBytes) * 100
        );
        if (onProgress) {
          onProgress(progress);
        }
      },
      (error) => {
        console.error('Profile picture upload error:', error.code);
        switch (error.code) {
          case 'storage/unauthorized':
            reject(new Error('Not authorized to upload. Please sign in again.'));
            break;
          case 'storage/canceled':
            reject(new Error('Upload was cancelled'));
            break;
          default:
            reject(new Error(`Upload failed: ${error.code || 'Unknown error'}`));
        }
      },
      async () => {
        try {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          resolve(downloadURL);
        } catch (error) {
          reject(new Error('Failed to get download URL'));
        }
      }
    );
  });
}
