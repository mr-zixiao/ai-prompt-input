"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
  forwardRef,
  useRef,
} from "react";
import { useStorage } from "@/components/providers/storage-provider";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { CodeEditor } from "@/components/code-editor";
import { MarkdownPreview } from "@/components/markdown-preview";
import {
  Check,
  Code,
  Copy,
  Eye,
  EyeOff,
  FileDown,
  Loader2,
  Maximize,
  Minimize,
  Save,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  replaceVariables,
  templateVariablesToRecord,
} from "@/lib/template-utils";
import { useKeyboardShortcuts } from "@/lib/use-keyboard-shortcuts";
import { optimizeContent } from "@/lib/ai-optimize";
import { Dialog } from "@/components/ui/dialog";

export interface MarkdownEditorRef {
  hasChanges: boolean;
  save: () => Promise<void>;
}

interface MarkdownEditorProps {
  templateId: string | null;
  fullScreen?: boolean;
  onToggleFullScreen?: () => void;
}

export const MarkdownEditor = forwardRef<
  MarkdownEditorRef,
  MarkdownEditorProps
>(({ templateId, fullScreen = false, onToggleFullScreen }, ref) => {
  const { templates, updateTemplate, globalVariables } = useStorage();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [templateVariables, setTemplateVariables] = useState<
    Array<{ key: string; value: string }>
  >([]);
  const [showPreview, setShowPreview] = useState(true);
  const [hasChanges, setHasChanges] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // AI 优化相关状态
  const [aiOptimizeOpen, setAiOptimizeOpen] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [optimizeProgress, setOptimizeProgress] = useState("");
  const [optimizedResult, setOptimizedResult] = useState("");
  const [optimizedCopied, setOptimizedCopied] = useState(false);
  const optimizeScrollRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const template = templates.find((t) => t.id === templateId);

  // 将模板的变量转换为 Record 格式供组件使用
  const localVariables = useMemo(() => {
    return templateVariablesToRecord(templateVariables);
  }, [templateVariables]);

  // 计算替换后的内容（包含全局变量和局部变量）
  const renderedContent = useMemo(() => {
    const { result } = replaceVariables(
      content,
      globalVariables,
      localVariables,
    );
    return result;
  }, [content, globalVariables, localVariables]);

  // 当切换模板时，加载模板数据
  useEffect(() => {
    if (template) {
      setTitle(template.title);
      setContent(template.content);
      setTemplateVariables(template.variables || []);
      setHasChanges(false);
    } else {
      setTitle("");
      setContent("");
      setTemplateVariables([]);
      setHasChanges(false);
    }
  }, [templateId, template]);

  // 执行保存操作
  const performSave = useCallback(async () => {
    if (!templateId) return;

    setIsSaving(true);

    // 短暂延迟以显示保存状态
    setTimeout(async () => {
      await updateTemplate(templateId, {
        title,
        content,
        variables: templateVariables,
      });
      setHasChanges(false);
      setIsSaving(false);
    }, 300);
  }, [templateId, title, content, templateVariables, updateTemplate]);

  // 手动保存
  const handleSave = () => {
    performSave();
  };

  // 暴露方法和状态给父组件
  useImperativeHandle(
    ref,
    () => ({
      hasChanges,
      save: performSave,
    }),
    [hasChanges, performSave],
  );

  // 页面失去焦点时自动保存
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && hasChanges && templateId) {
        performSave();
      }
    };

    const handleBlur = () => {
      if (hasChanges && templateId) {
        performSave();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleBlur);
    };
  }, [hasChanges, templateId, performSave]);

  const handleTitleChange = (value: string) => {
    setTitle(value);
    setHasChanges(true);
  };

  const handleContentChange = (value: string) => {
    setContent(value);
    setHasChanges(true);
  };

  const handleLocalVariableChange = (key: string, value: string) => {
    // 更新模板变量数组
    setTemplateVariables((prev) => {
      const existingIndex = prev.findIndex((v) => v.key === key);
      if (existingIndex >= 0) {
        // 更新现有变量
        const updated = [...prev];
        updated[existingIndex] = { key, value };
        return updated;
      } else {
        // 添加新变量
        return [...prev, { key, value }];
      }
    });
    setHasChanges(true);
  };

  // 通用复制方法，支持 HTTP 环境
  const copyToClipboard = async (text: string): Promise<boolean> => {
    // 优先使用 Clipboard API（仅安全上下文可用）
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (err) {
        console.warn("Clipboard API failed, falling back to execCommand:", err);
      }
    }

    // Fallback: 使用 execCommand（兼容 HTTP 环境）
    try {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.left = "-999999px";
      textArea.style.top = "-999999px";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();

      const successful = document.execCommand("copy");
      document.body.removeChild(textArea);

      return successful;
    } catch (err) {
      console.error("Failed to copy:", err);
      return false;
    }
  };

  const handleCopy = async () => {
    const success = await copyToClipboard(renderedContent);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // 导出为纯文本文件
  const handleExportTxt = () => {
    if (!title) return;

    const blob = new Blob([renderedContent], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // 处理 AI 优化
  const handleAiOptimize = async () => {
    setAiOptimizeOpen(true);
    setIsOptimizing(true);
    setOptimizeProgress("准备中...");
    setOptimizedResult("");
    setOptimizedCopied(false);

    // 创建新的 AbortController
    const controller = new AbortController();
    abortControllerRef.current = controller;

    // 从环境变量获取 API 配置
    const apiKey = process.env.NEXT_PUBLIC_OPENAI_API_KEY!;
    const apiBase =
      process.env.NEXT_PUBLIC_OPENAI_API_BASE || "https://api.deepseek.com/v1";

    const result = await optimizeContent({
      content: renderedContent,
      apiKey,
      apiBase,
      signal: controller.signal,
      onProgress: (msg) => setOptimizeProgress(msg),
      onChunk: (chunk) => {
        // 流式输出时实时更新结果
        setOptimizedResult((prev) => prev + chunk);
      },
    });

    setIsOptimizing(false);
    abortControllerRef.current = null;

    if (result.success && result.result) {
      setOptimizedResult(result.result);
      setOptimizeProgress("优化完成");
    } else if (result.error) {
      // 只有非空错误消息才显示（用户取消时 error 为空）
      setOptimizeProgress(result.error);
    }
  };

  // 关闭弹窗时中止请求
  const handleCloseAiOptimize = () => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsOptimizing(false);
    setAiOptimizeOpen(false);
  };

  // AI 优化结果更新时自动滚动到底部
  useEffect(() => {
    if (optimizeScrollRef.current && optimizedResult) {
      optimizeScrollRef.current.scrollTop =
        optimizeScrollRef.current.scrollHeight;
    }
  }, [optimizedResult]);

  // 复制优化结果
  const handleCopyOptimized = async () => {
    if (!optimizedResult) return;

    const success = await copyToClipboard(optimizedResult);
    if (success) {
      setOptimizedCopied(true);
      setTimeout(() => setOptimizedCopied(false), 2000);
    }
  };

  // 应用优化结果到编辑器
  const handleApplyOptimized = () => {
    if (!optimizedResult) return;
    setContent(optimizedResult);
    setHasChanges(true);
    setAiOptimizeOpen(false);
  };
  // 快捷键支持
  useKeyboardShortcuts(
    [
      {
        key: "s",
        ctrlKey: true,
        handler: handleSave,
        description: "保存",
      },
      {
        key: "/",
        ctrlKey: true,
        handler: () => setShowPreview((prev) => !prev),
        description: "切换预览",
      },
      {
        key: "Escape",
        handler: () => {
          if (fullScreen && onToggleFullScreen) {
            onToggleFullScreen();
          }
        },
        description: "退出全屏",
      },
    ],
    !!templateId,
  );
  if (!template) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <p>选择一个模板或创建新模板开始编辑</p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {/* 头部工具栏 */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <Input
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          className="font-medium w-64"
          placeholder="模板标题..."
        />
        <div className="flex items-center gap-2">
          {/* 保存状态指示 */}
          <span className="text-xs text-muted-foreground flex items-center gap-1 min-w-[60px]">
            {isSaving ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin" />
                保存中
              </>
            ) : hasChanges ? (
              "未保存"
            ) : (
              <>
                <Check className="h-3 w-3 text-green-500" />
                已保存
              </>
            )}
          </span>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={!hasChanges || isSaving}
            className="gap-1.5"
          >
            {isSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Save className="h-3.5 w-3.5" />
            )}
            保存
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowPreview(!showPreview)}
            className="gap-1.5"
          >
            {showPreview ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                隐藏预览
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                显示预览
              </>
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={handleExportTxt}
            className="gap-1.5"
            title="导出为纯文本文件（包含变量替换）"
          >
            <FileDown className="h-3.5 w-3.5" />
            TXT
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={onToggleFullScreen}
            className="gap-1.5"
            title={fullScreen ? "退出全屏 (Esc)" : "全屏编辑"}
          >
            {fullScreen ? (
              <>
                <Minimize className="h-3.5 w-3.5" />
                退出全屏
              </>
            ) : (
              <>
                <Maximize className="h-3.5 w-3.5" />
                全屏
              </>
            )}
          </Button>
        </div>
      </div>

      {/* 编辑器和预览区 */}
      <div className="flex flex-1 overflow-hidden">
        {/* 编辑区 */}
        <div
          className={cn(
            "flex flex-col border-r border-border",
            showPreview ? "w-1/2" : "w-full",
          )}
        >
          <div className="flex items-center justify-between border-b border-border px-4 h-9">
            <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Code className="h-3.5 w-3.5" />
              编辑
            </div>
            <div className="text-xs text-muted-foreground">
              使用 {"{{"} 变量名 {"}}"} 插入变量
            </div>
          </div>
          <div className="flex-1 bg-background overflow-hidden">
            <CodeEditor
              value={content}
              onChange={handleContentChange}
              placeholder="# 欢迎使用 AI Prompt Input&#10;&#10;在这里输入 Markdown 内容...&#10;&#10;使用 {{变量名}} 语法插入全局变量。"
            />
          </div>
        </div>

        {/* 预览区 */}
        {showPreview && (
          <div className="flex flex-1 flex-col">
            <div className="flex items-center justify-between border-b border-border px-4 h-9 flex-shrink-0">
              <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                预览
              </div>
              <div className="flex items-center gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleCopy}
                  className="h-7 gap-1.5 text-xs cursor-pointer hover:bg-accent/50 active:bg-accent"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      已复制
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      复制最终结果
                    </>
                  )}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleAiOptimize}
                  className="h-7 gap-1.5 text-xs text-primary hover:text-primary cursor-pointer hover:bg-primary/10 active:bg-primary/20"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  AI 优化
                </Button>
              </div>
            </div>
            <MarkdownPreview
              content={content}
              variables={globalVariables}
              localVariables={localVariables}
              onLocalVariableChange={handleLocalVariableChange}
            />
          </div>
        )}
      </div>

      {/* AI 优化弹窗 */}
      <Dialog
        isOpen={aiOptimizeOpen}
        onClose={handleCloseAiOptimize}
        title="AI 优化"
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={handleCloseAiOptimize}>
              关闭
            </Button>
            {optimizedResult && !isOptimizing && (
              <>
                <Button
                  variant="outline"
                  onClick={handleCopyOptimized}
                  className="gap-1.5"
                >
                  {optimizedCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      已复制
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      复制结果
                    </>
                  )}
                </Button>
                <Button onClick={handleApplyOptimized} className="gap-1.5">
                  应用到编辑器
                </Button>
              </>
            )}
          </>
        }
      >
        <div
          ref={optimizeScrollRef}
          className="min-h-[300px] max-h-[600px] overflow-y-auto"
        >
          {isOptimizing && !optimizedResult ? (
            <div className="flex flex-col items-center justify-center py-16 gap-4">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground my-4">
                {optimizeProgress}
              </p>
            </div>
          ) : optimizedResult ? (
            <div className="relative">
              <div className="prose prose-sm dark:prose-invert max-w-none">
                <pre className="whitespace-pre-wrap break-words text-sm">
                  {optimizedResult}
                </pre>
              </div>
              {isOptimizing && (
                <div className="flex items-center justify-center gap-2 bg-background/80 px-2 py-1 rounded text-xs text-muted-foreground">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  {optimizeProgress}
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12">
              <p className="text-sm text-muted-foreground my-4">
                {optimizeProgress}
              </p>
            </div>
          )}
        </div>
      </Dialog>
    </div>
  );
});

MarkdownEditor.displayName = "MarkdownEditor";
