import type {ExportData, GlobalVariables, IStorage, PromptTemplate} from './types';

const STORAGE_KEYS = {
    GLOBAL_VARIABLES: 'prompt-input-global-variables',
    TEMPLATES: 'prompt-input-templates',
} as const;

const DATA_VERSION = '1.0.0';

// LocalStorage 实现的存储层
export class LocalStorage implements IStorage {
    // 全局变量操作
    async getGlobalVariables(): Promise<GlobalVariables> {
        if (typeof window === 'undefined') return {};
        const data = localStorage.getItem(STORAGE_KEYS.GLOBAL_VARIABLES);
        if (!data) return {};
        try {
            return JSON.parse(data);
        } catch {
            return {};
        }
    }

    async setGlobalVariable(key: string, value: string): Promise<void> {
        if (typeof window === 'undefined') return;
        const variables = await this.getGlobalVariables();
        variables[key] = {value};
        localStorage.setItem(STORAGE_KEYS.GLOBAL_VARIABLES, JSON.stringify(variables));
    }

    async deleteGlobalVariable(key: string): Promise<void> {
        if (typeof window === 'undefined') return;
        const variables = await this.getGlobalVariables();
        delete variables[key];
        localStorage.setItem(STORAGE_KEYS.GLOBAL_VARIABLES, JSON.stringify(variables));
    }

    async clearGlobalVariables(): Promise<void> {
        if (typeof window === 'undefined') return;
        localStorage.removeItem(STORAGE_KEYS.GLOBAL_VARIABLES);
    }

    // 模板操作
    async getTemplates(): Promise<PromptTemplate[]> {
        if (typeof window === 'undefined') return [];
        const data = localStorage.getItem(STORAGE_KEYS.TEMPLATES);
        if (!data) return [];
        try {
            return JSON.parse(data);
        } catch {
            return [];
        }
    }

    async getTemplate(id: string): Promise<PromptTemplate | null> {
        const templates = await this.getTemplates();
        return templates.find(t => t.id === id) || null;
    }

    async createTemplate(
        template: Omit<PromptTemplate, 'id' | 'createdAt' | 'updatedAt'>
    ): Promise<PromptTemplate> {
        const newTemplate: PromptTemplate = {
            ...template,
            id: this.generateId(),
            createdAt: Date.now(),
            updatedAt: Date.now(),
        };
        const templates = await this.getTemplates();
        templates.push(newTemplate);
        this.saveTemplates(templates);
        return newTemplate;
    }

    async updateTemplate(
        id: string,
        updates: Partial<Omit<PromptTemplate, 'id' | 'createdAt'>>
    ): Promise<PromptTemplate | null> {
        const templates = await this.getTemplates();
        const index = templates.findIndex(t => t.id === id);
        if (index === -1) return null;

        templates[index] = {
            ...templates[index],
            ...updates,
            updatedAt: Date.now(),
        };
        this.saveTemplates(templates);
        return templates[index];
    }

    async deleteTemplate(id: string): Promise<boolean> {
        const templates = await this.getTemplates();
        const filtered = templates.filter(t => t.id !== id);
        if (filtered.length === templates.length) return false;
        this.saveTemplates(filtered);
        return true;
    }

    // 导出数据为 JSON 字符串
    async exportData(): Promise<string> {
        const data: ExportData = {
            version: DATA_VERSION,
            exportedAt: Date.now(),
            globalVariables: await this.getGlobalVariables(),
            templates: await this.getTemplates(),
        };
        return JSON.stringify(data, null, 2);
    }

    // 从 JSON 字符串导入数据
    async importData(jsonData: string): Promise<{ success: boolean; message: string }> {
        try {
            const data: ExportData = JSON.parse(jsonData);

            // 验证数据格式
            if (!data.globalVariables || !Array.isArray(data.templates)) {
                return {success: false, message: '数据格式不正确'};
            }

            // 保存全局变量
            localStorage.setItem(STORAGE_KEYS.GLOBAL_VARIABLES, JSON.stringify(data.globalVariables));

            // 保存模板
            this.saveTemplates(data.templates);

            return {
                success: true,
                message: `成功导入 ${data.templates.length} 个模板和 ${Object.keys(data.globalVariables).length} 个全局变量`
            };
        } catch (e) {
            console.log(e)
            return {success: false, message: '导入失败：文件格式错误'};
        }
    }

    private saveTemplates(templates: PromptTemplate[]): void {
        if (typeof window === 'undefined') return;
        localStorage.setItem(STORAGE_KEYS.TEMPLATES, JSON.stringify(templates));
    }

    private generateId(): string {
        return `template-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    }
}

// 单例实例
export const storage = new LocalStorage();
