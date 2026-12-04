'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Inbox,
  Tag,
  LayoutGrid,
  User,
  TrendingUp,
  Percent,
  FileText,
  Globe,
  Landmark,
  BarChart3,
  Store,
  Sparkles,
  ListFilter,
  MessageCircle,
  SlidersHorizontal,
  Menu as MenuIcon,
  ShieldCheck,
  ShoppingBag,
  Settings,
  CreditCard,
  Bell,
  ChevronRight,
  PanelLeft,
  ArrowUpRight,
  Eye,
  Edit2,
  LogOut,
  X,
  Search,
  Image as ImageIcon,
} from 'lucide-react';
import { checkUserHasPermission } from '@/lib/auth/permissions';
import { APP_CATALOG, AppIconName } from '@/apps/registry';
import { WhatsAppSvgIcon } from '@/components/storefront/WhatsAppFloatingButton';
import { useAdminHref, useAdminStoreSlug } from '@/components/admin/AdminRouteContext';
import { stripAdminStoreSlug } from '@/lib/stores/storePaths';

export interface AdminSidebarProps {
  adminName?: string;
  adminEmail?: string;
  adminRole?: string;
  memberRole?: string | null;
  isSuperAdmin?: boolean;
  permissions?: string[];
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
  storeName?: string;
  logoUrl?: string;
  orderCount?: number;
  installedAppSlugs?: string[];
  onOpenSearch?: () => void;
  isRestrictedMode?: boolean;
}

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  exact?: boolean;
  badge?: string | number;
  showDot?: boolean;
  permission?: string;
  showCustomizerActions?: boolean;
  subItems?: Array<{ name: string; href: string; exact?: boolean; permission?: string }>;
}

interface NavSection {
  title: string;
  collapsible?: boolean;
  items: NavItem[];
}

// Store Brand Logo
function EmartlyLogo({
  className = 'w-7 h-7',
  src = '/uploads/emartly-logo.png',
  alt = 'Store Logo',
}: {
  className?: string;
  src?: string;
  alt?: string;
}) {
  return (
    <img
      src={src}
      alt={alt}
      className={`${className} object-contain shrink-0 rounded-sm`}
    />
  );
}

