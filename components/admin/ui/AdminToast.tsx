'use client';

import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { Check, X, AlertTriangle, Info, Trash2, RotateCcw } from 'lucide-react';
import { AdminPortal } from './AdminPortal';

export type ToastTone = 'success' | 'error' | 'info' | 'warning' | 'delete' | 'discard';

export interface ToastMessage {
  id: string;
  message: string;
  tone?: ToastTone;
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone, action?: { label: string; onClick: () => void }) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
});

export function useAdminToast() {
  return useContext(ToastContext);
}

function ToastIcon({ tone }: { tone: ToastTone }) {
  switch (tone) {
    case 'error':
      return (
        <span className="w-4 h-4 rounded-full bg-[#ef4444] flex items-center justify-center shrink-0">
          <X className="w-2.5 h-2.5 text-white" strokeWidth={3} />
        </span>
      );
    case 'delete':
      return (
        <span className="w-4 h-4 rounded-full bg-[#ef4444] flex items-center justify-center shrink-0">
          <Trash2 className="w-2.5 h-2.5 text-white" strokeWidth={2.5} />
        </span>
      );
    case 'warning':
      return (
        <span className="w-4 h-4 rounded-full bg-[#f59e0b] flex items-center justify-center shrink-0">
          <AlertTriangle className="w-2.5 h-2.5 text-black" strokeWidth={2.5} />
        </span>
      );
    case 'info':
      return (
        <span className="w-4 h-4 rounded-full bg-[#38bdf8] flex items-center justify-center shrink-0">
          <Info className="w-2.5 h-2.5 text-black" strokeWidth={2.5} />
        </span>
      );
    case 'discard':
      return (
        <span className="w-4 h-4 rounded-full bg-[#52525b] flex items-center justify-center shrink-0">
          <RotateCcw className="w-2.5 h-2.5 text-white" strokeWidth={2.5} />
        </span>
      );
    case 'success':
    default:
      return (
        <span className="w-4 h-4 rounded-full bg-[#2fd33d] flex items-center justify-center shrink-0">
          <Check className="w-2.5 h-2.5 text-black" strokeWidth={3} />
        </span>
      );
  }
}

export function AdminToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (message: string, tone: ToastTone = 'success', action?: { label: string; onClick: () => void }) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      const id = Math.random().toString(36).substring(2, 9);
      setToast({ id, message, tone, action });

      timerRef.current = setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, tone === 'error' ? 4500 : 3000);
    },
    []
  );

  const removeToast = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    setToast(null);
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}

      {toast && (
        <AdminPortal>
          <div
            className="fixed top-0 lg:top-2 left-0 lg:left-[240px] right-0 lg:right-2 h-14 flex items-center justify-center z-[96] pointer-events-none px-4"
            role="status"
            aria-live="polite"
          >
            <div className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-[#000000] text-white pl-2.5 pr-3.5 py-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.28)] border border-white/10 animate-in fade-in slide-in-from-top-2 duration-150">
              <ToastIcon tone={toast.tone || 'success'} />
              <span className="text-xs font-medium text-white whitespace-nowrap select-none">
                {toast.message}
              </span>

              {toast.action && (
                <button
                  type="button"
                  onClick={() => {
                    toast.action?.onClick();
                    removeToast();
                  }}
                  className="text-[#2fd33d] hover:underline font-semibold text-xs ml-1 whitespace-nowrap cursor-pointer"
                >
                  {toast.action.label}
                </button>
              )}

              {toast.tone === 'error' && (
                <button
                  type="button"
                  onClick={removeToast}
                  className="text-neutral-400 hover:text-white p-0.5 ml-0.5 cursor-pointer"
                  aria-label="Close notification"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </AdminPortal>
      )}
    </ToastContext.Provider>
  );
}

export default AdminToastProvider;
