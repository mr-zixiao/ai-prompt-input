'use client';

import React from 'react';
import { replaceVariables, separateVariables } from '@/lib/template-utils';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Variable } from 'lucide-react';

interface MarkdownPreviewProps {
  content: string;
  variables: Record<string, { value: string }>;
  localVariables?: Record<string, string>;
  onLocalVariableChange?: (key: string, value: string) => void;
}

/**
 * 局部变量输入面板
 */
function LocalVariablesPanel({
  content,
  globalVariables,
  localVariables,
  onLocalVariableChange
}: {
  content: string;
  globalVariables: Record<string, { value: string }>;
  localVariables: Record<string, string>;
  onLocalVariableChange: (key: string, value: string) => void;
}) {
  const { localKeys } = separateVariables(content, globalVariables);

  if (localKeys.length === 0) {
    return null;
  }

  return (
    <div className="border-t border-border p-4 bg-muted/30">
      <div className="flex items-center gap-2 mb-3">
        <Variable className="h-4 w-4 text-muted-foreground" />
        <h3 className="text-sm font-medium">局部变量</h3>
        <span className="text-xs text-muted-foreground">（仅此模板使用）</span>
      </div>
      <ScrollArea className="max-h-[200px]">
        <div className="space-y-3 pr-4">
          {localKeys.map((key) => (
            <div key={key} className="space-y-1">
              <Label htmlFor={`local-${key}`} className="text-xs text-muted-foreground">
                {key}
              </Label>
              <Input
                id={`local-${key}`}
                value={localVariables[key] || ''}
                onChange={(e) => onLocalVariableChange(key, e.target.value)}
                placeholder={`输入 ${key} 的值...`}
                className="h-8"
              />
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}

export function MarkdownPreview({
  content,
  variables,
  localVariables = {},
  onLocalVariableChange
}: MarkdownPreviewProps) {
  const { localKeys } = separateVariables(content, variables);
  const hasLocalVariables = localKeys.length > 0;

  // 先替换变量，再渲染 markdown
  const { result: processedContent } = replaceVariables(content, variables, localVariables);

  // 处理空内容
  if (!content || content.trim() === '') {
    return (
      <div className="flex flex-col h-full">
        <ScrollArea className="flex-1">
          <div className="p-6">
            <div className="text-muted-foreground italic">
              暂无内容
            </div>
          </div>
        </ScrollArea>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <ScrollArea className="flex-1 min-h-0">
        <div className="p-6">
          <div className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground font-sans">
            {processedContent || '暂无内容'}
          </div>
        </div>
      </ScrollArea>

      {/* 局部变量输入面板 */}
      {hasLocalVariables && onLocalVariableChange && (
        <LocalVariablesPanel
          content={content}
          globalVariables={variables}
          localVariables={localVariables}
          onLocalVariableChange={onLocalVariableChange}
        />
      )}
    </div>
  );
}
