import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import prisma from '@/lib/database/prisma';
import { productService } from '@/services/productService';
import { AdminPageHeader, AdminBadge } from '@/components/admin/ui';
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

  const page = parseInt(searchParams.page || '1', 10);
  const limit = parseInt(searchParams.limit || '50', 10);

  const [result, categories, collections, allMeta] = await Promise.all([
    productService.getAll({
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
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.collection.findMany({
      select: { id: true, title: true },
      orderBy: { title: 'asc' },
    }),
    prisma.product.findMany({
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
    <div className="space-y-6">
      {/* Page Header */}
      <AdminPageHeader
        title="Products"
        subtitle="Manage product catalog, inventory levels, variant pricing, and collections."
        badge={
          <AdminBadge tone="neutral" size="sm">
            {result.total} items
          </AdminBadge>
        }
      />

      {/* Main Interactive Table & Filter System */}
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
    </div>
  );
}
