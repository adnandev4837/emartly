import React from 'react';
import { themeService } from '@/services/themeService';
import { settingsService } from '@/services/settingsService';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';
import PreviewStorefrontShell from '@/components/storefront/PreviewStorefrontShell';

export const revalidate = 0;

export default async function PreviewLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const storeId = await resolveStorefrontStoreId();
  const [themeData, storeSettings, mainMenu, footerMenu] = await Promise.all([
    themeService.getParsedThemeData(storeId),
    settingsService.getStoreSettings(storeId),
    settingsService.getMenuByHandle(storeId, 'main-menu'),
    settingsService.getMenuByHandle(storeId, 'footer-menu'),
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
      <PreviewStorefrontShell
        storeSettings={storeSettings}
        headerMenuItems={headerMenuItems}
        footerMenuItems={footerMenuItems}
        initialSettings={settings}
      >
        {children}
      </PreviewStorefrontShell>
  );
}
