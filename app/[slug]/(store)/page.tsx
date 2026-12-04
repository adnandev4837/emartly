import React from 'react';
import { themeService } from '@/services/themeService';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';
import DynamicSectionRenderer from '@/components/storefront/DynamicSectionRenderer';

export const revalidate = 0; // Always fresh from DB

export default async function HomePage() {
  const storeId = await resolveStorefrontStoreId();
  const themeData = await themeService.getParsedThemeData(storeId);
  const { sections, settings } = themeData;

  return (
    <div className="w-full">
      {sections.map((section) => (
        <DynamicSectionRenderer
          key={section.id}
          section={section}
          cardStyle={settings.productCardStyle}
        />
      ))}
    </div>
  );
}
