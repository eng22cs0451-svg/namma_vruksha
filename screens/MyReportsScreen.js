import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { reportsService, plantationService, subscriptionService, authService } from '../services/supabase';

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

export default function MyReportsScreen({ navigation }) {
  const [reports, setReports] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all'); // all, issues, plantations

  useEffect(() => {
    loadReports();
    
    // Set up real-time subscriptions
    const setupSubscriptions = async () => {
      const { data: { user } } = await authService.getCurrentUser();
      if (user) {
        const reportsSubscription = subscriptionService.subscribeToUserReports(user.id, (payload) => {
          console.log('User reports updated:', payload);
          loadReports();
        });

        return () => {
          subscriptionService.unsubscribe(reportsSubscription);
        };
      }
    };

    setupSubscriptions().then(cleanup => {
      return cleanup;
    });
  }, []);

  const loadReports = async () => {
    try {
      const { reportsService, plantationService } = require('../services/supabase');
      
      // Get both reports and plantation suggestions
      const [reportsResult, suggestionsResult] = await Promise.all([
        reportsService.getUserReports(),
        plantationService.getUserSuggestions(),
      ]);
      
      let allReports = [];
      
      // Transform reports
      if (reportsResult.data) {
        const transformedReports = reportsResult.data.map(report => ({
          id: report.id,
          type: 'issue',
          title: report.title,
          description: report.description,
          status: report.status,
          priority: report.priority,
          date: report.created_at.split('T')[0],
          location: report.location_description || `${report.latitude}, ${report.longitude}`,
          photos: report.photos?.length || 0,
          treeId: report.tree_id,
          issueType: report.issue_type,
          reporter: 'You',
        }));
        allReports = [...allReports, ...transformedReports];
      }
      
      // Transform plantation suggestions
      if (suggestionsResult.data) {
        const transformedSuggestions = suggestionsResult.data.map(suggestion => ({
          id: suggestion.id,
          type: 'plantation',
          title: `${suggestion.species} plantation suggestion`,
          description: suggestion.description,
          status: suggestion.status,
          species: suggestion.species,
          date: suggestion.created_at.split('T')[0],
          location: suggestion.location_description,
          photos: suggestion.photos?.length || 0,
          reasons: suggestion.reasons,
          reporter: 'You',
        }));
        allReports = [...allReports, ...transformedSuggestions];
      }
      
      // Sort by date (newest first)
      allReports.sort((a, b) => new Date(b.date) - new Date(a.date));
      
      setReports(allReports);
    } catch (error) {
      console.error('Error loading reports:', error);
      setReports([]);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadReports();
    setRefreshing(false);
  };

  const getFilteredReports = () => {
    switch (filter) {
      case 'issues':
        return reports.filter(report => report.type === 'issue');
      case 'plantations':
        return reports.filter(report => report.type === 'plantation');
      default:
        return reports;
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const getReportIcon = (report) => {
    if (report.type === 'issue') {
      switch (report.issueType) {
        case 'disease':
          return 'bug-report';
        case 'damage':
          return 'warning';
        case 'fallen':
          return 'call-made';
        default:
          return 'report-problem';
      }
    } else {
      return 'nature';
    }
  };

  const handleReportPress = (report) => {
    // Navigate to detailed report screen
    navigation.navigate('ReportDetail', { 
      reportId: report.id,
      reportType: report.type 
    });
  };

  const renderReportCard = (report) => (
    <TouchableOpacity
      key={report.id}
      style={styles.reportCard}
      onPress={() => handleReportPress(report)}
    >
      <View style={styles.reportHeader}>
        <View style={styles.reportTitle}>
          <MaterialIcons
            name={getReportIcon(report)}
            size={20}
            color={report.type === 'issue' ? '#ef4444' : '#22c55e'}
          />
          <Text style={styles.reportTitleText} numberOfLines={1}>
            {report.title}
          </Text>
        </View>
        <View style={styles.reportStatus}>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: STATUS_COLORS[report.status] },
            ]}
          >
            <Text style={styles.statusText}>
              {STATUS_LABELS[report.status]}
            </Text>
          </View>
        </View>
      </View>

      <Text style={styles.reportDescription} numberOfLines={2}>
        {report.description}
      </Text>

      <View style={styles.reportMeta}>
        <View style={styles.metaItem}>
          <MaterialIcons name="location-on" size={14} color="#6b7280" />
          <Text style={styles.metaText}>{report.location}</Text>
        </View>
        <View style={styles.metaItem}>
          <MaterialIcons name="calendar-today" size={14} color="#6b7280" />
          <Text style={styles.metaText}>{formatDate(report.date)}</Text>
        </View>
        {report.photos > 0 && (
          <View style={styles.metaItem}>
            <MaterialIcons name="photo" size={14} color="#6b7280" />
            <Text style={styles.metaText}>{report.photos}</Text>
          </View>
        )}
      </View>

      {report.type === 'issue' && report.priority && (
        <View style={styles.priorityContainer}>
          <View
            style={[
              styles.priorityBadge,
              { backgroundColor: PRIORITY_COLORS[report.priority] },
            ]}
          >
            <Text style={styles.priorityText}>
              {report.priority.charAt(0).toUpperCase() + report.priority.slice(1)} Priority
            </Text>
          </View>
        </View>
      )}

      {report.type === 'plantation' && report.species && (
        <View style={styles.speciesContainer}>
          <Text style={styles.speciesText}>Suggested: {report.species}</Text>
        </View>
      )}

      {(report.resolvedDate || report.approvedDate) && (
        <View style={styles.updateContainer}>
          <MaterialIcons name="check-circle" size={16} color="#22c55e" />
          <Text style={styles.updateText}>
            {report.resolvedDate
              ? `Resolved on ${formatDate(report.resolvedDate)}`
              : `Approved on ${formatDate(report.approvedDate)}`}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  const filteredReports = getFilteredReports();

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Reports</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => navigation.navigate('Reports')}
        >
          <MaterialIcons name="add" size={24} color="#22c55e" />
        </TouchableOpacity>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity
            style={[styles.filterButton, filter === 'all' && styles.activeFilter]}
            onPress={() => setFilter('all')}
          >
            <Text style={[styles.filterText, filter === 'all' && styles.activeFilterText]}>
              All ({reports.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, filter === 'issues' && styles.activeFilter]}
            onPress={() => setFilter('issues')}
          >
            <Text style={[styles.filterText, filter === 'issues' && styles.activeFilterText]}>
              Issues ({reports.filter(r => r.type === 'issue').length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterButton, filter === 'plantations' && styles.activeFilter]}
            onPress={() => setFilter('plantations')}
          >
            <Text style={[styles.filterText, filter === 'plantations' && styles.activeFilterText]}>
              Plantations ({reports.filter(r => r.type === 'plantation').length})
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* Reports List */}
      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {filteredReports.length > 0 ? (
          <View style={styles.reportsList}>
            {filteredReports.map(renderReportCard)}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <MaterialIcons name="assignment" size={64} color="#d1d5db" />
            <Text style={styles.emptyTitle}>No Reports Yet</Text>
            <Text style={styles.emptyDescription}>
              {filter === 'all'
                ? 'Start by reporting tree issues or suggesting plantations'
                : `No ${filter} reports found`}
            </Text>
            <TouchableOpacity
              style={styles.createButton}
              onPress={() => navigation.navigate('Reports')}
            >
              <MaterialIcons name="add" size={20} color="white" />
              <Text style={styles.createButtonText}>Create Report</Text>
            </TouchableOpacity>
          </View>
        )}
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
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1f2937',
  },
  addButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },
  filterContainer: {
    backgroundColor: 'white',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 4,
    borderRadius: 20,
    backgroundColor: '#f3f4f6',
  },
  activeFilter: {
    backgroundColor: '#22c55e',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6b7280',
  },
  activeFilterText: {
    color: 'white',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  reportsList: {
    gap: 12,
  },
  reportCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  reportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  reportTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  reportTitleText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginLeft: 8,
    flex: 1,
  },
  reportStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '500',
    color: 'white',
  },
  reportDescription: {
    fontSize: 14,
    color: '#6b7280',
    lineHeight: 20,
    marginBottom: 12,
  },
  reportMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 8,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 12,
    color: '#6b7280',
    marginLeft: 4,
  },
  priorityContainer: {
    marginTop: 8,
    alignItems: 'flex-start',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: '500',
    color: 'white',
  },
  speciesContainer: {
    marginTop: 8,
  },
  speciesText: {
    fontSize: 12,
    color: '#22c55e',
    fontWeight: '500',
  },
  updateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  updateText: {
    fontSize: 12,
    color: '#22c55e',
    marginLeft: 6,
    fontWeight: '500',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1f2937',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#22c55e',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  createButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 8,
  },
});
