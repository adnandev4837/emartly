'use client';

import React from 'react';
import Link from 'next/link';
import { useAdminHref } from '@/components/admin/AdminRouteContext';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export interface AdminBreadcrumbsProps {
  items: BreadcrumbItem[];
  backHref?: string;
  backLabel?: string;
}

export function AdminBreadcrumbs({ items, backHref, backLabel }: AdminBreadcrumbsProps) {
  const buildAdminHref = useAdminHref();
  // If a simple back navigation is specified (Shopify style: "← Products")
  if (backHref) {
    const resolvedBackHref = backHref.startsWith('/admin') ? buildAdminHref(backHref) : backHref;
    return (
      <Link
        href={resolvedBackHref}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6d7175] hover:text-[#202223] transition-colors group mb-2"
      >
        <ChevronLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
        <span>{backLabel || 'Back'}</span>
      </Link>
    );
  }

  if (!items || items.length === 0) return null;

  return (
    <nav className="flex items-center gap-1.5 text-xs text-[#6d7175] mb-2" aria-label="Breadcrumb">
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <React.Fragment key={idx}>
            {idx > 0 && <ChevronRight className="w-3 h-3 text-[#b0b4b8] shrink-0" />}
            {item.href && !isLast ? (
              <Link
                href={item.href.startsWith('/admin') ? buildAdminHref(item.href) : item.href}
                className="hover:text-[#202223] hover:underline transition-colors font-medium truncate max-w-[200px]"
              >
                {item.label}
              </Link>
            ) : (
              <span className={`truncate max-w-[250px] ${isLast ? 'text-[#202223] font-semibold' : ''}`}>
                {item.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}

export default AdminBreadcrumbs;
