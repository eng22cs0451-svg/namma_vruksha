import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  Modal,
  TextInput,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { reportsService, plantationService, fileService } from '../services/supabase';

const STATUS_COLORS = {
  pending: '#6b7280',
  under_review: '#3b82f6',
  in_progress: '#f59e0b',
  approved: '#22c55e',
  resolved: '#22c55e',
  rejected: '#ef4444',
};

const STATUS_LABELS = {
  pending: 'Pending',
  under_review: 'Under Review',
  in_progress: 'In Progress',
  approved: 'Approved',
  resolved: 'Resolved',
  rejected: 'Rejected',
};

const PRIORITY_COLORS = {
  low: '#22c55e',
  medium: '#eab308',
  high: '#f97316',
  urgent: '#ef4444',
};

export default function ReportDetailScreen({ route, navigation }) {
  const { reportId, reportType } = route.params;
  const [reportData, setReportData] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editedReport, setEditedReport] = useState({});
  const [loading, setLoading] = useState(true);
  const [imageViewerVisible, setImageViewerVisible] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  useEffect(() => {
    // Load fresh data for the report
    loadReportDetails();
  }, []);

  const loadReportDetails = async () => {
    try {
      setLoading(true);
      let freshData;
      
      if (reportType === 'issue') {
        const { data, error } = await reportsService.getReportById(reportId);
        if (!error && data) {
          freshData = data;
        }
      } else if (reportType === 'plantation') {
        const { data, error } = await plantationService.getSuggestionById(reportId);
        if (!error && data) {
          freshData = {
            ...data,
            type: 'plantation',
            title: `${data.species} plantation suggestion`,
          };
        }
      }
      
      if (freshData) {
        setReportData(freshData);
        setEditedReport(freshData);
      }
    } catch (error) {
      console.error('Error loading report details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = () => {
    setEditedReport({ ...reportData });
    setIsEditing(true);
  };

  const handleCancelEdit = () => {
    setEditedReport({});
    setIsEditing(false);
  };

  const handleSaveEdit = async () => {
    try {
      setLoading(true);
      let result;

      if (reportData.type === 'issue') {
        result = await reportsService.updateReport(reportData.id, {
          title: editedReport.title,
          description: editedReport.description,
          location_description: editedReport.location_description,
          priority: editedReport.priority,
        });
      } else if (reportData.type === 'plantation') {
        result = await plantationService.updateSuggestion(reportData.id, {
          description: editedReport.description,
          location_description: editedReport.location_description,
        });
      }

      if (result.error) {
        throw result.error;
      }

      setReportData({ ...reportData, ...editedReport });
      setIsEditing(false);
      Alert.alert('Success', 'Report updated successfully');
    } catch (error) {
      console.error('Error updating report:', error);
      Alert.alert('Error', 'Failed to update report. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Report',
      'Are you sure you want to delete this report? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: confirmDelete },
      ]
    );
  };

  const confirmDelete = async () => {
    try {
      setLoading(true);
      let result;

      if (reportData.type === 'issue') {
        result = await reportsService.deleteReport(reportData.id);
      } else if (reportData.type === 'plantation') {
        result = await plantationService.deleteSuggestion(reportData.id);
      }

      if (result.error) {
        throw result.error;
      }

      Alert.alert('Success', 'Report deleted successfully', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (error) {
      console.error('Error deleting report:', error);
      Alert.alert('Error', 'Failed to delete report. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const addPhoto = async () => {
    Alert.alert(
      'Add Photo',
      'Choose how you want to add a photo',
      [
        { text: 'Camera', onPress: () => pickImage('camera') },
        { text: 'Gallery', onPress: () => pickImage('gallery') },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const pickImage = async (source) => {
    try {
      let result;
      
      if (source === 'camera') {
        result = await ImagePicker.launchCameraAsync({
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.8,
        });
      } else {
        result = await ImagePicker.launchImageLibraryAsync({
          allowsEditing: true,
          aspect: [4, 3],
          quality: 0.8,
        });
      }

      if (!result.canceled && result.assets[0]) {
        setLoading(true);
        
        // Upload the image
        const { data, error } = await fileService.uploadImage(
          result.assets[0].uri,
          reportData.type === 'issue' ? 'reports' : 'plantations',
          'additional'
        );

        if (!error && data) {
          // Update the report with new photo
          const updatedPhotos = [...(reportData.photos || []), data.publicUrl];
          
          let updateResult;
          if (reportData.type === 'issue') {
            updateResult = await reportsService.updateReport(reportData.id, {
              photos: updatedPhotos
            });
          } else {
            updateResult = await plantationService.updateSuggestion(reportData.id, {
              photos: updatedPhotos
            });
          }

          if (!updateResult.error) {
            setReportData({ ...reportData, photos: updatedPhotos });
            Alert.alert('Success', 'Photo added successfully');
          }
        }
      }
    } catch (error) {
      console.error('Error adding photo:', error);
      Alert.alert('Error', 'Failed to add photo');
    } finally {
      setLoading(false);
    }
  };

  const openImageViewer = (index) => {
    setSelectedImageIndex(index);
    setImageViewerVisible(true);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const canEdit = () => {
    // Users can edit reports that are pending or under review
    return ['pending', 'under_review'].includes(reportData.status);
  };

  const canDelete = () => {
    // Users can delete reports that are pending
    return reportData.status === 'pending';
  };

  // Show loading state
  if (loading || !reportData) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#22c55e" />
          <Text style={styles.loadingText}>Loading report details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#22c55e" />
        </View>
      )}

      <ScrollView 
        style={styles.content} 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Action Buttons */}
        <View style={styles.actionButtonsContainer}>
          {canEdit() && (
            <TouchableOpacity onPress={handleEdit} style={styles.primaryActionButton}>
              <MaterialIcons name="edit" size={20} color="white" />
              <Text style={styles.actionButtonText}>Edit</Text>
            </TouchableOpacity>
          )}
          {canDelete() && (
            <TouchableOpacity onPress={handleDelete} style={styles.deleteActionButton}>
              <MaterialIcons name="delete" size={20} color="white" />
              <Text style={styles.actionButtonText}>Delete</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Status Badge */}
        <View style={styles.statusContainer}>
          <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[reportData.status] }]}>
            <Text style={styles.statusText}>{STATUS_LABELS[reportData.status]}</Text>
          </View>
          {reportData.priority && (
            <View style={[styles.priorityBadge, { backgroundColor: PRIORITY_COLORS[reportData.priority] }]}>
              <Text style={styles.priorityText}>
                {reportData.priority.charAt(0).toUpperCase() + reportData.priority.slice(1)} Priority
              </Text>
            </View>
          )}
        </View>

        {/* Title */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Title</Text>
          {isEditing ? (
            <TextInput
              style={styles.input}
              value={editedReport.title}
              onChangeText={(text) => setEditedReport({ ...editedReport, title: text })}
              placeholder="Enter title"
            />
          ) : (
            <Text style={styles.sectionContent}>{reportData.title}</Text>
          )}
        </View>

        {/* Description */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Description</Text>
          {isEditing ? (
            <TextInput
              style={[styles.input, styles.textArea]}
              value={editedReport.description}
              onChangeText={(text) => setEditedReport({ ...editedReport, description: text })}
              placeholder="Enter description"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          ) : (
            <Text style={styles.sectionContent}>{reportData.description || 'No description provided'}</Text>
          )}
        </View>

        {/* Location */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Location</Text>
          {isEditing ? (
            <TextInput
              style={styles.input}
              value={editedReport.location_description}
              onChangeText={(text) => setEditedReport({ ...editedReport, location_description: text })}
              placeholder="Enter location description"
            />
          ) : (
            <Text style={styles.sectionContent}>{reportData.location_description || reportData.location}</Text>
          )}
          
          {reportData.latitude && reportData.longitude && (
            <TouchableOpacity
              style={styles.mapButton}
              onPress={async () => {
                const url = `https://www.google.com/maps/search/?api=1&query=${reportData.latitude},${reportData.longitude}`;
                try {
                  const supported = await Linking.canOpenURL(url);
                  if (supported) {
                    await Linking.openURL(url);
                  } else {
                    Alert.alert('Error', 'Unable to open maps application');
                  }
                } catch (error) {
                  console.error('Error opening maps:', error);
                  Alert.alert('Error', 'Failed to open location in maps');
                }
              }}
            >
              <MaterialIcons name="location-on" size={16} color="#3b82f6" />
              <Text style={styles.mapButtonText}>View on Map</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Species (for plantation suggestions) */}
        {reportData.type === 'plantation' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Tree Species</Text>
            <Text style={styles.sectionContent}>{reportData.species}</Text>
            {reportData.species_scientific && (
              <Text style={styles.scientificName}>{reportData.species_scientific}</Text>
            )}
          </View>
        )}

        {/* Reasons (for plantation suggestions) */}
        {reportData.type === 'plantation' && reportData.reasons && reportData.reasons.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Reasons</Text>
            <View style={styles.reasonsContainer}>
              {reportData.reasons.map((reason, index) => (
                <View key={index} style={styles.reasonChip}>
                  <Text style={styles.reasonText}>{reason}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Photos */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Photos</Text>
            {canEdit() && (
              <TouchableOpacity onPress={addPhoto} style={styles.addPhotoButton}>
                <MaterialIcons name="add-a-photo" size={20} color="#3b82f6" />
                <Text style={styles.addPhotoText}>Add Photo</Text>
              </TouchableOpacity>
            )}
          </View>
          
          {reportData.photos && reportData.photos.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photosContainer}>
              {reportData.photos.map((photo, index) => (
                <TouchableOpacity
                  key={index}
                  onPress={() => openImageViewer(index)}
                  style={styles.photoContainer}
                >
                  <Image source={{ uri: photo }} style={styles.photo} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.noPhotosText}>No photos available</Text>
          )}
        </View>

        {/* Date Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Report Information</Text>
          <View style={styles.infoContainer}>
            <View style={styles.infoRow}>
              <MaterialIcons name="calendar-today" size={16} color="#6b7280" />
              <Text style={styles.infoText}>Created: {formatDate(reportData.created_at)}</Text>
            </View>
            <View style={styles.infoRow}>
              <MaterialIcons name="schedule" size={16} color="#6b7280" />
              <Text style={styles.infoText}>Time: {formatTime(reportData.created_at)}</Text>
            </View>
            {reportData.updated_at && reportData.updated_at !== reportData.created_at && (
              <View style={styles.infoRow}>
                <MaterialIcons name="update" size={16} color="#6b7280" />
                <Text style={styles.infoText}>Updated: {formatDate(reportData.updated_at)}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Admin Notes (if any) */}
        {reportData.admin_notes && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Admin Notes</Text>
            <View style={styles.adminNotesContainer}>
              <Text style={styles.adminNotesText}>{reportData.admin_notes}</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Edit Actions */}
      {isEditing && (
        <View style={styles.editActions}>
          <TouchableOpacity onPress={handleCancelEdit} style={styles.cancelButton}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleSaveEdit} style={styles.saveButton}>
            <Text style={styles.saveButtonText}>Save Changes</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Image Viewer Modal */}
      <Modal visible={imageViewerVisible} transparent={true}>
        <View style={styles.imageViewerContainer}>
          <TouchableOpacity
            style={styles.imageViewerClose}
            onPress={() => setImageViewerVisible(false)}
          >
            <MaterialIcons name="close" size={30} color="white" />
          </TouchableOpacity>
          {reportData.photos && reportData.photos[selectedImageIndex] && (
            <Image
              source={{ uri: reportData.photos[selectedImageIndex] }}
              style={styles.fullScreenImage}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  statusContainer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
    marginBottom: 24,
    paddingHorizontal: 4,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  priorityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  priorityText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  section: {
    marginBottom: 28,
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
  },
  sectionContent: {
    fontSize: 14,
    color: '#4b5563',
    lineHeight: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: 'white',
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingVertical: 8,
  },
  mapButtonText: {
    color: '#3b82f6',
    fontSize: 14,
    marginLeft: 4,
  },
  scientificName: {
    fontSize: 12,
    fontStyle: 'italic',
    color: '#6b7280',
    marginTop: 4,
  },
  reasonsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  reasonChip: {
    backgroundColor: '#e0f2fe',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  reasonText: {
    fontSize: 12,
    color: '#0369a1',
  },
  addPhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#e0f2fe',
    borderRadius: 16,
  },
  addPhotoText: {
    color: '#3b82f6',
    fontSize: 12,
    marginLeft: 4,
  },
  photosContainer: {
    paddingVertical: 8,
  },
  photoContainer: {
    marginRight: 12,
  },
  photo: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  noPhotosText: {
    fontSize: 14,
    color: '#9ca3af',
    fontStyle: 'italic',
  },
  infoContainer: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#4b5563',
    marginLeft: 8,
  },
  adminNotesContainer: {
    backgroundColor: '#fef3c7',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  adminNotesText: {
    fontSize: 14,
    color: '#92400e',
  },
  editActions: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
  },
  saveButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#22c55e',
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  imageViewerContainer: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageViewerClose: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 1,
    padding: 10,
  },
  fullScreenImage: {
    width: '90%',
    height: '80%',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    backgroundColor: '#f8fafc',
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 16,
    textAlign: 'center',
    fontWeight: '500',
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    backgroundColor: 'white',
    marginBottom: 8,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  primaryActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3b82f6',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 5,
  },
  deleteActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ef4444',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 5,
  },
  actionButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
});