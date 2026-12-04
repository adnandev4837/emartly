import React from 'react';
import prisma from '@/lib/database/prisma';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';
import ProductCard from '../ProductCard';

interface SearchResultsProps {
  settings: {
    columnsDesktop?: number | string;
  };
  cardStyle?: any;
  query?: string;
  storeId?: string;
}

export default async function SearchResultsSection({
  settings,
  cardStyle,
  query = '',
  storeId: propStoreId,
}: SearchResultsProps) {
  const storeId = propStoreId || (await resolveStorefrontStoreId());
  const products = query.trim()
    ? await prisma.product.findMany({
        where: {
          storeId,
          status: 'ACTIVE',
          OR: [
            { title: { contains: query, mode: 'insensitive' } },
            { description: { contains: query, mode: 'insensitive' } },
            { vendor: { contains: query, mode: 'insensitive' } },
          ],
        },
        include: { variants: true, images: true },
      })
    : [];

  const cols = Number(settings.columnsDesktop) || 4;
  const gridClass =
    cols === 3 ? 'sm:grid-cols-2 lg:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4';

  if (!query) {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-gray-500 text-sm">
        Enter a keyword above to search our products.
      </section>
    );
  }

  if (products.length === 0) {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
        <h2 className="text-xl font-serif text-gray-900 mb-2">No Results Found</h2>
        <p className="text-xs text-gray-500">
          We couldn&apos;t find any objects matching &quot;{query}&quot;. Try exploring our full collection.
        </p>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <p className="text-xs text-gray-500 mb-6 uppercase tracking-wider">
        Found {products.length} {products.length === 1 ? 'object' : 'objects'} for &quot;{query}&quot;
      </p>
      <div className={`grid grid-cols-2 ${gridClass} gap-6`}>
        {products.map((p) => (
          <ProductCard key={p.id} product={p} cardStyle={cardStyle} />
        ))}
      </div>
    </section>
  );
}
