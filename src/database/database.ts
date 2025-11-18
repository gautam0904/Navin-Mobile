// src/database/database.ts

import SQLite, { SQLiteDatabase, ResultSet } from 'react-native-sqlite-storage';
import { ChecklistSection, ChecklistItem, Examples, CodeExamples, Project, UserProgress } from '../types/checklist';

// Enable debugging (disable in production)
SQLite.DEBUG(false);
SQLite.enablePromise(true);

const DATABASE_NAME = 'Navin.db';
const DATABASE_VERSION = '1.0';

export class DatabaseService {
  private static db: SQLiteDatabase | null = null;

  /**
   * Initialize database and create tables
   */
  static async initDatabase(): Promise<SQLiteDatabase> {
    if (this.db) {
      return this.db;
    }

    try {
      this.db = await SQLite.openDatabase({
        name: DATABASE_NAME,
        location: 'default',
      });

      console.log('Database opened successfully');
      
      await this.createTables();
      await this.seedDefaultData();
      
      return this.db;
    } catch (error) {
      console.error('Error initializing database:', error);
      throw error;
    }
  }

  /**
   * Create all necessary tables
   */
  static async createTables(): Promise<void> {
    const db = await this.initDatabase();

    const tables = [
      // Projects table
      `CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        is_default INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`,

      // Checklist sections table
      `CREATE TABLE IF NOT EXISTS checklist_sections (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL,
        title TEXT NOT NULL,
        display_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      )`,

      // Checklist items table
      `CREATE TABLE IF NOT EXISTS checklist_items (
        id TEXT PRIMARY KEY,
        section_id TEXT NOT NULL,
        text TEXT NOT NULL,
        display_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (section_id) REFERENCES checklist_sections(id) ON DELETE CASCADE
      )`,

      // Section examples table
      `CREATE TABLE IF NOT EXISTS section_examples (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        section_id TEXT NOT NULL,
        example_type TEXT NOT NULL CHECK(example_type IN ('good', 'bad')),
        example_text TEXT NOT NULL,
        display_order INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (section_id) REFERENCES checklist_sections(id) ON DELETE CASCADE
      )`,

      // Section code examples table
      `CREATE TABLE IF NOT EXISTS section_code_examples_v2 (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        section_id TEXT NOT NULL,
        example_type TEXT NOT NULL CHECK(example_type IN ('good', 'bad')),
        language TEXT NOT NULL,
        code_text TEXT NOT NULL,
        display_order INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (section_id) REFERENCES checklist_sections(id) ON DELETE CASCADE
      )`,

      // Item examples table
      `CREATE TABLE IF NOT EXISTS item_examples (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        item_id TEXT NOT NULL,
        example_type TEXT NOT NULL CHECK(example_type IN ('good', 'bad')),
        example_text TEXT NOT NULL,
        display_order INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (item_id) REFERENCES checklist_items(id) ON DELETE CASCADE
      )`,

      // Item code examples table
      `CREATE TABLE IF NOT EXISTS item_code_examples_v2 (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        item_id TEXT NOT NULL,
        example_type TEXT NOT NULL CHECK(example_type IN ('good', 'bad')),
        language TEXT NOT NULL,
        code_text TEXT NOT NULL,
        display_order INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (item_id) REFERENCES checklist_items(id) ON DELETE CASCADE
      )`,

      // User progress table
      `CREATE TABLE IF NOT EXISTS user_progress (
        item_id TEXT NOT NULL,
        project_id TEXT NOT NULL,
        is_checked INTEGER NOT NULL DEFAULT 0,
        checked_at TEXT,
        PRIMARY KEY (item_id, project_id),
        FOREIGN KEY (item_id) REFERENCES checklist_items(id) ON DELETE CASCADE,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      )`,
    ];

    try {
      for (const query of tables) {
        await db.executeSql(query);
      }
      console.log('All tables created successfully');
    } catch (error) {
      console.error('Error creating tables:', error);
      throw error;
    }
  }

  /**
   * Seed default project and data
   */
  static async seedDefaultData(): Promise<void> {
    const db = await this.initDatabase();

    try {
      // Check if default project exists
      const result = await db.executeSql(
        'SELECT COUNT(*) as count FROM projects WHERE is_default = 1'
      );
      
      const count = result[0].rows.item(0).count;
      
      if (count === 0) {
        // Create default project
        const defaultProjectId = 'default-project-001';
        await db.executeSql(
          `INSERT INTO projects (id, name, description, is_default) 
           VALUES (?, ?, ?, ?)`,
          [defaultProjectId, 'Default Project', 'Your main checklist project', 1]
        );

        // Seed sample checklist data
        await this.seedSampleChecklist(defaultProjectId);
        
        console.log('Default data seeded successfully');
      }
    } catch (error) {
      console.error('Error seeding default data:', error);
    }
  }

  /**
   * Seed sample checklist sections and items
   */
  static async seedSampleChecklist(projectId: string): Promise<void> {
    const db = await this.initDatabase();

    const sections = [
      {
        id: 'section-001',
        title: 'Code Quality',
        items: [
          'Code follows project style guide',
          'No console.log statements in production code',
          'Error handling is comprehensive',
          'Functions have clear, descriptive names',
        ],
      },
      {
        id: 'section-002',
        title: 'Testing',
        items: [
          'Unit tests added for new features',
          'All tests pass locally',
          'Edge cases are covered',
          'Test coverage meets requirements',
        ],
      },
      {
        id: 'section-003',
        title: 'Documentation',
        items: [
          'Code comments explain complex logic',
          'README updated if needed',
          'API documentation is current',
          'Inline documentation follows standards',
        ],
      },
    ];

    try {
      for (let i = 0; i < sections.length; i++) {
        const section = sections[i];
        
        // Insert section
        await db.executeSql(
          `INSERT INTO checklist_sections (id, project_id, title, display_order) 
           VALUES (?, ?, ?, ?)`,
          [section.id, projectId, section.title, i]
        );

        // Insert items for this section
        for (let j = 0; j < section.items.length; j++) {
          const itemId = `${section.id}-item-${j + 1}`;
          await db.executeSql(
            `INSERT INTO checklist_items (id, section_id, text, display_order) 
             VALUES (?, ?, ?, ?)`,
            [itemId, section.id, section.items[j], j]
          );
        }
      }
    } catch (error) {
      console.error('Error seeding sample checklist:', error);
      throw error;
    }
  }

  /**
   * Close database connection
   */
  static async closeDatabase(): Promise<void> {
    if (this.db) {
      await this.db.close();
      this.db = null;
      console.log('Database closed');
    }
  }

  /**
   * Delete database (for testing)
   */
  static async deleteDatabase(): Promise<void> {
    try {
      await SQLite.deleteDatabase({ name: DATABASE_NAME, location: 'default' });
      this.db = null;
      console.log('Database deleted');
    } catch (error) {
      console.error('Error deleting database:', error);
    }
  }
}