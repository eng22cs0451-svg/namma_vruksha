// Mapbox Configuration
import Mapbox from '@rnmapbox/maps';

// Initialize Mapbox with your access token
// Get your token from: https://account.mapbox.com/access-tokens/
const MAPBOX_ACCESS_TOKEN = 'pk.eyJ1IjoieW91cnVzZXJuYW1lIiwiaXoiOiJjbGR1dWlpMHcwZXdqNzNxaW5oOHE3eW4wIn0.example-token-replace-with-your-actual-token';

// Initialize Mapbox (call this in your App.js)
export const initializeMapbox = () => {
  Mapbox.setAccessToken(MAPBOX_ACCESS_TOKEN);
  
  // Optional: Set telemetry (analytics) preferences
  Mapbox.setTelemetryEnabled(false); // Set to true if you want to share usage data
};

// Mapbox style URLs
export const MAPBOX_STYLES = {
  SATELLITE: 'mapbox://styles/mapbox/satellite-v9',
  SATELLITE_STREETS: 'mapbox://styles/mapbox/satellite-streets-v12',
  OUTDOORS: 'mapbox://styles/mapbox/outdoors-v12',
  STREETS: 'mapbox://styles/mapbox/streets-v12',
  LIGHT: 'mapbox://styles/mapbox/light-v11',
  DARK: 'mapbox://styles/mapbox/dark-v11',
  TERRAIN: 'mapbox://styles/mapbox/outdoors-v12'
};

// 3D Map configuration
export const MAP_3D_CONFIG = {
  DEFAULT_CAMERA: {
    centerCoordinate: [77.6413, 12.8856], // Bangalore coordinates
    zoomLevel: 15,
    pitch: 60, // 3D tilt angle (0-60)
    heading: 0, // Rotation angle
    animationDuration: 1000
  },
  
  BUILDING_LAYER: {
    id: '3d-buildings',
    sourceID: 'composite',
    sourceLayerID: 'building',
    filter: ['==', 'extrude', 'true'],
    style: {
      fillExtrusionColor: [
        'case',
        ['boolean', ['feature-state', 'selected'], false],
        '#ff6b6b',
        '#aaa'
      ],
      fillExtrusionHeight: ['get', 'height'],
      fillExtrusionBase: ['get', 'min_height'],
      fillExtrusionOpacity: 0.6
    }
  },
  
  TREE_CLUSTER_CONFIG: {
    clusterRadius: 50,
    clusterMaxZoom: 14,
    clusterProperties: {
      sum: ['+', ['get', 'health_score']],
      max: ['max', ['get', 'health_score']]
    }
  }
};

// Health-based tree styling
export const getTreeMarkerStyle = (healthScore) => {
  let color = '#22c55e'; // Default green
  
  if (healthScore < 20) color = '#ef4444'; // Red
  else if (healthScore < 40) color = '#f97316'; // Orange
  else if (healthScore < 60) color = '#eab308'; // Yellow
  else if (healthScore < 80) color = '#84cc16'; // Light green
  
  return {
    circleRadius: [
      'interpolate',
      ['linear'],
      ['zoom'],
      10, 4,
      15, 8,
      20, 16
    ],
    circleColor: color,
    circleStrokeColor: 'white',
    circleStrokeWidth: 2,
    circleOpacity: 0.8
  };
};

// Terrain layer configuration
export const TERRAIN_CONFIG = {
  source: {
    type: 'raster-dem',
    url: 'mapbox://mapbox.terrain-rgb',
    tileSize: 512,
    maxzoom: 14
  },
  layer: {
    id: 'terrain',
    type: 'hillshade',
    source: 'terrain-source',
    layout: {},
    paint: {
      'hillshade-shadow-color': '#473B24',
      'hillshade-highlight-color': '#F7F4EE',
      'hillshade-accent-color': '#7D6C3E',
      'hillshade-exaggeration': 0.5
    }
  }
};

export default {
  initializeMapbox,
  MAPBOX_STYLES,
  MAP_3D_CONFIG,
  getTreeMarkerStyle,
  TERRAIN_CONFIG
};