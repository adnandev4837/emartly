'use client';

import React from 'react';
import StorefrontLink from '../StorefrontLink';
import { ArrowRight } from 'lucide-react';

interface CollectionListProps {
  settings: {
    heading?: string;
    subheading?: string;
  };
  blocks?: Array<{
    id?: string;
    title?: string;
    collectionHandle?: string;
    image?: string;
  }>;
}

export default function CollectionListSection({ settings = {}, blocks }: CollectionListProps) {
  let items: any[] = [];
  if (Array.isArray(blocks)) {
    items = blocks;
  } else if (typeof blocks === 'string') {
    try {
      items = JSON.parse(blocks);
    } catch {
      items = [];
    }
  }

  if (items.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
      <div className="text-center max-w-2xl mx-auto mb-12">
        {settings.subheading && (
          <span className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-2 block">
            {settings.subheading}
          </span>
        )}
        <h2 className="text-2xl sm:text-3xl font-serif text-gray-900 font-normal">
          {settings.heading || 'Browse Collections'}
        </h2>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
        {items.map((rawItem, idx) => {
          const item = rawItem || {};
          const bs = typeof item.settings === 'object' && item.settings !== null ? item.settings : {};
          const title = item.title || item.heading || bs.title || bs.heading || `Collection #${idx + 1}`;
          const image = item.image || item.imageUrl || bs.image || bs.imageUrl || '';
          const handle = item.collectionHandle || item.handle || bs.collectionHandle || bs.handle || 'all';

          return (
            <StorefrontLink
              key={item.id || idx}
              href={`/collections/${handle}`}
              className="group relative h-80 rounded-xl overflow-hidden bg-gray-100 flex items-end p-6 shadow-xs hover:shadow-xl transition-all duration-300"
            >
              {image && (
                <img
                  src={image}
                  alt={title}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="relative z-10 w-full flex items-center justify-between text-white">
                <div>
                  <h3 className="text-lg font-serif font-medium">{title}</h3>
                  <span className="text-xs text-gray-300 flex items-center gap-1 mt-1">
                    Explore Products <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform" />
                  </span>
                </div>
              </div>
            </StorefrontLink>
          );
        })}
      </div>
    </section>
  );
}
