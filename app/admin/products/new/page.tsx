import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import prisma from '@/lib/database/prisma';
import ProductForm from '@/components/admin/ProductForm';

export const revalidate = 0;

export default async function NewProductPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');

  const [categories, collections] = await Promise.all([
    prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: { children: { orderBy: { name: 'asc' } } },
    }),
    prisma.collection.findMany({
      orderBy: { title: 'asc' },
      select: { id: true, title: true, handle: true },
    }),
  ]);

  return <ProductForm categories={categories} collections={collections} />;
}
