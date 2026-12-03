'use client';

import React, { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import AdminSidebar from './AdminSidebar';
import AdminHeader from './AdminHeader';
import AdminSearchModal from './AdminSearchModal';
import { AdminToastProvider } from './ui/AdminToast';

const AUTH_ROUTES = [
  '/admin/login',
  '/admin/signup',
  '/admin/forgot-password',
  '/admin/reset-password',
  '/admin/verify-email',
  '/admin/accept-invite',
];

interface AdminLayoutClientProps {
  adminName: string;
  adminEmail: string;
  adminRole: string;
  isSuperAdmin?: boolean;
  permissions?: string[];
  storeName?: string;
  logoUrl?: string;
  orderCount?: number;
  installedAppSlugs?: string[];
  children: React.ReactNode;
}

export function AdminLayoutClient({
  adminName,
  adminEmail,
  adminRole,
  isSuperAdmin = false,
  permissions = [],
  storeName,
  logoUrl,
  orderCount,
  installedAppSlugs = [],
  children,
}: AdminLayoutClientProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);

  const isAuthRoute = AUTH_ROUTES.some((route) => pathname?.startsWith(route));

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
      router.replace('/admin');
    }
  }, [isAuthRoute, router]);

  // Global keydown: ⌘K or Ctrl+K to open search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  if (isAuthRoute) {
    return null;
  }

  return (
    <AdminToastProvider>
      <div className="min-h-screen bg-[#000000] text-zinc-900 flex lg:h-screen lg:overflow-hidden">
        {/* Sidebar (Desktop Persistent & Mobile Drawer) */}
        <AdminSidebar
          adminName={adminName}
          adminEmail={adminEmail}
          adminRole={adminRole}
          isSuperAdmin={isSuperAdmin}
          permissions={permissions}
          isMobileOpen={mobileSidebarOpen}
          onMobileClose={() => setMobileSidebarOpen(false)}
          storeName={storeName}
          logoUrl={logoUrl}
          orderCount={orderCount}
          installedAppSlugs={installedAppSlugs}
          onOpenSearch={() => setSearchOpen(true)}
        />

        {/* Content Container with rounded curved edges matching Shopify screenshot & gclass-dev */}
        <div className="flex-1 flex flex-col min-w-0 bg-[#F1F1F1] lg:my-2 lg:mr-2 lg:rounded-2xl lg:overflow-hidden border border-black/10 dark:border-white/5 shadow-2xl relative">
          <AdminHeader
            adminName={adminName}
            adminEmail={adminEmail}
            adminRole={adminRole}
            storeName={storeName}
            installedAppSlugs={installedAppSlugs}
            onMobileMenuToggle={() => setMobileSidebarOpen((prev) => !prev)}
            onOpenSearch={() => setSearchOpen(true)}
          />
          <main className="flex-1 overflow-y-auto flex flex-col relative">
            <div className="max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex-1 flex flex-col">
              {isNavigating ? (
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
        <AdminSearchModal isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
      </div>
    </AdminToastProvider>
  );
}

export default AdminLayoutClient;
