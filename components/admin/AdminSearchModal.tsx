'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAdminHref } from './AdminRouteContext';
import {
  Search,
  X,
  Package,
  ShoppingCart,
  Users,
  Percent,
  Layers,
  Boxes,
  Palette,
  BarChart3,
  Settings,
  Truck,
  CreditCard,
  ShoppingBag,
  FileText,
  Menu as MenuIcon,
  SlidersHorizontal,
  ImageIcon,
  ShieldCheck,
  ArrowRight,
  Loader2,
  Tag,
  Globe,
  Home,
  Sparkles,
} from 'lucide-react';
import { AdminPortal } from './ui/AdminPortal';
import { triggerNavigationLoader } from '@/components/GlobalNavigationLoader';

export interface UnifiedSearchResult {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  href: string;
}

const NAVIGATION_SHORTCUTS = [
  { title: 'Home', subtitle: 'Store performance & KPIs', href: '/admin', icon: Home },
  { title: 'Orders', subtitle: 'Manage orders & fulfillments', href: '/admin/orders', icon: ShoppingCart },
  { title: 'Products', subtitle: 'Catalog, variants & prices', href: '/admin/products', icon: Tag },
  { title: 'Collections', subtitle: 'Curated categories & showcases', href: '/admin/collections', icon: Layers },
  { title: 'Inventory', subtitle: 'Stock control & alerts', href: '/admin/inventory', icon: Boxes },
  { title: 'Customers', subtitle: 'Client accounts & profiles', href: '/admin/customers', icon: Users },
  { title: 'Discounts', subtitle: 'Promotion engine & coupon codes', href: '/admin/discounts', icon: Percent },
  { title: 'Analytics', subtitle: 'Revenue, orders & conversion reports', href: '/admin/analytics', icon: BarChart3 },
  { title: 'Online Store Customizer', subtitle: 'Live visual theme customizer', href: '/admin/online-store/customize', icon: Palette },
  { title: 'Shipping & Delivery', subtitle: 'Zones, methods & free shipping', href: '/admin/settings?tab=shipping', icon: Truck },
  { title: 'Payments', subtitle: 'Gateways, COD & bank transfers', href: '/admin/settings?tab=payments', icon: CreditCard },
  { title: 'Checkout Settings', subtitle: 'Checkout appearance & policies', href: '/admin/checkout-settings', icon: ShoppingBag },
  { title: 'Pages', subtitle: 'Storefront pages & legal policies', href: '/admin/pages', icon: FileText },
  { title: 'Navigation Menus', subtitle: 'Header & footer menus', href: '/admin/menus', icon: MenuIcon },
  { title: 'Storefront Filters', subtitle: 'Facet filters & specifications', href: '/admin/filters', icon: SlidersHorizontal },
  { title: 'Files & Media', subtitle: 'Asset uploads & media library', href: '/admin/media', icon: ImageIcon },
  { title: 'Staff & Roles', subtitle: 'Store administrators & RBAC', href: '/admin/settings?tab=staff', icon: ShieldCheck },
  { title: 'General Settings', subtitle: 'Store details & policies', href: '/admin/settings', icon: Settings },
];

function getCategoryIcon(category: string) {
  switch (category.toLowerCase()) {
    case 'product':
      return Tag;
    case 'order':
      return ShoppingCart;
    case 'customer':
      return Users;
    case 'discount':
      return Percent;
    case 'collection':
      return Layers;
    case 'page':
      return FileText;
    case 'staff':
      return ShieldCheck;
    default:
      return Search;
  }
}

function getCategoryBadgeClass(category: string) {
  switch (category.toLowerCase()) {
    case 'product':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'order':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'customer':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'discount':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'collection':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'page':
      return 'bg-cyan-50 text-cyan-700 border-cyan-200';
    case 'staff':
      return 'bg-neutral-100 text-neutral-700 border-neutral-300';
    default:
      return 'bg-neutral-100 text-neutral-600 border-neutral-200';
  }
}

