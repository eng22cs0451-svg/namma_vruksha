// NDVI color mapping utilities
export const ndviUtils = {
  // Convert NDVI value to health status
  getHealthStatus: (ndvi) => {
    if (ndvi >= 0.6) return 'healthy';
    if (ndvi >= 0.3) return 'moderate';
    return 'poor';
  },

  // Get color for NDVI value
  getHealthColor: (ndvi) => {
    const health = ndviUtils.getHealthStatus(ndvi);
    return healthColors[health];
  },

  // Get health description
  getHealthDescription: (ndvi) => {
    if (ndvi >= 0.8) return 'Excellent vegetation health';
    if (ndvi >= 0.6) return 'Good vegetation health';
    if (ndvi >= 0.4) return 'Moderate vegetation health';
    if (ndvi >= 0.2) return 'Poor vegetation health';
    return 'Very poor or no vegetation';
  },

  // Calculate NDVI trend
  calculateTrend: (ndviHistory) => {
    if (ndviHistory.length < 2) return 'insufficient_data';
    
    const recent = ndviHistory.slice(-3).reduce((sum, val) => sum + val, 0) / 3;
    const previous = ndviHistory.slice(-6, -3).reduce((sum, val) => sum + val, 0) / 3;
    
    const change = ((recent - previous) / previous) * 100;
    
    if (change > 5) return 'improving';
    if (change < -5) return 'declining';
    return 'stable';
  },
};

// Color constants
export const healthColors = {
  healthy: '#22c55e',   // Green
  moderate: '#eab308',  // Yellow
  poor: '#ef4444',      // Red
  unknown: '#6b7280',   // Gray
};

export const priorityColors = {
  low: '#22c55e',
  medium: '#eab308',
  high: '#f97316',
  urgent: '#ef4444',
};

export const statusColors = {
  pending: '#6b7280',
  under_review: '#3b82f6',
  in_progress: '#f59e0b',
  approved: '#22c55e',
  resolved: '#22c55e',
  rejected: '#ef4444',
};

