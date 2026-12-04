'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCart } from './CartContext';
import StorefrontLink from './StorefrontLink';
import { useStorefrontHref, useStorefrontSlug } from './StorefrontRouteContext';
import { Search, ShoppingBag, User, Menu as MenuIcon, X, ArrowRight } from 'lucide-react';
import { HeaderBlock } from '@/types/theme';

interface MenuItemData {
  id: string;
  title: string;
  url: string;
  children?: MenuItemData[];
}

interface StorefrontHeaderProps {
  storeName?: string;
  logoUrl?: string;
  menuItems?: MenuItemData[];
  availableMenus?: Record<string, MenuItemData[]>;
  settings?: {
    sticky?: boolean;
    transparent?: boolean;
    logoWidth?: number;
    logoText?: string;
    logoUrl?: string;
    showSearch?: boolean;
    showAccount?: boolean;
    showCart?: boolean;
    menuHandle?: string;
    blocks?: HeaderBlock[];
  };
}

export default function StorefrontHeader({
  storeName = 'Emartly',
  logoUrl,
  menuItems = [],
  availableMenus = {},
  settings,
}: StorefrontHeaderProps) {
  const router = useRouter();
  const buildHref = useStorefrontHref();
  const storeSlug = useStorefrontSlug();
  const { openCart, cart } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const isSticky = settings?.sticky ?? true;
  const isTransparent = !!settings?.transparent;
  const activeLogo = settings?.logoUrl || logoUrl || '/uploads/emartly-logo.png';

  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    if (!isTransparent) {
      setIsScrolled(false);
      return;
    }

    const handleScroll = () => {
      const scrollPosition = window.scrollY || document.documentElement.scrollTop || 0;
      setIsScrolled(scrollPosition > 20);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isTransparent]);

  const isHeaderTransparentActive = isTransparent && !isScrolled && !mobileMenuOpen;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      setSearchOpen(false);
      router.push(buildHref(`/search?q=${encodeURIComponent(searchQuery.trim())}`));
    }
  };

  // Determine active navigation links based on block settings or default menuItems
  const getNavLinks = (blockMenuHandle?: string) => {
    const handle = blockMenuHandle || settings?.menuHandle || 'main-menu';
    if (availableMenus[handle] && availableMenus[handle].length > 0) {
      return availableMenus[handle];
    }
    return menuItems;
  };

  // Default header blocks if not customized yet
  const defaultBlocks: HeaderBlock[] = [
    { id: 'h-logo', type: 'logo' },
    { id: 'h-nav', type: 'navigation' },
    { id: 'h-actions', type: 'actions' },
  ];

  const blocks = settings?.blocks && settings.blocks.length > 0 ? settings.blocks : defaultBlocks;

  const renderBlock = (block: HeaderBlock) => {
    const bSettings = block.settings || {};

    switch (block.type) {
      case 'logo': {
        const blkLogo = bSettings.logoUrl || activeLogo;
        const blkWidth = bSettings.logoWidth || settings?.logoWidth || 130;
        const blkText = bSettings.logoText || settings?.logoText || storeName;

        return (
          <div key={block.id} className="flex-shrink-0 flex items-center">
            <StorefrontLink href="/" className="flex items-center gap-2.5">
              {blkLogo === '/uploads/emartly-logo.png' ? (
                <>
                  <img
                    src={blkLogo}
                    alt={storeName}
                    className="h-9 w-auto object-contain transition-all duration-300"
                  />
                  <span
                    className={`font-serif text-xl font-bold tracking-wider uppercase transition-colors duration-300 ${
                      isHeaderTransparentActive ? 'text-white drop-shadow-md' : 'text-gray-900'
                    }`}
                  >
                    {blkText}
                  </span>
                </>
              ) : blkLogo ? (
                <img
                  src={blkLogo}
                  alt={storeName}
                  style={{ width: `${blkWidth}px` }}
                  className={`h-auto max-h-12 object-contain transition-all duration-300 ${
                    isHeaderTransparentActive ? 'brightness-0 invert drop-shadow-sm' : ''
                  }`}
                />
              ) : (
                <span
                  className={`font-serif text-2xl font-bold tracking-widest uppercase transition-colors duration-300 ${
                    isHeaderTransparentActive ? 'text-white drop-shadow-md' : 'text-gray-900'
                  }`}
                >
                  {blkText}
                </span>
              )}
            </StorefrontLink>
          </div>
        );
      }

      case 'navigation': {
        const navLinks = getNavLinks(bSettings.menuHandle);
        const alignment = bSettings.alignment || 'center';
        const alignClass =
          alignment === 'left'
            ? 'justify-start'
            : alignment === 'right'
            ? 'justify-end'
            : 'justify-center';

        return (
          <nav
            key={block.id}
            className={`hidden lg:flex items-center space-x-8 flex-1 ${alignClass} px-4`}
          >
            {navLinks.map((item) => (
              <StorefrontLink
                key={item.id}
                href={item.url}
                className={`text-sm font-medium tracking-wide transition-colors duration-300 whitespace-nowrap ${
                  isHeaderTransparentActive
                    ? 'text-white/90 hover:text-white drop-shadow-xs'
                    : 'text-gray-700 hover:text-black'
                }`}
              >
                {item.title}
              </StorefrontLink>
            ))}
          </nav>
        );
      }

      case 'search': {
        return (
          <div key={block.id} className="flex items-center">
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className={`p-2 transition-colors duration-300 ${
                isHeaderTransparentActive
                  ? 'text-white/90 hover:text-white drop-shadow-xs'
                  : 'text-gray-600 hover:text-black'
              }`}
              aria-label="Search objects"
            >
              <Search className="w-5 h-5" />
            </button>
          </div>
        );
      }

      case 'actions': {
        const showSearch = bSettings.showSearch ?? settings?.showSearch ?? true;
        const showAccount = bSettings.showAccount ?? settings?.showAccount ?? true;
        const showCart = bSettings.showCart ?? settings?.showCart ?? true;

        return (
          <div key={block.id} className="flex items-center space-x-3 sm:space-x-4 shrink-0">
            {showSearch && (
              <button
                onClick={() => setSearchOpen(!searchOpen)}
                className={`p-2 transition-colors duration-300 ${
                  isHeaderTransparentActive
                    ? 'text-white/90 hover:text-white drop-shadow-xs'
                    : 'text-gray-600 hover:text-black'
                }`}
                aria-label="Search objects"
              >
                <Search className="w-5 h-5" />
              </button>
            )}

            {showAccount && (
              <StorefrontLink
                href="/account"
                className={`p-2 transition-colors duration-300 hidden sm:block ${
                  isHeaderTransparentActive
                    ? 'text-white/90 hover:text-white drop-shadow-xs'
                    : 'text-gray-600 hover:text-black'
                }`}
                aria-label="Customer account"
              >
                <User className="w-5 h-5" />
              </StorefrontLink>
            )}

            {showCart && (
              <button
                onClick={openCart}
                className={`p-2 relative flex items-center transition-colors duration-300 ${
                  isHeaderTransparentActive
                    ? 'text-white/90 hover:text-white drop-shadow-xs'
                    : 'text-gray-900 hover:text-black'
                }`}
                aria-label="Shopping bag"
              >
                <ShoppingBag className="w-5 h-5" />
                {cart && cart.itemCount > 0 && (
                  <span
                    className={`absolute top-1 right-0.5 inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold leading-none transform translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-300 ${
                      isHeaderTransparentActive
                        ? 'bg-white text-black shadow-xs'
                        : 'bg-black text-white'
                    }`}
                  >
                    {cart.itemCount}
                  </span>
                )}
              </button>
            )}
          </div>
        );
      }

      case 'button': {
        const btnText = bSettings.buttonText || 'Discover';
        const btnUrl = bSettings.buttonUrl || '/collections/all';
        const btnStyle = bSettings.style || 'solid';

        return (
          <div key={block.id} className="hidden sm:flex items-center shrink-0">
            <Link
              href={btnUrl}
              className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all duration-300 flex items-center gap-1.5 ${
                btnStyle === 'outline'
                  ? isHeaderTransparentActive
                    ? 'border border-white/80 text-white hover:bg-white hover:text-black drop-shadow-xs'
                    : 'border border-gray-900 text-gray-900 hover:bg-gray-900 hover:text-white'
                  : isHeaderTransparentActive
                  ? 'bg-white text-black hover:bg-gray-100 shadow-sm'
                  : 'bg-black text-white hover:bg-gray-800 shadow-xs'
              }`}
            >
              <span>{btnText}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        );
      }

      default:
        return null;
    }
  };

  const mobileNavLinks = getNavLinks();

  return (
    <header
      className={`w-full z-40 transition-all duration-300 ${
        isHeaderTransparentActive
          ? 'bg-transparent border-b border-white/10 text-white shadow-none'
          : 'bg-white/95 backdrop-blur-md border-b border-gray-100 text-gray-900 shadow-xs'
      } ${isTransparent ? '-mb-20' : ''} ${isSticky ? 'sticky top-0' : 'relative'}`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          {/* Mobile hamburger menu button */}
          <div className="flex items-center lg:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`p-2 focus:outline-none transition-colors duration-300 ${
                isHeaderTransparentActive
                  ? 'text-white/90 hover:text-white drop-shadow-xs'
                  : 'text-gray-700 hover:text-black'
              }`}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <MenuIcon className="w-6 h-6" />}
            </button>
          </div>

          {/* Render custom header blocks in arranged order */}
          {blocks.map((block) => renderBlock(block))}
        </div>
      </div>

      {/* Predictive Search Bar Dropdown */}
      {searchOpen && (
        <div className="border-t border-gray-100 bg-white/95 backdrop-blur-md px-4 py-4 animate-in fade-in slide-in-from-top-2">
          <div className="max-w-2xl mx-auto">
            <form onSubmit={handleSearchSubmit} className="relative flex items-center">
              <Search className="w-5 h-5 absolute left-3 text-gray-400" />
              <input
                type="text"
                autoFocus
                placeholder="Search by product name, watch, tea set, ceramic..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-full text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-black"
              />
              <button
                type="submit"
                className="absolute right-3 text-xs font-semibold uppercase tracking-wider text-gray-600 hover:text-black"
              >
                Search
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-gray-100 bg-white px-4 pt-3 pb-6 space-y-3">
          {mobileNavLinks.map((item) => (
            <StorefrontLink
              key={item.id}
              href={item.url}
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-base font-medium text-gray-800 hover:text-black border-b border-gray-50"
            >
              {item.title}
            </StorefrontLink>
          ))}
          <div className="pt-2 flex flex-col space-y-2">
            <StorefrontLink
              href="/account"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 py-2 text-sm text-gray-600 hover:text-black"
            >
              <User className="w-4 h-4" />
              Account Profile
            </StorefrontLink>
            <Link
              href={storeSlug ? `/admin/${storeSlug}` : '/admin'}
              className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-md hover:bg-emerald-100"
            >
              Go to Store Admin Dashboard →
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
