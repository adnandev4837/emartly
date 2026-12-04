import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import prisma from '@/lib/database/prisma';
import { productService } from '@/services/productService';
import ProductForm from '@/components/admin/ProductForm';

export const revalidate = 0;

export default async function EditProductPage(
  props: {
    params: Promise<{ id: string }>;
  }
) {
  const params = await props.params;
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');
  const storeId = await resolveAdminStoreId(admin);

  const [product, categories, collections] = await Promise.all([
    productService.getById(storeId, params.id),
    prisma.category.findMany({
      where: { storeId },
      orderBy: { name: 'asc' },
      include: { children: { orderBy: { name: 'asc' } } },
    }),
    prisma.collection.findMany({
      where: { storeId },
      orderBy: { title: 'asc' },
      select: { id: true, title: true, handle: true },
    }),
  ]);

  if (!product) notFound();

  return (
    <ProductForm
      initialProduct={product}
      categories={categories}
      collections={collections}
    />
  );
}
