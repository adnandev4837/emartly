'use client';

import React, { useState } from 'react';
import StorefrontLink from './StorefrontLink';
import Image from 'next/image';
import { useCart } from './CartContext';
import { formatPrice } from '@/lib/utilities';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight, Tag } from 'lucide-react';

export default function CartDrawer() {
  const { cart, isOpen, closeCart, updateQuantity, removeItem, applyDiscount, removeDiscount, isLoading } =
    useCart();
  const [promoCode, setPromoCode] = useState('');
  const [promoError, setPromoError] = useState('');

  if (!isOpen) return null;

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoCode.trim()) return;
    setPromoError('');
    try {
      await applyDiscount(promoCode);
      setPromoCode('');
    } catch (err: any) {
      setPromoError(err.message || 'Invalid discount code');
    }
  };

  const hasItems = cart && cart.items && cart.items.length > 0;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
        onClick={closeCart}
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col">
          {/* Header */}
          <div className="p-5 border-b border-gray-100 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <ShoppingBag className="w-5 h-5 text-gray-900" />
              <h2 className="text-lg font-semibold text-gray-900">
                Your Bag ({cart?.itemCount || 0})
              </h2>
            </div>
            <button
              onClick={closeCart}
              className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Free Shipping Goal */}
          {hasItems && (
            <div className="px-5 py-3 bg-gray-50 border-b border-gray-100">
              <div className="flex justify-between text-xs font-medium text-gray-700 mb-1.5">
                {cart.qualifiesForFreeShipping ? (
                  <span className="text-emerald-700 font-semibold flex items-center gap-1">
                    🎉 You qualify for complimentary worldwide shipping!
                  </span>
                ) : (
                  <span>
                    Add <strong>{formatPrice(cart.freeShippingRemaining)}</strong> more for free express shipping
                  </span>
                )}
                <span>{cart.freeShippingProgress}%</span>
              </div>
              <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    cart.qualifiesForFreeShipping ? 'bg-emerald-600' : 'bg-gray-900'
                  }`}
                  style={{ width: `${cart.freeShippingProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-5 divide-y divide-gray-100">
            {!hasItems ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 mb-4">
                  <ShoppingBag className="w-8 h-8" />
                </div>
                <h3 className="text-base font-semibold text-gray-900 mb-1">Your bag is empty</h3>
                <p className="text-sm text-gray-500 max-w-xs mb-6">
                  Discover our timeless handcrafted essentials and precision timepieces.
                </p>
                <button
                  onClick={closeCart}
                  className="px-6 py-2.5 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-black transition-colors"
                >
                  Start Shopping
                </button>
              </div>
            ) : (
              cart.items.map((item) => (
                <div key={item.variantId} className="py-4 flex gap-4">
                  {/* Thumbnail */}
                  <div className="w-20 h-24 bg-gray-50 rounded-lg overflow-hidden flex-shrink-0 relative border border-gray-100">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        className="object-cover"
                        sizes="80px"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-gray-300">
                        <ShoppingBag className="w-6 h-6" />
                      </div>
                    )}
                  </div>

                  {/* Details */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <h4 className="text-sm font-medium text-gray-900 leading-snug line-clamp-1">
                          {item.title}
                        </h4>
                        <button
                          onClick={() => removeItem(item.variantId)}
                          className="text-gray-400 hover:text-red-500 p-1"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {item.variantTitle && item.variantTitle !== 'Default Title' && (
                        <p className="text-xs text-gray-500 mt-0.5">{item.variantTitle}</p>
                      )}

                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm font-semibold text-gray-900">
                          {formatPrice(item.price)}
                        </span>
                        {item.compareAtPrice && item.compareAtPrice > item.price && (
                          <span className="text-xs text-gray-400 line-through">
                            {formatPrice(item.compareAtPrice)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Quantity controls */}
                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center border border-gray-200 rounded-md">
                        <button
                          onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                          disabled={isLoading}
                          className="p-1 hover:bg-gray-50 text-gray-600 disabled:opacity-50"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-medium text-gray-800">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                          disabled={isLoading || item.quantity >= item.availableStock}
                          className="p-1 hover:bg-gray-50 text-gray-600 disabled:opacity-50"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <span className="text-sm font-medium text-gray-900">
                        {formatPrice(item.lineTotal)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer & Checkout */}
          {hasItems && (
            <div className="p-5 border-t border-gray-100 bg-white space-y-4">
              {/* Promo Code Input */}
              <div className="space-y-1">
                {cart.discountCode ? (
                  <div className="flex items-center justify-between bg-emerald-50 text-emerald-800 px-3 py-2 rounded-lg text-xs font-medium">
                    <span className="flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5" /> Code: <strong>{cart.discountCode}</strong> applied (-
                      {formatPrice(cart.discountAmount)})
                    </span>
                    <button
                      onClick={removeDiscount}
                      className="text-emerald-700 hover:text-emerald-900 text-xs font-bold"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleApplyPromo} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Discount code (e.g. WELCOME10)"
                      value={promoCode}
                      onChange={(e) => setPromoCode(e.target.value)}
                      className="flex-1 text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-gray-900 uppercase"
                    />
                    <button
                      type="submit"
                      disabled={isLoading || !promoCode}
                      className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-medium rounded-lg disabled:opacity-50"
                    >
                      Apply
                    </button>
                  </form>
                )}
                {promoError && <p className="text-xs text-red-500 mt-1">{promoError}</p>}
              </div>

              {/* Subtotal breakdown */}
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal</span>
                  <span>{formatPrice(cart.subtotal)}</span>
                </div>
                {cart.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Discount</span>
                    <span>-{formatPrice(cart.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-gray-600">
                  <span>Estimated Shipping</span>
                  <span>
                    {cart.shippingFee === 0 ? (
                      <span className="text-emerald-600 font-medium">FREE</span>
                    ) : (
                      formatPrice(cart.shippingFee)
                    )}
                  </span>
                </div>
                <div className="pt-2 border-t border-gray-100 flex justify-between font-semibold text-gray-900 text-base">
                  <span>Total</span>
                  <span>{formatPrice(cart.totalPrice)}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2">
                <StorefrontLink
                  href="/checkout"
                  onClick={closeCart}
                  className="w-full py-3 px-4 bg-gray-900 hover:bg-black text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-colors"
                >
                  Proceed to Checkout
                  <ArrowRight className="w-4 h-4" />
                </StorefrontLink>
                <StorefrontLink
                  href="/cart"
                  onClick={closeCart}
                  className="w-full py-2.5 px-4 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-lg text-xs font-medium flex items-center justify-center transition-colors"
                >
                  View Full Bag
                </StorefrontLink>
              </div>

              <p className="text-[11px] text-gray-400 text-center">
                Taxes calculated at checkout. Complimentary 30-day returns on all orders.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
