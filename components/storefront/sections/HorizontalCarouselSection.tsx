'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import StorefrontLink from '../StorefrontLink';
import { ChevronLeft, ChevronRight, ArrowRight, Tag } from 'lucide-react';
import { formatPrice } from '@/lib/utilities';

export interface CarouselItem {
  id?: string;
  type?: string;
  image?: string;
  imageUrl?: string;
  heading?: string;
  title?: string;
  description?: string;
  content?: string;
  buttonText?: string;
  buttonLink?: string;
  buttonUrl?: string;
  price?: number;
  compareAtPrice?: number | null;
  vendor?: string;
  handle?: string;
  count?: number;
  settings?: Record<string, any>;
  [key: string]: any;
}

export interface HorizontalCarouselSectionProps {
  settings?: {
    sourceType?: 'custom' | 'products' | 'collections' | string;
    collectionHandle?: string;
    itemsLimit?: number;
    showPrice?: boolean;
    heading?: string;
    subheading?: string;
    description?: string;
    paddingY?: string;
    gap?: string;
    cardWidth?: string;
    imageHeight?: string;
    aspectRatio?: string;
    borderRadius?: string;
    contentAlignment?: 'left' | 'center' | 'right' | string;
    bgColor?: string;
    cardBgColor?: string;
    textColor?: string;
    showArrows?: boolean;
    showScrollbar?: boolean;
    [key: string]: any;
  };
  blocks?: CarouselItem[] | string;
  initialProducts?: any[];
  initialCollections?: any[];
}

