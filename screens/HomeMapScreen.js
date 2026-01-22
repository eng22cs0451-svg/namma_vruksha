import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import * as Location from 'expo-location';
import { MaterialIcons } from '@expo/vector-icons';
import { treesService, reportsService, subscriptionService, plantationService } from '../services/supabase';

const BENGALURU_REGION = {
  latitude: 12.9716,
  longitude: 77.5946,
  latitudeDelta: 0.0922,
  longitudeDelta: 0.0421,
};

export default function HomeMapScreen({ navigation }) {
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [trees, setTrees] = useState([]);
  const [reports, setReports] = useState([]);
  const [allReports, setAllReports] = useState([]);
  const [plantationSuggestions, setPlantationSuggestions] = useState([]);
  const [selectedTree, setSelectedTree] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [mapRegion, setMapRegion] = useState(BENGALURU_REGION);
  const [showFilters, setShowFilters] = useState(false);
  const [mapFilters, setMapFilters] = useState({
    showTrees: true,
    showMyReports: true,
    showAllReports: true,
    showSuggestions: true,
    reportStatus: 'all',
    reportPriority: 'all',
    treeHealth: 'all'
  });
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    getCurrentLocation();
    loadMapData();
    
    // Set up real-time subscriptions
    const treesSubscription = subscriptionService.subscribeToTrees((payload) => {
      console.log('Trees updated:', payload);
      loadMapData();
    });

    const reportsSubscription = subscriptionService.subscribeToUserReports(null, (payload) => {
      console.log('Reports updated:', payload);
      loadMapData();
    });

    return () => {
      subscriptionService.unsubscribe(treesSubscription);
      subscriptionService.unsubscribe(reportsSubscription);
    };
  }, []);

  // Reload data when filters change
  useEffect(() => {
    loadMapData();
  }, [mapFilters]);

  const getCurrentLocation = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission denied', 'Location permission is required to show your position on the map.');
        setLoading(false);
        return;
      }

      let currentLocation = await Location.getCurrentPositionAsync({});
      setLocation(currentLocation.coords);
      
      // Update map region to user's location if within Bengaluru
      const userLat = currentLocation.coords.latitude;
      const userLng = currentLocation.coords.longitude;
      
      // Check if user is in Bengaluru (rough bounds)
      if (userLat >= 12.8 && userLat <= 13.2 && userLng >= 77.3 && userLng <= 77.8) {
        setMapRegion({
          ...mapRegion,
          latitude: userLat,
          longitude: userLng,
        });
      }
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert('Error', 'Could not get current location');
    } finally {
      setLoading(false);
    }
  };

  const loadMapData = async () => {
    try {
      // Calculate bounds for current map region
      const bounds = {
        north: mapRegion.latitude + mapRegion.latitudeDelta / 2,
        south: mapRegion.latitude - mapRegion.latitudeDelta / 2,
        east: mapRegion.longitude + mapRegion.longitudeDelta / 2,
        west: mapRegion.longitude - mapRegion.longitudeDelta / 2,
      };
      
      // Load data in parallel
      const [treesResult, userReportsResult, allReportsResult, suggestionsResult] = await Promise.all([
        treesService.getTreesInBounds(bounds),
        reportsService.getUserReports(),
        reportsService.getAllPublicReports(mapFilters),
        plantationService.getUserSuggestions()
      ]);
      
      // Process trees data
      if (!treesResult.error && treesResult.data) {
        const transformedTrees = treesResult.data.map(tree => ({
          id: tree.id,
          latitude: parseFloat(tree.latitude),
          longitude: parseFloat(tree.longitude),
          type: tree.type,
          health: tree.health || 'unknown',
          lastInspected: tree.last_inspected,
          ndvi: tree.ndvi || 0.5,
        }));
        setTrees(transformedTrees);
      } else {
        console.error('Error loading trees:', treesResult.error);
        setTrees([]);
      }

      // Process user reports
      if (!userReportsResult.error && userReportsResult.data) {
        setReports(userReportsResult.data);
      } else {
        setReports([]);
      }

      // Process all public reports
      if (!allReportsResult.error && allReportsResult.data) {
        // Filter reports within bounds
        const reportsInBounds = allReportsResult.data.filter(report => 
          report.latitude && report.longitude &&
          parseFloat(report.latitude) >= bounds.south &&
          parseFloat(report.latitude) <= bounds.north &&
          parseFloat(report.longitude) >= bounds.west &&
          parseFloat(report.longitude) <= bounds.east
        );
        setAllReports(reportsInBounds);
      } else {
        setAllReports([]);
      }

      // Process plantation suggestions
      if (!suggestionsResult.error && suggestionsResult.data) {
        const suggestionsInBounds = suggestionsResult.data.filter(suggestion => 
          suggestion.latitude && suggestion.longitude &&
          parseFloat(suggestion.latitude) >= bounds.south &&
          parseFloat(suggestion.latitude) <= bounds.north &&
          parseFloat(suggestion.longitude) >= bounds.west &&
          parseFloat(suggestion.longitude) <= bounds.east
        );
        setPlantationSuggestions(suggestionsInBounds);
      } else {
        setPlantationSuggestions([]);
      }
    } catch (error) {
      console.error('Error loading map data:', error);
      setTrees([]);
      setReports([]);
      setAllReports([]);
      setPlantationSuggestions([]);
    }
  };

  const getMarkerColor = (health) => {
    switch (health) {
      case 'healthy':
        return '#22c55e'; // Green
      case 'moderate':
        return '#eab308'; // Yellow
      case 'poor':
        return '#ef4444'; // Red
      default:
        return '#6b7280'; // Gray
    }
  };

  const onMarkerPress = (tree) => {
    setSelectedTree(tree);
  };

  const onReportMarkerPress = (report) => {
    Alert.alert(
      'Report Details',
      `Status: ${report.status}\nTitle: ${report.title}\nType: ${report.type}\nPriority: ${report.priority}`,
      [
        { text: 'View Details', onPress: () => navigation.navigate('MyReports') },
        { text: 'Close', style: 'cancel' }
      ]
    );
  };

  const getReportMarkerColor = (status) => {
    switch (status) {
      case 'pending':
        return '#eab308'; // Yellow
      case 'under_review':
        return '#3b82f6'; // Blue
      case 'in_progress':
        return '#8b5cf6'; // Purple
      case 'resolved':
        return '#22c55e'; // Green
      case 'rejected':
        return '#ef4444'; // Red
      default:
        return '#6b7280'; // Gray
    }
  };

  const getSuggestionMarkerColor = (status) => {
    switch (status) {
      case 'under_review':
        return '#f59e0b'; // Amber
      case 'approved':
        return '#10b981'; // Emerald
      case 'rejected':
        return '#ef4444'; // Red
      case 'implemented':
        return '#6366f1'; // Indigo
      default:
        return '#6b7280'; // Gray
    }
  };

  const handleFilterChange = (filterKey, value) => {
    setMapFilters(prev => ({
      ...prev,
      [filterKey]: value
    }));
  };

  const getFilteredTrees = () => {
    if (!mapFilters.showTrees) return [];
    if (mapFilters.treeHealth === 'all') return trees;
    return trees.filter(tree => tree.health === mapFilters.treeHealth);
  };

  const getFilteredUserReports = () => {
    if (!mapFilters.showMyReports) return [];
    let filtered = reports;
    if (mapFilters.reportStatus !== 'all') {
      filtered = filtered.filter(report => report.status === mapFilters.reportStatus);
    }
    if (mapFilters.reportPriority !== 'all') {
      filtered = filtered.filter(report => report.priority === mapFilters.reportPriority);
    }
    return filtered;
  };

  const getFilteredAllReports = () => {
    if (!mapFilters.showAllReports) return [];
    let filtered = allReports;
    if (mapFilters.reportStatus !== 'all') {
      filtered = filtered.filter(report => report.status === mapFilters.reportStatus);
    }
    if (mapFilters.reportPriority !== 'all') {
      filtered = filtered.filter(report => report.priority === mapFilters.reportPriority);
    }
    return filtered;
  };

  const getFilteredSuggestions = () => {
    if (!mapFilters.showSuggestions) return [];
    return plantationSuggestions;
  };

  const onSuggestionMarkerPress = (suggestion) => {
    Alert.alert(
      'Plantation Suggestion',
      `Species: ${suggestion.species}\nStatus: ${suggestion.status}\nLocation: ${suggestion.location_description || 'Location provided'}`,
      [
        { text: 'View Details', onPress: () => navigation.navigate('SuggestPlantation') },
        { text: 'Close', style: 'cancel' }
      ]
    );
  };

  const onMapPress = () => {
    setSelectedTree(null);
  };

  const navigateToTreeDetail = () => {
    if (selectedTree) {
      navigation.navigate('TreeDetail', { tree: selectedTree });
    }
  };

  const centerOnUserLocation = () => {
    if (location) {
      setMapRegion({
        ...mapRegion,
        latitude: location.latitude,
        longitude: location.longitude,
      });
    } else {
      Alert.alert('Location not available', 'Could not get your current location');
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#22c55e" />
        <Text style={styles.loadingText}>Loading map...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Tree Map</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.filterButton}
            onPress={() => setShowFilters(!showFilters)}
          >
            <MaterialIcons name="filter-list" size={24} color="#22c55e" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.locationButton}
            onPress={centerOnUserLocation}
          >
            <MaterialIcons name="my-location" size={24} color="#22c55e" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Advanced Filters Panel */}
      {showFilters && (
        <View style={styles.filtersPanel}>
          <Text style={styles.filterTitle}>Map Filters</Text>
          
          {/* Show/Hide Categories */}
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionTitle}>Show on Map</Text>
            <View style={styles.filterRow}>
              <TouchableOpacity
                style={[styles.filterChip, mapFilters.showTrees && styles.filterChipActive]}
                onPress={() => handleFilterChange('showTrees', !mapFilters.showTrees)}
              >
                <Text style={[styles.filterChipText, mapFilters.showTrees && styles.filterChipTextActive]}>🌳 Trees</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterChip, mapFilters.showMyReports && styles.filterChipActive]}
                onPress={() => handleFilterChange('showMyReports', !mapFilters.showMyReports)}
              >
                <Text style={[styles.filterChipText, mapFilters.showMyReports && styles.filterChipTextActive]}>🚩 My Reports</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterChip, mapFilters.showAllReports && styles.filterChipActive]}
                onPress={() => handleFilterChange('showAllReports', !mapFilters.showAllReports)}
              >
                <Text style={[styles.filterChipText, mapFilters.showAllReports && styles.filterChipTextActive]}>📋 All Reports</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterChip, mapFilters.showSuggestions && styles.filterChipActive]}
                onPress={() => handleFilterChange('showSuggestions', !mapFilters.showSuggestions)}
              >
                <Text style={[styles.filterChipText, mapFilters.showSuggestions && styles.filterChipTextActive]}>🌱 Suggestions</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Status Filters */}
          <View style={styles.filterSection}>
            <Text style={styles.filterSectionTitle}>Report Status</Text>
            <View style={styles.filterRow}>
              {['all', 'pending', 'under_review', 'in_progress', 'resolved'].map((status) => (
                <TouchableOpacity
                  key={status}
                  style={[styles.filterChip, mapFilters.reportStatus === status && styles.filterChipActive]}
                  onPress={() => handleFilterChange('reportStatus', status)}
                >
                  <Text style={[styles.filterChipText, mapFilters.reportStatus === status && styles.filterChipTextActive]}>
                    {status.replace('_', ' ')}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      )}

      {/* Map Legend */}
      <View style={styles.legend}>
        <Text style={styles.legendTitle}>Legend</Text>
        <View style={styles.legendItems}>
          <View style={styles.legendItem}>
            <View style={[styles.legendMarker, { backgroundColor: '#22c55e' }]}>
              <MaterialIcons name="nature" size={12} color="white" />
            </View>
            <Text style={styles.legendText}>Healthy Trees</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendMarker, { backgroundColor: '#eab308' }]}>
              <MaterialIcons name="flag" size={10} color="white" />
            </View>
            <Text style={styles.legendText}>My Reports</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendMarker, { backgroundColor: '#3b82f6' }]}>
              <MaterialIcons name="report-problem" size={10} color="white" />
            </View>
            <Text style={styles.legendText}>Public Reports</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendMarker, { backgroundColor: '#f59e0b' }]}>
              <MaterialIcons name="eco" size={10} color="white" />
            </View>
            <Text style={styles.legendText}>Suggestions</Text>
          </View>
        </View>
      </View>

      <MapView
        style={styles.map}
        region={mapRegion}
        provider={PROVIDER_GOOGLE}
        showsUserLocation={true}
        showsMyLocationButton={false}
        onPress={onMapPress}
        onRegionChangeComplete={setMapRegion}
      >
        {/* Tree Markers */}
        {getFilteredTrees().map((tree) => (
          <Marker
            key={tree.id}
            coordinate={{
              latitude: tree.latitude,
              longitude: tree.longitude,
            }}
            onPress={() => onMarkerPress(tree)}
            pinColor={getMarkerColor(tree.health)}
          >
            <View style={[styles.markerContainer, { backgroundColor: getMarkerColor(tree.health) }]}>
              <MaterialIcons name="nature" size={20} color="white" />
            </View>
          </Marker>
        ))}

        {/* User Report Markers */}
        {getFilteredUserReports().map((report) => (
          report.latitude && report.longitude && (
            <Marker
              key={`user-report-${report.id}`}
              coordinate={{
                latitude: parseFloat(report.latitude),
                longitude: parseFloat(report.longitude),
              }}
              onPress={() => onReportMarkerPress(report)}
            >
              <View style={[styles.userReportMarkerContainer, { backgroundColor: getReportMarkerColor(report.status) }]}>
                <MaterialIcons name="flag" size={14} color="white" />
              </View>
            </Marker>
          )
        ))}

        {/* All Public Report Markers */}
        {getFilteredAllReports().map((report) => (
          report.latitude && report.longitude && (
            <Marker
              key={`public-report-${report.id}`}
              coordinate={{
                latitude: parseFloat(report.latitude),
                longitude: parseFloat(report.longitude),
              }}
              onPress={() => onReportMarkerPress(report)}
            >
              <View style={[styles.reportMarkerContainer, { backgroundColor: getReportMarkerColor(report.status) }]}>
                <MaterialIcons name="report-problem" size={16} color="white" />
              </View>
            </Marker>
          )
        ))}

        {/* Plantation Suggestion Markers */}
        {getFilteredSuggestions().map((suggestion) => (
          suggestion.latitude && suggestion.longitude && (
            <Marker
              key={`suggestion-${suggestion.id}`}
              coordinate={{
                latitude: parseFloat(suggestion.latitude),
                longitude: parseFloat(suggestion.longitude),
              }}
              onPress={() => onSuggestionMarkerPress(suggestion)}
            >
              <View style={[styles.suggestionMarkerContainer, { backgroundColor: getSuggestionMarkerColor(suggestion.status) }]}>
                <MaterialIcons name="eco" size={14} color="white" />
              </View>
            </Marker>
          )
        ))}
      </MapView>

      {/* Tree Info Card */}
      {selectedTree && (
        <View style={styles.treeInfoCard}>
          <View style={styles.treeInfoHeader}>
            <View>
              <Text style={styles.treeInfoTitle}>{selectedTree.type} Tree</Text>
              <Text style={styles.treeInfoSubtitle}>
                Health: <Text style={{ color: getMarkerColor(selectedTree.health) }}>
                  {selectedTree.health.charAt(0).toUpperCase() + selectedTree.health.slice(1)}
                </Text>
              </Text>
            </View>
            <TouchableOpacity
              style={styles.detailButton}
              onPress={navigateToTreeDetail}
            >
              <Text style={styles.detailButtonText}>Details</Text>
              <MaterialIcons name="arrow-forward" size={16} color="white" />
            </TouchableOpacity>
          </View>
          
          <View style={styles.treeInfoStats}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>NDVI</Text>
              <Text style={styles.statValue}>{selectedTree.ndvi.toFixed(2)}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Last Inspected</Text>
              <Text style={styles.statValue}>{selectedTree.lastInspected}</Text>
            </View>
          </View>
        </View>
      )}

      {/* Legend */}
      <View style={styles.legend}>
        <Text style={styles.legendTitle}>Tree Health</Text>
        <View style={styles.legendItems}>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#22c55e' }]} />
            <Text style={styles.legendText}>Healthy</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#eab308' }]} />
            <Text style={styles.legendText}>Moderate</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#ef4444' }]} />
            <Text style={styles.legendText}>Poor</Text>
          </View>
        </View>
      </View>

      {/* Floating Action Button for Plantation Suggestion */}
      <TouchableOpacity
        style={styles.fabButton}
        onPress={() => navigation.navigate('SuggestPlantation')}
        activeOpacity={0.8}
      >
        <MaterialIcons name="eco" size={28} color="white" />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
    paddingBottom: 0,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1f2937',
  },
  headerActions: {
    flexDirection: 'row',
  },
  locationButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },
  map: {
    flex: 1,
  },
  markerContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  reportMarkerContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  userReportMarkerContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  suggestionMarkerContainer: {
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'white',
  },
  filterButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'white',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  filtersPanel: {
    backgroundColor: 'white',
    margin: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  filterTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  filterSection: {
    marginBottom: 16,
  },
  filterSectionTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4b5563',
    marginBottom: 8,
  },
  filterRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#d1d5db',
    backgroundColor: 'white',
  },
  filterChipActive: {
    backgroundColor: '#22c55e',
    borderColor: '#22c55e',
  },
  filterChipText: {
    fontSize: 12,
    color: '#6b7280',
  },
  filterChipTextActive: {
    color: 'white',
  },
  legendMarker: {
    width: 16,
    height: 16,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  treeInfoCard: {
    position: 'absolute',
    bottom: 100,
    left: 16,
    right: 16,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  treeInfoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  treeInfoTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
  },
  treeInfoSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  detailButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#22c55e',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  detailButtonText: {
    color: 'white',
    fontWeight: '500',
    marginRight: 4,
  },
  treeInfoStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 2,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  legend: {
    position: 'absolute',
    bottom: 120,
    left: 16,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 4,
    minWidth: 120,
  },
  legendTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
    textAlign: 'center',
  },
  legendItems: {
    alignItems: 'flex-start',
    gap: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    minHeight: 20,
  },
  legendColor: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: 10,
  },
  legendText: {
    fontSize: 13,
    color: '#4b5563',
    fontWeight: '500',
  },
  fabButton: {
    position: 'absolute',
    bottom: 80,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#22c55e',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
});
