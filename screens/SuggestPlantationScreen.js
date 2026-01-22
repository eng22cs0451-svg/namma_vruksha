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

const TREE_SPECIES = [
  { id: 'neem', label: 'Neem', scientific: 'Azadirachta indica', benefits: 'Air purification, medicinal' },
  { id: 'banyan', label: 'Banyan', scientific: 'Ficus benghalensis', benefits: 'Shade, oxygen production' },
  { id: 'peepal', label: 'Peepal', scientific: 'Ficus religiosa', benefits: 'Oxygen at night, spiritual' },
  { id: 'mango', label: 'Mango', scientific: 'Mangifera indica', benefits: 'Fruit, shade' },
  { id: 'tamarind', label: 'Tamarind', scientific: 'Tamarindus indica', benefits: 'Fruit, shade, medicinal' },
  { id: 'gulmohar', label: 'Gulmohar', scientific: 'Delonix regia', benefits: 'Flowering, shade' },
  { id: 'rain-tree', label: 'Rain Tree', scientific: 'Samanea saman', benefits: 'Shade, ornamental' },
  { id: 'other', label: 'Other', scientific: 'Specify in description', benefits: 'Various' },
];

const LOCATION_TYPES = [
  { id: 'roadside', label: 'Roadside', icon: 'road', description: 'Along streets and roads' },
  { id: 'park', label: 'Park/Garden', icon: 'park', description: 'Public parks and gardens' },
  { id: 'residential', label: 'Residential', icon: 'home', description: 'Residential areas' },
  { id: 'commercial', label: 'Commercial', icon: 'business', description: 'Commercial areas' },
  { id: 'school', label: 'School/College', icon: 'school', description: 'Educational institutions' },
  { id: 'empty-lot', label: 'Empty Lot', icon: 'crop-free', description: 'Vacant land' },
];

const REASONS = [
  { id: 'shade', label: 'Shade & Cooling', icon: 'wb-sunny' },
  { id: 'air-quality', label: 'Air Quality', icon: 'air' },
  { id: 'beautification', label: 'Beautification', icon: 'palette' },
  { id: 'noise-reduction', label: 'Noise Reduction', icon: 'volume-down' },
  { id: 'wildlife', label: 'Wildlife Habitat', icon: 'pets' },
  { id: 'erosion', label: 'Erosion Control', icon: 'landscape' },
];

