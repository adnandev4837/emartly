import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import prisma from '@/lib/database/prisma';
import { productService } from '@/services/productService';
import ProductsTableClient from '@/components/admin/ProductsTableClient';

export const revalidate = 0;

interface AdminProductsPageProps {
  searchParams: Promise<{
    status?: string;
    search?: string;
    stockStatus?: 'inStock' | 'lowStock' | 'outOfStock' | 'all';
    vendor?: string;
    productType?: string;
    categoryId?: string;
    collectionId?: string;
    sortBy?: any;
    page?: string;
    limit?: string;
  }>;
}

export default async function AdminProductsPage(props: AdminProductsPageProps) {
  const searchParams = await props.searchParams;
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');

  const storeId = await resolveAdminStoreId(admin);
  const page = parseInt(searchParams.page || '1', 10);
  const limit = parseInt(searchParams.limit || '50', 10);

  const [result, categories, collections, allMeta] = await Promise.all([
    productService.getAll(storeId, {
      status: searchParams.status,
      search: searchParams.search,
      stockStatus: searchParams.stockStatus,
      vendor: searchParams.vendor,
      productType: searchParams.productType,
      categoryId: searchParams.categoryId,
      collectionId: searchParams.collectionId,
      sortBy: searchParams.sortBy,
      page,
      limit,
    }),
    prisma.category.findMany({
      where: { storeId },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.collection.findMany({
      where: { storeId },
      select: { id: true, title: true },
      orderBy: { title: 'asc' },
    }),
    prisma.product.findMany({
      where: { storeId },
      select: { vendor: true, productType: true },
    }),
  ]);

  const vendors = Array.from(
    new Set(allMeta.map((p) => p.vendor).filter(Boolean))
  ) as string[];

  const productTypes = Array.from(
    new Set(allMeta.map((p) => p.productType).filter(Boolean))
  ) as string[];

  return (
    <ProductsTableClient
      initialProducts={result.products}
      total={result.total}
      page={result.page}
      limit={result.limit}
      categories={categories}
      collections={collections}
      vendors={vendors}
      productTypes={productTypes}
    />
  );
}
