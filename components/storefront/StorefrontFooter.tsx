'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import StorefrontLink from './StorefrontLink';
import { useStorefrontSlug } from './StorefrontRouteContext';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import SocialIcon from './SocialIcon';
import PaymentBadge from './PaymentBadge';
import { FooterColumnBlock, FooterColumnItem, SocialMediaLink } from '@/types/theme';

interface MenuItemData {
  id: string;
  title: string;
  url: string;
}

interface StorefrontFooterProps {
  storeName?: string;
  storeEmail?: string;
  footerMenuItems?: MenuItemData[];
  availableMenus?: Record<string, MenuItemData[]>;
  settings?: {
    showNewsletter?: boolean;
    showSocials?: boolean;
    showPaymentBadges?: boolean;
    paymentBadgesTitle?: string;
    paymentMethods?: string[];
    customPaymentBadges?: Array<{ id: string; name: string; imageUrl?: string }>;
    paymentBadgeStyle?: 'color' | 'mono' | 'outline' | 'minimal';
    copyrightText?: string;
    bgColor?: string;
    textColor?: string;
    columns?: FooterColumnBlock[];
  };
}

export default function StorefrontFooter({
  storeName = 'Emartly',
  storeEmail = 'support@emartly.store',
  footerMenuItems = [],
  availableMenus = {},
  settings,
}: StorefrontFooterProps) {
  const storeSlug = useStorefrontSlug();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [error, setError] = useState('');

  const showPaymentBadges = settings?.showPaymentBadges !== false;
  const copyright =
    settings?.copyrightText ||
    `© ${new Date().getFullYear()} ${storeName}, Inc. All rights reserved. Powered by Next.js & Prisma.`;

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setError('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        setSubscribed(true);
        setEmail('');
      } else {
        const err = await res.json();
        setError(err.error || 'Failed to subscribe');
      }
    } catch (e: any) {
      setError(e.message);
    }
  };

  const bgColor = settings?.bgColor || '#030712';
  const textColor = settings?.textColor || '#9CA3AF';

  // Helper to get links for a menu handle
  const getMenuLinks = (handle?: string) => {
    const key = handle || 'footer-menu';
    if (availableMenus[key] && availableMenus[key].length > 0) {
      return availableMenus[key];
    }
    if (key === 'main-menu' && availableMenus['main-menu']) {
      return availableMenus['main-menu'];
    }
    return footerMenuItems;
  };

  // Default initial columns with multi-item block structure
  const defaultColumns: FooterColumnBlock[] = [
    {
      id: 'f-brand',
      title: 'Brand Bio',
      span: 2,
      blocks: [
        { id: 'b-brand-h', type: 'heading', settings: { text: storeName, isTitle: true } },
        {
          id: 'b-brand-t',
          type: 'text',
          settings: {
            text: 'Curated everyday essentials, precision timepieces, and tactile acoustics engineered to outlast trends. Consciously produced across Kyoto, Florence, and Scandinavia.',
          },
        },
        {
          id: 'b-brand-c',
          type: 'contact',
          settings: {
            email: storeEmail,
            address: '452 Broadway, Floor 4, New York, NY 10013',
          },
        },
        {
          id: 'b-brand-s',
          type: 'socials',
          settings: {
            links: [
              { id: 's1', platform: 'instagram', url: 'https://instagram.com' },
              { id: 's2', platform: 'twitter', url: 'https://twitter.com' },
              { id: 's3', platform: 'facebook', url: 'https://facebook.com' },
            ],
          },
        },
      ],
    },
    {
      id: 'f-nav',
      title: 'Navigation',
      span: 1,
      blocks: [
        { id: 'b-nav-h', type: 'heading', settings: { text: 'Navigation' } },
        { id: 'b-nav-m', type: 'menu', settings: { menuHandle: 'main-menu' } },
      ],
    },
    {
      id: 'f-service',
      title: 'Client Service',
      span: 1,
      blocks: [
        { id: 'b-svc-h', type: 'heading', settings: { text: 'Client Service' } },
        { id: 'b-svc-m', type: 'menu', settings: { menuHandle: 'footer-menu' } },
      ],
    },
    {
      id: 'f-news',
      title: 'Newsletter',
      span: 1,
      blocks: [
        { id: 'b-news-h', type: 'heading', settings: { text: 'Studio Dispatch' } },
        {
          id: 'b-news-n',
          type: 'newsletter',
          settings: {
            subtext: 'Private invitations to limited editions and 15% off your inaugural order.',
            buttonText: 'Subscribe',
          },
        },
      ],
    },
  ];

  const rawColumns = settings?.columns && settings.columns.length > 0 ? settings.columns : defaultColumns;

  // Render individual item/block inside a column
  const renderColumnItem = (item: FooterColumnItem) => {
    const iSettings = item.settings || {};

    switch (item.type) {
      case 'heading': {
        const text = iSettings.text || 'Heading';
        const isTitle = !!iSettings.isTitle;
        if (isTitle) {
          return (
            <span key={item.id} className="font-serif text-2xl font-bold tracking-widest text-white uppercase block">
              {text}
            </span>
          );
        }
        return (
          <h3 key={item.id} className="text-xs font-semibold tracking-wider text-white uppercase block">
            {text}
          </h3>
        );
      }

      case 'text': {
        const content = iSettings.text || iSettings.content || '';
        return (
          <p key={item.id} className="text-sm opacity-80 max-w-sm leading-relaxed">
            {content}
          </p>
        );
      }

      case 'menu': {
        const links = getMenuLinks(iSettings.menuHandle);
        return (
          <ul key={item.id} className="space-y-2.5 text-sm">
            {links.map((linkItem) => (
              <li key={linkItem.id}>
                <StorefrontLink href={linkItem.url} className="hover:text-white transition-colors">
                  {linkItem.title}
                </StorefrontLink>
              </li>
            ))}
            {iSettings.menuHandle === 'footer-menu' && (
              <li>
                <Link
                  href={storeSlug ? `/admin/${storeSlug}` : '/admin'}
                  className="text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  Store Admin Portal ↗
                </Link>
              </li>
            )}
          </ul>
        );
      }

      case 'newsletter': {
        const subtext = iSettings.subtext || 'Private invitations to limited editions and 15% off your inaugural order.';
        const buttonText = iSettings.buttonText || 'Subscribe';

        return (
          <div key={item.id} className="space-y-3">
            {subtext && <p className="text-sm opacity-80">{subtext}</p>}
            {subscribed ? (
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-medium bg-emerald-950/40 p-3 rounded-lg border border-emerald-900/50">
                <CheckCircle2 className="w-4 h-4" />
                Thank you. You are on the private list.
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="space-y-2">
                <div className="relative">
                  <input
                    type="email"
                    required
                    placeholder={iSettings.placeholder || 'Enter your email address'}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-white focus:ring-1 focus:ring-white pr-10"
                  />
                  <button
                    type="submit"
                    className="absolute right-1.5 top-1.5 p-1.5 bg-white text-black rounded hover:bg-gray-200 transition-colors"
                    aria-label={buttonText}
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
                {error && <p className="text-xs text-red-400">{error}</p>}
              </form>
            )}
          </div>
        );
      }

      case 'socials': {
        const links: SocialMediaLink[] =
          Array.isArray(iSettings.links) && iSettings.links.length > 0
            ? iSettings.links
            : [
                { id: '1', platform: 'instagram', url: 'https://instagram.com' },
                { id: '2', platform: 'twitter', url: 'https://twitter.com' },
                { id: '3', platform: 'facebook', url: 'https://facebook.com' },
              ];

        const subtext = iSettings.subtext || '';

        return (
          <div key={item.id} className="space-y-2.5 pt-1">
            {subtext && <p className="text-sm opacity-80">{subtext}</p>}
            <div className="flex flex-wrap items-center gap-3 text-gray-400">
              {links.map((sLink) => (
                <a
                  key={sLink.id}
                  href={sLink.url || '#'}
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-white transition-colors p-1.5 rounded-md hover:bg-white/10"
                  aria-label={sLink.label || sLink.platform}
                  title={sLink.label || sLink.platform}
                >
                  <SocialIcon platform={sLink.platform} className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>
        );
      }

      case 'contact': {
        const contactEmail = iSettings.email || storeEmail;
        const address = iSettings.address || '';
        const phone = iSettings.phone || '';

        return (
          <div key={item.id} className="pt-1 text-xs opacity-70 space-y-1">
            {contactEmail && <p>Client Concierge: {contactEmail}</p>}
            {phone && <p>Direct Line: {phone}</p>}
            {address && <p>{address}</p>}
          </div>
        );
      }

      case 'logo': {
        const url = iSettings.logoUrl || '/uploads/emartly-logo.png';
        const width = iSettings.width || 120;
        return (
          <div key={item.id} className="pt-1">
            {url === '/uploads/emartly-logo.png' ? (
              <div className="flex items-center gap-2.5">
                <img src={url} alt={storeName} className="h-9 w-auto object-contain" />
                <span className="font-serif text-xl font-bold tracking-widest text-white uppercase">
                  {storeName}
                </span>
              </div>
            ) : url ? (
              <img src={url} alt={storeName} style={{ width: `${width}px` }} className="h-auto object-contain" />
            ) : (
              <span className="font-serif text-xl font-bold tracking-widest text-white uppercase block">
                {storeName}
              </span>
            )}
          </div>
        );
      }

      case 'button': {
        const btnText = iSettings.text || 'Explore Objects';
        const btnUrl = iSettings.url || '/collections/all';
        return (
          <div key={item.id} className="pt-2">
            <Link
              href={btnUrl}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-black hover:bg-gray-200 text-xs font-semibold uppercase tracking-wider transition-colors"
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

  // Render a column with all its child blocks
  const renderColumn = (col: FooterColumnBlock) => {
    // If column has blocks array, render blocks
    if (col.blocks && col.blocks.length > 0) {
      const spanClass = col.span === 2 ? 'lg:col-span-2' : 'lg:col-span-1';
      return (
        <div key={col.id} className={`${spanClass} space-y-4`}>
          {col.blocks.map((item) => renderColumnItem(item))}
        </div>
      );
    }

    // Fallback for legacy column objects without blocks array
    const cSettings = col.settings || {};
    const heading = cSettings.heading || col.title || 'Navigation';
    const spanClass = col.type === 'brand' || col.span === 2 ? 'lg:col-span-2' : 'lg:col-span-1';

    return (
      <div key={col.id} className={`${spanClass} space-y-4`}>
        {col.type === 'brand' ? (
          <>
            <span className="font-serif text-2xl font-bold tracking-widest text-white uppercase block">
              {heading}
            </span>
            <p className="text-sm opacity-80 max-w-sm leading-relaxed">
              {cSettings.bio || 'Curated everyday essentials engineered to outlast trends.'}
            </p>
            <div className="pt-2 text-xs opacity-60">
              {cSettings.email && <p>Client Concierge: {cSettings.email}</p>}
              {cSettings.address && <p>{cSettings.address}</p>}
            </div>
            {cSettings.showSocials !== false && (
              <div className="flex items-center space-x-3 pt-2 text-gray-400">
                <a href="https://instagram.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors p-1">
                  <SocialIcon platform="instagram" className="w-4 h-4" />
                </a>
                <a href="https://twitter.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors p-1">
                  <SocialIcon platform="twitter" className="w-4 h-4" />
                </a>
                <a href="https://facebook.com" target="_blank" rel="noreferrer" className="hover:text-white transition-colors p-1">
                  <SocialIcon platform="facebook" className="w-4 h-4" />
                </a>
              </div>
            )}
          </>
        ) : col.type === 'menu' ? (
          <>
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase block">
              {heading}
            </h3>
            <ul className="space-y-2.5 text-sm">
              {getMenuLinks(cSettings.menuHandle).map((item) => (
                <li key={item.id}>
                  <Link href={item.url} className="hover:text-white transition-colors">
                    {item.title}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : col.type === 'newsletter' ? (
          <>
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase block">
              {heading}
            </h3>
            <p className="text-sm opacity-80">{cSettings.subtext || 'Private invitations to limited editions.'}</p>
            <form onSubmit={handleSubscribe} className="space-y-2">
              <div className="relative">
                <input
                  type="email"
                  required
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-white focus:ring-1 focus:ring-white pr-10"
                />
                <button type="submit" className="absolute right-1.5 top-1.5 p-1.5 bg-white text-black rounded hover:bg-gray-200">
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </>
        ) : (
          <>
            <h3 className="text-xs font-semibold tracking-wider text-white uppercase block">
              {heading}
            </h3>
            <p className="text-sm opacity-80 leading-relaxed">{cSettings.content || ''}</p>
          </>
        )}
      </div>
    );
  };

  return (
    <footer
      className="border-t border-gray-900 mt-20 transition-colors"
      style={{ backgroundColor: bgColor, color: textColor }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {rawColumns.map((col) => renderColumn(col))}
        </div>

        {/* Bottom bar */}
        <div className="border-t border-gray-900 mt-12 pt-8 flex flex-col sm:flex-row items-center justify-between text-xs opacity-70 gap-4">
          <p>{copyright}</p>
          {showPaymentBadges && (
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {settings?.paymentBadgesTitle && (
                <span className="text-[11px] text-gray-400 mr-1">{settings.paymentBadgesTitle}</span>
              )}
              {(Array.isArray(settings?.paymentMethods) && settings!.paymentMethods.length > 0
                ? settings!.paymentMethods
                : ['visa', 'mastercard', 'amex', 'apple-pay', 'google-pay', 'paypal']
              ).map((mId) => (
                <PaymentBadge
                  key={mId}
                  providerId={mId}
                  badgeStyle={settings?.paymentBadgeStyle || 'color'}
                />
              ))}
              {(settings?.customPaymentBadges || []).map((c) => (
                <PaymentBadge
                  key={c.id}
                  providerId={c.name}
                  label={c.name}
                  customImage={c.imageUrl}
                  badgeStyle={settings?.paymentBadgeStyle || 'color'}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
