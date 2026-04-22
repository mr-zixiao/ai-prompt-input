import { BuiltInVariableType, BUILT_IN_VARIABLES } from './types';

/**
 * 获取内置变量的值
 */
export function getBuiltInVariableValue(type: BuiltInVariableType): string {
  switch (type) {
    case 'date':
      return formatDate();
    case 'time':
      return formatTime();
    case 'uuid':
      return generateUUID();
    case 'random':
      return String(Math.random());
    default:
      return '';
  }
}

/**
 * 格式化当前日期
 */
function formatDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * 格式化当前时间
 */
function formatTime(): string {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

/**
 * 生成 UUID
 */
function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * 检查是否为内置变量
 */
export function isBuiltInVariable(name: string): boolean {
  return Object.keys(BUILT_IN_VARIABLES).includes(name);
}

/**
 * 获取所有内置变量名称
 */
export function getBuiltInVariableNames(): string[] {
  return Object.keys(BUILT_IN_VARIABLES);
}
