import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import { themeService } from '@/services/themeService';
import { collectionService } from '@/services/collectionService';
import ThemeCustomizer from '@/components/admin/customizer/ThemeCustomizer';

export const revalidate = 0;

export default async function ThemeCustomizePage(props: {
  searchParams: Promise<{ themeId?: string }>;
}) {
  const admin = await getAdminSession();
  if (!admin) {
    redirect('/admin/login');
  }
  const storeId = await resolveAdminStoreId(admin);

  const searchParams = await props.searchParams;
  const themeId = searchParams?.themeId;

  const [fullThemeData, collections] = await Promise.all([
    themeService.getFullThemeData(storeId, 'index', themeId),
    collectionService.getAll(storeId),
  ]);

  const cleanCollections = collections.map((c) => ({
    id: c.id,
    title: c.title,
    handle: c.handle,
  }));

  return <ThemeCustomizer initialThemeData={fullThemeData} collections={cleanCollections} />;
}
