'use client';

import React, { useState } from 'react';
import StorefrontLink from '../StorefrontLink';
import { Trash2, ArrowRight, ShieldCheck, Tag } from 'lucide-react';
import { useCart } from '../CartContext';

interface CartItemsProps {
  settings: {
    showOrderNotes?: boolean;
    showDiscountField?: boolean;
    showShippingEstimator?: boolean;
    emptyCartButtonText?: string;
    emptyCartButtonUrl?: string;
  };
}

export default function CartItemsSection({ settings }: CartItemsProps) {
  const { cart, updateQuantity, removeItem, applyDiscount } = useCart();
  const [orderNote, setOrderNote] = useState('');
  const [discountCode, setDiscountCode] = useState('');
  const [discountApplied, setDiscountApplied] = useState(false);

  const items = cart?.items || [];
  const total = cart?.totalPrice || 0;
  const totalItems = cart?.itemCount || 0;

  if (items.length === 0) {
    return (
      <section className="max-w-4xl mx-auto px-4 py-24 text-center">
        <h1 className="text-3xl font-serif font-normal text-gray-900 mb-4">
          Your Shopping Bag is Empty
        </h1>
        <p className="text-sm text-gray-500 mb-8 max-w-md mx-auto">
          Explore our collection of understated daily essentials, tactile ceramics, and precision objects.
        </p>
        <StorefrontLink
          href={settings.emptyCartButtonUrl || '/collections/all'}
          className="inline-flex items-center gap-2 px-8 py-3.5 bg-gray-950 text-white text-xs font-semibold uppercase tracking-wider rounded-md hover:bg-gray-800 transition-colors"
        >
          {settings.emptyCartButtonText || 'Discover Bestsellers'}
          <ArrowRight className="w-3.5 h-3.5" />
        </StorefrontLink>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      <h1 className="text-2xl sm:text-3xl font-serif font-normal text-gray-900 mb-8">
        Shopping Bag ({totalItems} {totalItems === 1 ? 'item' : 'items'})
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Table */}
        <div className="lg:col-span-8 space-y-6">
          <div className="divide-y divide-gray-100 border-y border-gray-100">
            {items.map((item) => (
              <div key={item.id} className="py-6 flex gap-4 sm:gap-6 items-start">
                <div className="w-20 h-24 sm:w-24 sm:h-28 bg-gray-100 rounded-md overflow-hidden shrink-0">
                  {item.image && (
                    <img
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-medium text-gray-900 truncate">{item.title}</h3>
                  {item.variantTitle && (
                    <p className="text-xs text-gray-500 mt-0.5">{item.variantTitle}</p>
                  )}
                  <p className="text-xs font-semibold text-gray-900 mt-2">
                    ${Number(item.price).toFixed(2)}
                  </p>

                  <div className="flex items-center gap-4 mt-3">
                    <div className="flex items-center border border-gray-200 rounded">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                        className="px-2 py-1 text-xs text-gray-500 hover:text-black"
                      >
                        -
                      </button>
                      <span className="px-2 py-1 text-xs font-medium">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="px-2 py-1 text-xs text-gray-500 hover:text-black"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="text-gray-400 hover:text-rose-600 transition-colors"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-sm font-semibold text-gray-900">
                    ${(Number(item.price) * item.quantity).toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {settings.showOrderNotes !== false && (
            <div className="pt-2">
              <label className="text-xs font-semibold uppercase tracking-wider text-gray-700 block mb-2">
                Order Notes & Special Instructions
              </label>
              <textarea
                value={orderNote}
                onChange={(e) => setOrderNote(e.target.value)}
                placeholder="Include gift packaging, delivery instructions, or notes for the studio..."
                rows={3}
                className="w-full border border-gray-200 rounded-md p-3 text-xs text-gray-800 placeholder-gray-400 focus:outline-hidden focus:border-gray-950"
              />
            </div>
          )}
        </div>

        {/* Right: Summary */}
        <div className="lg:col-span-4">
          <div className="bg-gray-50/70 border border-gray-100 rounded-xl p-6 space-y-6">
            <h2 className="text-base font-serif font-medium text-gray-900">Order Summary</h2>

            {settings.showDiscountField !== false && (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={discountCode}
                    onChange={(e) => setDiscountCode(e.target.value)}
                    placeholder="Discount or promo code"
                    className="flex-1 border border-gray-200 rounded-md px-3 py-2 text-xs bg-white uppercase tracking-wider"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (discountCode.trim()) setDiscountApplied(true);
                    }}
                    className="px-4 py-2 bg-gray-900 text-white rounded-md text-xs font-semibold uppercase tracking-wider hover:bg-gray-800"
                  >
                    Apply
                  </button>
                </div>
                {discountApplied && (
                  <p className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
                    <Tag className="w-3 h-3" /> Code &quot;{discountCode}&quot; applied at checkout
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2 text-xs border-t border-gray-200 pt-4">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span className="font-semibold text-gray-900">${total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Estimated Shipping</span>
                <span className="text-emerald-700 font-medium">Calculated at checkout</span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-gray-900 pt-3 border-t border-gray-200">
                <span>Total</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>

            <StorefrontLink
              href="/checkout"
              className="block w-full text-center py-3.5 bg-gray-950 hover:bg-gray-800 text-white font-semibold text-xs uppercase tracking-wider rounded-md shadow-xs transition-colors"
            >
              Proceed to Checkout
            </StorefrontLink>

            <div className="flex items-center justify-center gap-2 text-[11px] text-gray-500 pt-1">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Encrypted 256-bit SSL Checkout</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
