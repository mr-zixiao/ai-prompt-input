import { GlobalVariables, TemplateVariable } from './types';
import { isBuiltInVariable, getBuiltInVariableValue } from './builtin-variables';

/**
 * 变量语法：{{variable_name}}
 */
const VARIABLE_REGEX = /\{\{([^}]+)\}\}/g;

/**
 * 将 TemplateVariable[] 转换为 Record<string, string>
 */
export function templateVariablesToRecord(variables: TemplateVariable[]): Record<string, string> {
  const record: Record<string, string> = {};
  for (const v of variables) {
    record[v.key] = v.value;
  }
  return record;
}

/**
 * 将 Record<string, string> 转换为 TemplateVariable[]
 */
export function recordToTemplateVariables(record: Record<string, string>): TemplateVariable[] {
  return Object.entries(record).map(([key, value]) => ({ key, value }));
}

/**
 * 替换模板中的变量
 * @param content - 模板内容
 * @param globalVariables - 全局变量
 * @param localVariables - 局部变量
 * @returns 替换后的内容和替换统计
 */
export function replaceVariables(
  content: string | undefined,
  globalVariables: GlobalVariables,
  localVariables: Record<string, string> = {}
): {
  result: string;
  globalReplaced: Set<string>;
  localReplaced: Set<string>;
  unreplaced: Set<string>;
} {
  // 确保 content 不是 undefined
  const safeContent = content ?? '';

  const globalReplaced = new Set<string>();
  const localReplaced = new Set<string>();
  const unreplaced = new Set<string>();

  const result = safeContent.replace(VARIABLE_REGEX, (match, key) => {
    const trimmedKey = key.trim();

    // 首先检查是否为内置变量
    if (isBuiltInVariable(trimmedKey)) {
      const value = getBuiltInVariableValue(trimmedKey as any);
      globalReplaced.add(trimmedKey);
      return value;
    }

    // 其次使用全局变量
    const globalVariable = globalVariables[trimmedKey];
    if (globalVariable?.value) {
      globalReplaced.add(trimmedKey);
      return globalVariable.value;
    }

    // 然后使用局部变量
    const localValue = localVariables[trimmedKey];
    if (localValue !== undefined) {
      localReplaced.add(trimmedKey);
      return localValue;
    }

    // 都没有则保留原样
    unreplaced.add(trimmedKey);
    return match;
  });

  return { result, globalReplaced, localReplaced, unreplaced };
}

/**
 * 获取模板中所有的变量键
 */
export function extractVariableKeys(content: string): string[] {
  const keys = new Set<string>();
  let match;

  while ((match = VARIABLE_REGEX.exec(content)) !== null) {
    keys.add(match[1].trim());
  }

  // 重置正则表达式的 lastIndex
  VARIABLE_REGEX.lastIndex = 0;

  return Array.from(keys);
}

/**
 * 分离全局变量和局部变量
 */
export function separateVariables(
  content: string,
  globalVariables: GlobalVariables
): {
  globalKeys: string[];
  localKeys: string[];
} {
  const allKeys = extractVariableKeys(content);
  const globalKeys: string[] = [];
  const localKeys: string[] = [];

  for (const key of allKeys) {
    // 内置变量或全局变量
    if (isBuiltInVariable(key) || globalVariables[key]?.value) {
      globalKeys.push(key);
    } else {
      localKeys.push(key);
    }
  }

  return { globalKeys, localKeys };
}

/**
 * 解析内容为用于预览的块列表
 * 每个块标记是否包含替换的变量
 */
export function parseContentWithVariables(
  content: string,
  globalVariables: GlobalVariables,
  localVariables: Record<string, string> = {}
): Array<{ type: 'text' | 'global-replaced' | 'local-replaced' | 'unreplaced'; content: string }> {
  const parts: Array<{ type: 'text' | 'global-replaced' | 'local-replaced' | 'unreplaced'; content: string }> = [];
  let lastIndex = 0;
  let match;

  while ((match = VARIABLE_REGEX.exec(content)) !== null) {
    // 添加变量前的文本
    if (match.index > lastIndex) {
      parts.push({
        type: 'text',
        content: content.slice(lastIndex, match.index),
      });
    }

    const key = match[1].trim();

    // 首先检查是否为内置变量
    if (isBuiltInVariable(key)) {
      const value = getBuiltInVariableValue(key as any);
      parts.push({
        type: 'global-replaced',
        content: value,
      });
    } else {
      const globalVariable = globalVariables[key];
      if (globalVariable?.value) {
        parts.push({
          type: 'global-replaced',
          content: globalVariable.value,
        });
      } else if (localVariables[key] !== undefined) {
        parts.push({
          type: 'local-replaced',
          content: localVariables[key],
        });
      } else {
        parts.push({
          type: 'unreplaced',
          content: match[0], // 保留原始 {{variable}} 语法
        });
      }
    }

    lastIndex = match.index + match[0].length;
  }

  // 添加剩余文本
  if (lastIndex < content.length) {
    parts.push({
      type: 'text',
      content: content.slice(lastIndex),
    });
  }

  // 重置正则表达式的 lastIndex
  VARIABLE_REGEX.lastIndex = 0;

  return parts;
}
