'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';
import { AdminPortal } from './AdminPortal';

export interface AdminSaveBarProps {
  isDirty: boolean;
  saving?: boolean;
  onSave: () => void;
  onDiscard: () => void;
  message?: string;
}

export function AdminSaveBar({
  isDirty,
  saving = false,
  onSave,
  onDiscard,
  message = 'Unsaved changes',
}: AdminSaveBarProps) {
  if (!isDirty) return null;

  return (
    <AdminPortal>
      <div
        className="fixed top-0 lg:top-2 left-0 lg:left-[240px] right-0 lg:right-2 h-14 flex items-center justify-center z-[95] pointer-events-none px-4"
        role="region"
        aria-label="Unsaved changes bar"
      >
        <div className="pointer-events-auto inline-flex items-center gap-3 rounded-full bg-[#000000] text-white pl-4 pr-1.5 py-1.5 shadow-[0_8px_30px_rgba(0,0,0,0.28)] border border-white/10 animate-in fade-in slide-in-from-top-2 duration-150">
          <span className="text-xs font-medium text-white whitespace-nowrap select-none">
            {message}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onDiscard}
              disabled={saving}
              className="px-3.5 py-1.5 rounded-full bg-[#303030] hover:bg-[#3f3f3f] text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-neutral-100 text-[#1a1a1a] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-70 whitespace-nowrap"
            >
              {saving && <Loader2 className="w-3 h-3 animate-spin" />}
              <span>Save</span>
            </button>
          </div>
        </div>
      </div>
    </AdminPortal>
  );
}

export default AdminSaveBar;