export default function SuggestPlantationScreen({ navigation }) {
  const [selectedSpecies, setSelectedSpecies] = useState(null);
  const [selectedLocationType, setSelectedLocationType] = useState(null);
  const [selectedReasons, setSelectedReasons] = useState([]);
  const [description, setDescription] = useState('');
  const [locationDescription, setLocationDescription] = useState('');
  const [photos, setPhotos] = useState([]);
  const [location, setLocation] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Get safe area insets for proper bottom padding
  let insets;
  try {
    insets = useSafeAreaInsets();
  } catch (error) {
    insets = { bottom: Platform.OS === 'ios' ? 34 : 0 };
  }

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
        'Camera and photo library access are needed to add photos to your suggestion.'
      );
    }
  };

  const getCurrentLocation = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Location access is needed to tag your suggestion.');
        return;
      }

      let currentLocation = await Location.getCurrentPositionAsync({});
      setLocation(currentLocation.coords);
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  const toggleReason = (reasonId) => {
    if (selectedReasons.includes(reasonId)) {
      setSelectedReasons(selectedReasons.filter(id => id !== reasonId));
    } else {
      setSelectedReasons([...selectedReasons, reasonId]);
    }
  };

  const addPhoto = () => {
    Alert.alert(
      'Add Photo',
      'Choose how you want to add a photo of the suggested location',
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
        Alert.alert('Photo Added', 'Photo has been added to your suggestion successfully!');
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
    if (!selectedSpecies) {
      Alert.alert('Required Field', 'Please select a tree species');
      return;
    }

    if (!selectedLocationType) {
      Alert.alert('Required Field', 'Please select a location type');
      return;
    }

    if (selectedReasons.length === 0) {
      Alert.alert('Required Field', 'Please select at least one reason for planting');
      return;
    }

    if (!locationDescription.trim()) {
      Alert.alert('Required Field', 'Please provide a location description');
      return;
    }

    setIsSubmitting(true);

    try {
      const { plantationService, fileService } = require('../services/supabase');
      
      // Upload photos first
      let photoUrls = [];
      for (const photo of photos) {
        const { data, error } = await fileService.uploadImage(photo.uri, 'plantations', 'suggestions');
        if (data && !error) {
          photoUrls.push(data.publicUrl);
        }
      }

      const selectedSpeciesData = TREE_SPECIES.find(s => s.id === selectedSpecies);
      
      const suggestionData = {
        species: selectedSpeciesData?.label || selectedSpecies,
        species_scientific: selectedSpeciesData?.scientific,
        location_type: selectedLocationType,
        reasons: selectedReasons,
        latitude: location?.latitude,
        longitude: location?.longitude,
        location_description: locationDescription.trim(),
        description: description.trim(),
        photos: photoUrls,
      };

      const { data, error } = await plantationService.submitSuggestion(suggestionData);

      if (error) {
        throw new Error(error.message);
      }

      Alert.alert(
        'Suggestion Submitted',
        'Thank you for your plantation suggestion! We will review it and consider it for future planting initiatives.',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('Suggestion submission error:', error);
      Alert.alert('Error', error.message || 'Failed to submit suggestion. Please try again.');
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
          <Text style={styles.headerTitle}>Suggest Plantation</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {/* Tree Species */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Suggested Tree Species *</Text>
            <Text style={styles.sectionSubtitle}>
              Choose the type of tree you think would be suitable for this location
            </Text>
            <View style={styles.speciesGrid}>
              {TREE_SPECIES.map((species) => (
                <TouchableOpacity
                  key={species.id}
                  style={[
                    styles.speciesCard,
                    selectedSpecies === species.id && styles.selectedSpecies,
                  ]}
                  onPress={() => setSelectedSpecies(species.id)}
                >
                  <Text
                    style={[
                      styles.speciesLabel,
                      selectedSpecies === species.id && styles.selectedSpeciesLabel,
                    ]}
                  >
                    {species.label}
                  </Text>
                  <Text style={styles.speciesScientific}>{species.scientific}</Text>
                  <Text style={styles.speciesBenefits}>{species.benefits}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Location Type */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Location Type *</Text>
            <View style={styles.locationGrid}>
              {LOCATION_TYPES.map((type) => (
                <TouchableOpacity
                  key={type.id}
                  style={[
                    styles.locationCard,
                    selectedLocationType === type.id && styles.selectedLocation,
                  ]}
                  onPress={() => setSelectedLocationType(type.id)}
                >
                  <MaterialIcons
                    name={type.icon}
                    size={24}
                    color={selectedLocationType === type.id ? '#22c55e' : '#6b7280'}
                  />
                  <Text
                    style={[
                      styles.locationLabel,
                      selectedLocationType === type.id && styles.selectedLocationLabel,
                    ]}
                  >
                    {type.label}
                  </Text>
                  <Text style={styles.locationDescription}>{type.description}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Reasons */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Reasons for Planting *</Text>
            <Text style={styles.sectionSubtitle}>
              Select one or more reasons (benefits you expect from this plantation)
            </Text>
            <View style={styles.reasonsGrid}>
              {REASONS.map((reason) => (
                <TouchableOpacity
                  key={reason.id}
                  style={[
                    styles.reasonCard,
                    selectedReasons.includes(reason.id) && styles.selectedReason,
                  ]}
                  onPress={() => toggleReason(reason.id)}
                >
                  <MaterialIcons
                    name={reason.icon}
                    size={20}
                    color={selectedReasons.includes(reason.id) ? '#22c55e' : '#6b7280'}
                  />
                  <Text
                    style={[
                      styles.reasonLabel,
                      selectedReasons.includes(reason.id) && styles.selectedReasonLabel,
                    ]}
                  >
                    {reason.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Location Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Location Description *</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Describe the exact location (e.g., 'Corner of MG Road and Brigade Road, near the bus stop')"
              placeholderTextColor="#9ca3af"
              value={locationDescription}
              onChangeText={setLocationDescription}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />
          </View>

          {/* Additional Details */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Additional Details (Optional)</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Any additional information about soil condition, space available, nearby infrastructure, etc."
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
            <Text style={styles.sectionTitle}>Photos of Location (Optional)</Text>
            <Text style={styles.sectionSubtitle}>
              Add photos to show the current state of the suggested location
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

          {/* Current Location */}
          {location && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Current Location</Text>
              <View style={styles.locationCard}>
                <MaterialIcons name="location-on" size={20} color="#22c55e" />
                <Text style={styles.locationText}>
                  {location.latitude.toFixed(6)}, {location.longitude.toFixed(6)}
                </Text>
              </View>
            </View>
          )}
        </ScrollView>

        {/* Submit Button */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={isSubmitting}
          >
            <Text style={styles.submitButtonText}>
              {isSubmitting ? 'Submitting...' : 'Submit Suggestion'}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
    paddingBottom: 0,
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
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 12,
    lineHeight: 20,
  },
  speciesGrid: {
    gap: 12,
  },
  speciesCard: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  selectedSpecies: {
    borderColor: '#22c55e',
    backgroundColor: '#f0fdf4',
  },
  speciesLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1f2937',
    marginBottom: 2,
  },
  selectedSpeciesLabel: {
    color: '#22c55e',
  },
  speciesScientific: {
    fontSize: 12,
    fontStyle: 'italic',
    color: '#6b7280',
    marginBottom: 4,
  },
  speciesBenefits: {
    fontSize: 12,
    color: '#6b7280',
  },
  locationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  locationCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  selectedLocation: {
    borderColor: '#22c55e',
    backgroundColor: '#f0fdf4',
  },
  locationLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1f2937',
    marginTop: 8,
    marginBottom: 4,
    textAlign: 'center',
  },
  selectedLocationLabel: {
    color: '#22c55e',
  },
  locationDescription: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 16,
  },
  reasonsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  reasonCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  selectedReason: {
    borderColor: '#22c55e',
    backgroundColor: '#f0fdf4',
  },
  reasonLabel: {
    fontSize: 14,
    color: '#1f2937',
    marginLeft: 6,
  },
  selectedReasonLabel: {
    color: '#22c55e',
  },
  textInput: {
    backgroundColor: 'white',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    fontSize: 16,
    color: '#1f2937',
    minHeight: 80,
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
  locationText: {
    fontSize: 14,
    color: '#1f2937',
    marginLeft: 8,
  },
  footer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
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
