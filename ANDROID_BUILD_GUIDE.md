# 🤖 Android Development Build Guide

## 📋 Build Configuration

Your project is already configured with EAS Build:

### **eas.json** ✅
- Development profile ready
- Android APK build type
- Development client enabled

### **app.json** ✅
- Package: `com.nammavriksha.app`
- All required permissions configured
- Google Maps API configured
- expo-dev-client plugin enabled

---

## 🚀 Building the APK

### **Step 1: Install EAS CLI** (if not already installed)
```bash
npm install -g eas-cli
```

### **Step 2: Login to Expo**
```bash
eas login
```

### **Step 3: Build Development APK**
```bash
eas build --profile development --platform android
```

---

## ⏱️ Build Process

1. **Upload** - Code uploaded to EAS servers (~1-2 min)
2. **Queue** - Build queued (may take 5-15 min depending on queue)
3. **Build** - Android APK compiled (~10-20 min)
4. **Download** - APK ready for download

**Total Time: ~15-30 minutes**

---

## 📱 Installing the APK

### **Option 1: Direct Download**
After build completes:
1. Open the build URL on your Android phone
2. Download the APK
3. Allow installation from unknown sources
4. Install and open

### **Option 2: QR Code**
1. Scan QR code from EAS build output
2. Download on your Android device
3. Install

### **Option 3: adb Install**
```bash
# Download APK from build URL
# Then install via adb:
adb install path/to/app.apk
```

---

## 🔧 Development Client vs Expo Go

### **Expo Go** ❌
- Limited native modules
- Can't use all features
- Icons may not work properly

### **Development Client** ✅
- All native features work
- Custom native code
- Better performance
- Icons work perfectly
- Your own standalone app

---

## 📊 Build Profiles

### **Development** (Current)
```json
{
  "developmentClient": true,
  "distribution": "internal",
  "buildType": "apk"
}
```
- For testing and development
- Larger file size
- Includes debugging tools

### **Preview**
```bash
eas build --profile preview --platform android
```
- For UAT/testing
- Smaller than development
- No debugging tools

### **Production**
```bash
eas build --profile production --platform android
```
- For Play Store
- AAB format
- Optimized and minified

---

## 🎯 What Happens After Build

1. **APK Created** - Ready to install on any Android device
2. **No Expo Go Needed** - Standalone app
3. **Icons Will Work** - MaterialIcons bundled in APK
4. **All Features Work** - Camera, location, maps, etc.

---

## 🐛 Troubleshooting

### **Build Failed?**
Check:
- EAS account has build minutes
- All dependencies in package.json
- No syntax errors in code

### **APK Won't Install?**
Enable "Install from Unknown Sources":
- Settings → Security → Unknown Sources → Enable

### **App Crashes?**
Check:
- Android version (minimum SDK 21+)
- Permissions granted
- Logcat for errors: `adb logcat`

---

## 📝 Build Commands Reference

```bash
# Development build (APK)
eas build --profile development --platform android

# Check build status
eas build:list

# View build details
eas build:view [BUILD_ID]

# Cancel build
eas build:cancel [BUILD_ID]

# Configure project (if needed)
eas build:configure
```

---

## ✅ Success Checklist

After installing APK:
- [ ] App opens successfully
- [ ] Icons appear in tab bar
- [ ] Icons appear in profile screen
- [ ] Camera works
- [ ] Location works
- [ ] Maps display correctly
- [ ] Can create reports
- [ ] Authentication works

---

## 🔗 Useful Links

- **EAS Build Docs**: https://docs.expo.dev/build/introduction/
- **Build Dashboard**: https://expo.dev/accounts/[username]/projects/namma-vriksha/builds
- **Build Status**: Check terminal or dashboard

---

*Your build will be available for 30 days after creation*

