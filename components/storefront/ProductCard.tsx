'use client';

import React, { useState } from 'react';
import StorefrontLink from './StorefrontLink';
import Image from 'next/image';
import { useCart } from './CartContext';
import { formatPrice } from '@/lib/utilities';
import { Star, ShoppingBag, Check } from 'lucide-react';

interface ProductCardProps {
  product: {
    id: string;
    title: string;
    handle: string;
    vendor?: string | null;
    featuredImage?: string | null;
    rating?: number;
    reviewCount?: number;
    images?: Array<{ url: string }>;
    variants?: Array<{
      id: string;
      price: number;
      compareAtPrice?: number | null;
      inventoryQuantity: number;
    }>;
  };
  cardStyle?: {
    imageRatio?: 'square' | 'portrait' | 'landscape';
    showVendor?: boolean;
    showRating?: boolean;
    showQuickAdd?: boolean;
  };
}

export default function ProductCard({ product, cardStyle }: ProductCardProps) {
  const { addToCart } = useCart();
  const [isAdding, setIsAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const primaryVariant = product.variants && product.variants[0];
  const price = primaryVariant?.price ?? 0;
  const compareAtPrice = primaryVariant?.compareAtPrice;
  const isOnSale = compareAtPrice && compareAtPrice > price;

  const primaryImage = product.featuredImage || product.images?.[0]?.url || '/placeholder.png';
  const secondaryImage = product.images?.[1]?.url || primaryImage;

  const ratioClass =
    cardStyle?.imageRatio === 'square'
      ? 'aspect-square'
      : cardStyle?.imageRatio === 'landscape'
      ? 'aspect-[4/3]'
      : 'aspect-[3/4]'; // Default portrait

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!primaryVariant) return;

    setIsAdding(true);
    try {
      await addToCart(primaryVariant.id, 1);
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } catch (e) {
      console.error(e);
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <div
      className="group relative flex flex-col"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Image container */}
      <div
        className={`relative w-full ${ratioClass} bg-gray-100 rounded-xl overflow-hidden mb-3 border border-gray-100/80 transition-all duration-300 group-hover:shadow-md`}
      >
        <StorefrontLink href={`/products/${product.handle}`} className="block w-full h-full relative">
          <Image
            src={isHovered && secondaryImage ? secondaryImage : primaryImage}
            alt={product.title}
            fill
            sizes="(max-width: 768px) 50vw, (max-width: 1200px) 25vw, 300px"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
        </StorefrontLink>

        {/* Badges */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1 z-10">
          {isOnSale && (
            <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded tracking-wider uppercase shadow-sm">
              Sale
            </span>
          )}
        </div>

        {/* Quick Add Overlay Button */}
        {cardStyle?.showQuickAdd !== false && primaryVariant && (
          <div className="absolute inset-x-3 bottom-3 z-10 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
            <button
              onClick={handleQuickAdd}
              disabled={isAdding || primaryVariant.inventoryQuantity === 0}
              className="w-full py-2.5 bg-white/95 backdrop-blur-sm text-gray-900 text-xs font-semibold rounded-lg shadow hover:bg-black hover:text-white flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
            >
              {added ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" /> Added to Bag
                </>
              ) : isAdding ? (
                'Adding...'
              ) : primaryVariant.inventoryQuantity === 0 ? (
                'Sold Out'
              ) : (
                <>
                  <ShoppingBag className="w-3.5 h-3.5" /> Quick Add
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {/* Product metadata */}
      <div className="flex-1 flex flex-col">
        {cardStyle?.showVendor !== false && product.vendor && (
          <span className="text-[11px] font-medium tracking-wider text-gray-400 uppercase mb-1">
            {product.vendor}
          </span>
        )}

        <h3 className="text-sm font-medium text-gray-900 group-hover:text-gray-600 transition-colors line-clamp-1 mb-1.5">
          <StorefrontLink href={`/products/${product.handle}`}>{product.title}</StorefrontLink>
        </h3>

        {/* Ratings */}
        {cardStyle?.showRating !== false && (
          <div className="flex items-center gap-1 mb-1.5">
            <div className="flex text-amber-400">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-3 h-3 ${
                    i < Math.round(product.rating || 5)
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-gray-200'
                  }`}
                />
              ))}
            </div>
            {product.reviewCount ? (
              <span className="text-[11px] text-gray-400">({product.reviewCount})</span>
            ) : null}
          </div>
        )}

        {/* Price */}
        <div className="flex items-center gap-2 mt-auto">
          <span className="text-sm font-semibold text-gray-900">{formatPrice(price)}</span>
          {isOnSale && (
            <span className="text-xs text-gray-400 line-through">
              {formatPrice(compareAtPrice!)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
