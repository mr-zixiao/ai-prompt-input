'use client';

import {useEffect, useState, useRef, useCallback} from 'react';
import {TemplateList} from '@/components/template-list';
import {VariablePanel} from '@/components/variable-panel';
import {MarkdownEditor, MarkdownEditorRef} from '@/components/markdown-editor';
import {Header} from '@/components/header';
import {ChevronLeft, ChevronRight} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {useStorage} from '@/components/providers/storage-provider';

// 侧边栏折叠状态持久化键
const SIDEBAR_STATE_KEY = 'prompt-input-sidebar-state';

interface SidebarState {
    leftCollapsed: boolean;
    rightCollapsed: boolean;
    fullScreen: boolean;
}

export default function Home() {
    const {templates, loading} = useStorage();
    const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
    const [leftCollapsed, setLeftCollapsed] = useState(false);
    const [rightCollapsed, setRightCollapsed] = useState(false);
    const [fullScreen, setFullScreen] = useState(false);
    const editorRef = useRef<MarkdownEditorRef>(null);

    // 切换模板前先保存未保存的更改
    const handleSelectTemplate = useCallback(async (id: string | null) => {
        if (editorRef.current?.hasChanges) {
            await editorRef.current.save();
        }
        setSelectedTemplateId(id);
    }, []);

    // 加载完成后自动选择第一个模板
    useEffect(() => {
        if (!loading && templates.length > 0 && !selectedTemplateId) {
            setSelectedTemplateId(templates[0].id);
        }
    }, [loading, templates, selectedTemplateId]);

    // 从 localStorage 加载侧边栏状态
    useEffect(() => {
        const saved = localStorage.getItem(SIDEBAR_STATE_KEY);
        if (saved) {
            try {
                const state: SidebarState = JSON.parse(saved);
                setLeftCollapsed(state.leftCollapsed);
                setRightCollapsed(state.rightCollapsed);
                setFullScreen(state.fullScreen || false);
            } catch (e) {
                console.log(e)
                // 忽略解析错误
            }
        }
    }, []);

    // 保存侧边栏状态到 localStorage
    const toggleLeftSidebar = () => {
        const newState = !leftCollapsed;
        setLeftCollapsed(newState);
        localStorage.setItem(SIDEBAR_STATE_KEY, JSON.stringify({
            leftCollapsed: newState,
            rightCollapsed,
            fullScreen,
        } as SidebarState));
    };

    const toggleRightSidebar = () => {
        const newState = !rightCollapsed;
        setRightCollapsed(newState);
        localStorage.setItem(SIDEBAR_STATE_KEY, JSON.stringify({
            leftCollapsed,
            rightCollapsed: newState,
            fullScreen,
        } as SidebarState));
    };

    const toggleFullScreen = () => {
        const newState = !fullScreen;
        setFullScreen(newState);
        localStorage.setItem(SIDEBAR_STATE_KEY, JSON.stringify({
            leftCollapsed,
            rightCollapsed,
            fullScreen: newState,
        } as SidebarState));
    };

    // 全屏模式下隐藏侧边栏
    const shouldHideSidebars = fullScreen;

    return (
        <div className={cn('flex h-screen flex-col', fullScreen && 'fixed inset-0 z-50')}>
            <Header/>
            <div className="flex flex-1 overflow-hidden">
                {/* 左侧边栏 - 模板列表 */}
                <div
                    className={cn(
                        'shrink-0 transition-all duration-300 border-r border-border bg-muted/30',
                        shouldHideSidebars ? 'w-0 overflow-hidden opacity-0' : leftCollapsed ? 'w-0 overflow-hidden' : 'w-64'
                    )}
                >
                    <TemplateList
                        selectedId={selectedTemplateId}
                        onSelect={handleSelectTemplate}
                        collapsed={leftCollapsed}
                    />
                </div>

                {/* 左侧边栏折叠按钮 */}
                <div className={cn(
                    'transition-opacity duration-300',
                    shouldHideSidebars ? 'opacity-0 pointer-events-none' : leftCollapsed ? 'opacity-100' : 'opacity-0 hover:opacity-100'
                )}>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={toggleLeftSidebar}
                        className="h-8 w-6 rounded-none border-r border-y border-border"
                    >
                        {leftCollapsed ? <ChevronRight className="h-4 w-4"/> : <ChevronLeft className="h-4 w-4"/>}
                    </Button>
                </div>

                {/* 中间区域 - Markdown 编辑器 */}
                <div className="flex-1 min-w-0">
                    <MarkdownEditor
                        ref={editorRef}
                        templateId={selectedTemplateId}
                        fullScreen={fullScreen}
                        onToggleFullScreen={toggleFullScreen}
                    />
                </div>

                {/* 右侧边栏折叠按钮 */}
                <div className={cn(
                    'transition-opacity duration-300',
                    shouldHideSidebars ? 'opacity-0 pointer-events-none' : rightCollapsed ? 'opacity-100' : 'opacity-0 hover:opacity-100'
                )}>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={toggleRightSidebar}
                        className="h-8 w-6 rounded-none border-l border-y border-border"
                    >
                        {rightCollapsed ? <ChevronLeft className="h-4 w-4"/> : <ChevronRight className="h-4 w-4"/>}
                    </Button>
                </div>

                {/* 右侧边栏 - 全局变量 */}
                <div
                    className={cn(
                        'shrink-0 transition-all duration-300 border-l border-border bg-muted/30',
                        shouldHideSidebars ? 'w-0 overflow-hidden opacity-0' : rightCollapsed ? 'w-0 overflow-hidden' : 'w-72'
                    )}
                >
                    <VariablePanel collapsed={rightCollapsed}/>
                </div>
            </div>
        </div>
    );
}

function cn(...classes: (string | boolean | undefined | null)[]): string {
    return classes.filter(Boolean).join(' ');
}
