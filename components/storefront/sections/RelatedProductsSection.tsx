import React from 'react';
import prisma from '@/lib/database/prisma';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';
import ProductCard from '../ProductCard';

interface RelatedProductsProps {
  settings: {
    heading?: string;
    productsToShow?: number;
    columnsDesktop?: number | string;
  };
  cardStyle?: any;
  currentProductId?: string;
  storeId?: string;
}

export default async function RelatedProductsSection({
  settings,
  cardStyle,
  currentProductId,
  storeId: propStoreId,
}: RelatedProductsProps) {
  const storeId = propStoreId || (await resolveStorefrontStoreId());
  const take = Number(settings.productsToShow) || 4;

  const products = await prisma.product.findMany({
    where: {
      storeId,
      id: currentProductId ? { not: currentProductId } : undefined,
      status: 'ACTIVE',
    },
    take,
    include: {
      variants: true,
      images: true,
    },
  });

  if (products.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-gray-100">
      <h2 className="text-2xl sm:text-3xl font-serif text-gray-900 font-normal mb-8">
        {settings.heading || 'You May Also Appreciate'}
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} cardStyle={cardStyle} />
        ))}
      </div>
    </section>
  );
}
