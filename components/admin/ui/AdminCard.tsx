'use client';

import React from 'react';

export interface AdminCardProps {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  className?: string;
  badge?: React.ReactNode;
  plainHeader?: boolean;
}

export function AdminCard({
  title,
  subtitle,
  actions,
  children,
  footer,
  padding = 'md',
  className = '',
  badge,
  plainHeader = false,
}: AdminCardProps) {
  const paddingClasses = {
    none: 'p-0',
    sm: 'p-3 sm:p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-8',
  }[padding];

  const hasHeader = Boolean(title || subtitle || actions);

  return (
    <div
      className={`bg-white rounded-xl border border-[#e1e3e5] shadow-xs overflow-hidden transition-shadow ${className}`}
    >
      {hasHeader && (
        <div
          className={
            plainHeader
              ? 'px-5 sm:px-6 pt-5 sm:pt-6 pb-0 flex flex-wrap items-center justify-between gap-3'
              : 'px-5 py-4 border-b border-[#e1e3e5] flex flex-wrap items-center justify-between gap-3'
          }
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {typeof title === 'string' ? (
                <h2 className="text-sm font-semibold text-[#202223] tracking-tight">{title}</h2>
              ) : (
                title
              )}
              {badge}
            </div>
            {subtitle && <p className="text-xs text-[#6d7175] mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
        </div>
      )}

      <div
        className={
          plainHeader && hasHeader && padding !== 'none'
            ? 'px-5 sm:px-6 pb-5 sm:pb-6 pt-3.5'
            : paddingClasses
        }
      >
        {children}
      </div>

      {footer && (
        <div className="px-5 py-3.5 bg-[#fbfbfb] border-t border-[#e1e3e5] flex items-center justify-between gap-3 text-xs">
          {footer}
        </div>
      )}
    </div>
  );
}

export function AdminCardSection({
  title,
  actions,
  children,
  className = '',
}: {
  title?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`border-t first:border-t-0 border-[#e1e3e5] pt-4 first:pt-0 mt-4 first:mt-0 ${className}`}>
      {(title || actions) && (
        <div className="flex items-center justify-between mb-3">
          {title && <h3 className="text-xs font-semibold text-[#202223]">{title}</h3>}
          {actions}
        </div>
      )}
      {children}
    </div>
  );
}

export default AdminCard;
