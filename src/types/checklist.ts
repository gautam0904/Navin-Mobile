// src/types/checklist.ts

export interface Project {
  id: string;
  name: string;
  description: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export interface ChecklistSection {
  id: string;
  project_id: string;
  title: string;
  display_order: number;
  created_at: string;
  updated_at: string;
  items: ChecklistItem[];
  examples?: Examples;
  code_examples?: CodeExamples;
}

export interface ChecklistItem {
  id: string;
  section_id: string;
  text: string;
  display_order: number;
  created_at: string;
  updated_at: string;
  is_checked?: boolean;
  examples?: Examples;
  code_examples?: CodeExamples;
}

export interface Examples {
  good: string[];
  bad: string[];
}

export interface CodeExample {
  language: string;
  code: string;
}

export interface CodeExamples {
  good: CodeExample[];
  bad: CodeExample[];
}

export interface UserProgress {
  item_id: string;
  project_id: string;
  is_checked: boolean;
  checked_at: string | null;
}

export interface ExportData {
  version: string;
  exported_at: string;
  projects: Project[];
  sections: ChecklistSection[];
  progress: UserProgress[];
}

export interface CreateSectionInput {
  project_id: string;
  title: string;
  display_order?: number;
}

export interface CreateItemInput {
  section_id: string;
  text: string;
  display_order?: number;
}

export interface UpdateSectionInput {
  id: string;
  title?: string;
  display_order?: number;
}

export interface UpdateItemInput {
  id: string;
  text?: string;
  display_order?: number;
}

export type ExampleType = 'good' | 'bad';