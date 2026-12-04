import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import prisma from '@/lib/database/prisma';
import { getAppBySlug } from '@/apps/registry';
import StorefrontFiltersApp from '@/apps/storefront-filters/StorefrontFiltersApp';
import WhatsAppChatApp from '@/apps/whatsapp-chat/WhatsAppChatApp';
import InstallAppPrompt from '@/components/admin/InstallAppPrompt';

export const revalidate = 0;

export default async function AdminAppRunnerPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');
  const storeId = await resolveAdminStoreId(admin);

  const { slug } = await params;
  const appDef = getAppBySlug(slug);
  if (!appDef) {
    notFound();
  }

  const installedRecord = await prisma.installedApp.findUnique({
    where: { storeId_appSlug: { storeId, appSlug: slug } },
    select: { id: true },
  });

  if (!installedRecord) {
    return (
      <InstallAppPrompt
        slug={appDef.slug}
        name={appDef.name}
        description={appDef.description}
      />
    );
  }

  switch (slug) {
    case 'storefront-filters':
      return <StorefrontFiltersApp storeId={storeId} />;
    case 'whatsapp-chat':
      return <WhatsAppChatApp storeId={storeId} />;
    default:
      notFound();
  }
}
