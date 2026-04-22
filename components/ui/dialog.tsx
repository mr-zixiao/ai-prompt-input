'use client';

import {ReactNode} from 'react';
import {X} from 'lucide-react';
import {Button} from '@/components/ui/button';

interface DialogProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    description?: string;
    children?: ReactNode;
    footer?: ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function Dialog({isOpen, onClose, title, description, children, footer, size = 'md'}: DialogProps) {
    if (!isOpen) return null;

    const sizeClasses = {
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-2xl',
        xl: 'max-w-4xl',
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* 背景遮罩 */}
            <div
                className="absolute inset-0 bg-black/50"
                onClick={onClose}
            />

            {/* 对话框内容 */}
            <div className={`theme-background relative z-10 w-full ${sizeClasses[size]} rounded-lg shadow-lg border border-border`}>
                {/* 头部 */}
                <div className="flex items-center justify-between border-b border-border px-6 py-4">
                    <h2 className="text-lg font-semibold">{title}</h2>
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={onClose}
                        className="h-8 w-8"
                    >
                        <X className="h-4 w-4"/>
                    </Button>
                </div>

                {/* 内容 */}
                <div className="px-6 py-4">
                    {description && (
                        <p className="text-sm text-muted-foreground mb-4">{description}</p>
                    )}
                    {children}
                </div>

                {/* 底部 */}
                {footer && (
                    <div className="flex items-center justify-end gap-2 border-t border-border px-6 py-4">
                        {footer}
                    </div>
                )}
            </div>
        </div>
    );
}

interface ConfirmDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    description?: string;
    confirmText?: string;
    cancelText?: string;
    variant?: 'danger' | 'warning' | 'info';
}

export function ConfirmDialog({
                                  isOpen,
                                  onClose,
                                  onConfirm,
                                  title,
                                  description,
                                  confirmText = '确认',
                                  cancelText = '取消',
                                  variant = 'danger',
                              }: ConfirmDialogProps) {
    const handleConfirm = () => {
        onConfirm();
        onClose();
    };

    const variantStyles = {
        danger: 'bg-destructive text-destructive-foreground hover:bg-destructive/90',
        warning: 'bg-orange-500 text-white hover:bg-orange-600',
        info: 'bg-primary text-primary-foreground hover:bg-primary/90',
    };

    return (
        <Dialog
            isOpen={isOpen}
            onClose={onClose}
            title={title}
            description={description}
            footer={
                <>
                    <Button variant="outline" onClick={onClose}>
                        {cancelText}
                    </Button>
                    <Button className={variantStyles[variant]} onClick={handleConfirm}>
                        {confirmText}
                    </Button>
                </>
            }
        />
    );
}
