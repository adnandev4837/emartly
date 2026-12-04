'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useCart } from '@/components/storefront/CartContext';
import { useStorefrontHref } from '@/components/storefront/StorefrontRouteContext';
import { formatPrice } from '@/lib/utilities';
import { ShoppingBag, ArrowRight, Trash2, Plus, Minus, Tag, ShieldCheck, Truck } from 'lucide-react';

export default function CartPage() {
  const { cart, updateQuantity, removeItem, applyDiscount, removeDiscount, isLoading } = useCart();
  const buildHref = useStorefrontHref();
  const [promoCode, setPromoCode] = useState('');
  const [promoError, setPromoError] = useState('');

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCode.trim()) return;
    setPromoError('');
    try {
      await applyDiscount(promoCode);
      setPromoCode('');
    } catch (err: any) {
      setPromoError(err.message || 'Invalid promo code');
    }
  };

  const hasItems = cart && cart.items && cart.items.length > 0;

  if (!hasItems) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-24 text-center">
        <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto text-gray-400 mb-6">
          <ShoppingBag className="w-10 h-10" />
        </div>
        <h1 className="text-2xl font-serif text-gray-900 mb-2">Your Bag is Empty</h1>
        <p className="text-gray-500 text-sm max-w-md mx-auto mb-8">
          Explore our signature collection of architectural ceramics, precision timepieces, and tactile acoustics.
        </p>
        <Link
          href={buildHref('/collections/all')}
          className="px-8 py-3.5 bg-gray-900 text-white rounded-lg text-xs font-semibold uppercase tracking-wider hover:bg-black transition-colors"
        >
          Explore Collection
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <h1 className="text-3xl font-serif font-light text-gray-900 mb-8">Shopping Bag</h1>

      {/* Free Shipping Banner */}
      <div className="p-4 bg-gray-50 rounded-xl border border-gray-100 mb-10">
        <div className="flex justify-between text-xs font-medium text-gray-700 mb-2">
          {cart.qualifiesForFreeShipping ? (
            <span className="text-emerald-700 font-semibold flex items-center gap-1.5">
              🎉 Congratulations! You qualify for complimentary worldwide express delivery.
            </span>
          ) : (
            <span>
              Add <strong>{formatPrice(cart.freeShippingRemaining)}</strong> more for free worldwide express shipping.
            </span>
          )}
          <span>{cart.freeShippingProgress}%</span>
        </div>
        <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-500 ${
              cart.qualifiesForFreeShipping ? 'bg-emerald-600' : 'bg-gray-900'
            }`}
            style={{ width: `${cart.freeShippingProgress}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Items Table */}
        <div className="lg:col-span-8 divide-y divide-gray-100">
          <div className="hidden sm:grid grid-cols-12 text-xs font-semibold uppercase tracking-wider text-gray-400 pb-3">
            <span className="col-span-6">Product</span>
            <span className="col-span-2 text-center">Price</span>
            <span className="col-span-2 text-center">Quantity</span>
            <span className="col-span-2 text-right">Total</span>
          </div>

          {cart.items.map((item) => (
            <div key={item.variantId} className="py-6 flex flex-col sm:grid sm:grid-cols-12 gap-4 items-center">
              {/* Product */}
              <div className="col-span-6 flex gap-4 w-full">
                <div className="w-20 h-24 bg-gray-50 rounded-lg overflow-hidden flex-shrink-0 relative border border-gray-100">
                  {item.image ? (
                    <Image src={item.image} alt={item.title} fill className="object-cover" sizes="80px" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-300">
                      <ShoppingBag className="w-6 h-6" />
                    </div>
                  )}
                </div>
                <div className="flex-1 flex flex-col justify-center">
                  <h3 className="text-sm font-medium text-gray-900">{item.title}</h3>
                  {item.variantTitle && item.variantTitle !== 'Default Title' && (
                    <p className="text-xs text-gray-500 mt-0.5">{item.variantTitle}</p>
                  )}
                  <button
                    onClick={() => removeItem(item.variantId)}
                    className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1 mt-2 w-fit"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </div>

              {/* Price */}
              <div className="col-span-2 text-center text-sm text-gray-700 w-full flex justify-between sm:block">
                <span className="sm:hidden text-xs text-gray-400">Price:</span>
                <span>{formatPrice(item.price)}</span>
              </div>

              {/* Quantity */}
              <div className="col-span-2 flex justify-center w-full sm:w-auto">
                <div className="flex items-center border border-gray-200 rounded-lg">
                  <button
                    onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                    disabled={isLoading}
                    className="p-1.5 text-gray-600 hover:bg-gray-50 rounded-l-lg"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 text-xs font-semibold">{item.quantity}</span>
                  <button
                    onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                    disabled={isLoading || item.quantity >= item.availableStock}
                    className="p-1.5 text-gray-600 hover:bg-gray-50 rounded-r-lg"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Total */}
              <div className="col-span-2 text-right font-semibold text-sm text-gray-900 w-full flex justify-between sm:block">
                <span className="sm:hidden text-xs text-gray-400">Total:</span>
                <span>{formatPrice(item.lineTotal)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary Card */}
        <div className="lg:col-span-4">
          <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100 space-y-5 sticky top-28">
            <h2 className="text-base font-semibold text-gray-900">Order Summary</h2>

            {/* Discount Code */}
            <div>
              {cart.discountCode ? (
                <div className="flex items-center justify-between bg-emerald-50 text-emerald-800 px-3 py-2 rounded-lg text-xs font-medium">
                  <span className="flex items-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" /> <strong>{cart.discountCode}</strong> applied (-
                    {formatPrice(cart.discountAmount)})
                  </span>
                  <button onClick={removeDiscount} className="text-emerald-700 hover:text-emerald-900 font-bold">
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleApplyPromo} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Promo code (e.g. WELCOME10)"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                    className="flex-1 text-xs px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-black uppercase"
                  />
                  <button
                    type="submit"
                    disabled={isLoading || !promoCode}
                    className="px-4 py-2.5 bg-gray-900 text-white rounded-lg text-xs font-semibold hover:bg-black transition-colors"
                  >
                    Apply
                  </button>
                </form>
              )}
              {promoError && <p className="text-xs text-red-500 mt-1">{promoError}</p>}
            </div>

            {/* Breakdown */}
            <div className="space-y-2 text-sm text-gray-600 pt-2 border-t border-gray-200/60">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatPrice(cart.subtotal)}</span>
              </div>
              {cart.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Discount</span>
                  <span>-{formatPrice(cart.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>
                  {cart.shippingFee === 0 ? (
                    <span className="text-emerald-600 font-medium">FREE</span>
                  ) : (
                    formatPrice(cart.shippingFee)
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Estimated Tax</span>
                <span>{formatPrice(cart.taxAmount)}</span>
              </div>
              <div className="pt-3 border-t border-gray-200/80 flex justify-between font-semibold text-gray-900 text-base">
                <span>Total</span>
                <span>{formatPrice(cart.totalPrice)}</span>
              </div>
            </div>

            <Link
              href={buildHref('/checkout')}
              className="w-full py-3.5 px-6 bg-gray-900 hover:bg-black text-white rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 shadow transition-colors"
            >
              Checkout Now
              <ArrowRight className="w-4 h-4" />
            </Link>

            <div className="space-y-2 pt-3 border-t border-gray-200/60 text-xs text-gray-500">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-gray-700" />
                <span>Insured climate-conscious shipping</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-gray-700" />
                <span>Encrypted 256-bit checkout security</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
