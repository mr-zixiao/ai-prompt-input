import type {ExportData, GlobalVariables, IStorage, PromptTemplate} from './types';

const API_BASE = '/api';

/**
 * API 请求的统一错误处理
 */
async function fetchApi<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            ...options?.headers,
        },
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({error: 'Request failed'}));
        throw new Error(error.error || 'Request failed');
    }

    return response.json();
}

/**
 * 基于服务端 API 的存储实现
 * 通过 RESTful API 与服务端交互，数据存储在服务端文件系统中
 */
export class ApiStorage implements IStorage {
    // 全局变量操作
    async getGlobalVariables(): Promise<GlobalVariables> {
        return fetchApi<GlobalVariables>('/global-variables');
    }

    async setGlobalVariable(key: string, value: string): Promise<void> {
        await fetchApi('/global-variables', {
            method: 'POST',
            body: JSON.stringify({key, value}),
        });
    }

    async deleteGlobalVariable(key: string): Promise<void> {
        await fetchApi(`/global-variables/${encodeURIComponent(key)}`, {
            method: 'DELETE',
        });
    }

    async clearGlobalVariables(): Promise<void> {
        await fetchApi('/global-variables', {
            method: 'DELETE',
        });
    }

    // 模板操作
    async getTemplates(): Promise<PromptTemplate[]> {
        return fetchApi<PromptTemplate[]>('/templates');
    }

    async getTemplate(id: string): Promise<PromptTemplate | null> {
        try {
            return await fetchApi<PromptTemplate>(`/templates/${id}`);
        } catch {
            return null;
        }
    }

    async createTemplate(
        template: Omit<PromptTemplate, 'id' | 'createdAt' | 'updatedAt'>
    ): Promise<PromptTemplate> {
        return fetchApi<PromptTemplate>('/templates', {
            method: 'POST',
            body: JSON.stringify(template),
        });
    }

    async updateTemplate(
        id: string,
        updates: Partial<Omit<PromptTemplate, 'id' | 'createdAt'>>
    ): Promise<PromptTemplate | null> {
        try {
            return await fetchApi<PromptTemplate>(`/templates/${id}`, {
                method: 'PUT',
                body: JSON.stringify(updates),
            });
        } catch {
            return null;
        }
    }

    async deleteTemplate(id: string): Promise<boolean> {
        try {
            await fetchApi(`/templates/${id}`, {method: 'DELETE'});
            return true;
        } catch {
            return false;
        }
    }

    // 导出数据为 JSON 字符串
    async exportData(): Promise<string> {
        const response = await fetch(`${API_BASE}/import-export`);
        if (!response.ok) {
            throw new Error('Export failed');
        }
        return response.text();
    }

    // 从 JSON 字符串导入数据
    async importData(jsonData: string): Promise<{ success: boolean; message: string }> {
        const response = await fetch(`${API_BASE}/import-export`, {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: jsonData,
        });

        if (!response.ok) {
            throw new Error('Import failed');
        }

        return response.json();
    }
}

// 单例实例
export const apiStorage = new ApiStorage();
