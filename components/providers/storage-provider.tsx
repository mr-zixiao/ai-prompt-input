"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  ReactNode,
} from "react";
import { apiStorage } from "@/lib/api-storage";
import type { GlobalVariables, PromptTemplate } from "@/lib/types";

interface StorageContextType {
  globalVariables: GlobalVariables;
  templates: PromptTemplate[];
  loading: boolean;
  // 全局变量操作
  setGlobalVariable: (key: string, value: string) => Promise<void>;
  deleteGlobalVariable: (key: string) => Promise<void>;
  // 模板操作
  createTemplate: (
    template: Omit<PromptTemplate, "id" | "createdAt" | "updatedAt">,
  ) => Promise<PromptTemplate>;
  updateTemplate: (
    id: string,
    updates: Partial<Omit<PromptTemplate, "id" | "createdAt">>,
  ) => Promise<PromptTemplate | null>;
  deleteTemplate: (id: string) => Promise<boolean>;
  // 导入导出
  exportData: () => Promise<string>;
  importData: (
    jsonData: string,
  ) => Promise<{ success: boolean; message: string }>;
}

const StorageContext = createContext<StorageContextType | undefined>(undefined);

export function StorageProvider({ children }: { children: ReactNode }) {
  const [globalVariables, setGlobalVariables] = useState<GlobalVariables>({});
  const [templates, setTemplates] = useState<PromptTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  // 初始化数据
  useEffect(() => {
    Promise.all([
      apiStorage.getGlobalVariables(),
      apiStorage.getTemplates(),
    ]).then(([vars, tmpls]) => {
      setGlobalVariables(vars);
      setTemplates(tmpls);
      setLoading(false);
    }).catch(err => {
      console.error('Failed to load data:', err);
      setLoading(false);
    });
  }, []);

  // 全局变量操作
  const setGlobalVariable = async (key: string, value: string) => {
    await apiStorage.setGlobalVariable(key, value);
    const vars = await apiStorage.getGlobalVariables();
    setGlobalVariables(vars);
  };

  const deleteGlobalVariable = async (key: string) => {
    await apiStorage.deleteGlobalVariable(key);
    const vars = await apiStorage.getGlobalVariables();
    setGlobalVariables(vars);
  };

  // 模板操作
  const createTemplate = async (
    template: Omit<PromptTemplate, "id" | "createdAt" | "updatedAt">,
  ) => {
    const newTemplate = await apiStorage.createTemplate(template);
    const tmpls = await apiStorage.getTemplates();
    setTemplates(tmpls);
    return newTemplate;
  };

  const updateTemplate = async (
    id: string,
    updates: Partial<Omit<PromptTemplate, "id" | "createdAt">>,
  ) => {
    const updated = await apiStorage.updateTemplate(id, updates);
    if (updated) {
      const tmpls = await apiStorage.getTemplates();
      setTemplates(tmpls);
    }
    return updated;
  };

  const deleteTemplate = async (id: string) => {
    const success = await apiStorage.deleteTemplate(id);
    if (success) {
      const tmpls = await apiStorage.getTemplates();
      setTemplates(tmpls);
    }
    return success;
  };

  // 导入导出
  const exportData = async () => {
    return apiStorage.exportData();
  };

  const importData = async (jsonData: string) => {
    const result = await apiStorage.importData(jsonData);
    if (result.success) {
      // 重新加载数据
      const [vars, tmpls] = await Promise.all([
        apiStorage.getGlobalVariables(),
        apiStorage.getTemplates(),
      ]);
      setGlobalVariables(vars);
      setTemplates(tmpls);
    }
    return result;
  };

  return (
    <StorageContext.Provider
      value={{
        globalVariables,
        templates,
        loading,
        setGlobalVariable,
        deleteGlobalVariable,
        createTemplate,
        updateTemplate,
        deleteTemplate,
        exportData,
        importData,
      }}
    >
      {children}
    </StorageContext.Provider>
  );
}

export function useStorage() {
  const context = useContext(StorageContext);
  if (!context) {
    throw new Error("useStorage must be used within a StorageProvider");
  }
  return context;
}
