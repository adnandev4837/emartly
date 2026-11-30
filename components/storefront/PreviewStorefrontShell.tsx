'use client';

import React, { useState, useEffect } from 'react';
import AnnouncementBar from './AnnouncementBar';
import StorefrontHeader from './StorefrontHeader';
import StorefrontFooter from './StorefrontFooter';
import CartDrawer from './CartDrawer';

interface PreviewStorefrontShellProps {
  storeSettings: any;
  headerMenuItems: any[];
  footerMenuItems: any[];
  initialSettings: any;
  children: React.ReactNode;
}

export default function PreviewStorefrontShell({
  storeSettings,
  headerMenuItems,
  footerMenuItems,
  initialSettings,
  children,
}: PreviewStorefrontShellProps) {
  const [settings, setSettings] = useState(initialSettings);

  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data?.type === 'AURA_PREVIEW_SYNC' && e.data.settings) {
        setSettings(e.data.settings);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const availableMenus = {
    'main-menu': headerMenuItems,
    'footer-menu': footerMenuItems,
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* Announcement Bar */}
      <div
        data-section-id="announcement-bar"
        onClick={() => {
          window.parent.postMessage({ type: 'AURA_SECTION_SELECTED', sectionId: 'announcement-bar' }, '*');
        }}
        className="cursor-pointer relative z-40"
      >
        <AnnouncementBar settings={settings?.announcementSettings} />
      </div>

      {/* Header */}
      <div
        data-section-id="header"
        onClick={() => {
          window.parent.postMessage({ type: 'AURA_SECTION_SELECTED', sectionId: 'header' }, '*');
        }}
        className="cursor-pointer relative z-40"
      >
        <StorefrontHeader
          storeName={storeSettings.storeName}
          logoUrl={storeSettings.logoUrl || undefined}
          menuItems={headerMenuItems}
          availableMenus={availableMenus}
          settings={settings?.headerSettings}
        />
      </div>

      {/* Main Page Content */}
      <main className="flex-1">{children}</main>

      {/* Cart Drawer */}
      <CartDrawer />

      {/* Footer */}
      <div
        data-section-id="footer"
        onClick={() => {
          window.parent.postMessage({ type: 'AURA_SECTION_SELECTED', sectionId: 'footer' }, '*');
        }}
        className="cursor-pointer relative z-40"
      >
        <StorefrontFooter
          storeName={storeSettings.storeName}
          storeEmail={storeSettings.storeEmail}
          footerMenuItems={footerMenuItems}
          availableMenus={availableMenus}
          settings={settings?.footerSettings}
        />
      </div>
    </div>
  );
}
