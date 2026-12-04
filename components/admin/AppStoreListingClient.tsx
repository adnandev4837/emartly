'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ListFilter,
  MessageCircle,
  SlidersHorizontal,
  Sparkles,
  Package,
  BarChart3,
  Globe,
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  Loader2,
  Trash2,
  Check,
} from 'lucide-react';
import { AdminConfirmDialog } from '@/components/admin/ui';
import { useAdminHref } from '@/components/admin/AdminRouteContext';
import { AppDefinition, AppIconName } from '@/apps/registry';
import { WhatsAppSvgIcon } from '@/components/storefront/WhatsAppFloatingButton';

interface AppStoreListingClientProps {
  app: AppDefinition;
  initiallyInstalled: boolean;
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
  sizeClass = 'w-8 h-8',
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

export default function AppStoreListingClient({
  app,
  initiallyInstalled,
}: AppStoreListingClientProps) {
  const router = useRouter();
  const buildAdminHref = useAdminHref();
  const [isInstalled, setIsInstalled] = useState(initiallyInstalled);
  const [busy, setBusy] = useState(false);
  const [uninstallOpen, setUninstallOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const Icon = ICON_MAP[app.iconName] || Package;
  const gradientClass =
    ICON_GRADIENTS[app.slug] || 'from-[#f3f4f6] to-[#e5e7eb] text-[#1a1a1a]';

  const handleInstall = async () => {
    setBusy(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: app.slug }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to install app');
      }
      setIsInstalled(true);
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to install app');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmUninstall = async () => {
    setBusy(true);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/apps?slug=${encodeURIComponent(app.slug)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to uninstall app');
      }
      setIsInstalled(false);
      setUninstallOpen(false);
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to uninstall app');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs overflow-hidden">
        {/* Light Shopify App Store Top Bar */}
        <div className="px-6 py-3.5 bg-white border-b border-[#eceef0] flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5">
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

          <Link
            href={buildAdminHref('/admin/apps')}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6d7175] hover:text-[#1a1a1a] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to App Store</span>
          </Link>
        </div>

        <div className="p-6 sm:p-10 space-y-6">
          {errorMsg && (
            <div className="bg-[#fff4f4] border border-[#ffd8d8] text-[#d72c0d] px-4 py-3 rounded-xl text-xs font-medium">
              {errorMsg}
            </div>
          )}

          {/* Shopify App Store 2-Column Listing */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left Sidebar */}
            <div className="lg:col-span-4 space-y-5">
              <div className="flex items-center gap-3.5">
                <div
                  className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 shadow-2xs ${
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
                  <AppIcon app={app} sizeClass="w-8 h-8" />
                </div>
                <h1 className="text-lg font-bold text-[#1a1a1a]">{app.name}</h1>
              </div>

              <div className="border-t border-[#eceef0] pt-4 space-y-4 text-xs">
                <div>
                  <div className="font-semibold text-[#1a1a1a]">Pricing</div>
                  <div className="text-[#6d7175] mt-0.5">{app.pricing || 'Free'}</div>
                </div>

                <div>
                  <div className="font-semibold text-[#1a1a1a]">Category</div>
                  <div className="text-[#6d7175] mt-0.5">{app.category}</div>
                </div>

                <div>
                  <div className="font-semibold text-[#1a1a1a]">Built for Emartify</div>
                  <div className="inline-flex items-center gap-1 text-[#6d7175] mt-0.5">
                    <div className="relative group/badge inline-flex items-center">
                      <BadgeCheck className="w-3.5 h-3.5 text-[var(--brand-secondary,#0284c7)] cursor-help" />
                      <div className="pointer-events-none opacity-0 group-hover/badge:opacity-100 transition-opacity absolute left-0 bottom-full mb-1.5 w-60 px-3 py-2 bg-[#1a1a1a] text-white text-[11px] leading-relaxed font-medium rounded-lg shadow-lg z-30 border border-white/10">
                        Verified Emartify app. Officially built, security checked, and tested for seamless store performance.
                      </div>
                    </div>
                    <span>Verified integration</span>
                  </div>
                </div>

                <div>
                  <div className="font-semibold text-[#1a1a1a]">Developer</div>
                  <div className="text-[#6d7175] mt-0.5">{app.developer}</div>
                </div>
              </div>

              <div className="pt-2 space-y-2.5">
                {isInstalled ? (
                  <>
                    <Link
                      href={app.href}
                      className="w-full py-2.5 px-4 rounded-full bg-[#1a1a1a] hover:bg-black text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      <span>Open app</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setUninstallOpen(true)}
                      disabled={busy}
                      className="w-full py-2 px-4 rounded-full border border-[#ffd8d8] text-[#d72c0d] hover:bg-[#fff4f4] text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Uninstall</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={handleInstall}
                    disabled={busy}
                    className="w-full py-2.5 px-4 rounded-full bg-[#1a1a1a] hover:bg-black text-white text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {busy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>{busy ? 'Installing...' : 'Install'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Right Main Content */}
            <div className="lg:col-span-8 space-y-6">
              {/* App Showcase Banner */}
              <div
                className="rounded-2xl border border-transparent px-4 py-5 sm:px-5 sm:py-6 flex flex-col md:flex-row items-center justify-between gap-4 shadow-2xs"
                style={{
                  background:
                    app.slug === 'whatsapp-chat'
                      ? 'linear-gradient(135deg, #ffffff 0%, #dcfce7 100%) padding-box, linear-gradient(135deg, #e5e7eb 0%, #25D366 100%) border-box'
                      : 'linear-gradient(135deg, #ffffff 0%, color-mix(in srgb, var(--brand-secondary, #0284c7) 12%, white) 100%) padding-box, linear-gradient(135deg, #e5e7eb 0%, color-mix(in srgb, var(--brand-secondary, #0284c7) 35%, white) 100%) border-box',
                }}
              >
                <div className="space-y-1.5 max-w-sm">
                  <h2 className="text-base font-bold text-[#111827] leading-snug">
                    {app.slug === 'storefront-filters'
                      ? 'Smart filtering & instant product discovery'
                      : app.slug === 'whatsapp-chat'
                        ? 'Instant customer support via WhatsApp'
                        : app.tagline}
                  </h2>
                  <p className="text-xs text-[#6b7280] leading-relaxed">
                    {app.slug === 'storefront-filters'
                      ? 'Let shoppers filter collections and search results by availability, price range, vendor, and tags in real time.'
                      : app.slug === 'whatsapp-chat'
                        ? 'Add a floating WhatsApp chat button in the bottom-left or bottom-right corner with custom styles and prefilled messages.'
                        : app.category === 'Admin'
                          ? 'Built for your Emartify admin workspace with seamless setup.'
                          : 'Built for your Emartify storefront with instant activation.'}
                  </p>
                </div>

                {/* Live Storefront Visual Mockup */}
                {app.slug === 'storefront-filters' ? (
                  <div className="w-full md:w-[300px] bg-white rounded-xl border border-[#d9dde3] shadow-sm overflow-hidden shrink-0">
                    {/* Browser Chrome */}
                    <div className="px-2.5 py-1 bg-[#f8f9fa] border-b border-[#eceef0] flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                      </div>
                      <div className="flex-1 bg-white border border-[#e5e7eb] rounded px-2 py-0.5 text-[8.5px] text-[#6b7280] truncate text-center">
                        store.emartify.com/collections/all
                      </div>
                    </div>

                    {/* Storefront Filter Bar + Product Results */}
                    <div className="p-2 space-y-1.5">
                      {/* Search + Sort */}
                      <div className="flex items-center gap-1.5">
                        <div className="flex-1 bg-[#f4f5f7] rounded px-2 py-0.5 text-[9px] text-[#6b7280] flex items-center justify-between">
                          <span>Search catalog...</span>
                          <span className="text-[8px] text-[#9ca3af]">⌘K</span>
                        </div>
                        <div className="px-2 py-0.5 rounded border border-[#e5e7eb] text-[8.5px] font-medium text-[#111827] bg-white">
                          Sort: Featured
                        </div>
                      </div>

                      {/* Active Filter Chips */}
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className="px-1.5 py-0.5 rounded-full bg-[#18181b] text-white text-[8.5px] font-medium">
                          In stock ✓
                        </span>
                        <span className="px-1.5 py-0.5 rounded-full bg-[#f3f4f6] border border-[#e5e7eb] text-[#374151] text-[8.5px] font-medium">
                          $20 – $120
                        </span>
                        <span className="px-1.5 py-0.5 rounded-full bg-[#f3f4f6] border border-[#e5e7eb] text-[#374151] text-[8.5px] font-medium">
                          Brand
                        </span>
                      </div>

                      {/* Filtered Product Grid */}
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { name: 'Minimal Watch', price: '$89' },
                          { name: 'Leather Tote', price: '$115' },
                          { name: 'Ceramic Mug', price: '$28' },
                        ].map((prod) => (
                          <div
                            key={prod.name}
                            className="rounded-md border border-[#eceef0] bg-[#fafafa] p-1 space-y-0.5"
                          >
                            <div className="h-6 rounded-sm bg-gradient-to-br from-[#eef0f3] to-[#e5e7eb]" />
                            <div className="text-[8px] font-medium text-[#111827] truncate leading-tight">
                              {prod.name}
                            </div>
                            <div className="text-[8px] font-semibold text-[#6b7280] leading-tight">
                              {prod.price}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : app.slug === 'whatsapp-chat' ? (
                  <div className="w-full md:w-[300px] bg-white rounded-xl border border-[#d9dde3] shadow-sm overflow-hidden shrink-0">
                    <div className="px-2.5 py-1 bg-[#f8f9fa] border-b border-[#eceef0] flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#d1d5db]" />
                      </div>
                      <div className="flex-1 bg-white border border-[#e5e7eb] rounded px-2 py-0.5 text-[8.5px] text-[#6b7280] truncate text-center">
                        store.emartify.com
                      </div>
                    </div>
                    <div className="relative p-3 h-[126px] space-y-2">
                      <div className="h-10 rounded-md bg-[#f4f5f7]" />
                      <div className="w-2/3 h-2 rounded bg-[#eceef0]" />
                      <div className="w-1/2 h-2 rounded bg-[#f1f2f4]" />
                      <div className="absolute bottom-2.5 right-3 flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-white border border-[#e5e7eb] shadow-xs text-[8.5px] font-medium text-[#111827]">
                          Need help?
                        </span>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#25D366] text-white text-[9px] font-semibold shadow-sm">
                          Chat with us
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="w-full md:w-64 bg-white rounded-xl border border-[#d9dde3] shadow-sm overflow-hidden shrink-0">
                    <div className="px-3.5 py-2 bg-[#f8f9fa] border-b border-[#eceef0] flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#d1d5db]" />
                        <span className="w-2 h-2 rounded-full bg-[#d1d5db]" />
                        <span className="w-2 h-2 rounded-full bg-[#d1d5db]" />
                      </div>
                      <span className="text-[10px] font-medium text-[#6b7280] truncate">
                        {app.category}
                      </span>
                    </div>
                    <div className="p-3 space-y-2">
                      {app.features.slice(0, 3).map((feat) => (
                        <div
                          key={feat}
                          className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#f9fafb] border border-[#f1f2f4] text-[11px] text-[#374151]"
                        >
                          <Check className="w-3 h-3 text-[#18181b] shrink-0" />
                          <span className="truncate">{feat}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Description & Bullet List */}
              <div className="space-y-3">
                <h3 className="text-sm sm:text-base font-bold text-[#1a1a1a]">
                  {app.tagline}
                </h3>
                <p className="text-xs sm:text-[13px] text-[#4a4d50] leading-relaxed">
                  {app.description}
                </p>
                <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-[13px] text-[#4a4d50] pt-1">
                  {app.features.map((feat) => (
                    <li key={feat}>{feat}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AdminConfirmDialog
        isOpen={uninstallOpen}
        title={`Uninstall ${app.name}`}
        message={`Are you sure you want to uninstall "${app.name}"? It will be removed from your Apps sidebar and its storefront functionality will be disabled until reinstalled.`}
        confirmText="Uninstall"
        loading={busy}
        onConfirm={handleConfirmUninstall}
        onClose={() => setUninstallOpen(false)}
      />
    </>
  );
}
