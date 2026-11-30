'use client';

import React, { useState } from 'react';
import { useCart } from './CartContext';
import { formatPrice } from '@/lib/utilities';
import { ShoppingBag, Check, ShieldCheck, Truck, RotateCcw, AlertCircle } from 'lucide-react';

interface ProductFormProps {
  product: {
    id: string;
    title: string;
    options: Array<{
      id: string;
      name: string;
      valuesJson: string;
    }>;
    variants: Array<{
      id: string;
      title: string;
      sku: string | null;
      price: number;
      compareAtPrice: number | null;
      inventoryQuantity: number;
      trackInventory: boolean;
      continueSellingOutOfStock: boolean;
      optionsJson: string | null;
    }>;
  };
}

export default function ProductForm({ product }: ProductFormProps) {
  const { addToCart, isLoading } = useCart();
  const variants = product.variants;

  // Selected options state: e.g. { "Color": "Matte Obsidian" }
  const initialOptions: Record<string, string> = {};
  product.options.forEach((opt) => {
    try {
      const vals = JSON.parse(opt.valuesJson);
      if (vals.length > 0) initialOptions[opt.name] = vals[0];
    } catch (e) {}
  });

  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(initialOptions);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  // Match selected variant
  const selectedVariant =
    variants.find((v: any) => {
      // 1. Try matching optionsJson
      if (v.optionsJson) {
        try {
          const vOpts = JSON.parse(v.optionsJson);
          if (Object.keys(vOpts).length > 0) {
            return Object.entries(selectedOptions).every(([k, val]) => vOpts[k] === val);
          }
        } catch (e) {}
      }
      // 2. Try matching option1, option2, option3 in order
      const optValues = Object.values(selectedOptions);
      if (optValues.length > 0) {
        const match1 = !optValues[0] || v.option1 === optValues[0];
        const match2 = !optValues[1] || v.option2 === optValues[1];
        const match3 = !optValues[2] || v.option3 === optValues[2];
        if (match1 && match2 && match3) return true;
      }
      // 3. Try matching variant title
      const titleMatches = optValues.join(' / ');
      if (v.title === titleMatches) return true;

      return false;
    }) || variants[0];

  const price = selectedVariant?.price ?? 0;
  const compareAtPrice = selectedVariant?.compareAtPrice;
  const inStock =
    !selectedVariant?.trackInventory ||
    selectedVariant?.continueSellingOutOfStock ||
    (selectedVariant?.inventoryQuantity ?? 0) > 0;
  const stockQty = selectedVariant?.inventoryQuantity ?? 0;

  const handleAddToCart = async () => {
    if (!selectedVariant || !inStock) return;
    try {
      await addToCart(selectedVariant.id, quantity);
      setAdded(true);
      setTimeout(() => setAdded(false), 2500);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      {/* Price block */}
      <div className="flex items-baseline gap-3">
        <span className="text-2xl sm:text-3xl font-semibold text-gray-900">
          {formatPrice(price)}
        </span>
        {compareAtPrice && compareAtPrice > price && (
          <span className="text-base text-gray-400 line-through">
            {formatPrice(compareAtPrice)}
          </span>
        )}
        {compareAtPrice && compareAtPrice > price && (
          <span className="bg-red-50 text-red-700 text-xs font-semibold px-2 py-0.5 rounded">
            Save {formatPrice(compareAtPrice - price)}
          </span>
        )}
      </div>

      {/* Option Selectors */}
      {product.options.map((opt) => {
        let values: string[] = [];
        try {
          values = JSON.parse(opt.valuesJson);
        } catch (e) {}

        return (
          <div key={opt.id} className="space-y-2">
            <div className="flex justify-between text-xs font-semibold uppercase tracking-wider text-gray-900">
              <span>{opt.name}</span>
              <span className="text-gray-500 font-normal normal-case">
                {selectedOptions[opt.name]}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {values.map((val) => {
                const isSelected = selectedOptions[opt.name] === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setSelectedOptions({ ...selectedOptions, [opt.name]: val })}
                    className={`px-4 py-2 text-xs font-medium rounded-lg border transition-all ${
                      isSelected
                        ? 'border-gray-900 bg-gray-900 text-white shadow-sm'
                        : 'border-gray-200 bg-white text-gray-800 hover:border-gray-400'
                    }`}
                  >
                    {val}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Quantity & Stock status */}
      <div className="space-y-2 pt-2">
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-gray-900">
          <span>Quantity</span>
          {inStock ? (
            stockQty <= 5 && stockQty > 0 ? (
              <span className="text-amber-600 font-medium normal-case flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" /> Only {stockQty} units remaining
              </span>
            ) : (
              <span className="text-emerald-700 font-medium normal-case flex items-center gap-1">
                <Check className="w-3.5 h-3.5" /> In Stock — Ready to ship
              </span>
            )
          ) : (
            <span className="text-red-500 font-medium normal-case">Out of Stock</span>
          )}
        </div>

        <div className="flex gap-4">
          <div className="flex items-center border border-gray-200 rounded-lg">
            <button
              type="button"
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              className="px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-l-lg transition-colors"
            >
              -
            </button>
            <span className="px-4 py-2 text-sm font-semibold text-gray-900">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity(Math.min(stockQty || 99, quantity + 1))}
              className="px-3 py-2 text-gray-600 hover:bg-gray-100 rounded-r-lg transition-colors"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!inStock || isLoading}
            className={`flex-1 py-3.5 px-6 rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 shadow-sm transition-all ${
              !inStock
                ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                : added
                ? 'bg-emerald-700 text-white'
                : 'bg-gray-900 hover:bg-black text-white hover:shadow-md'
            }`}
          >
            {added ? (
              <>
                <Check className="w-4 h-4" /> Added to Bag
              </>
            ) : !inStock ? (
              'Sold Out'
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" /> Add to Shopping Bag
              </>
            )}
          </button>
        </div>
      </div>

      {/* Assurances and Guarantee badges */}
      <div className="pt-6 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-gray-600">
        <div className="flex items-center gap-2.5">
          <Truck className="w-4 h-4 text-gray-900 flex-shrink-0" />
          <span>Complimentary express delivery</span>
        </div>
        <div className="flex items-center gap-2.5">
          <RotateCcw className="w-4 h-4 text-gray-900 flex-shrink-0" />
          <span>30-day effortless returns</span>
        </div>
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-4 h-4 text-gray-900 flex-shrink-0" />
          <span>2-year studio warranty</span>
        </div>
      </div>
    </div>
  );
}
