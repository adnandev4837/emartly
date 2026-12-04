'use client';

import React, { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import AdminSidebar from './AdminSidebar';
import AdminHeader from './AdminHeader';
import AdminSearchModal from './AdminSearchModal';
import { AdminToastProvider } from './ui/AdminToast';
import { useAdminHref, useAdminStoreSlug } from './AdminRouteContext';
import { stripAdminStoreSlug } from '@/lib/stores/storePaths';
import StoreAccessBlockedView from '@/components/stores/StoreAccessBlockedView';
import type { StoreAccessResult } from '@/lib/stores/storeAccess';

const AUTH_ROUTES = [
  '/admin/login',
  '/admin/signup',
  '/admin/forgot-password',
  '/admin/reset-password',
  '/admin/verify-email',
  '/admin/accept-invite',
];

export interface RestrictedShellState {
  isRestricted: boolean;
  access: StoreAccessResult;
  storeName?: string | null;
  storeSlug?: string | null;
  planTier?: string | null;
  trialEndsAt?: Date | string | null;
  suspensionReason?: string | null;
}

interface AdminLayoutClientProps {
  adminName: string;
  adminEmail: string;
  adminRole: string;
  memberRole?: string | null;
  isSuperAdmin?: boolean;
  permissions?: string[];
  storeName?: string;
  logoUrl?: string;
  orderCount?: number;
  installedAppSlugs?: string[];
  restrictedState?: RestrictedShellState;
  children: React.ReactNode;
}

export function AdminLayoutClient({
  adminName,
  adminEmail,
  adminRole,
  memberRole = null,
  isSuperAdmin = false,
  permissions = [],
  storeName,
  logoUrl,
  orderCount,
  installedAppSlugs = [],
  restrictedState,
  children,
}: AdminLayoutClientProps) {
  const pathname = usePathname();
  const router = useRouter();
  const storeSlug = useAdminStoreSlug();
  const buildAdminHref = useAdminHref();
  const normalizedPathname = stripAdminStoreSlug(pathname, storeSlug);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [liveRestricted, setLiveRestricted] = useState<RestrictedShellState | undefined>(
    restrictedState
  );

  const isAuthRoute = AUTH_ROUTES.some((route) => normalizedPathname?.startsWith(route));
  const isRestrictedMode = Boolean(liveRestricted?.isRestricted);

  useEffect(() => {
    setLiveRestricted(restrictedState);
  }, [restrictedState]);

  // Verify access state on client-side navigations so soft Next.js routing cannot bypass restrictions
  useEffect(() => {
    if (isAuthRoute) return;
    let cancelled = false;
    fetch('/api/admin/access', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        if (!data.allowed && data.access) {
          setLiveRestricted({
            isRestricted: true,
            access: data.access,
            storeName: data.store?.name || storeName,
            storeSlug: data.store?.slug || storeSlug,
            planTier: data.store?.planTier,
            trialEndsAt: data.store?.trialEndsAt,
            suspensionReason: data.store?.suspensionReason,
          });
        } else if (data.allowed) {
          setLiveRestricted(undefined);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [pathname, isAuthRoute, storeName, storeSlug]);

  useEffect(() => {
    setIsNavigating(false);
  }, [pathname]);

  // Ensure Next.js floating dev indicator portal never overlaps the top-right UI
  useEffect(() => {
    const hidePortal = () => {
      document.querySelectorAll('nextjs-portal').forEach((el) => {
        const htmlEl = el as HTMLElement;
        htmlEl.style.setProperty('display', 'none', 'important');
        htmlEl.style.setProperty('visibility', 'hidden', 'important');
        htmlEl.style.setProperty('opacity', '0', 'important');
        htmlEl.style.setProperty('pointer-events', 'none', 'important');
        if (htmlEl.shadowRoot) {
          htmlEl.shadowRoot
            .querySelectorAll('[data-nextjs-toast], [data-next-badge-root], [data-nextjs-dev-overlay]')
            .forEach((child) => {
              (child as HTMLElement).style.setProperty('display', 'none', 'important');
            });
        }
      });
    };
    hidePortal();
    const observer = new MutationObserver(hidePortal);
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['style', 'class'],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleLinkClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      const anchor = (e.target as HTMLElement | null)?.closest('a');
      if (!anchor) return;
      if (anchor.target && anchor.target !== '_self') return;
      const href = anchor.getAttribute('href');
      if (!href || !href.startsWith('/admin')) return;
      const targetPath = href.split('?')[0];
      if (targetPath === pathname) return;
      setIsNavigating(true);
    };

    document.addEventListener('click', handleLinkClick);
    return () => document.removeEventListener('click', handleLinkClick);
  }, [pathname]);

  useEffect(() => {
    if (!isNavigating) return;
    const timer = setTimeout(() => setIsNavigating(false), 8000);
    return () => clearTimeout(timer);
  }, [isNavigating]);

  useEffect(() => {
    if (isAuthRoute) {
      router.replace(buildAdminHref('/admin'));
    }
  }, [isAuthRoute, router, buildAdminHref]);

  // Global keydown: ⌘K or Ctrl+K to open search (disabled when restricted)
  useEffect(() => {
    if (isRestrictedMode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isRestrictedMode]);

  if (isAuthRoute) {
    return null;
  }

  const isSettingsPath = normalizedPathname === '/admin/settings';
  const blockCurrentRoute = isRestrictedMode && !isSettingsPath;

  return (
    <AdminToastProvider>
      <div className="min-h-screen bg-[#000000] text-zinc-900 flex lg:h-screen lg:overflow-hidden">
        {/* Sidebar (Desktop Persistent & Mobile Drawer) */}
        <AdminSidebar
          adminName={adminName}
          adminEmail={adminEmail}
          adminRole={adminRole}
          memberRole={memberRole}
          isSuperAdmin={isSuperAdmin}
          permissions={permissions}
          isMobileOpen={mobileSidebarOpen}
          onMobileClose={() => setMobileSidebarOpen(false)}
          storeName={storeName}
          logoUrl={logoUrl}
          orderCount={orderCount}
          installedAppSlugs={installedAppSlugs}
          isRestrictedMode={isRestrictedMode}
          onOpenSearch={() => {
            if (!isRestrictedMode) setSearchOpen(true);
          }}
        />

        {/* Content Container with rounded curved edges matching Shopify screenshot & gclass-dev */}
        <div className="flex-1 flex flex-col min-w-0 bg-[#F1F1F1] lg:my-2 lg:mr-2 lg:rounded-2xl lg:overflow-hidden border border-black/10 dark:border-white/5 shadow-2xl relative">
          <AdminHeader
            adminName={adminName}
            adminEmail={adminEmail}
            adminRole={adminRole}
            storeName={storeName}
            installedAppSlugs={installedAppSlugs}
            isRestrictedMode={isRestrictedMode}
            onMobileMenuToggle={() => setMobileSidebarOpen((prev) => !prev)}
            onOpenSearch={() => {
              if (!isRestrictedMode) setSearchOpen(true);
            }}
          />
          <main className="flex-1 overflow-y-auto flex flex-col relative">
            <div className="max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex-1 flex flex-col">
              {blockCurrentRoute && liveRestricted ? (
                <StoreAccessBlockedView
                  mode="admin"
                  access={liveRestricted.access}
                  storeName={liveRestricted.storeName || storeName}
                  storeSlug={liveRestricted.storeSlug || storeSlug}
                  planTier={liveRestricted.planTier}
                  trialEndsAt={liveRestricted.trialEndsAt}
                  isSuperAdmin={isSuperAdmin}
                  suspensionReason={liveRestricted.suspensionReason}
                  embedded
                />
              ) : isNavigating ? (
                <div className="flex-1 w-full min-h-[calc(100vh-140px)] flex items-center justify-center">
                  <Loader2
                    className="w-8 h-8 animate-spin"
                    style={{ color: 'var(--brand-secondary, #0284c7)' }}
                  />
                </div>
              ) : (
                children
              )}
            </div>
          </main>
        </div>

        {/* Universal Global Database Search Modal */}
        {!isRestrictedMode && (
          <AdminSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
        )}
      </div>
    </AdminToastProvider>
  );
}

export default AdminLayoutClient;
