'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  ListFilter,
  MessageCircle,
  SlidersHorizontal,
  Sparkles,
  Package,
  BarChart3,
  Globe,
  Search,
  CheckCircle2,
  ArrowRight,
  BadgeCheck,
} from 'lucide-react';
import { AdminEmptyState } from '@/components/admin/ui';
import { useAdminHref } from '@/components/admin/AdminRouteContext';
import { APP_CATALOG, AppDefinition, AppIconName } from '@/apps/registry';
import { WhatsAppSvgIcon } from '@/components/storefront/WhatsAppFloatingButton';

interface AppsLibraryClientProps {
  installedSlugs: string[];
}

const ICON_MAP: Record<AppIconName, React.ComponentType<{ className?: string }>> = {
  ListFilter,
  MessageCircle,
  SlidersHorizontal,
  Sparkles,
  Package,
  BarChart3,
  Globe,
};

const ICON_GRADIENTS: Record<string, string> = {
  'storefront-filters':
    'from-[#f9fafb] via-[#f3f4f6] to-[#e5e7eb] text-[#18181b] border-[#d1d5db]',
};

function AppIcon({
  app,
  sizeClass = 'w-7 h-7',
}: {
  app: AppDefinition;
  sizeClass?: string;
}) {
  if (app.slug === 'storefront-filters') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={sizeClass}
        aria-hidden="true"
      >
        <path
          d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeOpacity="0.35"
        />
        <path
          d="M3.5 6.5h6.5M3.5 12h11.5M3.5 17.5h4.5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="10" cy="6.5" r="2.4" fill="#18181b" />
        <circle cx="15" cy="12" r="2.4" fill="#6b7280" />
        <circle cx="8" cy="17.5" r="2.4" fill="#18181b" />
      </svg>
    );
  }
  if (app.slug === 'whatsapp-chat') {
    return <WhatsAppSvgIcon className={sizeClass} />;
  }
  const Icon = ICON_MAP[app.iconName] || Package;
  return <Icon className={sizeClass} />;
}

