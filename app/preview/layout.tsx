import React from 'react';
import { themeService } from '@/services/themeService';
import { settingsService } from '@/services/settingsService';
import { CartProvider } from '@/components/storefront/CartContext';
import PreviewStorefrontShell from '@/components/storefront/PreviewStorefrontShell';

export const revalidate = 0;

export default async function PreviewLayout({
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

  return (
    <CartProvider>
      <PreviewStorefrontShell
        storeSettings={storeSettings}
        headerMenuItems={headerMenuItems}
        footerMenuItems={footerMenuItems}
        initialSettings={settings}
      >
        {children}
      </PreviewStorefrontShell>
    </CartProvider>
  );
}
