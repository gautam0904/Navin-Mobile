// src/pages/ChecklistScreen.tsx

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
  Text,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Header } from '../components/common/Header';
import { ChecklistSectionComponent } from '../components/checklist/ChecklistSectionComponent';
import { ChecklistService } from '../services/checklist.service';
import { ChecklistSection, Project } from '../types/checklist';
import { colors } from '../styles/colors';
import { RootStackParamList } from '../navigation/AppNavigator';

type NavigationProp = StackNavigationProp<RootStackParamList, 'Main'>;

export const ChecklistScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const [sections, setSections] = useState<ChecklistSection[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      // Get default project
      const project = await ChecklistService.getDefaultProject();
      
      if (!project) {
        Alert.alert('Error', 'No default project found');
        return;
      }
      
      setCurrentProject(project);
      
      // Load sections for this project
      const loadedSections = await ChecklistService.getAllSections(project.id);
      setSections(loadedSections);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load checklist data');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadData();
  };

  const handleToggleItem = async (itemId: string) => {
    if (!currentProject) return;

    try {
      const newStatus = await ChecklistService.toggleItemCheck(itemId, currentProject.id);
      
      // Update local state
      setSections(prevSections =>
        prevSections.map(section => ({
          ...section,
          items: section.items.map(item =>
            item.id === itemId ? { ...item, is_checked: newStatus } : item
          ),
        }))
      );
    } catch (error) {
      console.error('Error toggling item:', error);
      Alert.alert('Error', 'Failed to update item status');
    }
  };

  const handleResetProgress = () => {
    if (!currentProject) return;

    Alert.alert(
      'Reset Progress',
      'Are you sure you want to reset all progress? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              await ChecklistService.resetProgress(currentProject.id);
              await loadData();
              Alert.alert('Success', 'Progress has been reset');
            } catch (error) {
              console.error('Error resetting progress:', error);
              Alert.alert('Error', 'Failed to reset progress');
            }
          },
        },
      ]
    );
  };

  const handleAdminPress = () => {
    navigation.navigate('Admin');
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading checklist...</Text>
      </View>
    );
  }

  const completedItems = sections.reduce(
    (acc, section) => acc + section.items.filter(item => item.is_checked).length,
    0
  );
  const totalItems = sections.reduce((acc, section) => acc + section.items.length, 0);
  const overallProgress = totalItems > 0 ? (completedItems / totalItems) * 100 : 0;

  return (
    <View style={styles.container}>
      <Header
        title="Pre-Commit Checklist"
        subtitle={currentProject?.name}
        onAdminPress={handleAdminPress}
      />

      {/* Overall Progress Card */}
      <View style={styles.progressCard}>
        <View style={styles.progressInfo}>
          <Text style={styles.progressTitle}>Overall Progress</Text>
          <Text style={styles.progressText}>
            {completedItems} / {totalItems} items completed
          </Text>
        </View>
        <View style={styles.progressCircle}>
          <Text style={styles.progressPercentage}>
            {Math.round(overallProgress)}%
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
          />
        }
      >
        {sections.map(section => (
          <ChecklistSectionComponent
            key={section.id}
            section={section}
            onToggleItem={handleToggleItem}
          />
        ))}

        {sections.length === 0 && (
          <View style={styles.emptyState}>
            <Icon name="checklist" size={64} color={colors.text.light} />
            <Text style={styles.emptyText}>No checklist items yet</Text>
            <Text style={styles.emptySubtext}>
              Go to Admin to add sections and items
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Reset Button */}
      <TouchableOpacity
        style={styles.resetButton}
        onPress={handleResetProgress}
      >
        <Icon name="refresh" size={20} color={colors.error} />
        <Text style={styles.resetButtonText}>Reset Progress</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: colors.text.secondary,
  },
  progressCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    margin: 16,
    marginBottom: 8,
    padding: 16,
    borderRadius: 12,
    shadowColor: colors.shadow.color,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: colors.shadow.opacity,
    shadowRadius: 4,
    elevation: 3,
  },
  progressInfo: {
    flex: 1,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 4,
  },
  progressText: {
    fontSize: 14,
    color: colors.text.secondary,
  },
  progressCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressPercentage: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.primary,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingTop: 8,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.secondary,
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: colors.text.light,
    marginTop: 8,
  },
  resetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  resetButtonText: {
    color: colors.error,
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});