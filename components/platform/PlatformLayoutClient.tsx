'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Store,
  Layers,
  Wallet,
  Users,
  ShieldCheck,
  ScrollText,
  ArrowLeft,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { AdminToastProvider } from '@/components/admin/ui/AdminToast';

interface PlatformLayoutClientProps {
  adminName: string;
  adminEmail: string;
  hasOwnStore: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { label: 'Overview', href: '/platform', icon: LayoutDashboard, exact: true },
  { label: 'Stores', href: '/platform/stores', icon: Store, exact: false },
  { label: 'Plans', href: '/platform/plans', icon: Layers, exact: false },
  { label: 'Payments', href: '/platform/payments', icon: Wallet, exact: false },
  { label: 'Users & Owners', href: '/platform/users', icon: Users, exact: false },
  { label: 'Audit Logs', href: '/platform/audit-logs', icon: ScrollText, exact: false },
];

export default function PlatformLayoutClient({
  adminName,
  adminEmail,
  hasOwnStore,
  children,
}: PlatformLayoutClientProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/admin/logout', { method: 'POST' });
      router.push('/login?redirect=/platform');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const sidebar = (
    <div className="h-full w-[248px] flex flex-col bg-[#000000] text-[#cccccc] select-none">
      {/* Brand */}
      <div className="px-4 py-4 border-b border-[#1a1a1a] flex items-center justify-between gap-2">
        <Link href="/platform" className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-white tracking-tight truncate">
              Emartly Platform
            </div>
            <div className="text-[10px] text-emerald-400 font-medium uppercase tracking-wider">
              Super Admin
            </div>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 text-[#8A8A8A] hover:text-white rounded"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname?.startsWith(`${item.href}/`);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                isActive
                  ? 'bg-[#242424] text-white font-semibold'
                  : 'text-[#b5b5b5] hover:bg-[#141414] hover:text-white'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-emerald-400' : 'text-[#8A8A8A]'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-2.5 border-t border-[#1a1a1a] space-y-1.5">
        {hasOwnStore && (
          <Link
            href="/admin"
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#b5b5b5] hover:bg-[#141414] hover:text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#8A8A8A]" />
            <span>Merchant Store Admin</span>
          </Link>
        )}

        <div className="px-3 py-2 rounded-lg bg-[#111111] border border-[#1f1f1f]">
          <div className="text-xs font-semibold text-white truncate">{adminName}</div>
          <div className="text-[11px] text-[#8A8A8A] truncate">{adminEmail}</div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-50"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{loggingOut ? 'Signing out...' : 'Log out'}</span>
        </button>
      </div>
    </div>
  );

  return (
    <AdminToastProvider>
      <div className="min-h-screen bg-[#000000] text-zinc-900 flex lg:h-screen lg:overflow-hidden">
        <aside className="hidden lg:block shrink-0 h-screen z-30">{sidebar}</aside>

        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <div
              className="fixed inset-0 bg-black/70"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <div className="fixed inset-y-0 left-0 z-10 shadow-2xl">{sidebar}</div>
          </div>
        )}

        <div className="flex-1 flex flex-col min-w-0 bg-[#F1F1F1] lg:my-2 lg:mr-2 lg:rounded-2xl lg:overflow-hidden border border-black/10 shadow-2xl">
          <header className="h-14 bg-white border-b border-[#e1e3e5] px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-1.5 rounded-lg border border-[#e1e3e5] text-[#202223] hover:bg-neutral-50"
                aria-label="Open platform menu"
              >
                <Menu className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2 text-xs font-medium text-[#6d7175]">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span className="text-[#202223] font-semibold">Platform Control Center</span>
                <span className="hidden sm:inline text-neutral-300">/</span>
                <span className="hidden sm:inline truncate">Multi-Tenant SaaS Operations</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {hasOwnStore && (
                <Link
                  href="/admin"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#e1e3e5] text-xs font-medium text-[#202223] hover:bg-neutral-50 transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>My Store</span>
                </Link>
              )}
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                Super Admin
              </span>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto">
            <div className="max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
          </main>
        </div>
      </div>
    </AdminToastProvider>
  );
}
