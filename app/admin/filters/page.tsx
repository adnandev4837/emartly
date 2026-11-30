import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { settingsService } from '@/services/settingsService';
import prisma from '@/lib/database/prisma';
import StorefrontFiltersForm from '@/components/admin/StorefrontFiltersForm';

export const revalidate = 0;

export default async function AdminFiltersPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');

  const [settings, collections, products] = await Promise.all([
    settingsService.getStoreSettings(),
    prisma.collection.findMany({
      where: { status: 'ACTIVE' },
      select: {
        id: true,
        title: true,
        handle: true,
      },
      orderBy: { title: 'asc' },
    }),
    prisma.product.findMany({
      where: { status: 'ACTIVE' },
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
