"use client";

import { useState, useRef, useEffect } from "react";
import { Download, Upload, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStorage } from "@/components/providers/storage-provider";

interface ImportExportDialogProps {
  onClose: () => void;
  onImportSuccess: () => void;
}

export function ImportExportDialog({
  onClose,
  onImportSuccess,
}: ImportExportDialogProps) {
  const { templates, globalVariables, exportData, importData } = useStorage();
  const [activeTab, setActiveTab] = useState<"export" | "import">("export");
  const [importMessage, setImportMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const jsonData = await exportData();
      const blob = new Blob([jsonData], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ai-prompt-input-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } finally {
      setIsExporting(false);
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportMessage(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      const result = await importData(content);

      if (result.success) {
        setImportMessage({ type: "success", text: result.message });
        onImportSuccess();
      } else {
        setImportMessage({ type: "error", text: result.message });
      }
      setIsImporting(false);
    };
    reader.readAsText(file);

    // 重置 input
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="theme-background text-card-foreground rounded-lg shadow-lg w-full max-w-md border border-border">
        {/* 头部 */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-lg font-semibold">数据管理</h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        {/* Tab 切换 */}
        <div className="flex border-b border-border">
          <button
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === "export"
                ? "text-foreground border-b-2 border-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
            onClick={() => {
              setActiveTab("export");
              setImportMessage(null);
            }}
          >
            导出数据
          </button>
          <button
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === "import"
                ? "text-foreground border-b-2 border-primary"
                : "text-muted-foreground hover:text-foreground"
            }`}
            onClick={() => {
              setActiveTab("import");
              setImportMessage(null);
            }}
          >
            导入数据
          </button>
        </div>

        {/* 内容区 */}
        <div className="p-6">
          {activeTab === "export" ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                导出所有模板和全局变量为 JSON 文件，可用于备份或迁移数据。
              </p>
              <div className="bg-muted rounded-lg p-4 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">模板数量</span>
                  <span className="font-medium">{templates.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">全局变量</span>
                  <span className="font-medium">
                    {Object.keys(globalVariables).length}
                  </span>
                </div>
              </div>
              <Button onClick={handleExport} className="w-full gap-2" disabled={isExporting}>
                {isExporting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                导出 JSON 文件
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                上传之前导出的 JSON 文件以恢复数据。注意：导入将覆盖现有数据。
              </p>

              {/* 导入消息 */}
              {importMessage && (
                <div
                  className={`p-3 rounded-lg text-sm ${
                    importMessage.type === "success"
                      ? "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300"
                      : "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300"
                  }`}
                >
                  {importMessage.text}
                </div>
              )}

              <div
                className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => !isImporting && fileInputRef.current?.click()}
              >
                {isImporting ? (
                  <Loader2 className="h-8 w-8 mx-auto mb-2 animate-spin text-muted-foreground" />
                ) : (
                  <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                )}
                <p className="text-sm font-medium mb-1">
                  {isImporting ? "导入中..." : "点击上传文件"}
                </p>
                <p className="text-xs text-muted-foreground">支持 .json 格式</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json"
                  onChange={handleImport}
                  className="hidden"
                  disabled={isImporting}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
