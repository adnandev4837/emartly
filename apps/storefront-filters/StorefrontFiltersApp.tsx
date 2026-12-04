import React from 'react';
import { settingsService } from '@/services/settingsService';
import prisma from '@/lib/database/prisma';
import StorefrontFiltersForm from '@/components/admin/StorefrontFiltersForm';

export default async function StorefrontFiltersApp({ storeId }: { storeId: string }) {
  const [settings, collections, products] = await Promise.all([
    settingsService.getStoreSettings(storeId),
    prisma.collection.findMany({
      where: { storeId, status: 'ACTIVE' },
      select: {
        id: true,
        title: true,
        handle: true,
      },
      orderBy: { title: 'asc' },
    }),
    prisma.product.findMany({
      where: { storeId, status: 'ACTIVE' },
      select: {
        id: true,
        title: true,
        vendor: true,
        featuredImage: true,
        images: { take: 1, select: { url: true } },
        variants: {
          take: 1,
          select: { price: true },
        },
      },
      orderBy: { title: 'asc' },
    }),
  ]);

  return (
    <StorefrontFiltersForm
      initialSettings={settings}
      availableCollections={collections}
      availableProducts={products}
    />
  );
}
