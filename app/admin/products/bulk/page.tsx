import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import prisma from '@/lib/database/prisma';
import BulkEditorClient from '@/components/admin/BulkEditorClient';

export const revalidate = 0;

interface BulkEditorPageProps {
  searchParams: Promise<{
    ids?: string;
  }>;
}

export default async function BulkEditorPage(props: BulkEditorPageProps) {
  const searchParams = await props.searchParams;
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');
  const storeId = await resolveAdminStoreId(admin);

  const productIds = searchParams.ids
    ? searchParams.ids.split(',').filter(Boolean)
    : undefined;

  const where: any = { storeId };
  if (productIds && productIds.length > 0) {
    where.id = { in: productIds };
  }

  const products = await prisma.product.findMany({
    where,
    take: 100, // limit to 100 products for performance
    include: {
      variants: {
        orderBy: { position: 'asc' },
      },
      images: {
        orderBy: { position: 'asc' },
        take: 1,
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return <BulkEditorClient initialProducts={products} />;
}
