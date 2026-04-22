"use client";

import { useMemo, useState } from "react";
import { FileText, Plus, Search, Trash2 } from "lucide-react";
import { useStorage } from "@/components/providers/storage-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ConfirmDialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useKeyboardShortcuts } from "@/lib/use-keyboard-shortcuts";

interface TemplateListProps {
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  collapsed?: boolean;
}

export function TemplateList({
  selectedId,
  onSelect,
  collapsed = false,
}: TemplateListProps) {
  const { templates, createTemplate, deleteTemplate, loading } = useStorage();
  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [templateToDelete, setTemplateToDelete] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreate = async () => {
    if (!newTitle.trim() || isSubmitting) return;
    setIsSubmitting(true);
    const template = await createTemplate({
      title: newTitle,
      content: "",
      variables: [],
    });
    setNewTitle("");
    setShowNewForm(false);
    setIsSubmitting(false);
    onSelect(template.id);
  };

  const handleQuickCreate = () => {
    setShowNewForm(true);
    setTimeout(() => {
      const input = document.querySelector(
        'input[placeholder="模板名称..."]',
      ) as HTMLInputElement;
      input?.focus();
    }, 100);
  };

  useKeyboardShortcuts([
    {
      key: "n",
      ctrlKey: true,
      handler: handleQuickCreate,
      description: "新建模板",
    },
  ]);

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setTemplateToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (templateToDelete) {
      await deleteTemplate(templateToDelete);
      if (selectedId === templateToDelete) {
        onSelect(null);
      }
      setTemplateToDelete(null);
    }
  };

  const templateToDeleteName =
    templates.find((t) => t.id === templateToDelete)?.title || "";

  // 过滤模板
  const filteredTemplates = useMemo(() => {
    if (!searchQuery.trim()) {
      return templates;
    }
    const query = searchQuery.toLowerCase();
    return templates.filter(
      (t) =>
        t.title.toLowerCase().includes(query) ||
        t.content.toLowerCase().includes(query),
    );
  }, [templates, searchQuery]);

  return (
    <div className="flex h-full flex-col border-r border-border bg-muted/30">
      <div className="flex flex-col gap-2 border-b border-border p-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">
            模板列表
          </h2>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowNewForm(!showNewForm)}
            className="h-7 w-7 p-0"
            title="新建模板"
            disabled={isSubmitting}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        {!collapsed && (
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="搜索模板..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 pl-8 text-sm"
            />
          </div>
        )}
      </div>

      {showNewForm && (
        <div className="border-b border-border p-3">
          <Input
            placeholder="模板名称..."
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            autoFocus
            disabled={isSubmitting}
          />
          <div className="mt-2 flex gap-2">
            <Button
              size="sm"
              onClick={handleCreate}
              className="flex-1"
              disabled={isSubmitting}
            >
              创建
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setShowNewForm(false);
                setNewTitle("");
              }}
              disabled={isSubmitting}
            >
              取消
            </Button>
          </div>
        </div>
      )}

      <ScrollArea className="flex-1">
        <div className="p-2">
          {loading ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              <div className="h-6 w-6 mx-auto mb-2 animate-spin rounded-full border-2 border-primary border-t-transparent"></div>
              <p>加载中...</p>
            </div>
          ) : (
            <>
              {templates.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  <FileText className="mx-auto mb-2 h-8 w-8 opacity-50" />
                  <p>暂无模板</p>
                  <p className="text-xs">点击上方 + 添加新模板</p>
                </div>
              ) : filteredTemplates.length === 0 ? (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  <Search className="mx-auto mb-2 h-8 w-8 opacity-50" />
                  <p>未找到匹配的模板</p>
                  <p className="text-xs">尝试其他搜索关键词</p>
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredTemplates.map((template) => (
                    <div
                      key={template.id}
                      className={cn(
                        "group flex items-center gap-2 rounded-md px-3 py-2 text-sm cursor-pointer transition-colors border border-transparent",
                        selectedId === template.id
                          ? "bg-primary text-primary-foreground border-primary/50"
                          : "hover:border-gray-300",
                      )}
                      onClick={() => onSelect(template.id)}
                    >
                      <FileText className="h-4 w-4 shrink-0" />
                      {!collapsed && (
                        <span className="min-w-0 flex-1 truncate">
                          {template.title}
                        </span>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className={cn(
                          "h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity",
                          selectedId === template.id &&
                            "text-primary-foreground hover:bg-primary-foreground/20",
                          collapsed && "opacity-100",
                        )}
                        onClick={(e) => handleDelete(template.id, e)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </ScrollArea>

      {/* 删除模板确认对话框 */}
      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => {
          setDeleteDialogOpen(false);
          setTemplateToDelete(null);
        }}
        onConfirm={confirmDelete}
        title="删除模板"
        description={`确定要删除模板 "${templateToDeleteName}" 吗？此操作无法撤销。`}
        confirmText="删除"
        cancelText="取消"
        variant="danger"
      />
    </div>
  );
}
