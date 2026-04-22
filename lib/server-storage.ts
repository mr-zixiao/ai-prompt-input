import type {ExportData, GlobalVariables, IStorage, PromptTemplate} from './types';
import {existsSync, readFileSync, writeFileSync, mkdirSync} from 'fs';
import {join} from 'path';

const DATA_VERSION = '1.0.0';

// 数据存储目录
const DATA_DIR = join(process.cwd(), 'data');

// 数据文件路径
const DATA_FILES = {
    GLOBAL_VARIABLES: join(DATA_DIR, 'global-variables.json'),
    TEMPLATES: join(DATA_DIR, 'templates.json'),
} as const;

// 确保数据目录存在
function ensureDataDir(): void {
    if (!existsSync(DATA_DIR)) {
        mkdirSync(DATA_DIR, {recursive: true});
    }
}

// 确保数据文件存在
function ensureDataFile(filePath: string, defaultData: unknown): void {
    if (!existsSync(filePath)) {
        writeFileSync(filePath, JSON.stringify(defaultData, null, 2), 'utf-8');
    }
}

// 读取 JSON 文件
function readJsonFile<T>(filePath: string, defaultData: T): T {
    ensureDataDir();
    ensureDataFile(filePath, defaultData);
    try {
        const content = readFileSync(filePath, 'utf-8');
        return JSON.parse(content) as T;
    } catch {
        return defaultData;
    }
}

// 写入 JSON 文件
function writeJsonFile<T>(filePath: string, data: T): void {
    ensureDataDir();
    writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

/**
 * 服务端文件存储实现
 * 数据存储在 data/ 目录下的 JSON 文件中
 */
export class ServerStorage implements IStorage {
    // 全局变量操作
    async getGlobalVariables(): Promise<GlobalVariables> {
        return readJsonFile<GlobalVariables>(DATA_FILES.GLOBAL_VARIABLES, {});
    }

    async setGlobalVariable(key: string, value: string): Promise<void> {
        const variables = await this.getGlobalVariables();
        variables[key] = {value};
        writeJsonFile(DATA_FILES.GLOBAL_VARIABLES, variables);
    }

    async deleteGlobalVariable(key: string): Promise<void> {
        const variables = await this.getGlobalVariables();
        delete variables[key];
        writeJsonFile(DATA_FILES.GLOBAL_VARIABLES, variables);
    }

    async clearGlobalVariables(): Promise<void> {
        writeJsonFile(DATA_FILES.GLOBAL_VARIABLES, {});
    }

    // 模板操作
    async getTemplates(): Promise<PromptTemplate[]> {
        return readJsonFile<PromptTemplate[]>(DATA_FILES.TEMPLATES, []);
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
        this.saveTemplatesSync(templates);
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
        this.saveTemplatesSync(templates);
        return templates[index];
    }

    async deleteTemplate(id: string): Promise<boolean> {
        const templates = await this.getTemplates();
        const filtered = templates.filter(t => t.id !== id);
        if (filtered.length === templates.length) return false;
        this.saveTemplatesSync(filtered);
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
            writeJsonFile(DATA_FILES.GLOBAL_VARIABLES, data.globalVariables);

            // 保存模板
            this.saveTemplatesSync(data.templates);

            return {
                success: true,
                message: `成功导入 ${data.templates.length} 个模板和 ${Object.keys(data.globalVariables).length} 个全局变量`
            };
        } catch {
            return {success: false, message: '导入失败：文件格式错误'};
        }
    }

    private saveTemplatesSync(templates: PromptTemplate[]): void {
        writeJsonFile(DATA_FILES.TEMPLATES, templates);
    }

    private generateId(): string {
        return `template-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    }
}

// 单例实例
export const serverStorage = new ServerStorage();
