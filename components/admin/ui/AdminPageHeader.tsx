'use client';

import React from 'react';
import AdminBreadcrumbs, { BreadcrumbItem } from './AdminBreadcrumbs';

export interface AdminPageHeaderProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: React.ReactNode;
  breadcrumbs?: BreadcrumbItem[];
  backHref?: string;
  backLabel?: string;
  primaryAction?: React.ReactNode;
  secondaryActions?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}

export function AdminPageHeader({
  title,
  subtitle,
  badge,
  breadcrumbs,
  backHref,
  backLabel,
  primaryAction,
  secondaryActions,
  children,
  className = '',
}: AdminPageHeaderProps) {
  return (
    <div className={`space-y-2 mb-6 ${className}`}>
      {/* Breadcrumb / Back Link */}
      {(breadcrumbs || backHref) && (
        <AdminBreadcrumbs
          items={breadcrumbs || []}
          backHref={backHref}
          backLabel={backLabel}
        />
      )}

      {/* Main Header Row */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div className="min-w-0 flex-1">
          {typeof title === 'string' ? (
            <h1
              className={`font-bold text-[#202223] tracking-tight [overflow-wrap:anywhere] leading-snug ${
                title.length > 160
                  ? 'text-xs sm:text-sm'
                  : title.length > 100
                    ? 'text-sm sm:text-base'
                    : title.length > 50
                      ? 'text-base sm:text-lg'
                      : 'text-xl sm:text-2xl'
              }`}
            >
              <span>{title}</span>
              {badge && (
                <span className="inline-flex align-middle ml-2.5 -translate-y-px">
                  {badge}
                </span>
              )}
            </h1>
          ) : (
            <div className="flex items-center gap-2.5 flex-wrap">
              {title}
              {badge && <div className="shrink-0">{badge}</div>}
            </div>
          )}
          {subtitle && (
            <div className="text-xs sm:text-sm text-[#6d7175] mt-1 max-w-2xl">
              {subtitle}
            </div>
          )}
        </div>

        {/* Action Buttons */}
        {(primaryAction || secondaryActions) && (
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {secondaryActions}
            {primaryAction}
          </div>
        )}
      </div>

      {children && <div className="pt-2">{children}</div>}
    </div>
  );
}

export default AdminPageHeader;
