// src/components/checklist/ChecklistItemComponent.tsx

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { ChecklistItem } from '../../types/checklist';
import { colors } from '../../styles/colors';

interface ChecklistItemComponentProps {
  item: ChecklistItem;
  onToggle: (itemId: string) => void;
  onEdit?: (item: ChecklistItem) => void;
  onDelete?: (itemId: string) => void;
  isAdminMode?: boolean;
}

export const ChecklistItemComponent: React.FC<ChecklistItemComponentProps> = ({
  item,
  onToggle,
  onEdit,
  onDelete,
  isAdminMode = false,
}) => {
  const [scaleAnim] = useState(new Animated.Value(1));

  const handlePress = () => {
    // Animate button press
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    onToggle(item.id);
  };

  return (
    <Animated.View
      style={[
        styles.container,
        { transform: [{ scale: scaleAnim }] },
      ]}
    >
      <TouchableOpacity
        style={styles.itemContent}
        onPress={handlePress}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.checkbox,
            item.is_checked && styles.checkboxChecked,
          ]}
        >
          {item.is_checked && (
            <Icon name="check" size={18} color={colors.surface} />
          )}
        </View>
        
        <Text
          style={[
            styles.text,
            item.is_checked && styles.textChecked,
          ]}
        >
          {item.text}
        </Text>
      </TouchableOpacity>

      {isAdminMode && (
        <View style={styles.adminActions}>
          {onEdit && (
            <TouchableOpacity
              onPress={() => onEdit(item)}
              style={styles.actionButton}
            >
              <Icon name="edit" size={20} color={colors.primary} />
            </TouchableOpacity>
          )}
          
          {onDelete && (
            <TouchableOpacity
              onPress={() => onDelete(item.id)}
              style={styles.actionButton}
            >
              <Icon name="delete" size={20} color={colors.error} />
            </TouchableOpacity>
          )}
        </View>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    marginBottom: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  itemContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.border,
    marginRight: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.checkmark,
    borderColor: colors.checkmark,
  },
  text: {
    flex: 1,
    fontSize: 16,
    color: colors.text.primary,
    lineHeight: 22,
  },
  textChecked: {
    color: colors.text.secondary,
    textDecorationLine: 'line-through',
  },
  adminActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: 8,
    paddingTop: 0,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  actionButton: {
    padding: 8,
    marginLeft: 8,
  },
});