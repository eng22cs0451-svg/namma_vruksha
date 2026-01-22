import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { LineChart } from 'react-native-chart-kit';

const { width } = Dimensions.get('window');

export default function TreeDetailScreen({ route, navigation }) {
  const { tree } = route.params;
  const [activeTab, setActiveTab] = useState('overview');

  // Sample NDVI history data
  const ndviHistory = {
    labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    datasets: [
      {
        data: [0.6, 0.65, 0.7, 0.8, 0.75, tree.ndvi],
        color: (opacity = 1) => `rgba(34, 197, 94, ${opacity})`,
        strokeWidth: 2,
      },
    ],
  };

  const getHealthColor = (health) => {
    switch (health) {
      case 'healthy':
        return '#22c55e';
      case 'moderate':
        return '#eab308';
      case 'poor':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  const getHealthIcon = (health) => {
    switch (health) {
      case 'healthy':
        return 'check-circle';
      case 'moderate':
        return 'warning';
      case 'poor':
        return 'error';
      default:
        return 'help';
    }
  };

  const handleReportIssue = () => {
    navigation.navigate('Reports', {
      screen: 'ReportIssue',
      params: { treeId: tree.id, tree: tree }
    });
  };

  const renderOverviewTab = () => (
    <View style={styles.tabContent}>
      {/* Health Status */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Health Status</Text>
        <View style={styles.healthCard}>
          <View style={styles.healthHeader}>
            <MaterialIcons 
              name={getHealthIcon(tree.health)} 
              size={32} 
              color={getHealthColor(tree.health)} 
            />
            <View style={styles.healthInfo}>
              <Text style={styles.healthStatus}>
                {tree.health.charAt(0).toUpperCase() + tree.health.slice(1)}
              </Text>
              <Text style={styles.healthDescription}>
                NDVI Score: {tree.ndvi.toFixed(2)}
              </Text>
            </View>
          </View>
          
          <View style={styles.healthMetrics}>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Canopy Coverage</Text>
              <Text style={styles.metricValue}>{Math.round(tree.ndvi * 100)}%</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Last Inspection</Text>
              <Text style={styles.metricValue}>{tree.lastInspected}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Tree Information */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Tree Information</Text>
        <View style={styles.infoGrid}>
          <View style={styles.infoItem}>
            <MaterialIcons name="nature" size={20} color="#6b7280" />
            <View style={styles.infoText}>
              <Text style={styles.infoLabel}>Species</Text>
              <Text style={styles.infoValue}>{tree.type}</Text>
            </View>
          </View>
          
          <View style={styles.infoItem}>
            <MaterialIcons name="location-on" size={20} color="#6b7280" />
            <View style={styles.infoText}>
              <Text style={styles.infoLabel}>Location</Text>
              <Text style={styles.infoValue}>
                {tree.latitude.toFixed(4)}, {tree.longitude.toFixed(4)}
              </Text>
            </View>
          </View>
          
          <View style={styles.infoItem}>
            <MaterialIcons name="calendar-today" size={20} color="#6b7280" />
            <View style={styles.infoText}>
              <Text style={styles.infoLabel}>Planted</Text>
              <Text style={styles.infoValue}>Est. 2015</Text>
            </View>
          </View>
          
          <View style={styles.infoItem}>
            <MaterialIcons name="height" size={20} color="#6b7280" />
            <View style={styles.infoText}>
              <Text style={styles.infoLabel}>Height</Text>
              <Text style={styles.infoValue}>~12 meters</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionButtons}>
          <TouchableOpacity 
            style={[styles.actionButton, styles.reportButton]}
            onPress={handleReportIssue}
          >
            <MaterialIcons name="report-problem" size={20} color="white" />
            <Text style={styles.actionButtonText}>Report Issue</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={[styles.actionButton, styles.photoButton]}>
            <MaterialIcons name="camera-alt" size={20} color="white" />
            <Text style={styles.actionButtonText}>Take Photo</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  const renderHistoryTab = () => (
    <View style={styles.tabContent}>
      {/* NDVI Trend */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>NDVI Trend (6 Months)</Text>
        <View style={styles.chartContainer}>
          <LineChart
            data={ndviHistory}
            width={width - 64}
            height={220}
            chartConfig={{
              backgroundColor: '#ffffff',
              backgroundGradientFrom: '#ffffff',
              backgroundGradientTo: '#ffffff',
              decimalPlaces: 2,
              color: (opacity = 1) => `rgba(34, 197, 94, ${opacity})`,
              labelColor: (opacity = 1) => `rgba(107, 114, 128, ${opacity})`,
              style: {
                borderRadius: 16,
              },
              propsForDots: {
                r: '6',
                strokeWidth: '2',
                stroke: '#22c55e',
              },
            }}
            bezier
            style={styles.chart}
          />
        </View>
        <Text style={styles.chartDescription}>
          NDVI values indicate vegetation health. Higher values (closer to 1.0) indicate healthier vegetation.
        </Text>
      </View>

      {/* Recent Activities */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Activities</Text>
        <View style={styles.activityList}>
          <View style={styles.activityItem}>
            <View style={styles.activityIcon}>
              <MaterialIcons name="search" size={16} color="#22c55e" />
            </View>
            <View style={styles.activityContent}>
              <Text style={styles.activityTitle}>Health Inspection</Text>
              <Text style={styles.activityDate}>January 15, 2024</Text>
              <Text style={styles.activityDescription}>
                Regular health assessment completed. Tree showing good growth.
              </Text>
            </View>
          </View>
          
          <View style={styles.activityItem}>
            <View style={styles.activityIcon}>
              <MaterialIcons name="water-drop" size={16} color="#3b82f6" />
            </View>
            <View style={styles.activityContent}>
              <Text style={styles.activityTitle}>Watering</Text>
              <Text style={styles.activityDate}>January 10, 2024</Text>
              <Text style={styles.activityDescription}>
                Scheduled watering completed during dry season.
              </Text>
            </View>
          </View>
          
          <View style={styles.activityItem}>
            <View style={styles.activityIcon}>
              <MaterialIcons name="content-cut" size={16} color="#f59e0b" />
            </View>
            <View style={styles.activityContent}>
              <Text style={styles.activityTitle}>Pruning</Text>
              <Text style={styles.activityDate}>December 28, 2023</Text>
              <Text style={styles.activityDescription}>
                Minor pruning of dead branches completed.
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <MaterialIcons name="arrow-back" size={24} color="#1f2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{tree.type} Tree</Text>
        <TouchableOpacity style={styles.shareButton}>
          <MaterialIcons name="share" size={24} color="#1f2937" />
        </TouchableOpacity>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'overview' && styles.activeTab]}
          onPress={() => setActiveTab('overview')}
        >
          <Text style={[styles.tabText, activeTab === 'overview' && styles.activeTabText]}>
            Overview
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'history' && styles.activeTab]}
          onPress={() => setActiveTab('history')}
        >
          <Text style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}>
            History
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === 'overview' ? renderOverviewTab() : renderHistoryTab()}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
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
  shareButton: {
    padding: 4,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  tab: {
    flex: 1,
    paddingVertical: 16,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#22c55e',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  activeTabText: {
    color: '#22c55e',
  },
  content: {
    flex: 1,
  },
  tabContent: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  healthCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  healthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  healthInfo: {
    marginLeft: 12,
    flex: 1,
  },
  healthStatus: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1f2937',
  },
  healthDescription: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  healthMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  metric: {
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  infoGrid: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  infoText: {
    marginLeft: 12,
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1f2937',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  reportButton: {
    backgroundColor: '#ef4444',
  },
  photoButton: {
    backgroundColor: '#3b82f6',
  },
  actionButtonText: {
    color: 'white',
    fontWeight: '500',
  },
  chartContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  chart: {
    marginVertical: 8,
    borderRadius: 16,
  },
  chartDescription: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 16,
  },
  activityList: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  activityItem: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  activityIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  activityContent: {
    flex: 1,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1f2937',
    marginBottom: 2,
  },
  activityDate: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 4,
  },
  activityDescription: {
    fontSize: 12,
    color: '#6b7280',
    lineHeight: 16,
  },
});
