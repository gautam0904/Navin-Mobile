// src/services/checklist.service.ts

import { DatabaseService } from '../database/database';
import {
  ChecklistSection,
  ChecklistItem,
  Project,
  UserProgress,
  Examples,
  CodeExamples,
  CreateSectionInput,
  CreateItemInput,
  UpdateSectionInput,
  UpdateItemInput,
  ExampleType,
} from '../types/checklist';
import { v4 as uuidv4 } from 'uuid';

export class ChecklistService {
  /**
   * Get all projects
   */
  static async getAllProjects(): Promise<Project[]> {
    const db = await DatabaseService.initDatabase();
    
    try {
      const result = await db.executeSql(
        'SELECT * FROM projects ORDER BY is_default DESC, created_at DESC'
      );
      
      const projects: Project[] = [];
      for (let i = 0; i < result[0].rows.length; i++) {
        const row = result[0].rows.item(i);
        projects.push({
          id: row.id,
          name: row.name,
          description: row.description,
          is_default: Boolean(row.is_default),
          created_at: row.created_at,
          updated_at: row.updated_at,
        });
      }
      
      return projects;
    } catch (error) {
      console.error('Error getting projects:', error);
      throw error;
    }
  }

  /**
   * Get default project
   */
  static async getDefaultProject(): Promise<Project | null> {
    const db = await DatabaseService.initDatabase();
    
    try {
      const result = await db.executeSql(
        'SELECT * FROM projects WHERE is_default = 1 LIMIT 1'
      );
      
      if (result[0].rows.length > 0) {
        const row = result[0].rows.item(0);
        return {
          id: row.id,
          name: row.name,
          description: row.description,
          is_default: Boolean(row.is_default),
          created_at: row.created_at,
          updated_at: row.updated_at,
        };
      }
      
      return null;
    } catch (error) {
      console.error('Error getting default project:', error);
      throw error;
    }
  }

  /**
   * Get all sections for a project with items
   */
  static async getAllSections(projectId: string): Promise<ChecklistSection[]> {
    const db = await DatabaseService.initDatabase();
    
    try {
      // Get all sections
      const sectionsResult = await db.executeSql(
        `SELECT * FROM checklist_sections 
         WHERE project_id = ? 
         ORDER BY display_order ASC`,
        [projectId]
      );
      
      const sections: ChecklistSection[] = [];
      
      for (let i = 0; i < sectionsResult[0].rows.length; i++) {
        const sectionRow = sectionsResult[0].rows.item(i);
        
        // Get items for this section
        const items = await this.getItemsForSection(sectionRow.id, projectId);
        
        // Get examples for section
        const examples = await this.getExamplesForSection(sectionRow.id);
        const codeExamples = await this.getCodeExamplesForSection(sectionRow.id);
        
        sections.push({
          id: sectionRow.id,
          project_id: sectionRow.project_id,
          title: sectionRow.title,
          display_order: sectionRow.display_order,
          created_at: sectionRow.created_at,
          updated_at: sectionRow.updated_at,
          items,
          examples: examples.good.length > 0 || examples.bad.length > 0 ? examples : undefined,
          code_examples: codeExamples.good.length > 0 || codeExamples.bad.length > 0 ? codeExamples : undefined,
        });
      }
      
      return sections;
    } catch (error) {
      console.error('Error getting sections:', error);
      throw error;
    }
  }

  /**
   * Get items for a section
   */
  static async getItemsForSection(sectionId: string, projectId: string): Promise<ChecklistItem[]> {
    const db = await DatabaseService.initDatabase();
    
    try {
      const result = await db.executeSql(
        `SELECT ci.*, COALESCE(up.is_checked, 0) as is_checked
         FROM checklist_items ci
         LEFT JOIN user_progress up ON ci.id = up.item_id AND up.project_id = ?
         WHERE ci.section_id = ?
         ORDER BY ci.display_order ASC`,
        [projectId, sectionId]
      );
      
      const items: ChecklistItem[] = [];
      
      for (let i = 0; i < result[0].rows.length; i++) {
        const row = result[0].rows.item(i);
        
        // Get examples for item
        const examples = await this.getExamplesForItem(row.id);
        const codeExamples = await this.getCodeExamplesForItem(row.id);
        
        items.push({
          id: row.id,
          section_id: row.section_id,
          text: row.text,
          display_order: row.display_order,
          created_at: row.created_at,
          updated_at: row.updated_at,
          is_checked: Boolean(row.is_checked),
          examples: examples.good.length > 0 || examples.bad.length > 0 ? examples : undefined,
          code_examples: codeExamples.good.length > 0 || codeExamples.bad.length > 0 ? codeExamples : undefined,
        });
      }
      
      return items;
    } catch (error) {
      console.error('Error getting items:', error);
      throw error;
    }
  }

