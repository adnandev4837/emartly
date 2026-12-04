import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import { themeService, THEME_PRESETS } from '@/services/themeService';
import OnlineStoreThemesClient, {
  ThemeLibraryItem,
} from '@/components/admin/OnlineStoreThemesClient';

export const revalidate = 0;

export default async function OnlineStoreThemesPage() {
  const admin = await getAdminSession();
  if (!admin) {
    redirect('/admin/login');
  }
  const storeId = await resolveAdminStoreId(admin);

  const rawThemes = await themeService.listThemes(storeId);

  const themes: ThemeLibraryItem[] = rawThemes.map((t) => ({
    id: t.id,
    name: t.name,
    isCurrent: t.isCurrent,
    isDraft: t.isDraft,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
    templatesCount: t._count.templates,
    versionsCount: t._count.versions,
    settings: {
      primaryColor: t.settings?.primaryColor || '#0F172A',
      secondaryColor: t.settings?.secondaryColor || '#475569',
      backgroundColor: t.settings?.backgroundColor || '#FFFFFF',
      textColor: t.settings?.textColor || '#0F172A',
      accentColor: t.settings?.accentColor || '#10B981',
      headingFont: t.settings?.headingFont || 'Inter',
      bodyFont: t.settings?.bodyFont || 'Inter',
      borderRadius: t.settings?.borderRadius || '0.5rem',
    },
  }));

  return <OnlineStoreThemesClient initialThemes={themes} presets={THEME_PRESETS} />;
}
