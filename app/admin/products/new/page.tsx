import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import prisma from '@/lib/database/prisma';
import ProductForm from '@/components/admin/ProductForm';

export const revalidate = 0;

export default async function NewProductPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');
  const storeId = await resolveAdminStoreId(admin);

  const [categories, collections] = await Promise.all([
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

  return <ProductForm categories={categories} collections={collections} />;
}