  /**
   * Toggle item checked status
   */
  static async toggleItemCheck(itemId: string, projectId: string): Promise<boolean> {
    const db = await DatabaseService.initDatabase();
    
    try {
      // Check current status
      const checkResult = await db.executeSql(
        'SELECT is_checked FROM user_progress WHERE item_id = ? AND project_id = ?',
        [itemId, projectId]
      );
      
      let newStatus: boolean;
      
      if (checkResult[0].rows.length > 0) {
        // Toggle existing status
        const currentStatus = checkResult[0].rows.item(0).is_checked;
        newStatus = !currentStatus;
        
        await db.executeSql(
          `UPDATE user_progress 
           SET is_checked = ?, checked_at = datetime('now')
           WHERE item_id = ? AND project_id = ?`,
          [newStatus ? 1 : 0, itemId, projectId]
        );
      } else {
        // Create new progress entry
        newStatus = true;
        
        await db.executeSql(
          `INSERT INTO user_progress (item_id, project_id, is_checked, checked_at)
           VALUES (?, ?, 1, datetime('now'))`,
          [itemId, projectId]
        );
      }
      
      return newStatus;
    } catch (error) {
      console.error('Error toggling item check:', error);
      throw error;
    }
  }

  /**
   * Create a new section
   */
  static async createSection(input: CreateSectionInput): Promise<ChecklistSection> {
    const db = await DatabaseService.initDatabase();
    
    try {
      const id = uuidv4();
      const displayOrder = input.display_order ?? 999;
      
      await db.executeSql(
        `INSERT INTO checklist_sections (id, project_id, title, display_order)
         VALUES (?, ?, ?, ?)`,
        [id, input.project_id, input.title, displayOrder]
      );
      
      return {
        id,
        project_id: input.project_id,
        title: input.title,
        display_order: displayOrder,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        items: [],
      };
    } catch (error) {
      console.error('Error creating section:', error);
      throw error;
    }
  }

  /**
   * Create a new item
   */
  static async createItem(input: CreateItemInput): Promise<ChecklistItem> {
    const db = await DatabaseService.initDatabase();
    
    try {
      const id = uuidv4();
      const displayOrder = input.display_order ?? 999;
      
      await db.executeSql(
        `INSERT INTO checklist_items (id, section_id, text, display_order)
         VALUES (?, ?, ?, ?)`,
        [id, input.section_id, input.text, displayOrder]
      );
      
      return {
        id,
        section_id: input.section_id,
        text: input.text,
        display_order: displayOrder,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        is_checked: false,
      };
    } catch (error) {
      console.error('Error creating item:', error);
      throw error;
    }
  }

  /**
   * Update a section
   */
  static async updateSection(input: UpdateSectionInput): Promise<void> {
    const db = await DatabaseService.initDatabase();
    
    try {
      const updates: string[] = [];
      const values: any[] = [];
      
      if (input.title !== undefined) {
        updates.push('title = ?');
        values.push(input.title);
      }
      
      if (input.display_order !== undefined) {
        updates.push('display_order = ?');
        values.push(input.display_order);
      }
      
      if (updates.length > 0) {
        updates.push("updated_at = datetime('now')");
        values.push(input.id);
        
        await db.executeSql(
          `UPDATE checklist_sections SET ${updates.join(', ')} WHERE id = ?`,
          values
        );
      }
    } catch (error) {
      console.error('Error updating section:', error);
      throw error;
    }
  }

  /**
   * Delete a section
   */
  static async deleteSection(sectionId: string): Promise<void> {
    const db = await DatabaseService.initDatabase();
    
    try {
      await db.executeSql('DELETE FROM checklist_sections WHERE id = ?', [sectionId]);
    } catch (error) {
      console.error('Error deleting section:', error);
      throw error;
    }
  }

