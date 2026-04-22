'use client';

import {useEffect, useRef, useState, useMemo} from 'react';
import {ChevronDown, Search, Variable} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {GlobalVariables, BUILT_IN_VARIABLES} from '@/lib/types';

interface VariableInsertButtonProps {
    globalVariables: GlobalVariables;
    onInsert: (variableName: string) => void;
}

interface VariableItem {
    key: string;
    value: string;
    category: string;
    isBuiltIn?: boolean;
}

export function VariableInsertButton({globalVariables, onInsert}: VariableInsertButtonProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [search, setSearch] = useState('');
    const dropdownRef = useRef<HTMLDivElement>(null);

    // 合并内置变量和全局变量
    const allVariables = useMemo(() => {
        const items: VariableItem[] = [];

        // 添加内置变量
        for (const [key, info] of Object.entries(BUILT_IN_VARIABLES)) {
            items.push({
                key,
                value: info.description,
                category: info.category,
                isBuiltIn: true,
            });
        }

        // 添加全局变量
        for (const [key, {value, category}] of Object.entries(globalVariables)) {
            items.push({
                key,
                value,
                category: category || 'Custom',
                isBuiltIn: false,
            });
        }

        return items;
    }, [globalVariables]);

    // 过滤变量
    const filteredVariables = useMemo(() => {
        if (!search.trim()) {
            return allVariables;
        }
        const searchLower = search.toLowerCase();
        return allVariables.filter(
            (v) => v.key.toLowerCase().includes(searchLower) ||
                    v.value.toLowerCase().includes(searchLower)
        );
    }, [allVariables, search]);

    // 按分类分组变量
    const groupedVariables = useMemo(() => {
        const groups: Record<string, VariableItem[]> = {};
        for (const variable of filteredVariables) {
            if (!groups[variable.category]) {
                groups[variable.category] = [];
            }
            groups[variable.category].push(variable);
        }
        return groups;
    }, [filteredVariables]);

    // 点击外部关闭下拉菜单
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setIsOpen(false);
                setSearch('');
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleInsert = (key: string) => {
        onInsert(key);
        setIsOpen(false);
        setSearch('');
    };

    const variableCount = allVariables.length;

    return (
        <div className="relative" ref={dropdownRef}>
            <Button
                size="sm"
                variant="outline"
                onClick={() => setIsOpen(!isOpen)}
                disabled={variableCount === 0}
                className="gap-1.5"
            >
                <Variable className="h-3.5 w-3.5"/>
                插入变量
                <ChevronDown className="h-3.5 w-3.5"/>
            </Button>

            {isOpen && (
                <div
                    className="absolute top-full left-0 mt-1 z-50 w-72 bg-background border border-border rounded-md shadow-lg">
                    {/* 搜索框 */}
                    <div className="p-2 border-b border-border">
                        <div className="relative">
                            <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"/>
                            <Input
                                placeholder="搜索变量..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="pl-8 h-8 text-sm"
                                autoFocus
                            />
                        </div>
                    </div>

                    {/* 变量列表 */}
                    <div className="max-h-64 overflow-y-auto">
                        {variableCount === 0 ? (
                            <div className="py-4 px-2 text-center text-sm text-muted-foreground">
                                暂无变量
                            </div>
                        ) : filteredVariables.length === 0 ? (
                            <div className="py-4 px-2 text-center text-sm text-muted-foreground">
                                未找到匹配的变量
                            </div>
                        ) : (
                            <div>
                                {Object.entries(groupedVariables).map(([category, variables]) => (
                                    <div key={category} className="border-b border-border last:border-b-0">
                                        <div className="px-3 py-1.5 bg-muted/50 text-xs font-medium text-muted-foreground sticky top-0">
                                            {category}
                                        </div>
                                        {variables.map((variable) => (
                                            <button
                                                key={variable.key}
                                                onClick={() => handleInsert(variable.key)}
                                                className="w-full px-3 py-2 text-left text-sm hover:bg-muted transition-colors flex items-center justify-between gap-2"
                                            >
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">
                                                        {variable.key}
                                                    </code>
                                                    {variable.isBuiltIn && (
                                                        <span className="text-xs text-blue-500">内置</span>
                                                    )}
                                                </div>
                                                <span className="text-xs text-muted-foreground truncate max-w-[120px]">
                                                    {variable.value}
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* 提示 */}
                    <div className="px-3 py-2 border-t border-border text-xs text-muted-foreground">
                        使用 {'{{'} 变量名 {'}}'} 语法
                    </div>
                </div>
            )}
        </div>
    );
}