export interface AdminSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function AdminSearchModal({ isOpen, onClose }: AdminSearchModalProps) {
  const router = useRouter();
  const buildAdminHref = useAdminHref();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [dbResults, setDbResults] = useState<UnifiedSearchResult[]>([]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 60);
      setQuery('');
      setDbResults([]);
      setSelectedIndex(0);
    }
  }, [isOpen]);

  // Lock body scroll and Escape key handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Query Database API when typing (matching gclass-dev search endpoint)
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 2) {
      setDbResults([]);
      setLoading(false);
      setSelectedIndex(0);
      return;
    }

    setLoading(true);
    let active = true;

    const timeout = setTimeout(async () => {
      try {
        const res = await fetch(`/api/admin/search?q=${encodeURIComponent(trimmed)}`, {
          cache: 'no-store',
        });
        if (res.ok) {
          const data = await res.json();
          if (active) {
            setDbResults(data.results || []);
            setSelectedIndex(0);
          }
        }
      } catch (err) {
        console.error('Database search error:', err);
        if (active) setDbResults([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [query]);

  if (!isOpen) return null;

  const filteredShortcuts = NAVIGATION_SHORTCUTS.filter(
    (nav) =>
      !query.trim() ||
      nav.title.toLowerCase().includes(query.trim().toLowerCase()) ||
      nav.subtitle.toLowerCase().includes(query.trim().toLowerCase())
  ).slice(0, 8);

  const totalNavigableItems = [...dbResults, ...filteredShortcuts];

  const navigateTo = (url: string) => {
    triggerNavigationLoader();
    onClose();
    router.push(url.startsWith('/admin') ? buildAdminHref(url) : url);
  };

  const handleKeyDownNavigation = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (totalNavigableItems.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % totalNavigableItems.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + totalNavigableItems.length) % totalNavigableItems.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const selected = totalNavigableItems[selectedIndex];
      if (selected) {
        navigateTo(selected.href);
      }
    }
  };

  return (
    <AdminPortal>
      <div className="fixed inset-0 z-[100] overflow-y-auto">
        {/* Full Viewport Backdrop */}
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity animate-in fade-in"
          onClick={onClose}
          aria-hidden="true"
        />

        <div className="flex min-h-full items-start justify-center p-3 pt-12 sm:p-6 sm:pt-16">
          <div
            className="relative transform overflow-hidden rounded-2xl bg-white shadow-2xl transition-all w-full max-w-2xl border border-neutral-200 animate-in zoom-in-95 duration-100"
            role="dialog"
            aria-modal="true"
          >
            {/* Top Search Input */}
            <div className="px-4 py-3 border-b border-neutral-200 flex items-center gap-3 bg-white">
              <Search className="w-5 h-5 text-neutral-400 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDownNavigation}
                placeholder="Search products, orders, customers, collections, discounts, pages..."
                className="w-full bg-transparent text-sm text-[#202223] placeholder:text-neutral-400 focus:outline-none"
              />
              {loading && <Loader2 className="w-4 h-4 text-emerald-600 animate-spin shrink-0" />}
              {query && !loading && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setDbResults([]);
                    inputRef.current?.focus();
                  }}
                  className="text-neutral-400 hover:text-neutral-600 p-1"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-semibold text-neutral-500 bg-neutral-100 border border-neutral-200 rounded">
                ESC
              </kbd>
            </div>

            {/* Results Container */}
            <div className="max-h-[60vh] overflow-y-auto p-2.5 divide-y divide-neutral-100">
              {/* Database Records (matching gclass-dev) */}
              {dbResults.length > 0 && (
                <div className="py-2 first:pt-0">
                  <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                    Database Records ({dbResults.length})
                  </p>
                  <div className="space-y-0.5 mt-1">
                    {dbResults.map((result, idx) => {
                      const IconComponent = getCategoryIcon(result.category);
                      const isSelected = selectedIndex === idx;

                      return (
                        <div
                          key={result.id}
                          onClick={() => navigateTo(result.href)}
                          onMouseEnter={() => setSelectedIndex(idx)}
                          className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-colors group ${
                            isSelected ? 'bg-neutral-100' : 'hover:bg-neutral-50'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-7 h-7 rounded-md bg-neutral-100 border border-neutral-200 flex items-center justify-center text-neutral-600 shrink-0">
                              <IconComponent className="w-3.5 h-3.5" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-[#202223] truncate group-hover:text-emerald-700">
                                {result.title}
                              </p>
                              <p className="text-[11px] text-[#6d7175] truncate">{result.subtitle}</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 ml-2">
                            <span
                              className={`px-2 py-0.5 text-[10px] font-medium rounded-full border ${getCategoryBadgeClass(
                                result.category
                              )}`}
                            >
                              {result.category}
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-neutral-300 group-hover:text-neutral-600" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Navigation Sections & Shortcuts */}
              {filteredShortcuts.length > 0 && (
                <div className="py-2 first:pt-0">
                  <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                    Admin Sections
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 mt-1">
                    {filteredShortcuts.map((nav, idx) => {
                      const itemNavIndex = dbResults.length + idx;
                      const isSelected = selectedIndex === itemNavIndex;

                      return (
                        <div
                          key={nav.href}
                          onClick={() => navigateTo(nav.href)}
                          onMouseEnter={() => setSelectedIndex(itemNavIndex)}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-lg cursor-pointer transition-colors group ${
                            isSelected ? 'bg-neutral-100' : 'hover:bg-neutral-50'
                          }`}
                        >
                          <nav.icon className="w-4 h-4 text-neutral-400 group-hover:text-emerald-700 shrink-0" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[#202223] truncate group-hover:text-emerald-700">
                              {nav.title}
                            </p>
                            <p className="text-[10px] text-[#6d7175] truncate">{nav.subtitle}</p>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-neutral-300 group-hover:text-neutral-600 shrink-0" />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Empty state when no matches */}
              {query.trim().length >= 2 && !loading && dbResults.length === 0 && filteredShortcuts.length === 0 && (
                <div className="py-10 text-center text-xs text-neutral-500">
                  No matching database records found for &ldquo;{query.trim()}&rdquo;.
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-4 py-2.5 bg-[#fbfbfb] border-t border-neutral-200 flex items-center justify-between text-[11px] text-neutral-500">
              <span className="truncate">Search database for products, orders, customers, discounts, collections & pages</span>
              <span className="hidden sm:inline shrink-0 ml-2">↑ ↓ to navigate • ↵ to select • ESC</span>
            </div>
          </div>
        </div>
      </div>
    </AdminPortal>
  );
}

export default AdminSearchModal;
