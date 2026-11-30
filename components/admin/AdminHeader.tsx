'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronLeft,
  Home,
  ShoppingBag,
  Tag,
  Users,
  Percent,
  FileText,
  BarChart3,
  Palette,
  SlidersHorizontal,
  Menu as MenuIcon,
  ExternalLink,
  ArrowUpRight,
  Bell,
  HelpCircle,
  User,
  Settings,
  LogOut,
  AlertTriangle,
  ShoppingCart,
  CheckCircle2,
  CreditCard,
} from 'lucide-react';
import AdminSearchModal from './AdminSearchModal';
import { AdminDropdown } from './ui/AdminDropdown';
import { AdminModal } from './ui/AdminModal';
import { AdminButton } from './ui/AdminButton';

export interface AdminHeaderProps {
  onMobileMenuToggle?: () => void;
  onOpenSearch?: () => void;
  adminName?: string;
  adminEmail?: string;
  adminRole?: string;
  storeName?: string;
}

export default function AdminHeader({
  onMobileMenuToggle,
  onOpenSearch,
  adminName = 'Elena Rostova',
  adminEmail = 'admin@aura.local',
  adminRole = 'Owner',
  storeName,
}: AdminHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [internalSearchOpen, setInternalSearchOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [settingsTab, setSettingsTab] = useState<string>('general');

  useEffect(() => {
    const syncTabFromUrl = () => {
      if (typeof window === 'undefined') return;
      const tab = new URLSearchParams(window.location.search).get('tab') || 'general';
      setSettingsTab(tab);
    };
    syncTabFromUrl();

    const handleCustomTab = (e: Event) => {
      const custom = e as CustomEvent<string>;
      if (custom.detail) setSettingsTab(custom.detail);
    };

    window.addEventListener('admin-settings-tab-change', handleCustomTab);
    window.addEventListener('popstate', syncTabFromUrl);
    return () => {
      window.removeEventListener('admin-settings-tab-change', handleCustomTab);
      window.removeEventListener('popstate', syncTabFromUrl);
    };
  }, [pathname]);

  const navInfo = useMemo(() => {
    const p = pathname || '/admin';
    type Crumb = { label: string; href?: string };

    let icon: React.ElementType = Home;
    let crumbs: Crumb[] = [{ label: 'Home' }];

    if (p === '/admin') {
      icon = Home;
      crumbs = [{ label: 'Home' }];
    } else if (p.startsWith('/admin/orders')) {
      icon = ShoppingBag;
      crumbs =
        p === '/admin/orders'
          ? [{ label: 'Orders' }]
          : [{ label: 'Orders', href: '/admin/orders' }, { label: 'Order Details' }];
    } else if (p.startsWith('/admin/products')) {
      icon = Tag;
      if (p === '/admin/products') crumbs = [{ label: 'Products' }];
      else if (p === '/admin/products/new') crumbs = [{ label: 'Products', href: '/admin/products' }, { label: 'New' }];
      else if (p === '/admin/products/bulk') crumbs = [{ label: 'Products', href: '/admin/products' }, { label: 'Bulk Editor' }];
      else crumbs = [{ label: 'Products', href: '/admin/products' }, { label: 'Edit' }];
    } else if (p.startsWith('/admin/inventory')) {
      icon = Tag;
      crumbs = [{ label: 'Products', href: '/admin/products' }, { label: 'Inventory' }];
    } else if (p.startsWith('/admin/collections')) {
      icon = Tag;
      if (p === '/admin/collections') crumbs = [{ label: 'Products', href: '/admin/products' }, { label: 'Collections' }];
      else if (p === '/admin/collections/new') crumbs = [{ label: 'Collections', href: '/admin/collections' }, { label: 'New' }];
      else crumbs = [{ label: 'Collections', href: '/admin/collections' }, { label: 'Edit' }];
    } else if (p.startsWith('/admin/customers')) {
      icon = Users;
      if (p === '/admin/customers') crumbs = [{ label: 'Customers' }];
      else if (p === '/admin/customers/new') crumbs = [{ label: 'Customers', href: '/admin/customers' }, { label: 'New' }];
      else if (p === '/admin/customers/segments') crumbs = [{ label: 'Customers', href: '/admin/customers' }, { label: 'Segments' }];
      else crumbs = [{ label: 'Customers', href: '/admin/customers' }, { label: 'Profile' }];
    } else if (p.startsWith('/admin/discounts')) {
      icon = Percent;
      if (p === '/admin/discounts') crumbs = [{ label: 'Discounts' }];
      else if (p === '/admin/discounts/new') crumbs = [{ label: 'Discounts', href: '/admin/discounts' }, { label: 'New' }];
      else if (p.endsWith('/edit')) crumbs = [{ label: 'Discounts', href: '/admin/discounts' }, { label: 'Edit' }];
      else crumbs = [{ label: 'Discounts', href: '/admin/discounts' }, { label: 'Details' }];
    } else if (p.startsWith('/admin/content')) {
      icon = FileText;
      if (p === '/admin/content') crumbs = [{ label: 'Content' }];
      else if (p === '/admin/content/new') crumbs = [{ label: 'Content', href: '/admin/content' }, { label: 'New' }];
      else crumbs = [{ label: 'Content', href: '/admin/content' }, { label: 'Edit' }];
    } else if (p.startsWith('/admin/media')) {
      icon = FileText;
      crumbs = [{ label: 'Content', href: '/admin/content' }, { label: 'Media' }];
    } else if (p.startsWith('/admin/analytics')) {
      icon = BarChart3;
      crumbs = [{ label: 'Analytics' }];
    } else if (p.startsWith('/admin/online-store')) {
      icon = Palette;
      crumbs = [{ label: 'Online Store', href: '/admin/online-store/customize' }, { label: 'Customize' }];
    } else if (p.startsWith('/admin/menus')) {
      icon = MenuIcon;
      crumbs = [{ label: 'Menus' }];
    } else if (p.startsWith('/admin/filters')) {
      icon = SlidersHorizontal;
      crumbs = [{ label: 'Storefront Filters' }];
    } else if (p.startsWith('/admin/checkout-settings')) {
      icon = CreditCard;
      crumbs = [{ label: 'Checkout Settings' }];
    } else if (p.startsWith('/admin/settings')) {
      icon = Settings;
      const tabLabels: Record<string, string> = {
        general: 'General',
        staff: 'Staff & Roles',
        shipping: 'Shipping & Delivery',
        payments: 'Payments',
        checkout: 'Checkout',
      };
      crumbs = [
        { label: 'Settings', href: '/admin/settings?tab=general' },
        { label: tabLabels[settingsTab] || 'General' },
      ];
    } else if (p.startsWith('/admin/shipping')) {
      icon = Settings;
      crumbs = [{ label: 'Settings', href: '/admin/settings?tab=general' }, { label: 'Shipping & Delivery' }];
    } else if (p.startsWith('/admin/payments')) {
      icon = Settings;
      crumbs = [{ label: 'Settings', href: '/admin/settings?tab=general' }, { label: 'Payments' }];
    } else if (p.startsWith('/admin/users')) {
      icon = Settings;
      crumbs = [{ label: 'Settings', href: '/admin/settings?tab=general' }, { label: 'Staff & Roles' }];
    }

    const parentHref = crumbs.length > 1 ? crumbs[crumbs.length - 2].href : undefined;
    return { Icon: icon, crumbs, parentHref };
  }, [pathname, settingsTab]);

  const handleBack = () => {
    if (navInfo.parentHref) {
      router.push(navInfo.parentHref);
    } else if (pathname !== '/admin') {
      router.back();
    }
  };

  const handleConfirmLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/admin/logout', { method: 'POST' });
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      window.location.href = '/admin/login';
    }
  };

  return (
    <>
      <header className="h-14 bg-white border-b border-[#e1e3e5] px-4 sm:px-6 flex items-center justify-between gap-3 sticky top-0 z-20">
        {/* Left: Mobile hamburger menu & Top Breadcrumb Navigation */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {/* Mobile menu button */}
          <button
            type="button"
            onClick={onMobileMenuToggle}
            className="lg:hidden p-1.5 text-neutral-600 hover:text-neutral-900 rounded-lg hover:bg-neutral-100 transition-colors shrink-0"
            aria-label="Open sidebar menu"
          >
            <MenuIcon className="w-5 h-5" />
          </button>

          {/* Back Button + Breadcrumb Trail */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleBack}
              disabled={pathname === '/admin'}
              className="w-7 h-7 rounded-full border border-[#e1e3e5] bg-white hover:bg-[#f6f6f7] flex items-center justify-center text-[#4a4a4a] shadow-2xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default shrink-0"
              aria-label="Go back"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-2 min-w-0 text-[13px]">
              {navInfo.crumbs.map((crumb, idx) => {
                const isLast = idx === navInfo.crumbs.length - 1;
                return (
                  <React.Fragment key={`${crumb.label}-${idx}`}>
                    {idx > 0 && (
                      <span className="text-[#c9cccf] select-none font-normal">/</span>
                    )}
                    {isLast || !crumb.href ? (
                      <span className="font-semibold text-[#202223] truncate">
                        {crumb.label}
                      </span>
                    ) : (
                      <Link
                        href={crumb.href}
                        className="font-medium text-[#6d7175] hover:text-[#202223] transition-colors truncate"
                      >
                        {crumb.label}
                      </Link>
                    )}
                  </React.Fragment>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Right Actions: Profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Staff User Avatar & Menu */}
          <AdminDropdown
            trigger={
              <div className="flex items-center gap-2 pl-1 cursor-pointer">
                <div className="w-8 h-8 rounded-full bg-[#1a1a1a] text-white flex items-center justify-center text-xs font-bold ring-2 ring-neutral-200">
                  {adminName.slice(0, 2).toUpperCase()}
                </div>
              </div>
            }
            align="right"
            width="w-56"
          >
            <div className="px-3.5 py-2.5 border-b border-neutral-100">
              <p className="text-xs font-bold text-neutral-900 truncate">{adminName}</p>
              <p className="text-[11px] text-neutral-500 truncate">{adminEmail}</p>
              <span className="inline-block mt-1 text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                {adminRole}
              </span>
            </div>
            <div className="py-1">
              <Link
                href="/admin/settings"
                className="flex items-center gap-2 px-3.5 py-2 text-xs text-neutral-700 hover:bg-neutral-50 transition-colors"
              >
                <Settings className="w-3.5 h-3.5 text-neutral-400" />
                Store Settings
              </Link>
              <Link
                href="/admin/settings?tab=staff"
                className="flex items-center gap-2 px-3.5 py-2 text-xs text-neutral-700 hover:bg-neutral-50 transition-colors"
              >
                <User className="w-3.5 h-3.5 text-neutral-400" />
                Staff Accounts
              </Link>
            </div>
            <div className="border-t border-neutral-100 py-1">
              <button
                type="button"
                onClick={() => setLogoutConfirmOpen(true)}
                className="w-full text-left flex items-center gap-2 px-3.5 py-2 text-xs text-red-600 hover:bg-red-50 transition-colors font-medium cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log out</span>
              </button>
            </div>
          </AdminDropdown>
        </div>
      </header>

      {/* Logout Confirmation Modal */}
      <AdminModal
        isOpen={logoutConfirmOpen}
        onClose={() => {
          if (!loggingOut) setLogoutConfirmOpen(false);
        }}
        title="Confirm Log Out"
        size="sm"
        footer={
          <>
            <AdminButton
              variant="secondary"
              onClick={() => setLogoutConfirmOpen(false)}
              disabled={loggingOut}
            >
              Cancel
            </AdminButton>
            <AdminButton
              variant="destructive"
              onClick={handleConfirmLogout}
              loading={loggingOut}
            >
              Log out
            </AdminButton>
          </>
        }
      >
        <p className="text-xs sm:text-sm text-[#6d7175]">
          Are you sure you want to log out? Your current session will be cleared and you will need to sign in again.
        </p>
      </AdminModal>

      {/* Fallback Internal Search Dialog if not controlled by parent */}
      {!onOpenSearch && (
        <AdminSearchModal
          isOpen={internalSearchOpen}
          onClose={() => setInternalSearchOpen(false)}
        />
      )}
    </>
  );
}
