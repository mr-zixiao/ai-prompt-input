'use client';

import { useRef, forwardRef, useImperativeHandle } from 'react';
import { useTheme } from 'next-themes';
import { cn } from '@/lib/utils';

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export interface CodeEditorRef {
  insertText: (text: string) => void;
  focus: () => void;
}

export const CodeEditor = forwardRef<CodeEditorRef, CodeEditorProps>(
  ({ value, onChange, placeholder, className }, ref) => {
    const { theme, systemTheme } = useTheme();
    const isDark = theme === 'dark' || (theme === 'system' && systemTheme === 'dark');
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    // 暴露方法给父组件
    useImperativeHandle(ref, () => ({
      insertText: (text: string) => {
        const textarea = textareaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const newValue = value.substring(0, start) + text + value.substring(end);

        onChange(newValue);

        // 恢复光标位置
        setTimeout(() => {
          textarea.focus();
          textarea.setSelectionRange(start + text.length, start + text.length);
        }, 0);
      },
      focus: () => {
        if (textareaRef.current) {
          textareaRef.current.focus();
        }
      },
    }));

    const handleTab = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        const textarea = textareaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const newValue = value.substring(0, start) + '  ' + value.substring(end);

        onChange(newValue);

        setTimeout(() => {
          textarea.focus();
          textarea.setSelectionRange(start + 2, start + 2);
        }, 0);
      }
    };

    return (
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={handleTab}
        placeholder={placeholder}
        className={cn(
          'w-full h-full p-4 resize-none focus:outline-none font-mono text-sm leading-relaxed',
          'bg-transparent',
          isDark ? 'text-gray-200' : 'text-gray-900',
          isDark ? 'placeholder:text-gray-600' : 'placeholder:text-gray-400',
          className
        )}
        style={{
          fontFamily: "'Fira Code', 'Consolas', 'Monaco', monospace",
          fontSize: 14,
          lineHeight: 1.6,
        }}
      />
    );
  }
);

CodeEditor.displayName = 'CodeEditor';
