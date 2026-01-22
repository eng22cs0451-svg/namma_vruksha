import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const ISSUE_TYPES = [
  { id: 'disease', label: 'Disease/Pest', icon: 'bug-report', description: 'Signs of disease or pest infestation' },
  { id: 'damage', label: 'Physical Damage', icon: 'warning', description: 'Broken branches, cuts, or structural damage' },
  { id: 'dead', label: 'Dead/Dying', icon: 'dangerous', description: 'Tree appears dead or dying' },
  { id: 'overgrown', label: 'Overgrown', icon: 'forest', description: 'Tree needs pruning or maintenance' },
  { id: 'fallen', label: 'Fallen Tree', icon: 'call-made', description: 'Tree has fallen or is about to fall' },
  { id: 'other', label: 'Other', icon: 'help-outline', description: 'Other issues not listed above' },
];

const PRIORITY_LEVELS = [
  { id: 'low', label: 'Low', color: '#22c55e', description: 'Non-urgent issue' },
  { id: 'medium', label: 'Medium', color: '#eab308', description: 'Needs attention soon' },
  { id: 'high', label: 'High', color: '#f97316', description: 'Requires prompt action' },
  { id: 'urgent', label: 'Urgent', color: '#ef4444', description: 'Immediate safety concern' },
];

