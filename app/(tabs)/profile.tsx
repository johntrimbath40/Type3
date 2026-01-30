import { useState, useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  ScrollView,
  Dimensions,
  ActivityIndicator,
  Image,
  TextInput,
  Linking,
  Modal,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Theme } from '@/constants/theme';
import { Icon, IconName, getIconFromEmoji } from '@/components/Icon';
import { useAuth } from '@/context/AuthContext';
import { useAlert } from '@/context/AlertContext';
import { getUserSubmissions, updateUserProfile, ADMIN_EMAIL, getUserRank, getUserProfile, getPublicSubmissions, toggleSubmissionVisibility } from '@/services/firestore';
import { uploadProfilePicture } from '@/services/storage';
import { Submission, UserProfile, Division } from '@/types/firebase';
import ShareModal, { ShareableChallenge } from '@/components/ShareModal';
import VideoPlayerModal from '@/components/VideoPlayerModal';
import MediaThumbnail from '@/components/MediaThumbnail';

const { width } = Dimensions.get('window');

function ProgressRing({ progress, size, strokeWidth, color }: {
  progress: number;
  size: number;
  strokeWidth: number;
  color: string;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={Theme.colors.border}
        strokeWidth={strokeWidth}
        fill="none"
      />
      <Circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={color}
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
      />
    </Svg>
  );
}

function StatCard({ label, value, icon, color, delay, onPress, isExpanded }: {
  label: string;
  value: number;
  icon: IconName;
  color: string;
  delay: number;
  onPress?: () => void;
  isExpanded?: boolean;
}) {
  return (
    <Animated.View entering={FadeInUp.delay(delay).duration(400)} style={styles.statCard}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.statCardInner,
          { borderColor: isExpanded ? color : `${color}40` },
          isExpanded && { backgroundColor: `${color}10` },
          pressed && { opacity: 0.8 },
        ]}>
        <Icon name={icon} size={16} color={color} strokeWidth={1.5} />
        <Text style={[styles.statCardValue, { color }]}>{value}</Text>
        <Text style={styles.statCardLabel}>{label}</Text>
        {value > 0 && (
          <Icon
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={14}
            color={color}
            strokeWidth={1.5}
          />
        )}
      </Pressable>
    </Animated.View>
  );
}