export default function AdminSidebar({
  adminName = 'Store Owner',
  adminEmail,
  adminRole = 'Owner',
  memberRole = null,
  isSuperAdmin = false,
  permissions = [],
  isMobileOpen = false,
  onMobileClose,
  storeName,
  logoUrl,
  orderCount,
  installedAppSlugs = [],
  onOpenSearch,
  isRestrictedMode = false,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const storeSlug = useAdminStoreSlug();
  const buildAdminHref = useAdminHref();
  const normalizedPath = stripAdminStoreSlug(pathname, storeSlug);
  const [collapsed, setCollapsed] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Auto-hiding scrollbar behavior matching Shopify
  const handleNavScroll = (e: React.UIEvent<HTMLElement>) => {
    const el = e.currentTarget;
    el.classList.add('is-scrolling');
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    scrollTimeoutRef.current = setTimeout(() => {
      el.classList.remove('is-scrolling');
    }, 900);
  };

  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
    };
  }, []);

  // Restore collapsed preference
  useEffect(() => {
    try {
      const saved = localStorage.getItem('aura_admin_sidebar_collapsed');
      if (saved !== null) {
        setCollapsed(saved === 'true');
      }
    } catch {}
  }, []);

  const toggleCollapsed = () => {
    const next = !collapsed;
    setCollapsed(next);
    try {
      localStorage.setItem('aura_admin_sidebar_collapsed', String(next));
    } catch {}
  };

  // Close mobile drawer on route change
  useEffect(() => {
    if (onMobileClose) {
      onMobileClose();
    }
  }, [pathname]);

  const handleLogout = async (e: React.MouseEvent) => {
    e.preventDefault();
    setLoggingOut(true);
    try {
      await fetch('/api/auth/admin/logout', { method: 'POST' });
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      window.location.href = '/login';
    }
  };

  // Main navigation items strictly matching Shopify hierarchy
  const primaryItems: NavItem[] = [
    { name: 'Home', href: '/admin', icon: Home, exact: true, permission: 'dashboard:view' },
    {
      name: 'Orders',
      href: '/admin/orders',
      icon: Inbox,
      badge: orderCount !== undefined ? orderCount : 50,
      permission: 'orders:view',
    },
    { name: 'Products', href: '/admin/products', icon: Tag, permission: 'products:view' },
    { name: 'Collections', href: '/admin/collections', icon: LayoutGrid, permission: 'products:view' },
    { name: 'Customers', href: '/admin/customers', icon: User, permission: 'customers:view' },
    { name: 'Discounts', href: '/admin/discounts', icon: Percent, permission: 'discounts:view' },
    { name: 'Pages', href: '/admin/pages', icon: FileText, permission: 'pages:view' },
    { name: 'Media', href: '/admin/media', icon: ImageIcon, permission: 'products:view' },
    { name: 'Analytics', href: '/admin/analytics', icon: BarChart3, permission: 'analytics:view' },
  ];

  // Sales channels section
  const salesChannelItems: NavItem[] = [
    {
      name: 'Online Store',
      href: '/admin/online-store',
      icon: Store,
      showCustomizerActions: true,
      permission: 'customizer:view',
    },
    {
      name: 'Menus',
      href: '/admin/menus',
      icon: MenuIcon,
      permission: 'menus:view',
    },
  ];

  // Apps section (dynamically populated from installed apps)
  const StorefrontFiltersSidebarIcon = ({ className }: { className?: string }) => (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeOpacity="0.4"
      />
      <path
        d="M3.5 6.5h6.5M3.5 12h11.5M3.5 17.5h4.5"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="10" cy="6.5" r="2.2" fill="currentColor" />
      <circle cx="15" cy="12" r="2.2" fill="currentColor" />
      <circle cx="8" cy="17.5" r="2.2" fill="currentColor" />
    </svg>
  );

  const WhatsAppSidebarIcon = ({ className }: { className?: string }) => (
    <WhatsAppSvgIcon className={className} />
  );

  const appIconMap: Record<AppIconName, React.ElementType> = {
    ListFilter: StorefrontFiltersSidebarIcon,
    MessageCircle: WhatsAppSidebarIcon,
    SlidersHorizontal,
    Sparkles,
    Package: ShoppingBag,
    BarChart3,
    Globe,
  };

  const appItems: NavItem[] = APP_CATALOG.filter((app) =>
    installedAppSlugs.includes(app.slug)
  ).map((app) => ({
    name: app.name,
    href: app.href,
    icon: appIconMap[app.iconName] || SlidersHorizontal,
    permission: app.permission,
  }));

  // Filter items based on permissions
  const filterByPerm = (items: NavItem[]) =>
    items.filter((item) => {
      if (!item.permission) return true;
      return checkUserHasPermission(
        { role: adminRole, memberRole, permissions },
        item.permission
      );
    });

  const visiblePrimary = filterByPerm(primaryItems);
  const visibleSalesChannels = filterByPerm(salesChannelItems);
  const visibleApps = filterByPerm(appItems);

  // Store name & initials
  const displayName = (storeName || 'Emartly').slice(0, 30);
  const storeInitials = displayName
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'EM';

  const sidebarContent = (
    <div
      className={`h-full flex flex-col bg-[#000000] text-[#cccccc] border-r border-transparent transition-all duration-200 select-none ${
        collapsed ? 'w-[64px]' : 'w-[240px]'
      }`}
    >
      {/* 1. Header: Logo + Store Name + Visit website arrow + Collapse/Expand toggle */}
      <div className="min-h-12 py-2 px-3 flex items-center justify-between gap-2 shrink-0">
        <Link
          href={buildAdminHref('/admin')}
          className="flex items-center gap-2 min-w-0 flex-1 hover:opacity-90 transition-opacity"
          title={displayName}
        >
          <EmartlyLogo
            className="w-7 h-7"
            src={logoUrl || '/uploads/emartly-logo.png'}
            alt={displayName}
          />
          {!collapsed && (
            <span className="text-[12px] font-semibold text-white leading-tight line-clamp-2 break-words">
              {displayName}
            </span>
          )}
        </Link>

        {/* Header Right Actions */}
        <div className="flex items-center gap-0.5 shrink-0">
          {!isRestrictedMode && (
            <Link
              href={storeSlug ? `/${storeSlug}` : '/'}
              target="_blank"
              rel="noopener noreferrer"
              title="Visit live website"
              aria-label="Visit live website"
              className="p-1.5 text-[#8A8A8A] hover:text-white rounded hover:bg-[#1a1a1a] transition-colors"
            >
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          )}

          {onMobileClose ? (
            <button
              type="button"
              onClick={onMobileClose}
              className="lg:hidden p-1.5 text-[#8A8A8A] hover:text-white rounded hover:bg-[#1a1a1a] transition-colors"
              aria-label="Close menu"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={toggleCollapsed}
              className="hidden lg:flex p-1.5 text-[#8A8A8A] hover:text-white rounded hover:bg-[#1a1a1a] transition-colors"
              title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label="Toggle sidebar"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* 2. In-Sidebar Search Trigger */}
      {!isRestrictedMode && (
        <div className="px-2.5 pb-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className={`flex w-full items-center gap-2 rounded-lg bg-[#141414] hover:bg-[#1f1f1f] border border-white/5 px-2.5 py-1.5 text-xs text-[#8A8A8A] transition-colors cursor-pointer group ${
              collapsed ? 'justify-center px-0' : ''
            }`}
            title={collapsed ? 'Search (⌘K)' : undefined}
          >
            <Search className="w-3.5 h-3.5 text-[#8A8A8A] group-hover:text-white shrink-0" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left text-[#8A8A8A] group-hover:text-neutral-200">
                  Search
                </span>
                <kbd className="text-[10px] font-medium bg-[#242424] text-[#8A8A8A] px-1.5 py-0.5 rounded border border-white/5">
                  ⌘K
                </kbd>
              </>
            )}
          </button>
        </div>
      )}

      {/* 3. Navigation List */}
      <nav
        onScroll={handleNavScroll}
        className="admin-sidebar-nav flex-1 px-2 py-1 space-y-3.5 overflow-y-auto overflow-x-hidden"
      >
        {isRestrictedMode ? (
          <div className="space-y-2">
            {!collapsed && (
              <div className="mx-1 px-2.5 py-2 rounded-lg bg-rose-500/10 border border-rose-500/25 text-[11px] text-rose-200 leading-snug">
                <strong className="block text-rose-300">Store Restricted</strong>
                Only Plan &amp; Billing is accessible until resolved.
              </div>
            )}
            <Link
              href={buildAdminHref('/admin/settings?tab=billing')}
              title={collapsed ? 'Plan & Billing' : undefined}
              className={`group relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] font-semibold bg-[#242424] text-white transition-colors ${
                collapsed ? 'justify-center px-0' : ''
              }`}
            >
              <CreditCard className="w-4 h-4 shrink-0 text-emerald-400" />
              {!collapsed && <span className="flex-1 truncate">Plan &amp; Billing</span>}
            </Link>
          </div>
        ) : (
          <>
        {/* Primary Links */}
        <div className="space-y-0.5">
          {visiblePrimary.map((item) => {
            const isActive = item.exact
              ? normalizedPath === item.href
              : normalizedPath?.startsWith(item.href);

            return (
              <Link
                key={`${item.name}-${item.href}`}
                href={buildAdminHref(item.href)}
                title={collapsed ? item.name : undefined}
                className={`group relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[#242424] text-white font-semibold'
                    : 'text-[#b5b5b5] hover:bg-[#141414] hover:text-white'
                } ${collapsed ? 'justify-center px-0' : ''}`}
              >
                <item.icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    isActive ? 'text-white' : 'text-[#8A8A8A] group-hover:text-white'
                  }`}
                />

                {!collapsed && (
                  <span className="flex-1 truncate">{item.name}</span>
                )}

                {!collapsed && item.badge !== undefined && (
                  <span className="ml-auto px-2 py-0.5 rounded-full bg-[#202020] text-[11px] font-medium text-[#c0c0c0] shrink-0 border border-white/5">
                    {item.badge}
                  </span>
                )}

                {/* Collapsed Tooltip */}
                {collapsed && (
                  <div className="absolute left-full ml-2 px-2.5 py-1 bg-[#1a1a1a] text-white text-[11px] font-semibold rounded-md shadow-lg pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap border border-white/10">
                    {item.name}
                  </div>
                )}
              </Link>
            );
          })}
        </div>

        {/* Section: Sales channels > */}
        <div className="space-y-0.5 pt-1">
          {!collapsed ? (
            <div className="flex items-center gap-1 px-2.5 py-1 text-[12px] font-medium text-[#7d7d7d]">
              <span>Sales channels</span>
              <ChevronRight className="w-3.5 h-3.5 text-[#6e6e6e]" />
            </div>
          ) : (
            <div className="my-1.5 border-t border-[#1a1a1a]" />
          )}

          {visibleSalesChannels.map((item) => {
            const isActive = item.exact
              ? normalizedPath === item.href
              : normalizedPath?.startsWith(item.href);

            if (item.showCustomizerActions && !collapsed) {
              return (
                <div
                  key={`${item.name}-${item.href}`}
                  className={`group relative flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
                    isActive
                      ? 'bg-[#242424] text-white font-semibold'
                      : 'text-[#b5b5b5] hover:bg-[#141414] hover:text-white'
                  }`}
                >
                  <Link
                    href={buildAdminHref(item.href)}
                    className="flex items-center gap-2.5 flex-1 min-w-0"
                  >
                    <item.icon
                      className={`w-4 h-4 shrink-0 transition-colors ${
                        isActive ? 'text-white' : 'text-[#8A8A8A] group-hover:text-white'
                      }`}
                    />
                    <span className="truncate">{item.name}</span>
                  </Link>

                  <div className="flex items-center gap-1 shrink-0 ml-1.5">
                    <a
                      href={storeSlug ? `/${storeSlug}` : '/'}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Visit storefront (new tab)"
                      className="p-1 rounded text-[#8A8A8A] hover:text-white hover:bg-[#2e2e2e] transition-colors"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                    <Link
                      href={buildAdminHref('/admin/online-store/customize')}
                      title="Customize store"
                      className="p-1 rounded text-[#8A8A8A] hover:text-white hover:bg-[#2e2e2e] transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              );
            }

            return (
              <Link
                key={`${item.name}-${item.href}`}
                href={buildAdminHref(item.href)}
                title={collapsed ? item.name : undefined}
                className={`group relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[#242424] text-white font-semibold'
                    : 'text-[#b5b5b5] hover:bg-[#141414] hover:text-white'
                } ${collapsed ? 'justify-center px-0' : ''}`}
              >
                <item.icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    isActive ? 'text-white' : 'text-[#8A8A8A] group-hover:text-white'
                  }`}
                />

                {!collapsed && (
                  <span className="flex-1 truncate">{item.name}</span>
                )}

                {!collapsed && item.showDot && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#666666] shrink-0" />
                )}

                {collapsed && (
                  <div className="absolute left-full ml-2 px-2.5 py-1 bg-[#1a1a1a] text-white text-[11px] font-semibold rounded-md shadow-lg pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap border border-white/10">
                    {item.name}
                  </div>
                )}
              </Link>
            );
          })}
        </div>

        {/* Section: Apps > */}
        <div className="space-y-0.5 pt-1">
          {!collapsed ? (
            <Link
              href={buildAdminHref('/admin/apps')}
              className={`flex items-center justify-between px-2.5 py-1 rounded-lg text-[12px] font-medium transition-colors ${
                normalizedPath === '/admin/apps'
                  ? 'text-white bg-[#1a1a1a]'
                  : 'text-[#7d7d7d] hover:text-white'
              }`}
            >
              <span>Apps</span>
              <ChevronRight className="w-3.5 h-3.5 text-[#6e6e6e]" />
            </Link>
          ) : (
            <div className="my-1.5 border-t border-[#1a1a1a]" />
          )}

          {visibleApps.map((item) => {
            const isActive = item.exact
              ? normalizedPath === item.href
              : normalizedPath?.startsWith(item.href);

            return (
              <Link
                key={`${item.name}-${item.href}`}
                href={buildAdminHref(item.href)}
                title={collapsed ? item.name : undefined}
                className={`group relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[#242424] text-white font-semibold'
                    : 'text-[#b5b5b5] hover:bg-[#141414] hover:text-white'
                } ${collapsed ? 'justify-center px-0' : ''}`}
              >
                <item.icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    isActive ? 'text-white' : 'text-[#8A8A8A] group-hover:text-white'
                  }`}
                />

                {!collapsed && (
                  <span className="flex-1 truncate">{item.name}</span>
                )}

                {collapsed && (
                  <div className="absolute left-full ml-2 px-2.5 py-1 bg-[#1a1a1a] text-white text-[11px] font-semibold rounded-md shadow-lg pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap border border-white/10">
                    {item.name}
                  </div>
                )}
              </Link>
            );
          })}
        </div>
          </>
        )}
      </nav>

      {/* 4. Pinned Footer: Platform Admin (for superAdmin) & Settings */}
      <div className="border-t border-[#1a1a1a] bg-[#000000] p-2 shrink-0 space-y-1">
        {isSuperAdmin && (
          <Link
            href="/platform"
            title={collapsed ? 'Platform Admin' : undefined}
            className={`group relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
              pathname?.startsWith('/platform')
                ? 'bg-[#242424] text-white font-semibold'
                : 'text-emerald-400/90 hover:bg-[#141414] hover:text-emerald-300'
            } ${collapsed ? 'justify-center px-0' : ''}`}
          >
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            {!collapsed && <span className="flex-1 truncate">Platform Admin</span>}

            {collapsed && (
              <div className="absolute left-full ml-2 px-2.5 py-1 bg-[#1a1a1a] text-white text-[11px] font-semibold rounded-md shadow-lg pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap border border-white/10">
                Platform Admin
              </div>
            )}
          </Link>
        )}

        {/* Settings Item (hidden in restricted mode since Plan & Billing is the sole nav item) */}
        {!isRestrictedMode && (
          <Link
            href={buildAdminHref('/admin/settings')}
            title={collapsed ? 'Settings' : undefined}
            className={`group relative flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
              normalizedPath === '/admin/settings'
                ? 'bg-[#242424] text-white font-semibold'
                : 'text-[#b5b5b5] hover:bg-[#141414] hover:text-white'
            } ${collapsed ? 'justify-center px-0' : ''}`}
          >
            <Settings className="w-4 h-4 text-[#8A8A8A] group-hover:text-white shrink-0" />
            {!collapsed && <span className="flex-1 truncate">Settings</span>}

            {collapsed && (
              <div className="absolute left-full ml-2 px-2.5 py-1 bg-[#1a1a1a] text-white text-[11px] font-semibold rounded-md shadow-lg pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity z-50 whitespace-nowrap border border-white/10">
                Settings
              </div>
            )}
          </Link>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity animate-in fade-in"
            onClick={onMobileClose}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 left-0 w-[240px] shadow-2xl animate-in slide-in-from-left duration-200 z-10">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