export default function ReportIssueScreen({ route, navigation }) {
  const [selectedIssueType, setSelectedIssueType] = useState(null);
  const [selectedPriority, setSelectedPriority] = useState('medium');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState([]);
  const [location, setLocation] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Pre-filled tree data if coming from tree detail
  const treeData = route.params?.tree || null;
  
  // Get safe area insets for proper bottom padding
  let insets;
  try {
    insets = useSafeAreaInsets();
  } catch (error) {
    insets = { bottom: Platform.OS === 'ios' ? 34 : 0 };
  }
  
  // Calculate minimal bottom padding: tab bar height (60) + safe area (no extra margin)
  const bottomPadding = 60 + insets.bottom;

  useEffect(() => {
    getCurrentLocation();
    requestPermissions();
  }, []);

  const requestPermissions = async () => {
    const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
    const { status: libraryStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (cameraStatus !== 'granted' || libraryStatus !== 'granted') {
      Alert.alert(
        'Permissions Required',
        'Camera and photo library access are needed to add photos to your report.'
      );
    }
  };

  const getCurrentLocation = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Location access is needed to tag your report.');
        return;
      }

      let currentLocation = await Location.getCurrentPositionAsync({});
      setLocation(currentLocation.coords);
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  const addPhoto = () => {
    Alert.alert(
      'Add Photo',
      'Choose how you want to add a photo to help us better understand the issue',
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
          aspect: [4, 3],
          quality: 0.8,
          exif: false, // Reduce file size
        });
      } else {
        result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.8,
          exif: false, // Reduce file size
        });
      }

      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        
        // Validate file size (max 5MB)
        if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
          Alert.alert('File Too Large', 'Please select an image smaller than 5MB');
          return;
        }
        
        setPhotos([...photos, asset]);
        
        // Show success feedback
        Alert.alert('Photo Added', 'Photo has been added to your report successfully!');
      }
    } catch (error) {
      console.error('Image picker error:', error);
      Alert.alert('Error', 'Failed to pick image. Please try again or check your permissions.');
    }
  };

  const removePhoto = (index) => {
    const newPhotos = photos.filter((_, i) => i !== index);
    setPhotos(newPhotos);
  };

  const handleSubmit = async () => {
    // Comprehensive validation with user-friendly messages
    if (!selectedIssueType) {
      Alert.alert('Missing Information', 'Please select what type of issue you\'re reporting to help us categorize it properly.');
      return;
    }

    if (!description.trim()) {
      Alert.alert('Missing Description', 'Please provide a detailed description of the issue. This helps our team understand and address the problem effectively.');
      return;
    }

    if (description.trim().length < 10) {
      Alert.alert('Description Too Short', 'Please provide a more detailed description (at least 10 characters) to help us understand the issue better.');
      return;
    }

    if (!location) {
      Alert.alert('Location Required', 'We need your location to process this report. Please enable location services and try again.');
      return;
    }

    setIsSubmitting(true);

    try {
      const { reportsService, fileService } = require('../services/supabase');
      
      // Upload photos first
      let photoUrls = [];
      for (const photo of photos) {
        const { data, error } = await fileService.uploadImage(photo.uri, 'reports', 'issues');
        if (data && !error) {
          photoUrls.push(data.publicUrl);
        }
      }

      const reportData = {
        type: 'issue',
        issue_type: selectedIssueType,
        title: `${ISSUE_TYPES.find(t => t.id === selectedIssueType)?.label || 'Issue'} Report`,
        description: description.trim(),
        priority: selectedPriority,
        latitude: location?.latitude,
        longitude: location?.longitude,
        location_description: `${location?.latitude.toFixed(6)}, ${location?.longitude.toFixed(6)}`,
        photos: photoUrls,
        tree_id: treeData?.id || null,
      };

      const { data, error } = await reportsService.submitReport(reportData);

      if (error) {
        throw new Error(error.message);
      }

      Alert.alert(
        'Report Submitted',
        'Thank you for your report! We will review it and take appropriate action.',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('Report submission error:', error);
      Alert.alert('Error', error.message || 'Failed to submit report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardView}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <MaterialIcons name="arrow-back" size={24} color="#1f2937" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Report Tree Issue</Text>
          <View style={styles.placeholder} />
        </View>

        {/* Content with proper bottom spacing */}
        <ScrollView 
          style={styles.content} 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Tree Information (if pre-selected) */}
          {treeData && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Tree Information</Text>
              <View style={styles.treeInfoCard}>
                <MaterialIcons name="nature" size={24} color="#22c55e" />
                <View style={styles.treeInfo}>
                  <Text style={styles.treeType}>{treeData.type} Tree</Text>
                  <Text style={styles.treeLocation}>
                    {treeData.latitude.toFixed(4)}, {treeData.longitude.toFixed(4)}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Issue Type */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Issue Type *</Text>
            <View style={styles.issueTypeGrid}>
              {ISSUE_TYPES.map((type) => (
                <TouchableOpacity
                  key={type.id}
                  style={[
                    styles.issueTypeCard,
                    selectedIssueType === type.id && styles.selectedIssueType,
                  ]}
                  onPress={() => setSelectedIssueType(type.id)}
                >
                  <MaterialIcons
                    name={type.icon}
                    size={24}
                    color={selectedIssueType === type.id ? '#22c55e' : '#6b7280'}
                  />
                  <Text
                    style={[
                      styles.issueTypeLabel,
                      selectedIssueType === type.id && styles.selectedIssueTypeLabel,
                    ]}
                  >
                    {type.label}
                  </Text>
                  <Text style={styles.issueTypeDescription}>{type.description}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Priority Level */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Priority Level</Text>
            <View style={styles.priorityButtons}>
              {PRIORITY_LEVELS.map((priority) => (
                <TouchableOpacity
                  key={priority.id}
                  style={[
                    styles.priorityButton,
                    selectedPriority === priority.id && {
                      backgroundColor: priority.color,
                      borderColor: priority.color,
                    },
                  ]}
                  onPress={() => setSelectedPriority(priority.id)}
                >
                  <Text
                    style={[
                      styles.priorityButtonText,
                      selectedPriority === priority.id && styles.selectedPriorityText,
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                  >
                    {priority.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description *</Text>
            <TextInput
              style={styles.descriptionInput}
              placeholder="Please describe the issue in detail..."
              placeholderTextColor="#9ca3af"
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          {/* Photos */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Photos (Optional)</Text>
            <Text style={styles.sectionSubtitle}>
              Add photos to help us better understand the issue
            </Text>
            
            <View style={styles.photosContainer}>
              {photos.map((photo, index) => (
                <View key={index} style={styles.photoContainer}>
                  <Image source={{ uri: photo.uri }} style={styles.photo} />
                  <TouchableOpacity
                    style={styles.removePhotoButton}
                    onPress={() => removePhoto(index)}
                  >
                    <MaterialIcons name="close" size={16} color="white" />
                  </TouchableOpacity>
                </View>
              ))}
              
              {photos.length < 3 && (
                <TouchableOpacity style={styles.addPhotoButton} onPress={addPhoto}>
                  <MaterialIcons name="add-a-photo" size={32} color="#6b7280" />
                  <Text style={styles.addPhotoText}>Add Photo</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Location */}
          {location && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Location</Text>
              <View style={styles.locationCard}>
                <MaterialIcons name="location-on" size={20} color="#22c55e" />
                <Text style={styles.locationText}>
                  {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                </Text>
              </View>
            </View>
          )}

          {/* Submit Button - Integrated into scroll content */}
          <View style={styles.submitSection}>
            <TouchableOpacity
              style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={isSubmitting}
            >
              <Text style={styles.submitButtonText}>
                {isSubmitting ? 'Submitting...' : 'Submit Report'}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
  },
  placeholder: {
    width: 32,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 16, // Minimal bottom padding
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
  },
  treeInfoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  treeInfo: {
    marginLeft: 12,
    flex: 1,
  },
  treeType: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1f2937',
  },
  treeLocation: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  issueTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  issueTypeCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  selectedIssueType: {
    borderColor: '#22c55e',
    backgroundColor: '#f0fdf4',
  },
  issueTypeLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1f2937',
    marginTop: 8,
    marginBottom: 4,
    textAlign: 'center',
  },
  selectedIssueTypeLabel: {
    color: '#22c55e',
  },
  issueTypeDescription: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 16,
  },
  priorityButtons: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'nowrap',
  },
  priorityButton: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 70,
  },
  priorityButtonText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6b7280',
    textAlign: 'center',
  },
  selectedPriorityText: {
    color: 'white',
  },
  descriptionInput: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    fontSize: 16,
    color: '#1f2937',
    minHeight: 100,
  },
  photosContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  photoContainer: {
    position: 'relative',
  },
  photo: {
    width: 80,
    height: 80,
    borderRadius: 8,
  },
  removePhotoButton: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#ef4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addPhotoButton: {
    width: 80,
    height: 80,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#d1d5db',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'white',
  },
  addPhotoText: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
    textAlign: 'center',
  },
  locationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  locationText: {
    fontSize: 14,
    color: '#1f2937',
    marginLeft: 8,
  },
  submitSection: {
    marginTop: 8,
    marginBottom: 0, // No extra bottom margin
  },
  submitButton: {
    backgroundColor: '#22c55e',
    borderRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  submitButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});
