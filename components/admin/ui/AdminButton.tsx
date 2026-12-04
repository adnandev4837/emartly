'use client';

import React from 'react';
import Link from 'next/link';
import { useAdminHref } from '@/components/admin/AdminRouteContext';
import { Loader2 } from 'lucide-react';

export interface AdminButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'tertiary' | 'destructive' | 'outline' | 'plain';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  href?: string;
  target?: string;
}

export const AdminButton = React.forwardRef<HTMLButtonElement, AdminButtonProps>(
  (
    {
      children,
      variant = 'secondary',
      size = 'md',
      loading = false,
      disabled = false,
      icon,
      iconRight,
      href,
      target,
      className = '',
      type = 'button',
      ...props
    },
    ref
  ) => {
    const buildAdminHref = useAdminHref();
    // Shopify Polaris button styling with dynamic Store Theme Colors
    const baseClasses =
      'inline-flex items-center justify-center font-medium transition-all select-none focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-[var(--brand-primary,#1a1a1a)] disabled:opacity-50 disabled:pointer-events-none rounded-lg';

    const sizeClasses = {
      sm: 'text-xs px-4 py-2 gap-1.5 min-h-[34px]',
      md: 'text-xs px-4 py-2 gap-2 min-h-[36px]',
      lg: 'text-sm px-4 py-2.5 gap-2.5 min-h-[40px]',
    }[size];

    const variantClasses = {
      primary:
        'bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 active:opacity-95 text-white shadow-xs border border-transparent font-semibold',
      secondary:
        'bg-white hover:bg-[#f6f6f7] active:bg-[#edeef0] text-[#202223] border border-[#c9cccf] shadow-2xs hover:border-[#b0b4b8]',
      tertiary:
        'bg-transparent hover:bg-neutral-100/80 active:bg-neutral-200 text-[#202223] border border-transparent',
      destructive:
        'bg-[#d82c0d] hover:bg-[#bc2200] active:bg-[#9c1c00] text-white shadow-xs border border-transparent font-semibold',
      outline:
        'bg-transparent border border-neutral-300 text-neutral-700 hover:bg-neutral-50 active:bg-neutral-100',
      plain:
        'bg-transparent text-[var(--brand-secondary,#008060)] hover:opacity-80 hover:underline p-0 h-auto min-h-0 shadow-none font-semibold',
    }[variant];

    const content = (
      <>
        {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        {!loading && !children && icon && (
          <span className="inline-flex shrink-0">{icon}</span>
        )}
        {children && <span>{children}</span>}
      </>
    );

    if (href) {
      const resolvedHref = href.startsWith('/admin') ? buildAdminHref(href) : href;
      return (
        <Link
          href={resolvedHref}
          target={target}
          className={`${baseClasses} ${sizeClasses} ${variantClasses} ${className}`}
        >
          {content}
        </Link>
      );
    }

    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={`${baseClasses} ${sizeClasses} ${variantClasses} ${className}`}
        {...props}
      >
        {content}
      </button>
    );
  }
);

AdminButton.displayName = 'AdminButton';

export default AdminButton;
