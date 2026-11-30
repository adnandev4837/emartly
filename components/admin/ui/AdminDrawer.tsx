'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { AdminPortal } from './AdminPortal';

export interface AdminDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  position?: 'right' | 'left';
  width?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export function AdminDrawer({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  position = 'right',
  width = 'md',
  className = '',
}: AdminDrawerProps) {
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

  const widthClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-xl',
    xl: 'max-w-2xl',
  }[width];

  const positionClasses = {
    right: 'inset-y-0 right-0 animate-in slide-in-from-right duration-200',
    left: 'inset-y-0 left-0 animate-in slide-in-from-left duration-200',
  }[position];

  return (
    <AdminPortal>
      <div className="fixed inset-0 z-[100] overflow-hidden">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-neutral-900/50 backdrop-blur-xs transition-opacity animate-in fade-in"
          onClick={onClose}
          aria-hidden="true"
        />

        <div className={`fixed ${positionClasses} flex w-full ${widthClasses} z-10`}>
          <div
            className={`flex h-full w-full flex-col bg-white shadow-2xl border-l border-neutral-200 ${className}`}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-neutral-200 flex items-center justify-between gap-4 bg-[#fcfcfc]">
              <div className="min-w-0">
                {typeof title === 'string' ? (
                  <h3 className="text-sm font-bold text-[#202223] tracking-tight">{title}</h3>
                ) : (
                  title
                )}
                {subtitle && <p className="text-xs text-[#6d7175] mt-0.5">{subtitle}</p>}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="text-neutral-400 hover:text-neutral-700 p-1.5 rounded-lg hover:bg-neutral-200/60 transition-colors"
                aria-label="Close drawer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6 text-xs sm:text-sm text-neutral-800">
              {children}
            </div>

            {/* Footer */}
            {footer && (
              <div className="px-6 py-4 bg-[#fbfbfb] border-t border-neutral-200 flex items-center justify-end gap-2.5">
                {footer}
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminPortal>
  );
}

export default AdminDrawer;
