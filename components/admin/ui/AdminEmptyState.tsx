'use client';

import React from 'react';
import { PackageOpen } from 'lucide-react';

export interface AdminEmptyStateProps {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  primaryAction?: React.ReactNode;
  secondaryAction?: React.ReactNode;
  className?: string;
}

export function AdminEmptyState({
  title,
  description,
  icon,
  primaryAction,
  secondaryAction,
  className = '',
}: AdminEmptyStateProps) {
  return (
    <div
      className={`py-12 px-6 text-center flex flex-col items-center justify-center max-w-md mx-auto ${className}`}
    >
      <div className="w-14 h-14 rounded-2xl bg-[#f6f6f7] border border-[#e1e3e5] flex items-center justify-center text-[#6d7175] mb-4 shadow-2xs">
        {icon || <PackageOpen className="w-7 h-7 text-[#8c9196]" />}
      </div>

      <h3 className="text-base font-bold text-[#202223] tracking-tight mb-1">{title}</h3>

      {description && (
        <p className="text-xs text-[#6d7175] max-w-sm mb-5 leading-relaxed">{description}</p>
      )}

      {(primaryAction || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {primaryAction}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}

export default AdminEmptyState;
