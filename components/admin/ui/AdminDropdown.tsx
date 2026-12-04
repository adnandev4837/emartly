'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useAdminHref } from '@/components/admin/AdminRouteContext';

export interface DropdownItem {
  label: React.ReactNode;
  icon?: React.ReactNode;
  onClick?: () => void;
  href?: string;
  destructive?: boolean;
  disabled?: boolean;
  divider?: boolean;
}

export interface AdminDropdownProps {
  trigger: React.ReactNode | ((isOpen: boolean) => React.ReactNode);
  items?: DropdownItem[];
  children?: React.ReactNode;
  align?: 'left' | 'right';
  className?: string;
  width?: string;
}

export function AdminDropdown({
  trigger,
  items,
  children,
  align = 'right',
  className = '',
  width = 'w-48',
}: AdminDropdownProps) {
  const buildAdminHref = useAdminHref();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const alignClasses = align === 'right' ? 'right-0' : 'left-0';

  return (
    <div className={`relative inline-block text-left ${className}`} ref={dropdownRef}>
      <div onClick={() => setIsOpen((prev) => !prev)} className="cursor-pointer">
        {typeof trigger === 'function' ? trigger(isOpen) : trigger}
      </div>

      {isOpen && (
        <div
          className={`absolute ${alignClasses} mt-1.5 ${width} rounded-xl bg-white shadow-xl border border-neutral-200 overflow-hidden z-40 focus:outline-none animate-in fade-in zoom-in-95 duration-100`}
        >
          {items ? (
            <div>
              {items.map((item, idx) => {
                if (item.divider) {
                  return <div key={idx} className="border-t border-neutral-100" />;
                }

                const itemContent = (
                  <div
                    className={`flex items-center gap-2.5 px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                      item.disabled
                        ? 'opacity-40 pointer-events-none'
                        : item.destructive
                        ? 'text-red-600 hover:bg-red-50 hover:text-red-700'
                        : 'text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900'
                    }`}
                    onClick={() => {
                      if (!item.disabled && item.onClick) {
                        item.onClick();
                        setIsOpen(false);
                      }
                    }}
                  >
                    {item.icon && <span className="shrink-0 text-neutral-400">{item.icon}</span>}
                    <span className="flex-1 truncate">{item.label}</span>
                  </div>
                );

                if (item.href) {
                  const resolvedHref = item.href.startsWith('/admin')
                    ? buildAdminHref(item.href)
                    : item.href;
                  return (
                    <a
                      key={idx}
                      href={resolvedHref}
                      onClick={() => setIsOpen(false)}
                      className="block"
                    >
                      {itemContent}
                    </a>
                  );
                }

                return <React.Fragment key={idx}>{itemContent}</React.Fragment>;
              })}
            </div>
          ) : (
            <div onClick={() => setIsOpen(false)}>{children}</div>
          )}
        </div>
      )}
    </div>
  );
}

export default AdminDropdown;
