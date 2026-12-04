import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import prisma from '@/lib/database/prisma';
import AppsLibraryClient from '@/components/admin/AppsLibraryClient';

export const revalidate = 0;

export default async function AdminAppsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');
  const storeId = await resolveAdminStoreId(admin);

  const installedApps = await prisma.installedApp.findMany({
    where: { storeId },
    select: { appSlug: true },
    orderBy: { installedAt: 'asc' },
  });

  return (
    <AppsLibraryClient installedSlugs={installedApps.map((a) => a.appSlug)} />
  );
}
