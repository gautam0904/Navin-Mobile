// src/components/checklist/ChecklistSectionComponent.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { ChecklistSection, ChecklistItem } from '../../types/checklist';
import { ChecklistItemComponent } from './ChecklistItemComponent';
import { colors } from '../../styles/colors';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface ChecklistSectionComponentProps {
  section: ChecklistSection;
  onToggleItem: (itemId: string) => void;
  onEditSection?: (section: ChecklistSection) => void;
  onDeleteSection?: (sectionId: string) => void;
  onEditItem?: (item: ChecklistItem) => void;
  onDeleteItem?: (itemId: string) => void;
  onAddItem?: (sectionId: string) => void;
  isAdminMode?: boolean;
}

export const ChecklistSectionComponent: React.FC<ChecklistSectionComponentProps> = ({
  section,
  onToggleItem,
  onEditSection,
  onDeleteSection,
  onEditItem,
  onDeleteItem,
  onAddItem,
  isAdminMode = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(true);

  const toggleExpanded = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsExpanded(!isExpanded);
  };

  const completedCount = section.items.filter(item => item.is_checked).length;
  const totalCount = section.items.length;
  const progress = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={styles.header}
        onPress={toggleExpanded}
        activeOpacity={0.7}
      >
        <View style={styles.headerLeft}>
          <Icon
            name={isExpanded ? 'expand-more' : 'chevron-right'}
            size={24}
            color={colors.text.secondary}
          />
          <View style={styles.titleContainer}>
            <Text style={styles.title}>{section.title}</Text>
            <Text style={styles.progress}>
              {completedCount}/{totalCount} completed
            </Text>
          </View>
        </View>

        {isAdminMode && (
          <View style={styles.adminActions}>
            {onEditSection && (
              <TouchableOpacity
                onPress={() => onEditSection(section)}
                style={styles.actionButton}
              >
                <Icon name="edit" size={20} color={colors.primary} />
              </TouchableOpacity>
            )}
            
            {onDeleteSection && (
              <TouchableOpacity
                onPress={() => onDeleteSection(section.id)}
                style={styles.actionButton}
              >
                <Icon name="delete" size={20} color={colors.error} />
              </TouchableOpacity>
            )}
          </View>
        )}
      </TouchableOpacity>

      {/* Progress bar */}
      <View style={styles.progressBarContainer}>
        <View
          style={[
            styles.progressBar,
            { width: `${progress}%` },
          ]}
        />
      </View>

      {isExpanded && (
        <View style={styles.itemsContainer}>
          {section.items.map(item => (
            <ChecklistItemComponent
              key={item.id}
              item={item}
              onToggle={onToggleItem}
              onEdit={onEditItem}
              onDelete={onDeleteItem}
              isAdminMode={isAdminMode}
            />
          ))}

          {isAdminMode && onAddItem && (
            <TouchableOpacity
              style={styles.addItemButton}
              onPress={() => onAddItem(section.id)}
            >
              <Icon name="add-circle-outline" size={20} color={colors.primary} />
              <Text style={styles.addItemText}>Add Item</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    marginBottom: 16,
    shadowColor: colors.shadow.color,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: colors.shadow.opacity,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  titleContainer: {
    marginLeft: 8,
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text.primary,
  },
  progress: {
    fontSize: 13,
    color: colors.text.secondary,
    marginTop: 2,
  },
  adminActions: {
    flexDirection: 'row',
  },
  actionButton: {
    padding: 8,
    marginLeft: 4,
  },
  progressBarContainer: {
    height: 4,
    backgroundColor: colors.borderLight,
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.success,
  },
  itemsContainer: {
    padding: 16,
    paddingTop: 12,
  },
  addItemButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    borderStyle: 'dashed',
    marginTop: 8,
  },
  addItemText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
});