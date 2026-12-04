import React from 'react';
import { redirect } from 'next/navigation';
import prisma from '@/lib/database/prisma';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import { settingsService } from '@/services/settingsService';
import { getShopifyLegalTemplates } from '@/lib/legal-templates';
import ContentManagerClient from '@/components/admin/ContentManagerClient';

export const revalidate = 0;

export default async function AdminPagesRoute() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');
  const storeId = await resolveAdminStoreId(admin);

  const [initialPages, storeSettings] = await Promise.all([
    settingsService.getPages(storeId),
    settingsService.getStoreSettings(storeId).catch(() => null),
  ]);

  const storeName = storeSettings?.storeName || 'Our Store';
  const storeEmail = storeSettings?.storeEmail || 'support@example.com';
  const storePhone = storeSettings?.storePhone || '';
  const storeAddress = [
    storeSettings?.address,
    storeSettings?.city,
    storeSettings?.state,
    storeSettings?.country,
  ]
    .filter(Boolean)
    .join(', ');

  // Ensure all 5 Shopify-standard prebuilt legal pages exist
  const legalTemplates = getShopifyLegalTemplates(
    storeName,
    storeEmail,
    storePhone,
    storeAddress
  );
  const existingHandles = new Set(initialPages.map((p) => p.handle));
  const missingLegal = legalTemplates.filter((t) => !existingHandles.has(t.handle));

  if (missingLegal.length > 0) {
    for (const tpl of missingLegal) {
      await prisma.page.upsert({
        where: { storeId_handle: { storeId, handle: tpl.handle } },
        update: {},
        create: {
          storeId,
          title: tpl.title,
          handle: tpl.handle,
          content: tpl.content,
          template: tpl.template,
          isPublished: true,
        },
      });
    }
  }

  const pages = missingLegal.length > 0 ? await settingsService.getPages(storeId) : initialPages;

  return (
    <ContentManagerClient
      initialPages={pages.map((p) => ({
        id: p.id,
        title: p.title,
        handle: p.handle,
        content: p.content,
        template: p.template,
        isPublished: p.isPublished,
      }))}
      storeName={storeName}
      storeEmail={storeEmail}
      storePhone={storePhone}
      storeAddress={storeAddress}
    />
  );
}
