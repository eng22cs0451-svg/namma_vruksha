import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  Animated,
  Dimensions,
  RefreshControl,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

const { width } = Dimensions.get('window');

export default function ProfileScreen({ navigation }) {
  const [user, setUser] = useState(null);
  const [userStats, setUserStats] = useState({
    reportsSubmitted: 0,
    plantationSuggestions: 0,
    issuesResolved: 0,
    treesHelped: 0,
    joinDate: null,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [profileImage, setProfileImage] = useState(null);
  
  // Settings states
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [locationEnabled, setLocationEnabled] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  
  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const statsAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadUserProfile();
    startAnimations();
  }, []); // Empty dependency array to run only once

  const startAnimations = () => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(statsAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const loadUserProfile = React.useCallback(async () => {
    try {
      const { authService, reportsService, plantationService } = require('../services/supabase');
      
      // Get current user
      const { data: { user: currentUser } } = await authService.getCurrentUser();
      if (currentUser) {
        setUser(currentUser);
        
        // Load user statistics
        const [reportsResult, suggestionsResult] = await Promise.all([
          reportsService.getUserReports(),
          plantationService.getUserSuggestions(),
        ]);
        
        const reports = reportsResult.data || [];
        const suggestions = suggestionsResult.data || [];
        
        setUserStats({
          reportsSubmitted: reports.length,
          plantationSuggestions: suggestions.length,
          issuesResolved: reports.filter(r => r.status === 'resolved').length,
          treesHelped: reports.length + suggestions.length,
          joinDate: currentUser.created_at,
        });
      }
    } catch (error) {
      console.error('Error loading profile:', error);
      Alert.alert('Error', 'Failed to load profile information');
    } finally {
      setLoading(false);
    }
  }, []);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await loadUserProfile();
    setRefreshing(false);
  }, [loadUserProfile]);

  const handleImagePicker = () => {
    Alert.alert(
      'Update Profile Picture',
      'Choose how you want to update your profile picture',
      [
        { 
          text: '📷 Camera', 
          onPress: () => pickImage('camera'),
          style: 'default'
        },
        { 
          text: '🖼️ Photo Library', 
          onPress: () => pickImage('library'),
          style: 'default'
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const pickImage = async (source) => {
    try {
      let result;
      
      if (source === 'camera') {
        result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });
      } else {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.8,
        });
      }

      if (!result.canceled && result.assets && result.assets[0]) {
        setProfileImage(result.assets[0].uri);
        // Here you would upload to Supabase storage
        Alert.alert('Success', 'Profile picture updated successfully!');
      }
    } catch (error) {
      console.error('Image picker error:', error);
      Alert.alert('Error', 'Failed to update profile picture');
    }
  };

  const handleLogout = React.useCallback(() => {
    Alert.alert(
      'Confirm Logout',
      'Are you sure you want to logout? You will need to sign in again to access your account.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Logout', 
          style: 'destructive',
          onPress: performLogout
        },
      ]
    );
  }, [performLogout]);

  const performLogout = React.useCallback(async () => {
    try {
      const { authService } = require('../services/supabase');
      const { error } = await authService.signOut();
      
      if (error) {
        throw new Error(error.message);
      }
      
      // Clear local state
      setUser(null);
      setUserStats({
        reportsSubmitted: 0,
        plantationSuggestions: 0,
        issuesResolved: 0,
        treesHelped: 0,
        joinDate: null,
      });
      
      // Navigation will be handled by App.js auth state change
      console.log('Logout successful');
    } catch (error) {
      console.error('Logout error:', error);
      Alert.alert('Error', 'Failed to logout. Please try again.');
    }
  }, []);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getUserInitials = (email) => {
    if (!email) return 'U';
    const name = email.split('@')[0];
    return name.charAt(0).toUpperCase();
  };

  const getBadgeForStats = (reports, suggestions) => {
    const total = reports + suggestions;
    if (total >= 50) return { name: 'Tree Guardian', icon: '🏆', color: '#f59e0b' };
    if (total >= 20) return { name: 'Green Champion', icon: '🌟', color: '#22c55e' };
    if (total >= 10) return { name: 'Tree Helper', icon: '🌱', color: '#3b82f6' };
    if (total >= 5) return { name: 'Nature Friend', icon: '🍃', color: '#10b981' };
    return { name: 'New Member', icon: '🌿', color: '#6b7280' };
  };

  const renderStatCard = React.useCallback((title, value, icon, color, delay = 0) => (
    <Animated.View
      key={title}
      style={[
        styles.statCard,
        {
          opacity: statsAnim,
          transform: [{
            translateY: statsAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0],
            }),
          }],
        },
      ]}
    >
      <View style={[styles.statIconContainer, { backgroundColor: color + '20' }]}>
        <MaterialIcons name={icon} size={24} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statTitle}>{title}</Text>
    </Animated.View>
  ), [statsAnim]);

  const renderSettingItem = React.useCallback((title, subtitle, value, onValueChange, icon) => (
    <View key={title} style={styles.settingItem}>
      <View style={styles.settingLeft}>
        <View style={styles.settingIconContainer}>
          <MaterialIcons name={icon} size={20} color="#22c55e" />
        </View>
        <View style={styles.settingText}>
          <Text style={styles.settingTitle}>{title}</Text>
          <Text style={styles.settingSubtitle}>{subtitle}</Text>
        </View>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#e5e7eb', true: '#22c55e' }}
        thumbColor={value ? '#ffffff' : '#f3f4f6'}
      />
    </View>
  ), []);

  const renderMenuButton = React.useCallback((title, subtitle, icon, onPress, showArrow = true, color = '#1f2937') => (
    <TouchableOpacity key={title} style={styles.menuButton} onPress={onPress}>
      <View style={styles.menuLeft}>
        <View style={[styles.menuIconContainer, { backgroundColor: color + '15' }]}>
          <MaterialIcons name={icon} size={20} color={color} />
        </View>
        <View style={styles.menuText}>
          <Text style={styles.menuTitle}>{title}</Text>
          {subtitle && <Text style={styles.menuSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {showArrow && (
        <MaterialIcons name="chevron-right" size={20} color="#9ca3af" />
      )}
    </TouchableOpacity>
  ), []);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <MaterialIcons name="account-circle" size={64} color="#d1d5db" />
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const badge = getBadgeForStats(userStats.reportsSubmitted, userStats.plantationSuggestions);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
        <TouchableOpacity
          style={styles.editButton}
          onPress={() => Alert.alert('Coming Soon', 'Edit profile feature will be available soon!')}
        >
          <MaterialIcons name="edit" size={20} color="#22c55e" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Profile Header */}
        <Animated.View
          style={[
            styles.profileHeader,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          <TouchableOpacity style={styles.profileImageContainer} onPress={handleImagePicker}>
            {profileImage ? (
              <Image source={{ uri: profileImage }} style={styles.profileImage} />
            ) : (
              <View style={styles.profileImagePlaceholder}>
                <Text style={styles.profileImageText}>
                  {getUserInitials(user?.email)}
                </Text>
              </View>
            )}
            <View style={styles.cameraIcon}>
              <MaterialIcons name="camera-alt" size={16} color="white" />
            </View>
          </TouchableOpacity>

          <Text style={styles.userName}>
            {user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Tree Guardian'}
          </Text>
          <Text style={styles.userEmail}>{user?.email}</Text>

          {/* Badge */}
          <View style={[styles.badge, { backgroundColor: badge.color + '20' }]}>
            <Text style={styles.badgeIcon}>{badge.icon}</Text>
            <Text style={[styles.badgeText, { color: badge.color }]}>{badge.name}</Text>
          </View>

          {userStats.joinDate && (
            <Text style={styles.joinDate}>
              Member since {formatDate(userStats.joinDate)}
            </Text>
          )}
        </Animated.View>

        {/* Statistics */}
        <View style={styles.statsContainer}>
          <Text style={styles.sectionTitle}>Your Impact</Text>
          <View style={styles.statsGrid}>
            {renderStatCard('Reports', userStats.reportsSubmitted, 'report-problem', '#ef4444')}
            {renderStatCard('Suggestions', userStats.plantationSuggestions, 'nature', '#22c55e')}
            {renderStatCard('Resolved', userStats.issuesResolved, 'check-circle', '#10b981')}
            {renderStatCard('Trees Helped', userStats.treesHelped, 'eco', '#3b82f6')}
          </View>
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Preferences</Text>
          <View style={styles.settingsContainer}>
            {renderSettingItem(
              'Push Notifications',
              'Get notified about report updates',
              notificationsEnabled,
              setNotificationsEnabled,
              'notifications'
            )}
            {renderSettingItem(
              'Location Services',
              'Allow location access for reports',
              locationEnabled,
              setLocationEnabled,
              'location-on'
            )}
            {renderSettingItem(
              'Email Updates',
              'Receive email notifications',
              emailNotifications,
              setEmailNotifications,
              'email'
            )}
          </View>
        </View>

        {/* Menu Items */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.menuContainer}>
            {renderMenuButton(
              'My Reports',
              'View all your submitted reports',
              'assignment',
              () => navigation.navigate('MyReports')
            )}
            {renderMenuButton(
              'Help & Support',
              'Get help or contact support',
              'help-outline',
              () => Alert.alert('Help & Support', 'Contact support at support@treemonitor.com')
            )}
            {renderMenuButton(
              'Privacy Policy',
              'Read our privacy policy',
              'privacy-tip',
              () => Alert.alert('Privacy Policy', 'Privacy policy will be displayed here')
            )}
            {renderMenuButton(
              'Terms of Service',
              'Read terms and conditions',
              'description',
              () => Alert.alert('Terms of Service', 'Terms of service will be displayed here')
            )}
            {renderMenuButton(
              'About',
              'App version and information',
              'info-outline',
              () => Alert.alert('About Tree Monitor', 'Version 1.0.0\nBengaluru Urban Tree Monitoring Platform')
            )}
          </View>
        </View>

        {/* Logout Button */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <MaterialIcons name="logout" size={20} color="#ef4444" />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Thank you for helping protect Bengaluru's urban forest! 🌳
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6b7280',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1f2937',
  },
  editButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f0fdf4',
  },
  content: {
    flex: 1,
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
    backgroundColor: 'white',
    marginBottom: 20,
  },
  profileImageContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  profileImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: '#22c55e',
  },
  profileImagePlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#22c55e',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#16a34a',
  },
  profileImageText: {
    fontSize: 36,
    fontWeight: '700',
    color: 'white',
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#22c55e',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 16,
    color: '#6b7280',
    marginBottom: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 8,
  },
  badgeIcon: {
    fontSize: 16,
    marginRight: 6,
  },
  badgeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  joinDate: {
    fontSize: 14,
    color: '#9ca3af',
  },
  statsContainer: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 16,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: (width - 56) / 2,
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 4,
  },
  statTitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    fontWeight: '500',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  settingsContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    overflow: 'hidden',
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0fdf4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  menuContainer: {
    backgroundColor: 'white',
    borderRadius: 16,
    overflow: 'hidden',
  },
  menuButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuText: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 2,
  },
  menuSubtitle: {
    fontSize: 14,
    color: '#6b7280',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    borderRadius: 16,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ef4444',
    marginLeft: 8,
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 32,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
});