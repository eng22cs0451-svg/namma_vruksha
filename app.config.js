import 'dotenv/config';

export default {
  expo: {
    name: "Namma Vriksha",
    slug: "namma-vriksha",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    newArchEnabled: true,
    splash: {
      image: "./assets/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#22c55e"
    },
    assetBundlePatterns: [
      "**/*"
    ],
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.nammavriksha.app",
      config: {
        googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || "AIzaSyAWj1FkyEkXIktIQtQ4sqXCx-mPfS7FOGI"
      },
      infoPlist: {
        NSLocationWhenInUseUsageDescription: "This app needs access to your location to help you find nearby trees and tag reports with location data.",
        NSLocationAlwaysAndWhenInUseUsageDescription: "This app needs access to your location to help you find nearby trees and tag reports with location data.",
        NSCameraUsageDescription: "This app needs access to your camera to take photos of trees for reports and suggestions.",
        NSPhotoLibraryUsageDescription: "This app needs access to your photo library to attach existing photos to reports.",
        NSPhotoLibraryAddUsageDescription: "This app needs permission to save photos to your photo library.",
        NSMicrophoneUsageDescription: "This app may need microphone access for camera functionality."
      }
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#ffffff"
      },
      package: "com.nammavriksha.app",
      permissions: [
        "android.permission.ACCESS_COARSE_LOCATION",
        "android.permission.ACCESS_FINE_LOCATION",
        "android.permission.ACCESS_BACKGROUND_LOCATION",
        "android.permission.CAMERA",
        "android.permission.READ_EXTERNAL_STORAGE",
        "android.permission.WRITE_EXTERNAL_STORAGE",
        "android.permission.READ_MEDIA_IMAGES",
        "android.permission.READ_MEDIA_VIDEO",
        "android.permission.RECORD_AUDIO",
        "android.permission.INTERNET",
        "android.permission.ACCESS_NETWORK_STATE",
        "android.permission.WAKE_LOCK"
      ],
      config: {
        googleMaps: {
          apiKey: process.env.GOOGLE_MAPS_API_KEY || "AIzaSyAWj1FkyEkXIktIQtQ4sqXCx-mPfS7FOGI"
        }
      }
    },
    web: {
      favicon: "./assets/favicon.png"
    },
    plugins: [
      "expo-dev-client",
      [
        "expo-location",
        {
          locationAlwaysAndWhenInUsePermission: "This app needs access to your location to help you find nearby trees and tag reports with location data.",
          isIosBackgroundLocationEnabled: false,
          isAndroidBackgroundLocationEnabled: false
        }
      ],
      [
        "expo-camera",
        {
          cameraPermission: "This app needs access to your camera to take photos of trees for reports and suggestions.",
          microphonePermission: "This app may need microphone access for camera functionality.",
          recordAudioAndroid: false
        }
      ],
      [
        "expo-image-picker",
        {
          photosPermission: "This app needs access to your photo library to attach existing photos to reports.",
          cameraPermission: "This app needs access to your camera to take photos of trees for reports and suggestions."
        }
      ]
    ],
    updates: {
      url: "https://u.expo.dev/ae4653a9-8ac9-4e4e-a604-130384f0b75d"
    },
    runtimeVersion: {
      policy: "appVersion"
    },
    extra: {
      eas: {
        projectId: "ae4653a9-8ac9-4e4e-a604-130384f0b75d"
      }
    }
  }
};