// Firebase Configuration
// Replace the placeholder values with your Firebase project config
// Get these from: Firebase Console → Project Settings → Your apps → Config

import { initializeApp, getApps } from 'firebase/app';
import { initializeAuth, getAuth } from 'firebase/auth';
// @ts-ignore - React Native persistence
import { getReactNativePersistence } from '@firebase/auth/dist/rn/index.js';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const firebaseConfig = {
  apiKey: "AIzaSyAcbDGszQSZ7wjPn-XfInVJYyR-r8q2OIQ",
  authDomain: "type3-3c805.firebaseapp.com",
  projectId: "type3-3c805",
  storageBucket: "type3-3c805.firebasestorage.app",
  messagingSenderId: "223934464885",
  appId: "1:223934464885:web:28b1ffaf5030d0791d493c"
};

// Initialize Firebase (only if not already initialized)
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Initialize Auth with AsyncStorage persistence for React Native
export const auth = getApps().length === 1
  ? initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage)
    })
  : getAuth(app);

// Initialize Firestore
export const db = getFirestore(app);

// Initialize Storage
// If using a custom bucket in a different region, specify it here:
// export const storage = getStorage(app, 'gs://YOUR-BUCKET-NAME.appspot.com');
export const storage = getStorage(app);

export default app;
