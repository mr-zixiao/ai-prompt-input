'use client';

import {useMemo, useState} from 'react';
import {ChevronDown, ChevronRight, Info, Plus, Settings, Trash2, Variable} from 'lucide-react';
import {useStorage} from '@/components/providers/storage-provider';
import {Button} from '@/components/ui/button';
import {Input} from '@/components/ui/input';
import {ScrollArea} from '@/components/ui/scroll-area';
import {ConfirmDialog} from '@/components/ui/dialog';
import {BUILT_IN_VARIABLES} from '@/lib/types';
import {getBuiltInVariableValue} from '@/lib/builtin-variables';

interface VariablePanelProps {
    collapsed?: boolean;
}



// 默认分类
const DEFAULT_CATEGORY = '用户变量';

export function VariablePanel({collapsed = false}: VariablePanelProps) {
    const {globalVariables, setGlobalVariable, deleteGlobalVariable} = useStorage();
    const [showNewForm, setShowNewForm] = useState(false);
    const [newKey, setNewKey] = useState('');
    const [newValue, setNewValue] = useState('');
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [variableToDelete, setVariableToDelete] = useState<string | null>(null);
    const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['内置变量', DEFAULT_CATEGORY]));
    const [isSubmitting, setIsSubmitting] = useState(false);

    // 按分类组织变量
    const {categorizedVariables, categories} = useMemo(() => {
        const catMap = new Map<string, Array<{ key: string; value: string; category?: string }>>();
        const catSet = new Set<string>();

        // 初始化默认分类
        catMap.set(DEFAULT_CATEGORY, []);
        catSet.add(DEFAULT_CATEGORY);

        // 添加内置变量分类
        catSet.add('内置变量');
        catMap.set('内置变量', []);

        // 分类用户变量
        Object.entries(globalVariables).forEach(([key, {value, category}]) => {
            const catName = category || DEFAULT_CATEGORY;
            if (!catMap.has(catName)) {
                catMap.set(catName, []);
                catSet.add(catName);
            }
            catMap.get(catName)!.push({key, value, category});
        });

        return {
            categorizedVariables: catMap,
            categories: Array.from(catSet),
        };
    }, [globalVariables]);

    const toggleCategory = (category: string) => {
        setExpandedCategories(prev => {
            const newSet = new Set(prev);
            if (newSet.has(category)) {
                newSet.delete(category);
            } else {
                newSet.add(category);
            }
            return newSet;
        });
    };

    const handleCreate = async () => {
        if (!newKey.trim() || isSubmitting) return;
        setIsSubmitting(true);
        await setGlobalVariable(newKey, newValue);
        setNewKey('');
        setNewValue('');
        setShowNewForm(false);
        setIsSubmitting(false);
    };

    const handleUpdate = async (key: string, value: string) => {
        await setGlobalVariable(key, value);
    };

    const handleDelete = (key: string) => {
        setVariableToDelete(key);
        setDeleteDialogOpen(true);
    };

    const confirmDelete = async () => {
        if (variableToDelete) {
            await deleteGlobalVariable(variableToDelete);
            setVariableToDelete(null);
        }
    };

    const entries = Object.entries(globalVariables);

    return (
        <div className="flex h-full flex-col border-l border-border bg-muted/30">
            <div className="flex items-center justify-between border-b border-border p-4">
                {!collapsed && (
                    <h2 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">
                        全局变量
                    </h2>
                )}
                <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setShowNewForm(!showNewForm)}
                    className="h-7 w-7 p-0"
                >
                    {collapsed ? <Settings className="h-4 w-4"/> : <Plus className="h-4 w-4"/>}
                </Button>
            </div>

            {!collapsed && showNewForm && (
                <div className="border-b border-border p-3 space-y-2">
                    <Input
                        placeholder="变量名..."
                        value={newKey}
                        onChange={(e) => setNewKey(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                        disabled={isSubmitting}
                    />
                    <Input
                        placeholder="变量值..."
                        value={newValue}
                        onChange={(e) => setNewValue(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                        disabled={isSubmitting}
                    />
                    <div className="flex gap-2">
                        <Button size="sm" onClick={handleCreate} className="flex-1" disabled={isSubmitting}>
                            添加
                        </Button>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                                setShowNewForm(false);
                                setNewKey('');
                                setNewValue('');
                            }}
                            disabled={isSubmitting}
                        >
                            取消
                        </Button>
                    </div>
                </div>
            )}

            <ScrollArea className="flex-1">
                <div className="p-3">
                    {entries.length === 0 && Object.keys(BUILT_IN_VARIABLES).length === 0 ? (
                        <div className="py-8 text-center text-sm text-muted-foreground">
                            <Variable className="mx-auto mb-2 h-8 w-8 opacity-50"/>
                            <p>暂无全局变量</p>
                            <p className="text-xs">点击上方 + 添加新变量</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {/* 按分类显示变量 */}
                            {categories.map((category) => {
                                const isExpanded = expandedCategories.has(category);
                                const vars = categorizedVariables.get(category) || [];
                                const isBuiltIn = category === '内置变量';

                                // 如果是内置变量分类，显示内置变量
                                const builtInVars = isBuiltIn
                                    ? Object.entries(BUILT_IN_VARIABLES).map(([key, config]) => ({
                                        key,
                                        value: getBuiltInVariableValue(key as any),
                                        description: config.description,
                                        builtIn: true,
                                    }))
                                    : [];

                                const allVars = isBuiltIn ? builtInVars : vars;

                                if (allVars.length === 0) return null;

                                return (
                                    <div key={category} className="space-y-2">
                                        {/* 分类标题 */}
                                        <button
                                            onClick={() => toggleCategory(category)}
                                            className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors w-full"
                                        >
                                            {isExpanded ? (
                                                <ChevronDown className="h-3.5 w-3.5"/>
                                            ) : (
                                                <ChevronRight className="h-3.5 w-3.5"/>
                                            )}
                                            <span>{category}</span>
                                            <span className="text-muted-foreground/60">({allVars.length})</span>
                                            {isBuiltIn && (
                                                <Info className="h-3 w-3 ml-1 text-blue-500"
                                                />
                                            )}
                                        </button>

                                        {/* 变量列表 */}
                                        {isExpanded && (
                                            <div className="space-y-2 pl-4">
                                                {allVars.map((item: any) => (
                                                    <div key={item.key} className="space-y-1">
                                                        <div className="flex items-center gap-2">
                                                            <label
                                                                className="text-xs font-medium text-muted-foreground flex-1">
                                                                {item.key}
                                                                {item.builtIn && (
                                                                    <span
                                                                        className="text-[10px] bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 px-1 rounded ml-1">
                                    内置
                                  </span>
                                                                )}
                                                            </label>
                                                            {!item.builtIn && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    onClick={() => handleDelete(item.key)}
                                                                    className="h-6 w-6 p-0"
                                                                >
                                                                    <Trash2 className="h-3 w-3"/>
                                                                </Button>
                                                            )}
                                                        </div>
                                                        {item.builtIn ? (
                                                            <div
                                                                className="text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded">
                                                                {item.description}
                                                            </div>
                                                        ) : (
                                                            <Input
                                                                value={item.value}
                                                                onChange={(e) => handleUpdate(item.key, e.target.value)}
                                                                className="h-8 text-sm"
                                                            />
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </ScrollArea>

            {/* 删除确认对话框 */}
            <ConfirmDialog
                isOpen={deleteDialogOpen}
                onClose={() => {
                    setDeleteDialogOpen(false);
                    setVariableToDelete(null);
                }}
                onConfirm={confirmDelete}
                title="删除全局变量"
                description={`确定要删除全局变量 "${variableToDelete}" 吗？此操作无法撤销。`}
                confirmText="删除"
                cancelText="取消"
                variant="danger"
            />
        </div>
    );
}
