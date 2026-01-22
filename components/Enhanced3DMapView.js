import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  Alert,
  ActivityIndicator
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import Mapbox, { 
  MapView, 
  Camera, 
  PointAnnotation,
  ShapeSource,
  FillExtrusionLayer,
  CircleLayer,
  SymbolLayer
} from '@rnmapbox/maps';

import { MAPBOX_STYLES, MAP_3D_CONFIG, getTreeMarkerStyle } from '../config/mapbox';
import TreeHealthAnalysis from './TreeHealthAnalysis';

export default function Enhanced3DMapView({ 
  trees = [], 
  reports = [], 
  initialLocation,
  onTreePress,
  onReportPress 
}) {
  const [cameraConfig, setCameraConfig] = useState(MAP_3D_CONFIG.DEFAULT_CAMERA);
  const [selectedTree, setSelectedTree] = useState(null);
  const [showHealthAnalysis, setShowHealthAnalysis] = useState(false);
  const [mapStyle, setMapStyle] = useState(MAPBOX_STYLES.SATELLITE);
  const [show3D, setShow3D] = useState(true);
  const [loading, setLoading] = useState(false);
  
  const mapRef = useRef(null);
  const cameraRef = useRef(null);

  useEffect(() => {
    if (initialLocation) {
      setCameraConfig(prev => ({
        ...prev,
        centerCoordinate: [initialLocation.longitude, initialLocation.latitude]
      }));
    }
  }, [initialLocation]);

  // Convert trees to GeoJSON for clustering
  const treesGeoJSON = {
    type: 'FeatureCollection',
    features: trees.map(tree => ({
      type: 'Feature',
      id: tree.id,
      properties: {
        id: tree.id,
        species: tree.species || 'Unknown',
        health_score: tree.health_score || Math.floor(Math.random() * 100),
        height: tree.height || 10,
        status: tree.status || 'healthy'
      },
      geometry: {
        type: 'Point',
        coordinates: [tree.longitude, tree.latitude]
      }
    }))
  };

  // Convert reports to GeoJSON
  const reportsGeoJSON = {
    type: 'FeatureCollection',
    features: reports.map(report => ({
      type: 'Feature',
      id: report.id,
      properties: {
        id: report.id,
        type: report.type,
        status: report.status,
        priority: report.priority || 'medium'
      },
      geometry: {
        type: 'Point',
        coordinates: [report.longitude, report.latitude]
      }
    }))
  };

  const toggle3DView = () => {
    const newPitch = show3D ? 0 : 60;
    setShow3D(!show3D);
    
    if (cameraRef.current) {
      cameraRef.current.setCamera({
        ...cameraConfig,
        pitch: newPitch,
        animationDuration: 1000
      });
    }
    
    setCameraConfig(prev => ({ ...prev, pitch: newPitch }));
  };

  const changeMapStyle = () => {
    const styles = Object.values(MAPBOX_STYLES);
    const currentIndex = styles.indexOf(mapStyle);
    const nextIndex = (currentIndex + 1) % styles.length;
    setMapStyle(styles[nextIndex]);
  };

  const handleTreePress = (feature) => {
    const tree = trees.find(t => t.id === feature.properties.id);
    if (tree) {
      setSelectedTree(tree);
      if (onTreePress) {
        onTreePress(tree);
      }
    }
  };

  const showTreeHealth = () => {
    if (selectedTree) {
      setShowHealthAnalysis(true);
    } else {
      Alert.alert('No Tree Selected', 'Please select a tree first to view health analysis.');
    }
  };

  const flyToLocation = (coordinates) => {
    if (cameraRef.current) {
      cameraRef.current.setCamera({
        centerCoordinate: coordinates,
        zoomLevel: 18,
        pitch: show3D ? 60 : 0,
        animationDuration: 2000
      });
    }
  };

  const resetCamera = () => {
    if (cameraRef.current) {
      cameraRef.current.setCamera({
        ...MAP_3D_CONFIG.DEFAULT_CAMERA,
        pitch: show3D ? 60 : 0,
        animationDuration: 1500
      });
    }
    setCameraConfig({ ...MAP_3D_CONFIG.DEFAULT_CAMERA, pitch: show3D ? 60 : 0 });
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        styleURL={mapStyle}
        scaleBarEnabled={false}
        compassEnabled={true}
        compassViewPosition={3} // Top right
        logoEnabled={false}
        attributionEnabled={false}
      >
        <Camera
          ref={cameraRef}
          centerCoordinate={cameraConfig.centerCoordinate}
          zoomLevel={cameraConfig.zoomLevel}
          pitch={cameraConfig.pitch}
          heading={cameraConfig.heading}
          animationDuration={cameraConfig.animationDuration}
        />

        {/* 3D Buildings Layer */}
        {show3D && (
          <FillExtrusionLayer
            id="3d-buildings"
            sourceID="composite"
            sourceLayerID="building"
            filter={['==', 'extrude', 'true']}
            style={MAP_3D_CONFIG.BUILDING_LAYER.style}
          />
        )}

        {/* Trees Layer with Clustering */}
        <ShapeSource
          id="trees-source"
          shape={treesGeoJSON}
          cluster={true}
          clusterRadius={MAP_3D_CONFIG.TREE_CLUSTER_CONFIG.clusterRadius}
          clusterMaxZoomLevel={MAP_3D_CONFIG.TREE_CLUSTER_CONFIG.clusterMaxZoom}
          clusterProperties={MAP_3D_CONFIG.TREE_CLUSTER_CONFIG.clusterProperties}
          onPress={(feature) => handleTreePress(feature)}
        >
          {/* Cluster circles */}
          <CircleLayer
            id="clusters"
            filter={['has', 'point_count']}
            style={{
              circleColor: [
                'step',
                ['get', 'point_count'],
                '#51bbd6',
                100,
                '#f1f075',
                750,
                '#f28cb1'
              ],
              circleRadius: [
                'step',
                ['get', 'point_count'],
                20,
                100,
                30,
                750,
                40
              ]
            }}
          />

          {/* Cluster count */}
          <SymbolLayer
            id="cluster-count"
            filter={['has', 'point_count']}
            style={{
              textField: '{point_count_abbreviated}',
              textFont: ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
              textSize: 12,
              textColor: '#ffffff'
            }}
          />

          {/* Individual trees */}
          <CircleLayer
            id="unclustered-trees"
            filter={['!', ['has', 'point_count']]}
            style={{
              circleColor: [
                'case',
                ['<', ['get', 'health_score'], 20], '#ef4444',
                ['<', ['get', 'health_score'], 40], '#f97316',
                ['<', ['get', 'health_score'], 60], '#eab308',
                ['<', ['get', 'health_score'], 80], '#84cc16',
                '#22c55e'
              ],
              circleRadius: [
                'interpolate',
                ['linear'],
                ['zoom'],
                10, 4,
                15, 8,
                20, 16
              ],
              circleStrokeColor: 'white',
              circleStrokeWidth: 2,
              circleOpacity: 0.8
            }}
          />

          {/* Tree icons for higher zoom levels */}
          <SymbolLayer
            id="tree-icons"
            filter={['!', ['has', 'point_count']]}
            minZoomLevel={16}
            style={{
              iconImage: 'tree-15',
              iconSize: 1.5,
              iconColor: [
                'case',
                ['<', ['get', 'health_score'], 40], '#ef4444',
                ['<', ['get', 'health_score'], 80], '#eab308',
                '#22c55e'
              ]
            }}
          />
        </ShapeSource>

        {/* Reports Layer */}
        <ShapeSource
          id="reports-source"
          shape={reportsGeoJSON}
          onPress={(feature) => {
            const report = reports.find(r => r.id === feature.properties.id);
            if (report && onReportPress) {
              onReportPress(report);
            }
          }}
        >
          <CircleLayer
            id="reports"
            style={{
              circleColor: [
                'match',
                ['get', 'priority'],
                'urgent', '#ef4444',
                'high', '#f97316',
                'medium', '#eab308',
                'low', '#22c55e',
                '#6b7280'
              ],
              circleRadius: 6,
              circleStrokeColor: 'white',
              circleStrokeWidth: 2,
              circleOpacity: 0.9
            }}
          />
        </ShapeSource>

        {/* Selected tree highlight */}
        {selectedTree && (
          <PointAnnotation
            id="selected-tree"
            coordinate={[selectedTree.longitude, selectedTree.latitude]}
          >
            <View style={styles.selectedTreeMarker}>
              <MaterialIcons name="eco" size={24} color="#22c55e" />
            </View>
          </PointAnnotation>
        )}
      </MapView>

      {/* Map Controls */}
      <View style={styles.controls}>
        <TouchableOpacity style={styles.controlButton} onPress={toggle3DView}>
          <MaterialIcons 
            name={show3D ? "3d-rotation" : "map"} 
            size={24} 
            color="#1f2937" 
          />
        </TouchableOpacity>

        <TouchableOpacity style={styles.controlButton} onPress={changeMapStyle}>
          <MaterialIcons name="layers" size={24} color="#1f2937" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.controlButton} onPress={resetCamera}>
          <MaterialIcons name="my-location" size={24} color="#1f2937" />
        </TouchableOpacity>

        {selectedTree && (
          <TouchableOpacity style={styles.healthButton} onPress={showTreeHealth}>
            <MaterialIcons name="healing" size={20} color="white" />
            <Text style={styles.healthButtonText}>Health</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        <Text style={styles.legendTitle}>Tree Health</Text>
        <View style={styles.legendItems}>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#22c55e' }]} />
            <Text style={styles.legendText}>Excellent (80-100)</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#84cc16' }]} />
            <Text style={styles.legendText}>Good (60-80)</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#eab308' }]} />
            <Text style={styles.legendText}>Fair (40-60)</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#f97316' }]} />
            <Text style={styles.legendText}>Poor (20-40)</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendColor, { backgroundColor: '#ef4444' }]} />
            <Text style={styles.legendText}>Critical (0-20)</Text>
          </View>
        </View>
      </View>

      {/* Loading Overlay */}
      {loading && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#22c55e" />
          <Text style={styles.loadingText}>Loading map data...</Text>
        </View>
      )}

      {/* Tree Health Analysis Modal */}
      <TreeHealthAnalysis
        tree={selectedTree}
        visible={showHealthAnalysis}
        onClose={() => setShowHealthAnalysis(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  controls: {
    position: 'absolute',
    top: 60,
    right: 16,
    gap: 8,
  },
  controlButton: {
    backgroundColor: 'white',
    borderRadius: 25,
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  healthButton: {
    backgroundColor: '#22c55e',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  healthButtonText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  legend: {
    position: 'absolute',
    bottom: 100,
    left: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 8,
    padding: 12,
    minWidth: 160,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  legendTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 8,
  },
  legendItems: {
    gap: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  legendColor: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 11,
    color: '#4b5563',
  },
  selectedTreeMarker: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 8,
    borderWidth: 3,
    borderColor: '#22c55e',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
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
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: 'white',
    fontWeight: '500',
  },
});