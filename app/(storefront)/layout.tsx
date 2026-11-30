import React from 'react';
import { themeService } from '@/services/themeService';
import { settingsService } from '@/services/settingsService';
import { CartProvider } from '@/components/storefront/CartContext';
import AnnouncementBar from '@/components/storefront/AnnouncementBar';
import StorefrontHeader from '@/components/storefront/StorefrontHeader';
import StorefrontFooter from '@/components/storefront/StorefrontFooter';
import CartDrawer from '@/components/storefront/CartDrawer';

export const revalidate = 0; // Ensure fresh theme updates reflect immediately

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [themeData, storeSettings, mainMenu, footerMenu] = await Promise.all([
    themeService.getParsedThemeData(),
    settingsService.getStoreSettings(),
    settingsService.getMenuByHandle('main-menu'),
    settingsService.getMenuByHandle('footer-menu'),
  ]);

  const { settings } = themeData;

  const headerMenuItems =
    mainMenu?.items.map((i) => ({
      id: i.id,
      title: i.title,
      url: i.url,
    })) || [];

  const footerMenuItems =
    footerMenu?.items.map((i) => ({
      id: i.id,
      title: i.title,
      url: i.url,
    })) || [];

  const availableMenus = {
    'main-menu': headerMenuItems,
    'footer-menu': footerMenuItems,
  };

  return (
    <CartProvider>
      <div className="min-h-screen flex flex-col bg-white">
        {/* Dynamic Announcement Bar */}
        <AnnouncementBar settings={settings.announcementSettings} />

        {/* Dynamic Header */}
        <StorefrontHeader
          storeName={storeSettings.storeName}
          logoUrl={storeSettings.logoUrl || undefined}
          menuItems={headerMenuItems}
          availableMenus={availableMenus}
          settings={settings.headerSettings}
        />

        {/* Main Content */}
        <main className="flex-1">{children}</main>

        {/* Cart Drawer */}
        <CartDrawer />

        {/* Dynamic Footer */}
        <StorefrontFooter
          storeName={storeSettings.storeName}
          storeEmail={storeSettings.storeEmail}
          footerMenuItems={footerMenuItems}
          availableMenus={availableMenus}
          settings={settings.footerSettings}
        />
      </div>
    </CartProvider>
  );
}
