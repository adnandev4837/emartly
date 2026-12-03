'use client';

import React, { useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import { AdminPortal } from './AdminPortal';

export interface AdminConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  loadingText?: string;
  tone?: 'destructive' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function AdminConfirmDialog({
  isOpen,
  title,
  message,
  confirmText = 'Delete',
  cancelText = 'Cancel',
  loadingText,
  tone = 'destructive',
  loading = false,
  onConfirm,
  onClose,
}: AdminConfirmDialogProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !loading) {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const isPrimary = tone === 'primary';

  return (
    <AdminPortal>
      <div
        className="fixed inset-0 z-[120] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        onClick={() => !loading && onClose()}
      >
        <div
          role="dialog"
          aria-modal="true"
          className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-[#e1e3e5] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-5 py-3 border-b border-[#f1f2f4] flex items-center justify-between gap-4">
            <h3 className="text-sm font-semibold text-[#202223]">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="p-1 text-[#8c9196] hover:text-[#202223] rounded-lg hover:bg-[#f1f2f4] transition-colors cursor-pointer disabled:opacity-40"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Body */}
          <div className="px-5 py-3.5">
            <p className="text-xs text-[#6d7175] leading-relaxed">{message}</p>
          </div>

          {/* Footer */}
          <div className="px-5 py-2.5 border-t border-[#f1f2f4] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-3.5 py-1.5 bg-white border border-[#c9cccf] hover:bg-[#f6f6f7] rounded-xl text-xs font-semibold text-[#202223] transition-colors cursor-pointer disabled:opacity-50"
            >
              {cancelText}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={loading}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-60 transition-all ${
                isPrimary
                  ? 'bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90'
                  : 'bg-[#d82c0d] hover:bg-[#bc2200]'
              }`}
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>
                {loading
                  ? loadingText || (isPrimary ? 'Processing...' : 'Deleting...')
                  : confirmText}
              </span>
            </button>
          </div>
        </div>
      </div>
    </AdminPortal>
  );
}