export default function AppsLibraryClient({
  installedSlugs,
}: AppsLibraryClientProps) {
  const buildAdminHref = useAdminHref();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [search, setSearch] = useState('');

  const installedSet = useMemo(() => new Set(installedSlugs), [installedSlugs]);

  const categories = ['All', 'Installed', 'Explore'];

  const handleSelectCategory = (cat: string) => {
    setSelectedCategory(cat);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('admin-apps-tab-change', { detail: cat }));
    }
  };

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return APP_CATALOG.filter((app) => {
      if (selectedCategory === 'Installed' && !installedSet.has(app.slug)) return false;
      if (selectedCategory === 'Explore' && installedSet.has(app.slug)) return false;

      if (!q) return true;
      return (
        app.name.toLowerCase().includes(q) ||
        app.tagline.toLowerCase().includes(q) ||
        app.category.toLowerCase().includes(q) ||
        app.description.toLowerCase().includes(q)
      );
    });
  }, [selectedCategory, installedSet, search]);

  const sectionTitle =
    selectedCategory === 'All'
      ? 'All apps'
      : selectedCategory === 'Installed'
        ? 'Installed apps'
        : 'Explore apps';

  const renderAppCard = (app: AppDefinition) => {
    const isInstalled = installedSet.has(app.slug);
    const gradientClass =
      ICON_GRADIENTS[app.slug] || 'from-[#f3f4f6] to-[#e5e7eb] text-[#1a1a1a]';

    return (
      <Link
        key={app.slug}
        href={buildAdminHref(`/admin/apps/store/${app.slug}`)}
        className="group rounded-2xl border border-[#e5e7eb] bg-white hover:border-[#d1d5db] hover:shadow-[0_6px_20px_rgba(0,0,0,0.05)] hover:-translate-y-0.5 p-5 flex flex-col justify-between gap-4 transition-all duration-150"
      >
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs ${
                  app.slug === 'whatsapp-chat'
                    ? 'bg-[#25D366] border-[#1fb857] text-white'
                    : 'border-transparent text-[#18181b]'
                }`}
                style={
                  app.slug === 'whatsapp-chat'
                    ? undefined
                    : {
                        background:
                          'linear-gradient(135deg, #ffffff 0%, color-mix(in srgb, var(--brand-secondary, #0284c7) 14%, white) 100%) padding-box, linear-gradient(135deg, #e5e7eb 0%, color-mix(in srgb, var(--brand-secondary, #0284c7) 40%, white) 100%) border-box',
                      }
                }
              >
                <AppIcon app={app} sizeClass="w-7 h-7" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[14px] font-semibold text-[#111827] group-hover:text-[var(--brand-secondary,#0284c7)] transition-colors">
                  {app.name}
                </h3>
                <div className="flex items-center gap-1.5 text-[11.5px] text-[#6b7280] mt-0.5">
                  <span>{app.pricing || 'Free'}</span>
                  <div className="relative group/badge inline-flex items-center">
                    <BadgeCheck className="w-3.5 h-3.5 text-[var(--brand-secondary,#0284c7)] shrink-0 cursor-help" />
                    <div className="pointer-events-none opacity-0 group-hover/badge:opacity-100 transition-opacity absolute left-0 bottom-full mb-1.5 w-60 px-3 py-2 bg-[#1a1a1a] text-white text-[11px] leading-relaxed font-medium rounded-lg shadow-lg z-30 border border-white/10">
                      Verified Emartify app. Officially built, security checked, and tested for seamless store performance.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {isInstalled && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#eff6ff] border border-[#bfdbfe]/60 text-[var(--brand-secondary,#0284c7)] shrink-0">
                <CheckCircle2 className="w-3 h-3" />
                Installed
              </span>
            )}
          </div>

          <p className="text-[12.5px] text-[#4b5563] leading-relaxed line-clamp-2">
            {app.description}
          </p>
        </div>

        <div className="pt-3 border-t border-[#f3f4f6] flex items-center justify-between text-xs">
          <span className="text-[11.5px] text-[#6b7280]">
            Developed by <span className="font-semibold text-[#111827]">Emartify</span>
          </span>
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#f4f5f7] text-[#111827] group-hover:bg-[#1a1a1a] group-hover:text-white text-[11.5px] font-medium transition-colors">
            <span>View details</span>
            <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
          </span>
        </div>
      </Link>
    );
  };

  return (
    <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs overflow-hidden">
      {/* Minimal Light Header */}
      <div className="px-6 py-3.5 bg-white border-b border-[#eceef0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2.5 self-start sm:self-center">
          <img
            src="/uploads/emartly-logo.png"
            alt="Emartify"
            className="w-8 h-8 object-contain shrink-0"
          />
          <div className="flex flex-col">
            <span className="text-[14px] font-bold tracking-tight text-[#111827] leading-tight">
              Emartify
            </span>
            <span className="text-[10.5px] font-medium text-[#6b7280] leading-tight">
              App Store
            </span>
          </div>
        </div>

        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#8c9196] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search apps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#f4f5f7] border border-transparent hover:bg-[#eef0f3] focus:border-[#c9cccf] focus:bg-white rounded-full pl-10 pr-4 py-2 text-xs text-[#1a1a1a] placeholder:text-[#6d7175] focus:outline-none transition-all"
          />
        </div>

        <div className="hidden sm:flex items-center gap-1">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleSelectCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${active
                  ? 'bg-[#1a1a1a] text-white shadow-2xs'
                  : 'text-[#4a4d50] hover:bg-[#f4f5f7] hover:text-[#1a1a1a]'
                  }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <div className="px-6 py-4">
        {/* Mobile category pills */}
        <div className="flex sm:hidden flex-wrap items-center gap-1.5 mb-4">
          {categories.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleSelectCategory(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer ${active ? 'bg-[#1a1a1a] text-white' : 'bg-[#f4f5f7] text-[#4a4d50]'
                  }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Clean Section Title Row */}
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[#1a1a1a]">{sectionTitle}</h2>
            <span className="px-2 py-0.5 rounded-full bg-[#f4f5f7] text-[#6d7175] text-[11px] font-medium">
              {filteredApps.length}
            </span>
          </div>
        </div>

        {filteredApps.length === 0 ? (
          <AdminEmptyState
            icon={<Package className="w-6 h-6" />}
            title="No apps found"
            description="Try clearing your search or switching category."
            primaryAction={
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSelectedCategory('All');
                }}
                className="px-4 py-2 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-xl hover:bg-[#f6f6f7] transition-colors shadow-2xs cursor-pointer"
              >
                Show all apps
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredApps.map(renderAppCard)}
          </div>
        )}
      </div>
    </div>
  );
}
