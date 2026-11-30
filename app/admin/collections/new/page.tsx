import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import prisma from '@/lib/database/prisma';
import CollectionForm from '@/components/admin/CollectionForm';

export const revalidate = 0;

export default async function NewCollectionPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');

  const allProducts = await prisma.product.findMany({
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
  });

  return <CollectionForm allProducts={allProducts} />;
}
