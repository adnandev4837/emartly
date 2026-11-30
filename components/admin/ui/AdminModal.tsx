'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { AdminPortal } from './AdminPortal';

export interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
}

export function AdminModal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
  className = '',
}: AdminModalProps) {
  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    '2xl': 'max-w-6xl',
  }[size];

  return (
    <AdminPortal>
      <div className="fixed inset-0 z-[100] overflow-y-auto">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-neutral-900/60 backdrop-blur-xs transition-opacity animate-in fade-in"
          onClick={onClose}
          aria-hidden="true"
        />

        {/* Modal Dialog */}
        <div className="flex min-h-full items-center justify-center p-4 text-center sm:p-6">
          <div
            className={`relative transform overflow-hidden rounded-2xl bg-white text-left shadow-2xl transition-all w-full ${sizeClasses} border border-neutral-200 animate-in zoom-in-95 duration-150 ${className}`}
            role="dialog"
            aria-modal="true"
          >
            {/* Header */}
            {(title || subtitle) && (
              <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  {typeof title === 'string' ? (
                    <h3 className="text-base font-semibold text-[#202223]">{title}</h3>
                  ) : (
                    title
                  )}
                  {subtitle && <p className="text-xs text-[#6d7175] mt-0.5">{subtitle}</p>}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="text-neutral-400 hover:text-neutral-700 p-1.5 rounded-lg hover:bg-neutral-100 transition-colors"
                  aria-label="Close modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Body */}
            <div className="px-6 py-5 max-h-[calc(100vh-200px)] overflow-y-auto text-xs sm:text-sm text-neutral-800">
              {children}
            </div>

            {/* Footer */}
            {footer && (
              <div className="px-6 py-3.5 bg-[#fbfbfb] border-t border-neutral-200 flex items-center justify-end gap-2.5">
                {footer}
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminPortal>
  );
}

export default AdminModal;