// Date formatting utilities
export const dateUtils = {
  // Format date for display
  formatDate: (dateString, options = {}) => {
    const date = new Date(dateString);
    const defaultOptions = {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    };
    
    return date.toLocaleDateString('en-IN', { ...defaultOptions, ...options });
  },

  // Format date and time
  formatDateTime: (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  },

  // Get relative time (e.g., "2 days ago")
  getRelativeTime: (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 604800)} weeks ago`;
    if (diffInSeconds < 31536000) return `${Math.floor(diffInSeconds / 2592000)} months ago`;
    return `${Math.floor(diffInSeconds / 31536000)} years ago`;
  },

  // Check if date is today
  isToday: (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    return date.toDateString() === today.toDateString();
  },

  // Check if date is this week
  isThisWeek: (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay()));
    const endOfWeek = new Date(today.setDate(today.getDate() - today.getDay() + 6));
    
    return date >= startOfWeek && date <= endOfWeek;
  },
};

// Location utilities
export const locationUtils = {
  // Calculate distance between two points (Haversine formula)
  calculateDistance: (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  },

  // Format coordinates for display
  formatCoordinates: (latitude, longitude, precision = 4) => {
    return `${latitude.toFixed(precision)}, ${longitude.toFixed(precision)}`;
  },

  // Check if point is within Bengaluru bounds (approximate)
  isInBengaluru: (latitude, longitude) => {
    return latitude >= 12.8 && latitude <= 13.2 && longitude >= 77.3 && longitude <= 77.8;
  },

  // Get formatted address from coordinates (mock implementation)
  // In real app, use reverse geocoding API
  getFormattedAddress: async (latitude, longitude) => {
    // Mock implementation - replace with actual reverse geocoding
    const areas = [
      'MG Road', 'Brigade Road', 'Commercial Street', 'Malleshwaram',
      'Koramangala', 'Indiranagar', 'Jayanagar', 'BTM Layout',
      'Whitefield', 'Electronic City', 'Hebbal', 'Marathahalli'
    ];
    
    const randomArea = areas[Math.floor(Math.random() * areas.length)];
    return `Near ${randomArea}, Bengaluru, Karnataka`;
  },
};

// Validation utilities
export const validationUtils = {
  // Validate email format
  isValidEmail: (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  // Validate phone number (Indian format)
  isValidPhone: (phone) => {
    const phoneRegex = /^[6-9]\d{9}$/;
    return phoneRegex.test(phone.replace(/\D/g, ''));
  },

  // Validate password strength
  validatePassword: (password) => {
    const minLength = password.length >= 8;
    const hasUppercase = /[A-Z]/.test(password);
    const hasLowercase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    return {
      isValid: minLength && hasUppercase && hasLowercase && hasNumbers,
      requirements: {
        minLength,
        hasUppercase,
        hasLowercase,
        hasNumbers,
        hasSpecialChar,
      },
    };
  },

  // Validate coordinates
  isValidCoordinate: (latitude, longitude) => {
    return (
      typeof latitude === 'number' &&
      typeof longitude === 'number' &&
      latitude >= -90 &&
      latitude <= 90 &&
      longitude >= -180 &&
      longitude <= 180
    );
  },
};

// Tree species data
export const treeSpecies = {
  neem: {
    name: 'Neem',
    scientific: 'Azadirachta indica',
    benefits: ['Air purification', 'Medicinal properties', 'Pest control'],
    growthRate: 'Medium',
    height: '15-20 meters',
    maintenance: 'Low',
  },
  banyan: {
    name: 'Banyan',
    scientific: 'Ficus benghalensis',
    benefits: ['Shade', 'Oxygen production', 'Cultural significance'],
    growthRate: 'Slow',
    height: '20-25 meters',
    maintenance: 'Low',
  },
  peepal: {
    name: 'Peepal',
    scientific: 'Ficus religiosa',
    benefits: ['Oxygen at night', 'Spiritual significance', 'Shade'],
    growthRate: 'Medium',
    height: '20-30 meters',
    maintenance: 'Low',
  },
  mango: {
    name: 'Mango',
    scientific: 'Mangifera indica',
    benefits: ['Fruit production', 'Shade', 'Economic value'],
    growthRate: 'Medium',
    height: '10-40 meters',
    maintenance: 'Medium',
  },
  gulmohar: {
    name: 'Gulmohar',
    scientific: 'Delonix regia',
    benefits: ['Flowering', 'Shade', 'Ornamental value'],
    growthRate: 'Fast',
    height: '10-15 meters',
    maintenance: 'Medium',
  },
  tamarind: {
    name: 'Tamarind',
    scientific: 'Tamarindus indica',
    benefits: ['Fruit production', 'Shade', 'Medicinal properties'],
    growthRate: 'Slow',
    height: '20-25 meters',
    maintenance: 'Low',
  },
};

// Report issue types
export const issueTypes = {
  disease: {
    label: 'Disease/Pest',
    icon: 'bug-report',
    description: 'Signs of disease or pest infestation',
    urgency: 'medium',
  },
  damage: {
    label: 'Physical Damage',
    icon: 'warning',
    description: 'Broken branches, cuts, or structural damage',
    urgency: 'high',
  },
  dead: {
    label: 'Dead/Dying',
    icon: 'dangerous',
    description: 'Tree appears dead or dying',
    urgency: 'high',
  },
  overgrown: {
    label: 'Overgrown',
    icon: 'forest',
    description: 'Tree needs pruning or maintenance',
    urgency: 'low',
  },
  fallen: {
    label: 'Fallen Tree',
    icon: 'call-made',
    description: 'Tree has fallen or is about to fall',
    urgency: 'urgent',
  },
  other: {
    label: 'Other',
    icon: 'help-outline',
    description: 'Other issues not listed above',
    urgency: 'medium',
  },
};

// Image processing utilities
export const imageUtils = {
  // Compress image for upload
  compressImage: async (uri, quality = 0.8) => {
    // This is a placeholder - implement actual image compression
    // You might want to use expo-image-manipulator for this
    return uri;
  },

  // Generate thumbnail
  generateThumbnail: async (uri, size = 150) => {
    // Placeholder for thumbnail generation
    return uri;
  },

  // Validate image file
  isValidImage: (uri) => {
    const validExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
    return validExtensions.some(ext => uri.toLowerCase().includes(ext));
  },
};

// Constants
export const constants = {
  // Bengaluru bounds
  BENGALURU_BOUNDS: {
    north: 13.2,
    south: 12.8,
    east: 77.8,
    west: 77.3,
  },

  // Map defaults
  DEFAULT_MAP_REGION: {
    latitude: 12.9716,
    longitude: 77.5946,
    latitudeDelta: 0.0922,
    longitudeDelta: 0.0421,
  },

  // App limits
  MAX_PHOTOS_PER_REPORT: 3,
  MAX_DESCRIPTION_LENGTH: 500,
  MIN_PASSWORD_LENGTH: 8,

  // API endpoints (for future use)
  GOOGLE_EARTH_ENGINE_API: 'https://earthengine.googleapis.com',
  WEATHER_API: 'https://api.openweathermap.org',
};
