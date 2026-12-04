import React from 'react';
import prisma from '@/lib/database/prisma';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';
import ProductCard from '../ProductCard';

interface ProductGridProps {
  settings: {
    heading?: string;
    subheading?: string;
    collectionHandle?: string;
    productsToShow?: number;
    columnsDesktop?: number | string;
  };
  cardStyle?: any;
  storeId?: string;
}

export default async function ProductGridSection({
  settings,
  cardStyle,
  storeId: propStoreId,
}: ProductGridProps) {
  const storeId = propStoreId || (await resolveStorefrontStoreId());
  const collectionHandle = settings.collectionHandle || 'all';
  const productsToShow = Number(settings.productsToShow) || 8;

  const collection = await prisma.collection.findUnique({
    where: { storeId_handle: { storeId, handle: collectionHandle } },
    include: {
      products: {
        take: productsToShow,
        orderBy: { position: 'asc' },
        include: {
          product: {
            include: {
              variants: true,
              images: true,
            },
          },
        },
      },
    },
  });

  const products = collection?.products.map((cp) => cp.product) || [];
  if (products.length === 0) return null;

  const cols = Number(settings.columnsDesktop) || 4;
  const gridColsClass =
    cols === 3
      ? 'sm:grid-cols-2 lg:grid-cols-3'
      : 'sm:grid-cols-2 lg:grid-cols-4';

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="text-center max-w-xl mx-auto mb-12">
        {settings.subheading && (
          <span className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2 block">
            {settings.subheading}
          </span>
        )}
        <h2 className="text-2xl sm:text-3xl font-serif text-gray-900 font-normal">
          {settings.heading || 'Complete Studio Catalog'}
        </h2>
      </div>

      <div className={`grid grid-cols-2 ${gridColsClass} gap-x-4 gap-y-10 sm:gap-x-6 sm:gap-y-12`}>
        {products.map((product) => (
          <ProductCard key={product.id} product={product} cardStyle={cardStyle} />
        ))}
      </div>
    </section>
  );
}