export default function HorizontalCarouselSection({
  settings = {},
  blocks,
  initialProducts = [],
  initialCollections = [],
}: HorizontalCarouselSectionProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [isMouseDown, setIsMouseDown] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollStartLeft, setScrollStartLeft] = useState(0);
  const [hasDragged, setHasDragged] = useState(false);

  // Dynamic fetched data for products/collections mode
  const [fetchedItems, setFetchedItems] = useState<CarouselItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Extract settings
  const sourceType = settings.sourceType || 'custom';
  const collectionHandle = settings.collectionHandle || 'all';
  const itemsLimit = Number(settings.itemsLimit) || 8;
  const showPrice = settings.showPrice !== false;

  const heading = settings.heading || 'Curated Highlights';
  const subheading = settings.subheading || 'Explore Collections';
  const description = settings.description || '';
  const paddingY = settings.paddingY || 'py-16';
  const gap = settings.gap || 'gap-6';
  const cardWidth = settings.cardWidth || 'w-[320px]';
  const imageHeight = settings.imageHeight || 'h-64';
  const aspectRatio = settings.aspectRatio || 'aspect-4/3';
  const borderRadius = settings.borderRadius || 'rounded-2xl';
  const contentAlignment = settings.contentAlignment || 'left';
  const bgColor = settings.bgColor || '#FFFFFF';
  const cardBgColor = settings.cardBgColor || '#F9FAFB';
  const textColor = settings.textColor || '#111827';
  const showArrows = settings.showArrows !== false;
  const showScrollbar = settings.showScrollbar === true;

  // Parse custom blocks safely
  let customBlocks: CarouselItem[] = [];
  if (Array.isArray(blocks)) {
    customBlocks = blocks;
  } else if (typeof blocks === 'string') {
    try {
      customBlocks = JSON.parse(blocks);
    } catch {
      customBlocks = [];
    }
  }

  // Fetch dynamic items if sourceType is products or collections
  useEffect(() => {
    if (sourceType === 'custom') {
      setFetchedItems([]);
      return;
    }

    let isMounted = true;
    setIsLoading(true);

    const queryParams = new URLSearchParams({
      sourceType,
      collectionHandle,
      limit: String(itemsLimit),
    });

    fetch(`/api/storefront/carousel-data?${queryParams.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (isMounted && data.success && Array.isArray(data.items)) {
          setFetchedItems(data.items);
        }
      })
      .catch((err) => {
        console.error('Failed to load carousel data:', err);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [sourceType, collectionHandle, itemsLimit]);

  // Determine active display items
  let displayItems: CarouselItem[] = [];

  if (sourceType === 'products' || sourceType === 'collections') {
    if (fetchedItems.length > 0) {
      displayItems = fetchedItems;
    } else if (sourceType === 'products' && initialProducts.length > 0) {
      displayItems = initialProducts.slice(0, itemsLimit).map((p) => {
        const firstVariant = p.variants?.[0] || {};
        return {
          id: p.id,
          type: 'product',
          title: p.title,
          heading: p.title,
          handle: p.handle,
          vendor: p.vendor || 'AURA',
          image: p.featuredImage || p.images?.[0]?.url,
          price: Number(firstVariant.price) || 0,
          compareAtPrice: firstVariant.compareAtPrice ? Number(firstVariant.compareAtPrice) : null,
          buttonText: 'View Object',
          buttonLink: `/products/${p.handle}`,
        };
      });
    } else if (sourceType === 'collections' && initialCollections.length > 0) {
      displayItems = initialCollections.slice(0, itemsLimit).map((c) => ({
        id: c.id,
        type: 'collection',
        title: c.title,
        heading: c.title,
        handle: c.handle,
        description: c.description || `${c._count?.products || 0} Curated Objects`,
        image: c.image || 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1000&q=80',
        buttonText: 'Explore Collection',
        buttonLink: `/collections/${c.handle}`,
      }));
    }
  } else {
    // Custom items mode
    displayItems = customBlocks;
  }

  // Fallback items if none found
  if (displayItems.length === 0 && !isLoading) {
    displayItems = [
      {
        id: 'carousel-default-1',
        type: 'custom',
        image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80',
        heading: 'Architectural Ceramics',
        description: 'Refined handcrafted vessels engineered from raw mountain stoneware glazes.',
        buttonText: 'Explore Objects',
        buttonLink: '/collections/all',
      },
      {
        id: 'carousel-default-2',
        type: 'custom',
        image: 'https://images.unsplash.com/photo-1507652313519-d4e9174996dd?auto=format&fit=crop&w=1200&q=80',
        heading: 'Precision Timepieces',
        description: 'Monochrome dials with Swiss quartz movements and brushed titanium cases.',
        buttonText: 'View Watches',
        buttonLink: '/collections/all',
      },
      {
        id: 'carousel-default-3',
        type: 'custom',
        image: 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=1200&q=80',
        heading: 'Acoustic Soundscapes',
        description: 'Tactile headphones encased in magnesium alloy and vegetable-tanned lambskin.',
        buttonText: 'Listen Now',
        buttonLink: '/collections/all',
      },
      {
        id: 'carousel-default-4',
        type: 'custom',
        image: 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1200&q=80',
        heading: 'Minimalist Lighting',
        description: 'Warm ambient illumination designed to balance stark architectural interiors.',
        buttonText: 'Discover Lamps',
        buttonLink: '/collections/all',
      },
    ];
  }

  // Check scroll positions for arrow controls
  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 4);
  }, []);

  useEffect(() => {
    checkScroll();
    const el = scrollRef.current;
    if (!el) return;

    el.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll);

    return () => {
      el.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, [checkScroll, displayItems.length]);

  // Arrow navigation
  const scroll = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const scrollAmount = Math.max(300, el.clientWidth * 0.75);
    el.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  // Mouse drag-to-scroll on desktop
  const handleMouseDown = (e: React.MouseEvent) => {
    const el = scrollRef.current;
    if (!el) return;
    setIsMouseDown(true);
    setHasDragged(false);
    setStartX(e.pageX - el.offsetLeft);
    setScrollStartLeft(el.scrollLeft);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isMouseDown) return;
    const el = scrollRef.current;
    if (!el) return;
    e.preventDefault();
    const x = e.pageX - el.offsetLeft;
    const walk = (x - startX) * 1.5;
    if (Math.abs(walk) > 5) {
      setHasDragged(true);
    }
    el.scrollLeft = scrollStartLeft - walk;
  };

  const handleMouseUpOrLeave = () => {
    setIsMouseDown(false);
  };

  // Alignment classes
  const textAlignClass =
    contentAlignment === 'center'
      ? 'text-center items-center'
      : contentAlignment === 'right'
      ? 'text-right items-end'
      : 'text-left items-start';

  const btnAlignClass =
    contentAlignment === 'center'
      ? 'justify-center mx-auto'
      : contentAlignment === 'right'
      ? 'justify-end ml-auto'
      : 'justify-start';

  return (
    <section
      className={`relative w-full overflow-hidden transition-colors duration-300 ${paddingY}`}
      style={{ backgroundColor: bgColor, color: textColor }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header row with Title & Navigation Controls */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 sm:mb-12 gap-4">
          <div className="max-w-2xl">
            {subheading && (
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-emerald-600 block">
                  {subheading}
                </span>
                {sourceType !== 'custom' && (
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    {sourceType}
                  </span>
                )}
              </div>
            )}
            <h2 className="text-2xl sm:text-4xl font-serif font-light tracking-tight leading-tight">
              {heading}
            </h2>
            {description && (
              <p className="mt-2 text-sm sm:text-base opacity-75 max-w-xl leading-relaxed">
                {description}
              </p>
            )}
          </div>

          {/* Navigation Controls */}
          {showArrows && (
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
              <button
                type="button"
                onClick={() => scroll('left')}
                disabled={!canScrollLeft}
                aria-label="Previous carousel items"
                className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-200 ${
                  canScrollLeft
                    ? 'border-gray-300 text-gray-800 hover:bg-gray-100 hover:border-gray-400 active:scale-95 shadow-xs'
                    : 'border-gray-200 text-gray-300 opacity-40 cursor-not-allowed'
                }`}
                style={{
                  backgroundColor: canScrollLeft ? '#FFFFFF' : 'transparent',
                }}
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => scroll('right')}
                disabled={!canScrollRight}
                aria-label="Next carousel items"
                className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-200 ${
                  canScrollRight
                    ? 'border-gray-300 text-gray-800 hover:bg-gray-100 hover:border-gray-400 active:scale-95 shadow-xs'
                    : 'border-gray-200 text-gray-300 opacity-40 cursor-not-allowed'
                }`}
                style={{
                  backgroundColor: canScrollRight ? '#FFFFFF' : 'transparent',
                }}
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        {/* Carousel Scroll Container */}
        <div
          ref={scrollRef}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUpOrLeave}
          onMouseLeave={handleMouseUpOrLeave}
          className={`flex overflow-x-auto ${gap} pb-6 pt-2 scroll-smooth snap-x snap-mandatory touch-pan-x cursor-grab active:cursor-grabbing select-none ${
            showScrollbar
              ? 'scrollbar-thin scrollbar-thumb-gray-300 hover:scrollbar-thumb-gray-400 scrollbar-track-transparent'
              : 'scrollbar-none'
          }`}
          style={{
            WebkitOverflowScrolling: 'touch',
            scrollbarWidth: showScrollbar ? 'thin' : 'none',
          }}
        >
          {displayItems.map((rawItem, idx) => {
            const item = rawItem || {};
            const bs = typeof item.settings === 'object' && item.settings !== null ? item.settings : {};
            const itemImage =
              item.image ||
              item.imageUrl ||
              bs.image ||
              bs.imageUrl ||
              'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=1200&q=80';
            const itemHeading =
              item.heading || item.title || bs.heading || bs.title || `Item #${idx + 1}`;
            const itemDescription = item.description || item.content || bs.description || bs.content || '';
            const itemButtonText =
              item.buttonText || bs.buttonText || (sourceType === 'products' ? 'View Object' : 'Explore');
            const itemButtonLink =
              item.buttonLink ||
              item.buttonUrl ||
              bs.buttonLink ||
              bs.buttonUrl ||
              (item.handle
                ? sourceType === 'products'
                  ? `/products/${item.handle}`
                  : `/collections/${item.handle}`
                : '#');

            const itemPrice = item.price !== undefined ? item.price : bs.price;
            const itemCompareAtPrice =
              item.compareAtPrice !== undefined ? item.compareAtPrice : bs.compareAtPrice;
            const itemVendor = item.vendor || bs.vendor;

            return (
              <div
                key={item.id || idx}
                data-block-id={item.id}
                className={`shrink-0 ${cardWidth} max-w-[85vw] snap-start flex flex-col overflow-hidden border border-gray-100 shadow-xs hover:shadow-lg transition-all duration-300 group ${borderRadius}`}
                style={{ backgroundColor: cardBgColor }}
              >
                {/* Card Media Header */}
                <div className={`relative w-full ${imageHeight} ${aspectRatio} overflow-hidden bg-gray-100 shrink-0`}>
                  {itemImage ? (
                    <img
                      src={itemImage}
                      alt={itemHeading}
                      className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 bg-gray-50">
                      <span className="text-xs uppercase tracking-wider font-mono">No Image</span>
                    </div>
                  )}

                  {/* Vendor tag if in products mode */}
                  {sourceType === 'products' && itemVendor && (
                    <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider text-gray-800 shadow-xs">
                      {itemVendor}
                    </div>
                  )}
                </div>

                {/* Card Content Body */}
                <div className={`p-5 sm:p-6 flex-1 flex flex-col justify-between ${textAlignClass}`}>
                  <div>
                    <h3 className="text-lg sm:text-xl font-serif font-medium text-gray-900 group-hover:text-emerald-700 transition-colors leading-snug">
                      {itemHeading}
                    </h3>

                    {/* Price in product mode */}
                    {sourceType === 'products' && showPrice && itemPrice !== undefined && (
                      <div className="flex items-center gap-2 mt-1.5 font-mono text-sm">
                        <span className="font-semibold text-gray-900">
                          {formatPrice(itemPrice)}
                        </span>
                        {itemCompareAtPrice && itemCompareAtPrice > itemPrice && (
                          <span className="text-xs text-gray-400 line-through">
                            {formatPrice(itemCompareAtPrice)}
                          </span>
                        )}
                      </div>
                    )}

                    {itemDescription && (
                      <p className="mt-2 text-xs sm:text-sm text-gray-600 leading-relaxed line-clamp-3">
                        {itemDescription}
                      </p>
                    )}
                  </div>

                  {/* Call to action button */}
                  {itemButtonText && (
                    <div className={`mt-5 pt-3 flex ${btnAlignClass}`}>
                      <StorefrontLink
                        href={itemButtonLink}
                        onClick={(e) => {
                          if (hasDragged) {
                            e.preventDefault();
                          }
                        }}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gray-900 group-hover:text-emerald-600 transition-colors pb-0.5 border-b border-gray-900 group-hover:border-emerald-600"
                      >
                        <span>{itemButtonText}</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                      </StorefrontLink>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
