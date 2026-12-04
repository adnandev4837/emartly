import React from 'react';
import prisma from '@/lib/database/prisma';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';
import ProductCard from '../ProductCard';

interface CollectionGridProps {
  settings: {
    columnsDesktop?: number | string;
    productsPerPage?: number;
    enableSorting?: boolean;
  };
  cardStyle?: any;
  collectionId?: string;
  collectionHandle?: string;
  storeId?: string;
}

export default async function CollectionGridSection({
  settings,
  cardStyle,
  collectionId,
  collectionHandle,
  storeId: propStoreId,
}: CollectionGridProps) {
  const storeId = propStoreId || (await resolveStorefrontStoreId());
  const take = Number(settings.productsPerPage) || 12;

  let products: any[] = [];

  if (collectionHandle && collectionHandle !== 'all') {
    const coll = await prisma.collection.findUnique({
      where: { storeId_handle: { storeId, handle: collectionHandle } },
      include: {
        products: {
          take,
          orderBy: { position: 'asc' },
          include: {
            product: {
              include: { variants: true, images: true },
            },
          },
        },
      },
    });
    products = coll?.products.map((cp) => cp.product) || [];
  } else {
    products = await prisma.product.findMany({
      where: { storeId, status: 'ACTIVE' },
      take,
      orderBy: { createdAt: 'desc' },
      include: { variants: true, images: true },
    });
  }

  const cols = Number(settings.columnsDesktop) || 3;
  const gridClass =
    cols === 2
      ? 'sm:grid-cols-2'
      : cols === 4
      ? 'sm:grid-cols-2 lg:grid-cols-4'
      : 'sm:grid-cols-2 lg:grid-cols-3';

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className={`grid grid-cols-2 ${gridClass} gap-6 sm:gap-8`}>
        {products.map((p) => (
          <ProductCard key={p.id} product={p} cardStyle={cardStyle} />
        ))}
      </div>
    </section>
  );
}
