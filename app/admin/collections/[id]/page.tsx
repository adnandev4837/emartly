import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import { buildAdminPath } from '@/lib/stores/storePaths';
import prisma from '@/lib/database/prisma';
import CollectionForm from '@/components/admin/CollectionForm';

export const revalidate = 0;

export default async function EditCollectionPage(
  props: {
    params: Promise<{ id: string }>;
  }
) {
  const params = await props.params;
  const admin = await getAdminSession();
  if (!admin) redirect('/login');
  const storeId = await resolveAdminStoreId(admin);

  const [collection, allProducts] = await Promise.all([
    prisma.collection.findFirst({
      where: { id: params.id, storeId },
      include: {
        products: true,
      },
    }),
    prisma.product.findMany({
      where: { storeId },
      select: {
        id: true,
        title: true,
        vendor: true,
        productType: true,
        tags: true,
        variants: {
          select: {
            price: true,
            inventoryQuantity: true,
          },
        },
      },
      orderBy: { title: 'asc' },
    }),
  ]);

  if (!collection) notFound();
  if (collection.handle === 'uncategorized') {
    redirect(buildAdminPath(admin.storeSlug, '/admin/collections'));
  }

  return <CollectionForm initialCollection={collection} allProducts={allProducts} />;
}
