import React from 'react';
import { themeService } from '@/services/themeService';
import { settingsService } from '@/services/settingsService';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';
import AnnouncementBar from '@/components/storefront/AnnouncementBar';
import StorefrontHeader from '@/components/storefront/StorefrontHeader';
import StorefrontFooter from '@/components/storefront/StorefrontFooter';
import CartDrawer from '@/components/storefront/CartDrawer';
import WhatsAppFloatingButton from '@/components/storefront/WhatsAppFloatingButton';
import prisma from '@/lib/database/prisma';
import { parseWhatsAppConfig } from '@/apps/whatsapp-chat/types';

export const revalidate = 0; // Ensure fresh theme updates reflect immediately

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const storeId = await resolveStorefrontStoreId();

  const [themeData, storeSettings, mainMenu, footerMenu, whatsappApp] = await Promise.all([
    themeService.getParsedThemeData(storeId),
    settingsService.getStoreSettings(storeId),
    settingsService.getMenuByHandle(storeId, 'main-menu'),
    settingsService.getMenuByHandle(storeId, 'footer-menu'),
    prisma.installedApp
      .findUnique({ where: { storeId_appSlug: { storeId, appSlug: 'whatsapp-chat' } }, select: { configJson: true } })
      .catch(() => null),
  ]);

  const whatsappConfig = whatsappApp ? parseWhatsAppConfig(whatsappApp.configJson) : null;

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

        {/* WhatsApp Floating Chat Button (only when whatsapp-chat app is installed) */}
        {whatsappConfig && <WhatsAppFloatingButton config={whatsappConfig} />}

        {/* Dynamic Footer */}
        <StorefrontFooter
          storeName={storeSettings.storeName}
          storeEmail={storeSettings.storeEmail}
          footerMenuItems={footerMenuItems}
          availableMenus={availableMenus}
          settings={settings.footerSettings}
        />
      </div>
  );
}
