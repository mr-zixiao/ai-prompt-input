export interface GlobalVariable {
  value: string;
  category?: string;
}

export type GlobalVariables = Record<string, GlobalVariable>;

export interface VariableCategory {
  id: string;
  name: string;
  builtIn?: boolean;
}

export type BuiltInVariableType = 'date' | 'time' | 'uuid' | 'random';

export const BUILT_IN_VARIABLES: Record<BuiltInVariableType, { name: string; description: string; category: string }> = {
  date: { name: 'date', description: 'Current date (YYYY-MM-DD)', category: 'Built-in' },
  time: { name: 'time', description: 'Current time (HH:mm:ss)', category: 'Built-in' },
  uuid: { name: 'uuid', description: 'Random UUID', category: 'Built-in' },
  random: { name: 'random', description: 'Random number', category: 'Built-in' },
};

export interface TemplateVariable {
  key: string;
  value: string;
}

export interface PromptTemplate {
  id: string;
  title: string;
  content: string;
  variables: TemplateVariable[];
  createdAt: number;
  updatedAt: number;
}

export interface ExportData {
  version: string;
  exportedAt: number;
  globalVariables: GlobalVariables;
  templates: PromptTemplate[];
}

/**
 * 存储接口 - 异步版本
 * 支持 localStorage（同步）和 API（异步）两种实现
 */
export interface IStorage {
  getGlobalVariables(): Promise<GlobalVariables>;
  setGlobalVariable(key: string, value: string): Promise<void>;
  deleteGlobalVariable(key: string): Promise<void>;
  clearGlobalVariables(): Promise<void>;
  getTemplates(): Promise<PromptTemplate[]>;
  getTemplate(id: string): Promise<PromptTemplate | null>;
  createTemplate(template: Omit<PromptTemplate, 'id' | 'createdAt' | 'updatedAt'>): Promise<PromptTemplate>;
  updateTemplate(id: string, updates: Partial<Omit<PromptTemplate, 'id' | 'createdAt'>>): Promise<PromptTemplate | null>;
  deleteTemplate(id: string): Promise<boolean>;
  exportData(): Promise<string>;
  importData(jsonData: string): Promise<{ success: boolean; message: string }>;
}