export default function ProfileScreen() {
  const { userId } = useLocalSearchParams<{ userId?: string }>();
  const [expandedSection, setExpandedSection] = useState<'approved' | 'pending' | 'rejected' | null>(null);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [challengeToShare, setChallengeToShare] = useState<ShareableChallenge | null>(null);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);
  const [editingInstagram, setEditingInstagram] = useState(false);
  const [instagramHandle, setInstagramHandle] = useState('');
  const [savingInstagram, setSavingInstagram] = useState(false);
  const [editingHeight, setEditingHeight] = useState(false);
  const [editingWeight, setEditingWeight] = useState(false);
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [savingHeight, setSavingHeight] = useState(false);
  const [savingWeight, setSavingWeight] = useState(false);
  const [editingDivision, setEditingDivision] = useState(false);
  const [savingDivision, setSavingDivision] = useState(false);
  const [userRank, setUserRank] = useState<number>(0);
  const [viewedProfile, setViewedProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const { user, userProfile, signOut, deleteAccount, loading, refreshUserProfile } = useAuth();
  const { showAlert, showError, showSuccess, showConfirm } = useAlert();

  // Determine if we're viewing another user's profile
  const isViewingOther = !!(userId && userId !== user?.uid);
  const displayProfile = isViewingOther ? viewedProfile : userProfile;

  // Fetch another user's profile if viewing someone else
  useEffect(() => {
    if (isViewingOther && userId) {
      setLoadingProfile(true);
      getUserProfile(userId)
        .then(setViewedProfile)
        .catch(console.error)
        .finally(() => setLoadingProfile(false));

      // Fetch their rank
      getUserRank(userId)
        .then((rank) => setUserRank(rank || 0))
        .catch(console.error);

      // Fetch their public submissions only
      getPublicSubmissions(userId)
        .then(setSubmissions)
        .catch(console.error)
        .finally(() => setLoadingSubmissions(false));
    }
  }, [userId, isViewingOther]);

  // Initialize Instagram handle, height, and weight from user profile
  useEffect(() => {
    if (userProfile && !isViewingOther) {
      if (userProfile.instagramHandle) {
        setInstagramHandle(userProfile.instagramHandle);
      }
      if (userProfile.height) {
        setHeight(userProfile.height);
      }
      if (userProfile.weight) {
        setWeight(userProfile.weight);
      }
    }
  }, [userProfile?.instagramHandle, userProfile?.height, userProfile?.weight, isViewingOther]);

  useEffect(() => {
    if (user && !isViewingOther) {
      // Fetch submissions for current user
      getUserSubmissions(user.uid)
        .then(setSubmissions)
        .catch(console.error)
        .finally(() => setLoadingSubmissions(false));

      // Fetch user rank
      getUserRank(user.uid)
        .then((rank) => setUserRank(rank || 0))
        .catch(console.error);
    }
  }, [user, isViewingOther]);

  const handleLogout = async () => {
    showConfirm(
      'Log Out',
      'Are you sure you want to log out?',
      async () => {
        try {
          await signOut();
          router.replace('/login');
        } catch (error: any) {
          showError('Error', error.message);
        }
      },
      { confirmText: 'Log Out', destructive: true }
    );
  };

  const handleDeleteAccount = async () => {
    showConfirm(
      'Delete Account',
      'This will permanently delete your account and all your data including submissions, progress, and profile. This action cannot be undone.',
      async () => {
        try {
          await deleteAccount();
          router.replace('/login');
        } catch (error: any) {
          showError('Error', error.message);
        }
      },
      { confirmText: 'Delete Account', destructive: true }
    );
  };

  const handleSaveInstagram = async () => {
    if (!user) return;

    setSavingInstagram(true);
    try {
      // Clean the handle - remove @ if user included it
      const cleanHandle = instagramHandle.replace(/^@/, '').trim();
      await updateUserProfile(user.uid, { instagramHandle: cleanHandle || undefined });
      await refreshUserProfile();
      setEditingInstagram(false);
    } catch (error: any) {
      showError('Error', 'Failed to save Instagram handle');
    } finally {
      setSavingInstagram(false);
    }
  };

  const handleSaveHeight = async () => {
    if (!user) return;

    setSavingHeight(true);
    try {
      await updateUserProfile(user.uid, { height: height.trim() || undefined });
      await refreshUserProfile();
      setEditingHeight(false);
    } catch (error: any) {
      showError('Error', 'Failed to save height');
    } finally {
      setSavingHeight(false);
    }
  };

  const handleSaveWeight = async () => {
    if (!user) return;

    setSavingWeight(true);
    try {
      await updateUserProfile(user.uid, { weight: weight.trim() || undefined });
      await refreshUserProfile();
      setEditingWeight(false);
    } catch (error: any) {
      showError('Error', 'Failed to save weight');
    } finally {
      setSavingWeight(false);
    }
  };

  const handleChangeDivision = async (newDivision: Division) => {
    if (!user) return;

    setSavingDivision(true);
    try {
      await updateUserProfile(user.uid, { division: newDivision });
      await refreshUserProfile();
      setEditingDivision(false);
    } catch (error: any) {
      showError('Error', 'Failed to save division');
    } finally {
      setSavingDivision(false);
    }
  };

  const handlePlayVideo = (submission: Submission) => {
    setSelectedSubmission(submission);
    setShowVideoModal(true);
  };

  const handleToggleVisibility = async (submission: Submission) => {
    if (!user || submission.userId !== user.uid) return;

    const newVisibility = !submission.isPublic;
    try {
      await toggleSubmissionVisibility(submission.id, newVisibility);
      // Update local state
      setSubmissions(prev =>
        prev.map(s => s.id === submission.id ? { ...s, isPublic: newVisibility } : s)
      );
    } catch (error) {
      showError('Error', 'Failed to update visibility');
    }
  };

  const handleChangeProfilePicture = async () => {
    if (!user) return;

    try {
      // Request permission first
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();

      // Allow both full access AND limited access (iOS 14+ "Select Photos..." option)
      const hasAccess = permissionResult.granted || permissionResult.accessPrivileges === 'limited';

      if (!hasAccess) {
        showError('Permission Required', 'Please allow access to your photo library in Settings to upload a profile picture.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setUploadingPhoto(true);
        try {
          const photoURL = await uploadProfilePicture(user.uid, result.assets[0].uri);
          await updateUserProfile(user.uid, { photoURL });
          await refreshUserProfile();
          showSuccess('Success', 'Profile picture updated!');
        } catch (error: any) {
          showError('Upload Failed', error.message);
        } finally {
          setUploadingPhoto(false);
        }
      }
    } catch (error: any) {
      showError('Error', 'Failed to pick image');
    }
  };

  const handleShareSubmission = (submission: Submission) => {
    const shareData: ShareableChallenge = {
      name: submission.challengeName,
      icon: submission.challengeIcon || '🏆',
      category: 'Challenge',
      resultValue: submission.resultValue,
      completedAt: submission.reviewedAt?.toDate() || submission.createdAt?.toDate() || new Date(),
      userName: displayProfile?.displayName || 'User',
      userLevel: displayProfile?.completedChallenges || 1,
      mediaUrl: submission.videoUrl,
      proofType: submission.proofType,
    };
    setChallengeToShare(shareData);
    setShowShareModal(true);
  };

  // Filter submissions by status
  const approvedSubmissions = submissions.filter(s => s.status === 'approved');
  const pendingSubmissions = submissions.filter(s => s.status === 'pending');
  const rejectedSubmissions = submissions.filter(s => s.status === 'rejected');

  // Use actual approved submissions count for accuracy
  // For own profile: approvedSubmissions includes all approved
  // For other users: approvedSubmissions comes from getPublicSubmissions (all public approved)
  const actualCompletedCount = approvedSubmissions.length;

  const profile = {
    displayName: displayProfile?.displayName || 'User',
    username: displayProfile?.username || null,
    avatar: displayProfile?.avatar || '💪',
    photoURL: displayProfile?.photoURL || null,
    totalCompleted: actualCompletedCount,
    totalChallenges: 100,
    rank: userRank,
    instagramHandle: displayProfile?.instagramHandle || null,
    height: displayProfile?.height || null,
    weight: displayProfile?.weight || null,
    division: displayProfile?.division || 'open',
  };

  const toggleSection = (section: 'approved' | 'pending' | 'rejected') => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const completionPercent = (profile.totalCompleted / profile.totalChallenges) * 100;

  if (loading || loadingProfile) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Theme.colors.accent} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        {/* Header */}
        <Animated.View entering={FadeInDown.duration(400)} style={styles.header}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.headerButton, pressed && styles.headerButtonPressed]}>
            <Icon name="arrow-left" size={20} color={Theme.colors.text.primary} strokeWidth={1.5} />
          </Pressable>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>{isViewingOther ? 'USER PROFILE' : 'PROFILE'}</Text>
            <View style={styles.headerUnderline} />
          </View>
          {isViewingOther ? (
            <View style={{ width: 48 }} />
          ) : (
            <Pressable
              onPress={handleLogout}
              style={({ pressed }) => [styles.headerButton, pressed && styles.headerButtonPressed]}>
              <Icon name="arrow-right" size={20} color={Theme.colors.error} strokeWidth={1.5} />
            </Pressable>
          )}
        </Animated.View>

        <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false} keyboardDismissMode="on-drag">
          {/* Profile Card */}
          <Animated.View entering={FadeInDown.delay(100).duration(500)} style={styles.profileCardWrapper}>
            <View style={styles.profileCard}>
              {/* Avatar */}
              <View style={styles.avatarSection}>
                <View style={styles.avatarWrapper}>
                  {/* Tap photo to enlarge */}
                  <Pressable
                    onPress={() => profile.photoURL && setShowPhotoModal(true)}
                    style={({ pressed }) => [pressed && profile.photoURL && { opacity: 0.8 }]}>
                    <ProgressRing progress={completionPercent} size={100} strokeWidth={2} color={Theme.colors.accent} />
                    <View style={styles.avatarInner}>
                      {uploadingPhoto ? (
                        <ActivityIndicator size="small" color={Theme.colors.accent} />
                      ) : profile.photoURL ? (
                        <Image source={{ uri: profile.photoURL }} style={styles.avatarImage} />
                      ) : (
                        <Icon name="user" size={36} color={Theme.colors.text.primary} strokeWidth={1.5} />
                      )}
                    </View>
                  </Pressable>
                  {/* Edit badge - only on own profile */}
                  {!isViewingOther && (
                    <Pressable
                      onPress={handleChangeProfilePicture}
                      disabled={uploadingPhoto}
                      style={({ pressed }) => [styles.editBadge, pressed && { opacity: 0.7 }]}>
                      <Icon name="camera" size={12} color={Theme.colors.text.primary} strokeWidth={1.5} />
                    </Pressable>
                  )}
                </View>
                <Text style={styles.displayName}>{profile.displayName}</Text>
                {profile.username && (
                  <Text style={styles.usernameText}>@{profile.username}</Text>
                )}

                {/* Division Badge */}
                {isViewingOther ? (
                  // Viewing another user - just show their division
                  <View style={styles.divisionBadge}>
                    <Icon
                      name={profile.division === 'womens' ? 'sparkles' : 'users'}
                      size={12}
                      color={Theme.colors.accent}
                      strokeWidth={1.5}
                    />
                    <Text style={styles.divisionBadgeText}>
                      {profile.division === 'womens' ? "Women's Division" : 'Open Division'}
                    </Text>
                  </View>
                ) : editingDivision ? (
                  <View style={styles.divisionEditContainer}>
                    <Text style={styles.divisionEditLabel}>Select Division</Text>
                    <View style={styles.divisionOptions}>
                      <Pressable
                        style={({ pressed }) => [
                          styles.divisionOption,
                          profile.division === 'open' && styles.divisionOptionSelected,
                          pressed && { opacity: 0.7 },
                        ]}
                        onPress={() => handleChangeDivision('open')}
                        disabled={savingDivision}>
                        <Icon
                          name="users"
                          size={16}
                          color={profile.division === 'open' ? Theme.colors.text.inverse : Theme.colors.text.primary}
                          strokeWidth={1.5}
                        />
                        <Text style={[
                          styles.divisionOptionText,
                          profile.division === 'open' && styles.divisionOptionTextSelected,
                        ]}>
                          Open
                        </Text>
                      </Pressable>
                      <Pressable
                        style={({ pressed }) => [
                          styles.divisionOption,
                          profile.division === 'womens' && styles.divisionOptionSelected,
                          pressed && { opacity: 0.7 },
                        ]}
                        onPress={() => handleChangeDivision('womens')}
                        disabled={savingDivision}>
                        {savingDivision && profile.division !== 'womens' ? (
                          <ActivityIndicator size="small" color={Theme.colors.text.primary} />
                        ) : (
                          <>
                            <Icon
                              name="sparkles"
                              size={16}
                              color={profile.division === 'womens' ? Theme.colors.text.inverse : Theme.colors.text.primary}
                              strokeWidth={1.5}
                            />
                            <Text style={[
                              styles.divisionOptionText,
                              profile.division === 'womens' && styles.divisionOptionTextSelected,
                            ]}>
                              Women's
                            </Text>
                          </>
                        )}
                      </Pressable>
                    </View>
                    <Pressable
                      style={({ pressed }) => [styles.divisionCancelButton, pressed && { opacity: 0.7 }]}
                      onPress={() => setEditingDivision(false)}>
                      <Text style={styles.divisionCancelText}>Done</Text>
                    </Pressable>
                  </View>
                ) : (
                  <Pressable
                    style={({ pressed }) => [styles.divisionBadge, pressed && { opacity: 0.7 }]}
                    onPress={() => setEditingDivision(true)}>
                    <Icon
                      name={profile.division === 'womens' ? 'sparkles' : 'users'}
                      size={12}
                      color={Theme.colors.accent}
                      strokeWidth={1.5}
                    />
                    <Text style={styles.divisionBadgeText}>
                      {profile.division === 'womens' ? "Women's Division" : 'Open Division'}
                    </Text>
                    <Icon name="edit" size={10} color={Theme.colors.text.muted} strokeWidth={1.5} />
                  </Pressable>
                )}

                {/* Instagram Handle */}
                {isViewingOther ? (
                  // Viewing another user - just show their Instagram if they have one
                  profile.instagramHandle ? (
                    <Pressable
                      style={({ pressed }) => [styles.instagramContainer, pressed && { opacity: 0.7 }]}
                      onPress={() => Linking.openURL(`https://instagram.com/${profile.instagramHandle}`)}>
                      <Icon name="instagram" size={14} color={Theme.colors.text.secondary} strokeWidth={1.5} />
                      <Text style={styles.instagramText}>@{profile.instagramHandle}</Text>
                      <Icon name="external-link" size={12} color={Theme.colors.text.muted} strokeWidth={1.5} />
                    </Pressable>
                  ) : null
                ) : editingInstagram ? (
                  <View style={styles.instagramEditContainer}>
                    <View style={styles.instagramInputWrapper}>
                      <Text style={styles.instagramAt}>@</Text>
                      <TextInput
                        style={styles.instagramInput}
                        value={instagramHandle}
                        onChangeText={setInstagramHandle}
                        placeholder="username"
                        placeholderTextColor={Theme.colors.text.muted}
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoFocus
                      />
                    </View>
                    <View style={styles.instagramButtons}>
                      <Pressable
                        style={({ pressed }) => [styles.instagramCancelButton, pressed && { opacity: 0.7 }]}
                        onPress={() => {
                          setInstagramHandle(userProfile?.instagramHandle || '');
                          setEditingInstagram(false);
                        }}>
                        <Icon name="x" size={16} color={Theme.colors.text.muted} strokeWidth={1.5} />
                      </Pressable>
                      <Pressable
                        style={({ pressed }) => [styles.instagramSaveButton, pressed && { opacity: 0.7 }]}
                        onPress={handleSaveInstagram}
                        disabled={savingInstagram}>
                        {savingInstagram ? (
                          <ActivityIndicator size="small" color={Theme.colors.text.inverse} />
                        ) : (
                          <Icon name="check" size={16} color={Theme.colors.text.inverse} strokeWidth={1.5} />
                        )}
                      </Pressable>
                    </View>
                  </View>
                ) : profile.instagramHandle ? (
                  <View style={styles.instagramRow}>
                    <Pressable
                      style={({ pressed }) => [styles.instagramContainerLinked, pressed && { opacity: 0.7 }]}
                      onPress={() => Linking.openURL(`https://instagram.com/${profile.instagramHandle}`)}>
                      <Icon name="instagram" size={14} color={Theme.colors.text.secondary} strokeWidth={1.5} />
                      <Text style={styles.instagramText}>@{profile.instagramHandle}</Text>
                      <Icon name="external-link" size={12} color={Theme.colors.text.muted} strokeWidth={1.5} />
                    </Pressable>
                    <Pressable
                      style={({ pressed }) => [styles.instagramEditButton, pressed && { opacity: 0.7 }]}
                      onPress={() => setEditingInstagram(true)}>
                      <Icon name="edit" size={12} color={Theme.colors.text.muted} strokeWidth={1.5} />
                    </Pressable>
                  </View>
                ) : (
                  <Pressable
                    style={({ pressed }) => [styles.instagramContainer, pressed && { opacity: 0.7 }]}
                    onPress={() => setEditingInstagram(true)}>
                    <Icon name="instagram" size={14} color={Theme.colors.text.secondary} strokeWidth={1.5} />
                    <Text style={styles.instagramText}>Add Instagram</Text>
                    <Icon name="plus" size={12} color={Theme.colors.text.muted} strokeWidth={1.5} />
                  </Pressable>
                )}

                <Text style={styles.completionText}>{profile.totalCompleted} / {profile.totalChallenges} Challenges</Text>
              </View>

              {/* Quick Stats */}
              <View style={styles.quickStats}>
                <View style={styles.quickStat}>
                  <Text style={styles.quickStatValue}>{profile.rank > 0 ? `#${profile.rank}` : '-'}</Text>
                  <Text style={styles.quickStatLabel}>GLOBAL RANK</Text>
                </View>
                <View style={styles.quickStatDivider} />
                <View style={styles.quickStat}>
                  <Text style={styles.quickStatValue}>{profile.totalCompleted}</Text>
                  <Text style={styles.quickStatLabel}>COMPLETED</Text>
                </View>
              </View>

              {/* Height & Weight - only show if viewing own profile or if other user has values */}
              {(!isViewingOther || profile.height || profile.weight) && (
                <View style={styles.physicalStatsRow}>
                  {/* Height */}
                  {isViewingOther ? (
                    profile.height && (
                      <View style={styles.physicalStatBox}>
                        <Text style={styles.physicalStatBoxLabel}>HEIGHT</Text>
                        <Text style={styles.physicalStatBoxValue}>{profile.height}</Text>
                      </View>
                    )
                  ) : editingHeight ? (
                    <View style={styles.physicalStatBoxEditing}>
                      <Text style={styles.physicalStatBoxLabel}>HEIGHT</Text>
                      <TextInput
                        style={styles.physicalStatBoxInput}
                        value={height}
                        onChangeText={setHeight}
                        placeholder="5'10&quot;"
                        placeholderTextColor={Theme.colors.text.muted}
                        autoFocus
                      />
                      <View style={styles.physicalStatBoxButtons}>
                        <Pressable
                          style={({ pressed }) => [styles.physicalStatBoxCancel, pressed && { opacity: 0.7 }]}
                          onPress={() => {
                            setHeight(userProfile?.height || '');
                            setEditingHeight(false);
                          }}>
                          <Text style={styles.physicalStatBoxCancelText}>Cancel</Text>
                        </Pressable>
                        <Pressable
                          style={({ pressed }) => [styles.physicalStatBoxSave, pressed && { opacity: 0.7 }]}
                          onPress={handleSaveHeight}
                          disabled={savingHeight}>
                          {savingHeight ? (
                            <ActivityIndicator size="small" color={Theme.colors.text.inverse} />
                          ) : (
                            <Text style={styles.physicalStatBoxSaveText}>Save</Text>
                          )}
                        </Pressable>
                      </View>
                    </View>
                  ) : (
                    <Pressable
                      style={({ pressed }) => [styles.physicalStatBox, pressed && { opacity: 0.7 }]}
                      onPress={() => setEditingHeight(true)}>
                      <Text style={styles.physicalStatBoxLabel}>HEIGHT</Text>
                      <Text style={styles.physicalStatBoxValue}>{profile.height || '—'}</Text>
                      {!profile.height && <Text style={styles.physicalStatBoxHint}>Tap to add</Text>}
                    </Pressable>
                  )}

                  {/* Weight */}
                  {isViewingOther ? (
                    profile.weight && (
                      <View style={styles.physicalStatBox}>
                        <Text style={styles.physicalStatBoxLabel}>WEIGHT</Text>
                        <Text style={styles.physicalStatBoxValue}>{profile.weight}</Text>
                      </View>
                    )
                  ) : editingWeight ? (
                    <View style={styles.physicalStatBoxEditing}>
                      <Text style={styles.physicalStatBoxLabel}>WEIGHT</Text>
                      <TextInput
                        style={styles.physicalStatBoxInput}
                        value={weight}
                        onChangeText={setWeight}
                        placeholder="175 lbs"
                        placeholderTextColor={Theme.colors.text.muted}
                        autoFocus
                      />
                      <View style={styles.physicalStatBoxButtons}>
                        <Pressable
                          style={({ pressed }) => [styles.physicalStatBoxCancel, pressed && { opacity: 0.7 }]}
                          onPress={() => {
                            setWeight(userProfile?.weight || '');
                            setEditingWeight(false);
                          }}>
                          <Text style={styles.physicalStatBoxCancelText}>Cancel</Text>
                        </Pressable>
                        <Pressable
                          style={({ pressed }) => [styles.physicalStatBoxSave, pressed && { opacity: 0.7 }]}
                          onPress={handleSaveWeight}
                          disabled={savingWeight}>
                          {savingWeight ? (
                            <ActivityIndicator size="small" color={Theme.colors.text.inverse} />
                          ) : (
                            <Text style={styles.physicalStatBoxSaveText}>Save</Text>
                          )}
                        </Pressable>
                      </View>
                    </View>
                  ) : (
                    <Pressable
                      style={({ pressed }) => [styles.physicalStatBox, pressed && { opacity: 0.7 }]}
                      onPress={() => setEditingWeight(true)}>
                      <Text style={styles.physicalStatBoxLabel}>WEIGHT</Text>
                      <Text style={styles.physicalStatBoxValue}>{profile.weight || '—'}</Text>
                      {!profile.weight && <Text style={styles.physicalStatBoxHint}>Tap to add</Text>}
                    </Pressable>
                  )}
                </View>
              )}
            </View>
          </Animated.View>

          {/* Submission Stats */}
          <Animated.View entering={FadeInDown.delay(200).duration(500)} style={styles.progressSection}>
            <Text style={styles.sectionTitle}>SUBMISSIONS</Text>
            <View style={styles.progressCard}>
              <View style={styles.progressCardContent}>
                <View style={styles.progressRingContainer}>
                  <ProgressRing progress={completionPercent} size={120} strokeWidth={3} color={Theme.colors.accent} />
                  <View style={styles.progressRingInner}>
                    <Text style={styles.progressPercent}>{Math.round(completionPercent)}%</Text>
                    <Text style={styles.progressLabel}>COMPLETE</Text>
                  </View>
                </View>
                <View style={styles.progressStats}>
                  <StatCard
                    label="Approved"
                    value={approvedSubmissions.length}
                    icon="check"
                    color={Theme.colors.success}
                    delay={300}
                    onPress={() => approvedSubmissions.length > 0 && toggleSection('approved')}
                    isExpanded={expandedSection === 'approved'}
                  />
                  {/* Only show Pending/Rejected on own profile */}
                  {!isViewingOther && (
                    <>
                      <StatCard
                        label="Pending"
                        value={pendingSubmissions.length}
                        icon="clock"
                        color={Theme.colors.warning}
                        delay={350}
                        onPress={() => pendingSubmissions.length > 0 && toggleSection('pending')}
                        isExpanded={expandedSection === 'pending'}
                      />
                      <StatCard
                        label="Rejected"
                        value={rejectedSubmissions.length}
                        icon="x"
                        color={Theme.colors.error}
                        delay={400}
                        onPress={() => rejectedSubmissions.length > 0 && toggleSection('rejected')}
                        isExpanded={expandedSection === 'rejected'}
                      />
                    </>
                  )}
                </View>
              </View>
            </View>

            {/* Expanded Approved Submissions */}
            {expandedSection === 'approved' && approvedSubmissions.length > 0 && (
              <View style={styles.expandedSubmissions}>
                {approvedSubmissions.map((submission, index) => (
                  <Animated.View
                    key={submission.id}
                    entering={FadeInDown.delay(index * 50).duration(300)}
                    style={styles.recordCard}>
                    {/* Left: Thumbnail + Info */}
                    <Pressable
                      style={styles.recordLeft}
                      onPress={() => handlePlayVideo(submission)}>
                      <View style={styles.thumbnailWrapper}>
                        <MediaThumbnail
                          videoUrl={submission.videoUrl}
                          proofType={submission.proofType || 'video'}
                          size={52}
                          fallbackIcon={getIconFromEmoji(submission.challengeIcon || '🏆')}
                          showPlayIcon={!submission.autoCompleted && !!submission.videoUrl}
                        />
                      </View>
                      <View style={styles.recordInfo}>
                        <Text style={styles.recordName} numberOfLines={1}>{submission.challengeName}</Text>
                        <Text style={styles.recordCategory}>{submission.resultValue}</Text>
                      </View>
                    </Pressable>

                    {/* Right: Date + Actions */}
                    <View style={styles.recordRightSection}>
                      <Text style={styles.recordDate}>
                        {submission.reviewedAt?.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) || ''}
                      </Text>
                      {!isViewingOther && (
                        <View style={styles.recordActionButtons}>
                          <Pressable
                            onPress={() => handleToggleVisibility(submission)}
                            style={({ pressed }) => [styles.actionButton, pressed && { opacity: 0.7 }]}>
                            <Icon
                              name={submission.isPublic !== false ? 'eye' : 'eye-off'}
                              size={14}
                              color={submission.isPublic !== false ? Theme.colors.text.muted : Theme.colors.warning}
                              strokeWidth={1.5}
                            />
                          </Pressable>
                          <Pressable
                            onPress={() => handleShareSubmission(submission)}
                            style={({ pressed }) => [styles.actionButton, pressed && { opacity: 0.7 }]}>
                            <Icon name="share" size={14} color={Theme.colors.accent} strokeWidth={1.5} />
                          </Pressable>
                        </View>
                      )}
                    </View>
                  </Animated.View>
                ))}
              </View>
            )}

            {/* Expanded Pending Submissions */}
            {expandedSection === 'pending' && pendingSubmissions.length > 0 && (
              <View style={styles.expandedSubmissions}>
                {pendingSubmissions.map((submission, index) => (
                  <Animated.View
                    key={submission.id}
                    entering={FadeInDown.delay(index * 50).duration(300)}
                    style={styles.pendingCard}>
                    <View style={styles.recordLeft}>
                      <View style={styles.pendingIcon}>
                        <Icon
                          name={getIconFromEmoji(submission.challengeIcon || '🏆')}
                          size={20}
                          color={Theme.colors.warning}
                          strokeWidth={1.5}
                        />
                      </View>
                      <View style={styles.recordInfo}>
                        <Text style={styles.recordName}>{submission.challengeName}</Text>
                        <Text style={styles.recordCategory}>{submission.resultValue}</Text>
                      </View>
                    </View>
                    <View style={styles.pendingBadgeSmall}>
                      <Icon name="clock" size={12} color={Theme.colors.warning} strokeWidth={1.5} />
                      <Text style={styles.pendingBadgeText}>Awaiting Review</Text>
                    </View>
                  </Animated.View>
                ))}
              </View>
            )}

            {/* Expanded Rejected Submissions */}
            {expandedSection === 'rejected' && rejectedSubmissions.length > 0 && (
              <View style={styles.expandedSubmissions}>
                {rejectedSubmissions.map((submission, index) => (
                  <Animated.View
                    key={submission.id}
                    entering={FadeInDown.delay(index * 50).duration(300)}
                    style={styles.rejectedCard}>
                    <View style={styles.rejectedCardHeader}>
                      <View style={styles.recordLeft}>
                        <View style={styles.rejectedIcon}>
                          <Icon
                            name={getIconFromEmoji(submission.challengeIcon || '🏆')}
                            size={20}
                            color={Theme.colors.error}
                            strokeWidth={1.5}
                          />
                        </View>
                        <View style={styles.recordInfo}>
                          <Text style={styles.rejectedName}>{submission.challengeName}</Text>
                          <Text style={styles.recordCategory}>{submission.resultValue}</Text>
                        </View>
                      </View>
                      <View style={styles.rejectedBadge}>
                        <Icon name="x" size={12} color={Theme.colors.error} strokeWidth={2} />
                      </View>
                    </View>
                    {submission.rejectionReason && (
                      <View style={styles.rejectionReasonContainer}>
                        <Icon name="message" size={14} color={Theme.colors.error} strokeWidth={1.5} />
                        <Text style={styles.rejectionReasonText}>{submission.rejectionReason}</Text>
                      </View>
                    )}
                    <Text style={styles.rejectedDate}>
                      Reviewed {submission.reviewedAt?.toDate().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) || ''}
                    </Text>
                  </Animated.View>
                ))}
              </View>
            )}
          </Animated.View>

          {/* Admin Panel Link - only show on own profile */}
          {!isViewingOther && user?.email === ADMIN_EMAIL && (
            <View style={styles.adminContainer}>
              <Pressable
                style={({ pressed }) => [styles.adminButton, pressed && { opacity: 0.8 }]}
                onPress={() => router.push('/admin')}>
                <Icon name="shield" size={24} color={Theme.colors.error} strokeWidth={1.5} />
                <View style={styles.adminTextContainer}>
                  <Text style={styles.adminText}>Admin Panel</Text>
                  <Text style={styles.adminSubtext}>Review pending submissions</Text>
                </View>
                <Icon name="chevron-right" size={20} color={Theme.colors.error} strokeWidth={1.5} />
              </Pressable>
            </View>
          )}

          {/* Account Actions - only show on own profile */}
          {!isViewingOther && (
            <View style={styles.accountActionsContainer}>
              <Pressable
                style={({ pressed }) => [styles.accountActionButton, pressed && { opacity: 0.8 }]}
                onPress={() => Linking.openURL('https://type3app.com/privacy.html')}>
                <Icon name="file-text" size={16} color={Theme.colors.text.muted} strokeWidth={1.5} />
                <Text style={styles.accountActionText}>Privacy Policy</Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.deleteAccountButton, pressed && { opacity: 0.8 }]}
                onPress={handleDeleteAccount}>
                <Icon name="trash" size={16} color={Theme.colors.error} strokeWidth={1.5} />
                <Text style={styles.deleteAccountText}>Delete Account</Text>
              </Pressable>
            </View>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Share Modal */}
        <ShareModal
          visible={showShareModal}
          onClose={() => {
            setShowShareModal(false);
            setChallengeToShare(null);
          }}
          challenge={challengeToShare}
        />

        {/* Video Player Modal */}
        <VideoPlayerModal
          visible={showVideoModal}
          onClose={() => {
            setShowVideoModal(false);
            setSelectedSubmission(null);
          }}
          submission={selectedSubmission}
          userName={displayProfile?.displayName}
          showShareButton={!isViewingOther}
          onShare={(sub) => {
            setShowVideoModal(false);
            handleShareSubmission(sub);
          }}
        />

        {/* Fullscreen Photo Modal */}
        <Modal
          visible={showPhotoModal}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowPhotoModal(false)}>
          <Pressable
            style={styles.photoModalBackdrop}
            onPress={() => setShowPhotoModal(false)}>
            <View style={styles.photoModalContent}>
              {profile.photoURL && (
                <Image
                  source={{ uri: profile.photoURL }}
                  style={styles.photoModalImage}
                  resizeMode="contain"
                />
              )}
              <Pressable
                style={styles.photoModalClose}
                onPress={() => setShowPhotoModal(false)}>
                <Icon name="x" size={24} color={Theme.colors.text.primary} strokeWidth={1.5} />
              </Pressable>
            </View>
          </Pressable>
        </Modal>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  headerButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Theme.colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  headerButtonPressed: {
    opacity: 0.7,
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xl,
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.widest,
  },
  headerUnderline: {
    width: 40,
    height: 1,
    backgroundColor: Theme.colors.accent,
    marginTop: 8,
  },
  scrollView: {
    flex: 1,
  },
  profileCardWrapper: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  profileCard: {
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 24,
    ...Theme.borders.thin,
  },
  avatarSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarWrapper: {
    position: 'relative',
    marginBottom: 12,
  },
  avatarInner: {
    position: 'absolute',
    top: 10,
    left: 10,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  editBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  displayName: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size['3xl'],
    color: Theme.colors.text.primary,
    letterSpacing: Theme.typography.tracking.wider,
    marginBottom: 2,
  },
  usernameText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    letterSpacing: Theme.typography.tracking.wide,
    marginBottom: 8,
  },
  completionText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.secondary,
    letterSpacing: Theme.typography.tracking.wide,
  },
  quickStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.lg,
    padding: 16,
    ...Theme.borders.thin,
  },
  quickStat: {
    alignItems: 'center',
  },
  quickStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  quickStatValue: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xl,
    color: Theme.colors.text.primary,
    marginBottom: 4,
  },
  quickStatLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.wider,
  },
  quickStatDivider: {
    width: 1,
    height: 40,
    backgroundColor: Theme.colors.border,
  },
  progressSection: {
    marginHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.widest,
    marginBottom: 16,
  },
  progressCard: {
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    ...Theme.borders.thin,
  },
  progressCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  progressRingContainer: {
    position: 'relative',
    marginRight: 20,
  },
  progressRingInner: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressPercent: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size['2xl'],
    color: Theme.colors.text.primary,
  },
  progressLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.wider,
  },
  progressStats: {
    flex: 1,
    gap: 8,
  },
  statCard: {
    borderRadius: Theme.radius.md,
    overflow: 'hidden',
  },
  statCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.cardElevated,
    borderWidth: 1,
    gap: 8,
  },
  statCardValue: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.lg,
  },
  statCardLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.wide,
    flex: 1,
  },
  expandedSubmissions: {
    marginTop: 16,
    gap: 12,
  },
  recordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 16,
    ...Theme.borders.thin,
  },
  recordRightSection: {
    alignItems: 'flex-end',
    gap: 8,
  },
  recordActionButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
  },
  recordIcon: {
    width: 48,
    height: 48,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    ...Theme.borders.thin,
  },
  recordInfo: {
    flex: 1,
  },
  recordName: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.primary,
    marginBottom: 2,
  },
  recordCategory: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.wide,
  },
  recordRight: {
    alignItems: 'flex-end',
  },
  recordValue: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.lg,
    color: Theme.colors.text.primary,
    marginBottom: 2,
  },
  recordDate: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
  },
  recordCardContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recordIconWithPlay: {
    position: 'relative',
    width: 48,
    height: 48,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    ...Theme.borders.thin,
  },
  thumbnailWrapper: {
    marginRight: 14,
  },
  playBadge: {
    position: 'absolute',
    bottom: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: Theme.colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: 2,
  },
  imageBadge: {
    paddingLeft: 0,
    backgroundColor: Theme.colors.text.secondary,
  },
  recordActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginLeft: 12,
    paddingLeft: 12,
    borderLeftWidth: 1,
    borderLeftColor: Theme.colors.border,
  },
  visibilityButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: Theme.radius.sm,
    backgroundColor: Theme.colors.cardElevated,
  },
  visibilityText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
  },
  pendingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: `${Theme.colors.warning}40`,
  },
  pendingIcon: {
    width: 48,
    height: 48,
    borderRadius: Theme.radius.md,
    backgroundColor: `${Theme.colors.warning}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    borderWidth: 1,
    borderColor: `${Theme.colors.warning}30`,
  },
  pendingBadgeSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: `${Theme.colors.warning}15`,
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: Theme.radius.full,
    gap: 6,
  },
  pendingBadgeText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.warning,
  },
  recordEmoji: {
    fontSize: 20,
  },
  shareRecordButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
    ...Theme.borders.thin,
  },
  adminContainer: {
    paddingHorizontal: 20,
    marginTop: 16,
  },
  adminButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.card,
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.error,
    gap: 14,
  },
  adminTextContainer: {
    flex: 1,
  },
  adminText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.primary,
  },
  adminSubtext: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    marginTop: 2,
  },
  instagramRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    marginBottom: 4,
  },
  instagramContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    marginBottom: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.full,
    ...Theme.borders.thin,
  },
  instagramContainerLinked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.full,
    ...Theme.borders.thin,
  },
  instagramEditButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  instagramText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    letterSpacing: Theme.typography.tracking.wide,
  },
  instagramEditContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    marginBottom: 4,
  },
  instagramInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    ...Theme.borders.thin,
  },
  instagramAt: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
  },
  instagramInput: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.primary,
    minWidth: 120,
    paddingLeft: 4,
  },
  instagramButtons: {
    flexDirection: 'row',
    gap: 6,
  },
  instagramCancelButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Theme.colors.cardElevated,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  instagramSaveButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Theme.colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Physical Stats (Height/Weight) Styles
  physicalStatsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  physicalStatBox: {
    flex: 1,
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.lg,
    padding: 16,
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  physicalStatBoxEditing: {
    flex: 1,
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.lg,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Theme.colors.accent,
  },
  physicalStatBoxLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.widest,
    marginBottom: 8,
  },
  physicalStatBoxValue: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xl,
    color: Theme.colors.text.primary,
  },
  physicalStatBoxHint: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    marginTop: 4,
  },
  physicalStatBoxInput: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.lg,
    color: Theme.colors.text.primary,
    textAlign: 'center',
    width: '100%',
    paddingVertical: 4,
    marginBottom: 12,
  },
  physicalStatBoxButtons: {
    flexDirection: 'row',
    gap: 8,
    width: '100%',
  },
  physicalStatBoxCancel: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.card,
    alignItems: 'center',
    ...Theme.borders.thin,
  },
  physicalStatBoxCancelText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
  },
  physicalStatBoxSave: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.accent,
    alignItems: 'center',
  },
  physicalStatBoxSaveText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.inverse,
  },

  // Rejected Submissions Styles
  rejectedSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 12,
    gap: 12,
  },
  rejectedSectionLine: {
    flex: 1,
    height: 1,
    backgroundColor: Theme.colors.border,
  },
  rejectedSectionTitle: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.widest,
  },
  rejectedCard: {
    backgroundColor: Theme.colors.card,
    borderRadius: Theme.radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: `${Theme.colors.error}40`,
  },
  rejectedCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rejectedIcon: {
    width: 48,
    height: 48,
    borderRadius: Theme.radius.md,
    backgroundColor: `${Theme.colors.error}15`,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    borderWidth: 1,
    borderColor: `${Theme.colors.error}30`,
  },
  rejectedName: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.base,
    color: Theme.colors.text.secondary,
    marginBottom: 2,
  },
  rejectedBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: `${Theme.colors.error}20`,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rejectionReasonContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: `${Theme.colors.error}10`,
    borderRadius: Theme.radius.md,
    padding: 12,
    marginTop: 12,
    gap: 10,
  },
  rejectionReasonText: {
    flex: 1,
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.secondary,
    lineHeight: 20,
  },
  rejectedDate: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    marginTop: 12,
  },

  // Division Badge Styles
  divisionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    marginBottom: 4,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: `${Theme.colors.accent}15`,
    borderRadius: Theme.radius.full,
    borderWidth: 1,
    borderColor: `${Theme.colors.accent}30`,
  },
  divisionBadgeText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.accent,
    letterSpacing: Theme.typography.tracking.wide,
  },
  divisionEditContainer: {
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 8,
    gap: 12,
  },
  divisionEditLabel: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.xs,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.widest,
  },
  divisionOptions: {
    flexDirection: 'row',
    gap: 12,
  },
  divisionOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    backgroundColor: Theme.colors.cardElevated,
    borderRadius: Theme.radius.md,
    ...Theme.borders.thin,
  },
  divisionOptionSelected: {
    backgroundColor: Theme.colors.accent,
    borderColor: Theme.colors.accent,
  },
  divisionOptionText: {
    fontFamily: Theme.typography.fontFamily.regular,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.primary,
  },
  divisionOptionTextSelected: {
    color: Theme.colors.text.inverse,
  },
  divisionCancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  divisionCancelText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
  },

  // Account Actions Styles
  accountActionsContainer: {
    paddingHorizontal: 20,
    marginTop: 32,
    alignItems: 'center',
    gap: 8,
  },
  accountActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  accountActionText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.text.muted,
    letterSpacing: Theme.typography.tracking.wide,
  },
  deleteAccountButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
  },
  deleteAccountText: {
    fontFamily: Theme.typography.fontFamily.light,
    fontSize: Theme.typography.size.sm,
    color: Theme.colors.error,
    letterSpacing: Theme.typography.tracking.wide,
  },
  // Photo modal styles
  photoModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoModalContent: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  photoModalImage: {
    width: width - 40,
    height: width - 40,
    borderRadius: 20,
  },
  photoModalClose: {
    position: 'absolute',
    top: 60,
    right: 20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Theme.colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    ...Theme.borders.thin,
  },
});
