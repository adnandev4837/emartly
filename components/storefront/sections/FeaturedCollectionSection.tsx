import React from 'react';
import StorefrontLink from '../StorefrontLink';
import prisma from '@/lib/database/prisma';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';
import ProductCard from '../ProductCard';
import { ArrowRight } from 'lucide-react';

interface FeaturedCollectionProps {
  settings: {
    heading?: string;
    subheading?: string;
    collectionHandle?: string;
    productsToShow?: number;
    columnsDesktop?: number | string;
    showViewAll?: boolean;
  };
  cardStyle?: any;
  storeId?: string;
}

export default async function FeaturedCollectionSection({
  settings,
  cardStyle,
  storeId: propStoreId,
}: FeaturedCollectionProps) {
  const storeId = propStoreId || (await resolveStorefrontStoreId());
  const collectionHandle = settings.collectionHandle || 'bestsellers';
  const productsToShow = Number(settings.productsToShow) || 4;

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
    cols === 2
      ? 'sm:grid-cols-2'
      : cols === 3
      ? 'sm:grid-cols-2 lg:grid-cols-3'
      : 'sm:grid-cols-2 lg:grid-cols-4';

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 pb-4 border-b border-gray-100">
        <div>
          {settings.subheading && (
            <span className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-1.5 block">
              {settings.subheading}
            </span>
          )}
          <h2 className="text-2xl sm:text-3xl font-serif text-gray-900 font-normal">
            {settings.heading || collection?.title || 'Featured Collection'}
          </h2>
        </div>

        {settings.showViewAll !== false && (
          <StorefrontLink
            href={`/collections/${collectionHandle}`}
            className="mt-4 sm:mt-0 text-xs font-semibold uppercase tracking-wider text-gray-900 hover:text-gray-600 flex items-center gap-1.5 group transition-colors"
          >
            Explore Collection
            <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
          </StorefrontLink>
        )}
      </div>

      {/* Grid */}
      <div className={`grid grid-cols-2 ${gridColsClass} gap-x-4 gap-y-10 sm:gap-x-6 sm:gap-y-12`}>
        {products.map((product) => (
          <ProductCard key={product.id} product={product} cardStyle={cardStyle} />
        ))}
      </div>
    </section>
  );
}
