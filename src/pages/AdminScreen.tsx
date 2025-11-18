// src/pages/AdminScreen.tsx

import React, { useState, useEffect } from 'react';
import {
    View,
    ScrollView,
    StyleSheet,
    Alert,
    ActivityIndicator,
    Text,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Header } from '../components/common/Header';
import { ChecklistSectionComponent } from '../components/checklist/ChecklistSectionComponent';
import { ChecklistService } from '../services/checklist.service';
import { ChecklistSection, ChecklistItem, Project } from '../types/checklist';
import { colors } from '../styles/colors';

export const AdminScreen = () => {
    const navigation = useNavigation();
    const [sections, setSections] = useState<ChecklistSection[]>([]);
    const [currentProject, setCurrentProject] = useState<Project | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            const project = await ChecklistService.getDefaultProject();

            if (!project) {
                Alert.alert('Error', 'No default project found');
                return;
            }

            setCurrentProject(project);
            const loadedSections = await ChecklistService.getAllSections(project.id);
            setSections(loadedSections);
        } catch (error) {
            console.error('Error loading data:', error);
            Alert.alert('Error', 'Failed to load data');
        } finally {
            setIsLoading(false);
        }
    };

    const handleToggleItem = async (itemId: string) => {
        // In admin mode, this still works for preview
        if (!currentProject) return;

        try {
            const newStatus = await ChecklistService.toggleItemCheck(itemId, currentProject.id);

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
        }
    };

   const handleEditSection = (section: ChecklistSection) => {
  Alert.prompt(
    'Edit Section',
    'Enter new section title:',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Save',
        onPress: (newTitle?: string) => {
          if (!newTitle || newTitle.trim() === '') return;

          (async () => {
            try {
              await ChecklistService.updateSection({
                id: section.id,
                title: newTitle.trim(),
              });
              await loadData();
            } catch (error) {
              console.error('Error updating section:', error);
              Alert.alert('Error', 'Failed to update section');
            }
          })();
        },
      },
    ],
    'plain-text',
    section.title
  );
};


    const handleDeleteSection = (sectionId: string) => {
        Alert.alert(
            'Delete Section',
            'Are you sure? This will delete all items in this section.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await ChecklistService.deleteSection(sectionId);
                            setSections(prev => prev.filter(s => s.id !== sectionId));
                        } catch (error) {
                            console.error('Error deleting section:', error);
                            Alert.alert('Error', 'Failed to delete section');
                        }
                    },
                },
            ]
        );
    };

    const handleEditItem = (item: ChecklistItem) => {
  Alert.prompt(
    'Edit Item',
    'Enter new item text:',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Save',
        onPress: (newText?: string) => {
          if (!newText || newText.trim() === '') return;

          (async () => {
            try {
              await ChecklistService.updateItem({
                id: item.id,
                text: newText.trim(),
              });
              await loadData();
            } catch (error) {
              console.error('Error updating item:', error);
              Alert.alert('Error', 'Failed to update item');
            }
          })();
        },
      },
    ],
    'plain-text',
    item.text
  );
};


    const handleDeleteItem = (itemId: string) => {
        Alert.alert(
            'Delete Item',
            'Are you sure you want to delete this item?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            await ChecklistService.deleteItem(itemId);
                            await loadData();
                        } catch (error) {
                            console.error('Error deleting item:', error);
                            Alert.alert('Error', 'Failed to delete item');
                        }
                    },
                },
            ]
        );
    };

    const handleAddItem = (sectionId: string) => {
        Alert.prompt(
            'Add Item',
            'Enter item text:',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Add',
                    onPress: (text?: string) => {
                        if (!text || text.trim() === '') return;

                        (async () => {
                            try {
                                await ChecklistService.createItem({
                                    section_id: sectionId,
                                    text: text.trim(),
                                });
                                await loadData();
                            } catch (error) {
                                console.error('Error creating item:', error);
                                Alert.alert('Error', 'Failed to create item');
                            }
                        })();
                    },
                },
            ],
            'plain-text'
        );
    };


    if (isLoading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color={colors.primary} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Header
                title="Admin Panel"
                subtitle="Edit checklist structure"
                onBackPress={() => navigation.goBack()}
                showAdmin={false}
            />

            <View style={styles.infoCard}>
                <Text style={styles.infoText}>
                    👋 You're in admin mode. You can edit sections and items here.
                </Text>
            </View>

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
            >
                {sections.map(section => (
                    <ChecklistSectionComponent
                        key={section.id}
                        section={section}
                        onToggleItem={handleToggleItem}
                        onEditSection={handleEditSection}
                        onDeleteSection={handleDeleteSection}
                        onEditItem={handleEditItem}
                        onDeleteItem={handleDeleteItem}
                        onAddItem={handleAddItem}
                        isAdminMode={true}
                    />
                ))}
            </ScrollView>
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
    infoCard: {
        backgroundColor: colors.info + '15',
        padding: 16,
        margin: 16,
        borderRadius: 8,
        borderLeftWidth: 4,
        borderLeftColor: colors.info,
    },
    infoText: {
        fontSize: 14,
        color: colors.text.primary,
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        padding: 16,
        paddingTop: 0,
    },
});