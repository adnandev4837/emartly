import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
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
  if (!admin) redirect('/admin/login');

  const [collection, allProducts] = await Promise.all([
    prisma.collection.findUnique({
      where: { id: params.id },
      include: {
        products: true,
      },
    }),
    prisma.product.findMany({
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
    redirect('/admin/collections');
  }

  return <CollectionForm initialCollection={collection} allProducts={allProducts} />;
}
