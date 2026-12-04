'use client';

import React, { useState } from 'react';
import StorefrontLink from '../StorefrontLink';
import { Star, ShieldCheck, Truck, RefreshCw, ChevronDown, ChevronRight } from 'lucide-react';
import { useCart } from '../CartContext';
import ProductGallery from '../ProductGallery';

interface ProductInfoProps {
  settings: {
    showBreadcrumbs?: boolean;
    showVendor?: boolean;
    showRating?: boolean;
    showSku?: boolean;
    enableStickyBuy?: boolean;
  };
  blocks?: Array<{
    id?: string;
    blockType?: string;
    customText?: string;
    content?: string;
    metafieldKey?: string;
    metafieldDisplay?: string;
  }>;
  product?: any; // Dynamic product injected from page context
}

export default function ProductInformationSection({
  settings,
  blocks,
  product: contextProduct,
}: ProductInfoProps) {
  const { addToCart } = useCart();
  const [openTab, setOpenTab] = useState<string | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  // Fallback demo product if viewed directly in customizer without context
  const product = contextProduct || {
    id: 'sample-p1',
    title: 'Aura Minimal Ceramic Chronograph 01',
    vendor: 'Studio Aura',
    rating: 4.9,
    reviewCount: 38,
    description: 'High-density architectural ceramic timepiece with anti-reflective sapphire crystal, precision Swiss movement, and vegetable-tanned leather strap.',
    images: [
      { id: 'img-1', url: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=1200&q=80' },
      { id: 'img-2', url: 'https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1200&q=80' },
    ],
    variants: [
      { id: 'v-1', title: 'Matte Obsidian / 40mm', price: 295.0, compareAtPrice: 350.0, availableForSale: true },
      { id: 'v-2', title: 'Bone White / 40mm', price: 295.0, compareAtPrice: null, availableForSale: true },
    ],
  };

  const selectedVariant =
    product.variants?.find((v: any) => v.id === selectedVariantId) ||
    product.variants?.[0] || {
      id: 'default',
      price: 295.0,
      compareAtPrice: 350.0,
      title: 'Default Edition',
    };

  const handleAddToCart = async () => {
    try {
      await addToCart(selectedVariant.id || product.id, quantity);
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    } catch {
      // Handled in context
    }
  };

  const productBlocks = blocks || [
    { id: 'b1', blockType: 'title' },
    { id: 'b2', blockType: 'price' },
    { id: 'b3', blockType: 'variants' },
    { id: 'b4', blockType: 'buy_buttons' },
    { id: 'b5', blockType: 'description' },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {settings.showBreadcrumbs !== false && (
        <nav className="flex items-center space-x-2 text-xs text-gray-400 mb-8">
          <StorefrontLink href="/" className="hover:text-gray-900 transition-colors">
            Home
          </StorefrontLink>
          <ChevronRight className="w-3.5 h-3.5" />
          <StorefrontLink href="/collections/all" className="hover:text-gray-900 transition-colors">
            Catalog
          </StorefrontLink>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-gray-900 font-medium truncate">{product.title}</span>
        </nav>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">
        {/* Left: Gallery */}
        <ProductGallery images={product.images || []} title={product.title} />

        {/* Right: Information Blocks */}
        <div className="space-y-6">
          {productBlocks.map((block) => {
            switch (block.blockType) {
              case 'title':
                return (
                  <div key={block.id}>
                    {settings.showVendor !== false && product.vendor && (
                      <span className="text-xs font-semibold uppercase tracking-widest text-gray-400 mb-1.5 block">
                        {product.vendor}
                      </span>
                    )}
                    <h1 className="text-2xl sm:text-4xl font-serif font-normal text-gray-900 leading-tight">
                      {product.title}
                    </h1>

                    {settings.showRating !== false && (
                      <div className="flex items-center gap-2 mt-2">
                        <div className="flex text-amber-400">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${
                                i < Math.round(product.rating || 5)
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-gray-200'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-xs text-gray-500">
                          {product.rating || 5.0} ({product.reviewCount || 24} reviews)
                        </span>
                      </div>
                    )}
                  </div>
                );

              case 'price':
                return (
                  <div key={block.id} className="flex items-baseline gap-3">
                    <span className="text-2xl font-serif font-normal text-gray-900">
                      ${Number(selectedVariant.price).toFixed(2)}
                    </span>
                    {selectedVariant.compareAtPrice && (
                      <span className="text-sm text-gray-400 line-through">
                        ${Number(selectedVariant.compareAtPrice).toFixed(2)}
                      </span>
                    )}
                    {selectedVariant.compareAtPrice && (
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-amber-100 text-amber-800">
                        Save $
                        {(
                          Number(selectedVariant.compareAtPrice) -
                          Number(selectedVariant.price)
                        ).toFixed(0)}
                      </span>
                    )}
                  </div>
                );

              case 'variants':
                if (!product.variants || product.variants.length <= 1) return null;
                return (
                  <div key={block.id} className="space-y-3">
                    <label className="text-xs font-semibold uppercase tracking-wider text-gray-700 block">
                      Select Edition
                    </label>
                    <div className="flex flex-wrap gap-2">
                      {product.variants.map((v: any) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSelectedVariantId(v.id)}
                          className={`px-3.5 py-2 text-xs rounded-md border transition-all ${
                            (selectedVariantId || product.variants[0].id) === v.id
                              ? 'border-gray-900 bg-gray-900 text-white font-medium'
                              : 'border-gray-200 text-gray-700 hover:border-gray-400 bg-white'
                          }`}
                        >
                          {v.title}
                        </button>
                      ))}
                    </div>
                  </div>
                );

              case 'buy_buttons':
                return (
                  <div key={block.id} className="space-y-3 pt-2">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center border border-gray-300 rounded-md">
                        <button
                          type="button"
                          onClick={() => setQuantity(Math.max(1, quantity - 1))}
                          className="px-3 py-2 text-gray-600 hover:text-black text-sm"
                        >
                          -
                        </button>
                        <span className="px-3 py-2 text-xs font-semibold text-gray-900">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuantity(quantity + 1)}
                          className="px-3 py-2 text-gray-600 hover:text-black text-sm"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={handleAddToCart}
                        className={`flex-1 py-3 px-6 rounded-md font-semibold text-xs tracking-wider uppercase transition-colors shadow-xs ${
                          added
                            ? 'bg-emerald-700 text-white'
                            : 'bg-gray-950 text-white hover:bg-gray-800'
                        }`}
                      >
                        {added ? 'Added to Bag ✓' : 'Add to Bag'}
                      </button>
                    </div>

                    <StorefrontLink
                      href="/checkout"
                      className="block w-full text-center py-3 px-6 rounded-md font-semibold text-xs tracking-wider uppercase bg-emerald-700 hover:bg-emerald-800 text-white transition-colors"
                    >
                      Instant Checkout
                    </StorefrontLink>
                  </div>
                );

              case 'description':
                return (
                  <div key={block.id} className="pt-4 border-t border-gray-100">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-900 mb-2">
                      About the Object
                    </h3>
                    <p className="text-sm text-gray-600 font-light leading-relaxed">
                      {product.description}
                    </p>
                  </div>
                );

              case 'collapsible_tab':
                const isTabOpen = openTab === block.id;
                return (
                  <div key={block.id} className="border-t border-gray-200 pt-3">
                    <button
                      type="button"
                      onClick={() => setOpenTab(isTabOpen ? null : (block.id || ''))}
                      className="w-full flex items-center justify-between text-left py-2 group"
                    >
                      <span className="text-xs font-semibold uppercase tracking-wider text-gray-900 group-hover:text-emerald-700 transition-colors">
                        {block.customText || 'Details'}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-gray-400 transition-transform ${
                          isTabOpen ? 'rotate-180 text-emerald-700' : ''
                        }`}
                      />
                    </button>
                    {isTabOpen && (
                      <div className="pt-1 pb-3 text-xs text-gray-600 leading-relaxed">
                        {block.content}
                      </div>
                    )}
                  </div>
                );

              case 'custom_metafield': {
                const allCustom = (product?.metafields || []).filter(
                  (m: any) => m.namespace !== 'product_data' && m.value
                );
                const keyFilter = (block.metafieldKey || '').trim().toLowerCase();
                const matched = keyFilter
                  ? allCustom.filter((m: any) => (m.key || '').toLowerCase() === keyFilter)
                  : allCustom;
                if (matched.length === 0) return null;

                const formatTitle = (k: string) =>
                  k.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

                const renderVal = (m: any) => {
                  if (m.type === 'image') {
                    return (
                      <img
                        src={m.value}
                        alt={formatTitle(m.key)}
                        className="w-16 h-16 object-cover rounded border border-gray-200 mt-1"
                      />
                    );
                  }
                  if (m.type === 'color') {
                    return (
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-gray-300 inline-block"
                          style={{ backgroundColor: m.value }}
                        />
                        <span>{m.value}</span>
                      </span>
                    );
                  }
                  if (m.type === 'url') {
                    return (
                      <a
                        href={m.value}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-700 underline"
                      >
                        {m.value}
                      </a>
                    );
                  }
                  if (m.type === 'boolean') {
                    return m.value === 'true' ? 'Yes' : 'No';
                  }
                  return m.value;
                };

                if (block.metafieldDisplay === 'badge') {
                  return (
                    <div key={block.id} className="flex flex-wrap gap-2 pt-2">
                      {matched.map((m: any, i: number) => (
                        <span
                          key={m.id || m.key + i}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gray-100 text-gray-800 text-xs font-medium"
                        >
                          <span className="text-gray-500">{formatTitle(m.key)}:</span>
                          <span>{renderVal(m)}</span>
                        </span>
                      ))}
                    </div>
                  );
                }

                if (block.metafieldDisplay === 'collapsible') {
                  const isMetaOpen = openTab === block.id;
                  return (
                    <div key={block.id} className="border-t border-gray-200 pt-3">
                      <button
                        type="button"
                        onClick={() => setOpenTab(isMetaOpen ? null : (block.id || ''))}
                        className="w-full flex items-center justify-between text-left py-2 group"
                      >
                        <span className="text-xs font-semibold uppercase tracking-wider text-gray-900 group-hover:text-emerald-700 transition-colors">
                          {block.customText || (matched.length === 1 ? formatTitle(matched[0].key) : 'Specifications')}
                        </span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 text-gray-400 transition-transform ${
                            isMetaOpen ? 'rotate-180 text-emerald-700' : ''
                          }`}
                        />
                      </button>
                      {isMetaOpen && (
                        <div className="pt-1 pb-3 space-y-2 text-xs text-gray-600">
                          {matched.map((m: any, i: number) => (
                            <div key={m.id || m.key + i}>
                              {matched.length > 1 && (
                                <span className="font-semibold text-gray-900 mr-1.5">
                                  {formatTitle(m.key)}:
                                </span>
                              )}
                              <span>{renderVal(m)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <div key={block.id} className="space-y-2 pt-3 border-t border-gray-100">
                    {matched.map((m: any, i: number) => (
                      <div key={m.id || m.key + i} className="text-xs text-gray-700">
                        <span className="font-semibold text-gray-900 mr-1.5">
                          {formatTitle(m.key)}:
                        </span>
                        <span>{renderVal(m)}</span>
                      </div>
                    ))}
                  </div>
                );
              }

              case 'trust_badges':
                return (
                  <div key={block.id} className="grid grid-cols-3 gap-2 pt-4 border-t border-gray-100 text-center">
                    <div className="flex flex-col items-center p-2 rounded bg-gray-50">
                      <Truck className="w-4 h-4 text-emerald-600 mb-1" />
                      <span className="text-[10px] font-medium text-gray-800">Carbon Neutral</span>
                    </div>
                    <div className="flex flex-col items-center p-2 rounded bg-gray-50">
                      <RefreshCw className="w-4 h-4 text-emerald-600 mb-1" />
                      <span className="text-[10px] font-medium text-gray-800">30-Day Returns</span>
                    </div>
                    <div className="flex flex-col items-center p-2 rounded bg-gray-50">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 mb-1" />
                      <span className="text-[10px] font-medium text-gray-800">2-Year Warranty</span>
                    </div>
                  </div>
                );

              default:
                return null;
            }
          })}
        </div>
      </div>
    </section>
  );
}
