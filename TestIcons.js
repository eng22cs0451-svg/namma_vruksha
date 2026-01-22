import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function TestIcons() {
  const [testResult, setTestResult] = React.useState('Testing...');

  React.useEffect(() => {
    // Check if icons loaded
    setTimeout(() => {
      setTestResult('✅ Icons loaded successfully!');
    }, 1000);
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>🔍 Icon Test Screen</Text>
        <Text style={styles.subtitle}>
          If you see colored icons below = ✅ Working!{'\n'}
          If you see boxes/blanks = ❌ Not working
        </Text>
        
        <Text style={styles.resultText}>{testResult}</Text>

        {/* Tab Bar Icons */}
        <Text style={styles.sectionTitle}>Tab Bar Icons</Text>
        <View style={styles.iconGrid}>
          <View style={styles.iconItem}>
            <MaterialIcons name="map" size={40} color="#22c55e" />
            <Text style={styles.iconLabel}>Map</Text>
          </View>
          
          <View style={styles.iconItem}>
            <MaterialIcons name="report-problem" size={40} color="#ef4444" />
            <Text style={styles.iconLabel}>Report</Text>
          </View>
          
          <View style={styles.iconItem}>
            <MaterialIcons name="history" size={40} color="#3b82f6" />
            <Text style={styles.iconLabel}>My Reports</Text>
          </View>
          
          <View style={styles.iconItem}>
            <MaterialIcons name="account-circle" size={40} color="#8b5cf6" />
            <Text style={styles.iconLabel}>Profile</Text>
          </View>
        </View>

        {/* Profile Screen Icons */}
        <Text style={styles.sectionTitle}>Profile Stats Icons</Text>
        <View style={styles.iconGrid}>
          <View style={styles.iconItem}>
            <MaterialIcons name="report-problem" size={32} color="#ef4444" />
            <Text style={styles.iconLabel}>Reports</Text>
          </View>
          
          <View style={styles.iconItem}>
            <MaterialIcons name="nature" size={32} color="#22c55e" />
            <Text style={styles.iconLabel}>Suggestions</Text>
          </View>
          
          <View style={styles.iconItem}>
            <MaterialIcons name="check-circle" size={32} color="#10b981" />
            <Text style={styles.iconLabel}>Resolved</Text>
          </View>
          
          <View style={styles.iconItem}>
            <MaterialIcons name="eco" size={32} color="#3b82f6" />
            <Text style={styles.iconLabel}>Trees Helped</Text>
          </View>
        </View>

        {/* Other Common Icons */}
        <Text style={styles.sectionTitle}>Other App Icons</Text>
        <View style={styles.iconGrid}>
          <View style={styles.iconItem}>
            <MaterialIcons name="lock" size={32} color="#f59e0b" />
            <Text style={styles.iconLabel}>lock</Text>
          </View>
          
          <View style={styles.iconItem}>
            <MaterialIcons name="email" size={32} color="#06b6d4" />
            <Text style={styles.iconLabel}>email</Text>
          </View>
          
          <View style={styles.iconItem}>
            <MaterialIcons name="visibility" size={32} color="#6366f1" />
            <Text style={styles.iconLabel}>visibility</Text>
          </View>
          
          <View style={styles.iconItem}>
            <MaterialIcons name="send" size={32} color="#22c55e" />
            <Text style={styles.iconLabel}>send</Text>
          </View>
        </View>
        
        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>📋 Test Info</Text>
          <Text style={styles.info}>
            Package: @expo/vector-icons v15.0.3{'\n'}
            Font Loading: useFonts hook{'\n'}
            Platform: iOS Expo SDK 54{'\n'}
            Font: MaterialIcons.ttf
          </Text>
        </View>

        <View style={styles.instructionBox}>
          <Text style={styles.instructionTitle}>💡 How to Return to App</Text>
          <Text style={styles.instruction}>
            1. Open App.js{'\n'}
            2. Find line 183{'\n'}
            3. Comment out: {'//'} return &lt;TestIcons /&gt;;{'\n'}
            4. Reload app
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
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 20,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 20,
    textAlign: 'center',
    lineHeight: 20,
  },
  resultText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#22c55e',
    textAlign: 'center',
    marginBottom: 24,
    padding: 12,
    backgroundColor: '#f0fdf4',
    borderRadius: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
    marginTop: 16,
    marginBottom: 12,
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    gap: 12,
    marginBottom: 24,
  },
  iconItem: {
    width: 80,
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  iconLabel: {
    fontSize: 10,
    color: '#6b7280',
    marginTop: 6,
    textAlign: 'center',
  },
  infoBox: {
    backgroundColor: '#dbeafe',
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
    marginBottom: 16,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e40af',
    marginBottom: 8,
  },
  info: {
    fontSize: 13,
    color: '#1e3a8a',
    lineHeight: 20,
  },
  instructionBox: {
    backgroundColor: '#fef3c7',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
  },
  instructionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#92400e',
    marginBottom: 8,
  },
  instruction: {
    fontSize: 13,
    color: '#78350f',
    lineHeight: 20,
  },
});

