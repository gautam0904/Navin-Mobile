// src/pages/SettingsScreen.tsx

import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Linking,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { Header } from '../components/common/Header';
import { DatabaseService } from '../database/database';
import { colors } from '../styles/colors';

export const SettingsScreen = () => {
  const handleResetDatabase = () => {
    Alert.alert(
      'Reset Database',
      'This will delete ALL data including projects, checklists, and progress. This cannot be undone!',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              await DatabaseService.deleteDatabase();
              await DatabaseService.initDatabase();
              Alert.alert('Success', 'Database has been reset. Please restart the app.');
            } catch (error) {
              console.error('Error resetting database:', error);
              Alert.alert('Error', 'Failed to reset database');
            }
          },
        },
      ]
    );
  };

  const handleAbout = () => {
    Alert.alert(
      'About Navin',
      'Pre-Commit Checklist App\nVersion 1.0.0\n\nA comprehensive checklist tool for developers.',
      [{ text: 'OK' }]
    );
  };

  const settingsOptions = [
    {
      id: 'export',
      title: 'Export Data',
      subtitle: 'Export your checklist data',
      icon: 'file-download',
      onPress: () => Alert.alert('Coming Soon', 'Export feature will be available soon'),
    },
    {
      id: 'import',
      title: 'Import Data',
      subtitle: 'Import checklist data',
      icon: 'file-upload',
      onPress: () => Alert.alert('Coming Soon', 'Import feature will be available soon'),
    },
    {
      id: 'reset',
      title: 'Reset Database',
      subtitle: 'Delete all data and start fresh',
      icon: 'delete-forever',
      onPress: handleResetDatabase,
      danger: true,
    },
    {
      id: 'about',
      title: 'About',
      subtitle: 'App information',
      icon: 'info',
      onPress: handleAbout,
    },
  ];

  return (
    <View style={styles.container}>
      <Header title="Settings" showAdmin={false} />
      
      <ScrollView style={styles.scrollView}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>General</Text>
          
          {settingsOptions.map(option => (
            <TouchableOpacity
              key={option.id}
              style={styles.optionCard}
              onPress={option.onPress}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.optionIcon,
                  option.danger && styles.optionIconDanger,
                ]}
              >
                <Icon
                  name={option.icon}
                  size={24}
                  color={option.danger ? colors.error : colors.primary}
                />
              </View>
              
              <View style={styles.optionInfo}>
                <Text
                  style={[
                    styles.optionTitle,
                    option.danger && styles.optionTitleDanger,
                  ]}
                >
                  {option.title}
                </Text>
                <Text style={styles.optionSubtitle}>{option.subtitle}</Text>
              </View>
              
              <Icon name="chevron-right" size={24} color={colors.text.light} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>
            Made with ❤️ for developers
          </Text>
          <Text style={styles.footerVersion}>Version 1.0.0</Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    padding: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text.secondary,
    marginBottom: 12,
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    shadowColor: colors.shadow.color,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: colors.shadow.opacity,
    shadowRadius: 2,
    elevation: 2,
  },
  optionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  optionIconDanger: {
    backgroundColor: colors.error + '15',
  },
  optionInfo: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text.primary,
    marginBottom: 2,
  },
  optionTitleDanger: {
    color: colors.error,
  },
  optionSubtitle: {
    fontSize: 13,
    color: colors.text.secondary,
  },
  footer: {
    alignItems: 'center',
    padding: 32,
  },
  footerText: {
    fontSize: 14,
    color: colors.text.secondary,
    marginBottom: 4,
  },
  footerVersion: {
    fontSize: 12,
    color: colors.text.light,
  },
});