import React from 'react';
import { notFound } from 'next/navigation';
import prisma from '@/lib/database/prisma';
import { isReservedTopLevelSegment } from '@/lib/stores/storePaths';
import { getStoreAccessForStoreId } from '@/lib/stores/storeAccess';
import { StorefrontRouteProvider } from '@/components/storefront/StorefrontRouteContext';
import { CartProvider } from '@/components/storefront/CartContext';
import StoreAccessBlockedView from '@/components/stores/StoreAccessBlockedView';

export const revalidate = 0;

export default async function TenantStoreLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const normalizedSlug = slug.toLowerCase();

  if (isReservedTopLevelSegment(normalizedSlug)) {
    notFound();
  }

  const store = await prisma.store.findUnique({
    where: { slug: normalizedSlug },
    select: {
      id: true,
      name: true,
      slug: true,
    },
  });

  if (!store) {
    notFound();
  }

  const { access } = await getStoreAccessForStoreId(store.id);
  if (!access.allowed) {
    return (
      <StoreAccessBlockedView
        mode="storefront"
        access={access}
        storeName={store.name}
        storeSlug={store.slug}
      />
    );
  }

  return (
    <StorefrontRouteProvider slug={store.slug}>
      <CartProvider>{children}</CartProvider>
    </StorefrontRouteProvider>
  );
}
