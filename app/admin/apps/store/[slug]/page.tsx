import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import prisma from '@/lib/database/prisma';
import { getAppBySlug } from '@/apps/registry';
import AppStoreListingClient from '@/components/admin/AppStoreListingClient';

export const revalidate = 0;

export default async function AdminAppStoreDetailPage({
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

  return (
    <AppStoreListingClient
      app={appDef}
      initiallyInstalled={!!installedRecord}
    />
  );
}