  /**
   * Delete an item
   */
  static async deleteItem(itemId: string): Promise<void> {
    const db = await DatabaseService.initDatabase();
    
    try {
      await db.executeSql('DELETE FROM checklist_items WHERE id = ?', [itemId]);
    } catch (error) {
      console.error('Error deleting item:', error);
      throw error;
    }
  }

  /**
   * Get examples for a section
   */
  private static async getExamplesForSection(sectionId: string): Promise<Examples> {
    const db = await DatabaseService.initDatabase();
    
    try {
      const result = await db.executeSql(
        'SELECT * FROM section_examples WHERE section_id = ? ORDER BY display_order',
        [sectionId]
      );
      
      const good: string[] = [];
      const bad: string[] = [];
      
      for (let i = 0; i < result[0].rows.length; i++) {
        const row = result[0].rows.item(i);
        if (row.example_type === 'good') {
          good.push(row.example_text);
        } else {
          bad.push(row.example_text);
        }
      }
      
      return { good, bad };
    } catch (error) {
      console.error('Error getting section examples:', error);
      return { good: [], bad: [] };
    }
  }

  /**
   * Get code examples for a section
   */
  private static async getCodeExamplesForSection(sectionId: string): Promise<CodeExamples> {
    const db = await DatabaseService.initDatabase();
    
    try {
      const result = await db.executeSql(
        'SELECT * FROM section_code_examples_v2 WHERE section_id = ? ORDER BY display_order',
        [sectionId]
      );
      
      const good: any[] = [];
      const bad: any[] = [];
      
      for (let i = 0; i < result[0].rows.length; i++) {
        const row = result[0].rows.item(i);
        const codeExample = {
          language: row.language,
          code: row.code_text,
        };
        
        if (row.example_type === 'good') {
          good.push(codeExample);
        } else {
          bad.push(codeExample);
        }
      }
      
      return { good, bad };
    } catch (error) {
      console.error('Error getting section code examples:', error);
      return { good: [], bad: [] };
    }
  }

  /**
   * Get examples for an item
   */
  private static async getExamplesForItem(itemId: string): Promise<Examples> {
    const db = await DatabaseService.initDatabase();
    
    try {
      const result = await db.executeSql(
        'SELECT * FROM item_examples WHERE item_id = ? ORDER BY display_order',
        [itemId]
      );
      
      const good: string[] = [];
      const bad: string[] = [];
      
      for (let i = 0; i < result[0].rows.length; i++) {
        const row = result[0].rows.item(i);
        if (row.example_type === 'good') {
          good.push(row.example_text);
        } else {
          bad.push(row.example_text);
        }
      }
      
      return { good, bad };
    } catch (error) {
      console.error('Error getting item examples:', error);
      return { good: [], bad: [] };
    }
  }

  /**
   * Get code examples for an item
   */
  private static async getCodeExamplesForItem(itemId: string): Promise<CodeExamples> {
    const db = await DatabaseService.initDatabase();
    
    try {
      const result = await db.executeSql(
        'SELECT * FROM item_code_examples_v2 WHERE item_id = ? ORDER BY display_order',
        [itemId]
      );
      
      const good: any[] = [];
      const bad: any[] = [];
      
      for (let i = 0; i < result[0].rows.length; i++) {
        const row = result[0].rows.item(i);
        const codeExample = {
          language: row.language,
          code: row.code_text,
        };
        
        if (row.example_type === 'good') {
          good.push(codeExample);
        } else {
          bad.push(codeExample);
        }
      }
      
      return { good, bad };
    } catch (error) {
      console.error('Error getting item code examples:', error);
      return { good: [], bad: [] };
    }
  }

  /**
   * Reset all progress for a project
   */
  static async resetProgress(projectId: string): Promise<void> {
    const db = await DatabaseService.initDatabase();
    
    try {
      await db.executeSql('DELETE FROM user_progress WHERE project_id = ?', [projectId]);
    } catch (error) {
      console.error('Error resetting progress:', error);
      throw error;
    }
  }

  static async updateItem(data: { id: string; text: string }) {
  try {
    const db = await DatabaseService.initDatabase();

    await db.executeSql(
      `UPDATE checklist_items SET text = ? WHERE id = ?`,
      [data.text, data.id]
    );

    return true;
  } catch (error) {
    console.error("ChecklistService.updateItem error:", error);
    throw error;
  }
}

}