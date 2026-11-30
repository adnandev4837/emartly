'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';

interface CartItem {
  id: string;
  variantId: string;
  productId: string;
  title: string;
  variantTitle: string;
  sku: string;
  price: number;
  compareAtPrice?: number | null;
  image?: string | null;
  quantity: number;
  lineTotal: number;
  availableStock: number;
  options: Record<string, string>;
}

interface CartData {
  id: string;
  token: string;
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  discountCode?: string | null;
  discountAmount: number;
  shippingFee: number;
  qualifiesForFreeShipping: boolean;
  freeShippingThreshold: number;
  freeShippingRemaining: number;
  freeShippingProgress: number;
  taxAmount: number;
  totalPrice: number;
  currency: string;
  currencySymbol: string;
}

interface CartContextType {
  cart: CartData | null;
  isOpen: boolean;
  isLoading: boolean;
  openCart: () => void;
  closeCart: () => void;
  addToCart: (variantId: string, quantity?: number) => Promise<void>;
  updateQuantity: (variantId: string, quantity: number) => Promise<void>;
  removeItem: (variantId: string) => Promise<void>;
  applyDiscount: (code: string) => Promise<void>;
  removeDiscount: () => Promise<void>;
  refreshCart: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartData | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const refreshCart = async () => {
    try {
      const res = await fetch('/api/cart');
      if (res.ok) {
        const data = await res.json();
        setCart(data);
      }
    } catch (e) {
      console.error('Failed to load cart', e);
    }
  };

  useEffect(() => {
    refreshCart();
  }, []);

  const addToCart = async (variantId: string, quantity: number = 1) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variantId, quantity }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to add item');
      }
      const updated = await res.json();
      setCart(updated);
      setIsOpen(true);
    } catch (err: any) {
      alert(err.message || 'Error adding to cart');
    } finally {
      setIsLoading(false);
    }
  };

  const updateQuantity = async (variantId: string, quantity: number) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/cart', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variantId, quantity }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error);
      }
      const updated = await res.json();
      setCart(updated);
    } catch (err: any) {
      alert(err.message || 'Error updating cart');
    } finally {
      setIsLoading(false);
    }
  };

  const removeItem = async (variantId: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/cart?variantId=${variantId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        const updated = await res.json();
        setCart(updated);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const applyDiscount = async (code: string) => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/cart/discount', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to apply coupon');
      }
      const updated = await res.json();
      setCart(updated);
    } finally {
      setIsLoading(false);
    }
  };

  const removeDiscount = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/cart/discount', { method: 'DELETE' });
      if (res.ok) {
        const updated = await res.json();
        setCart(updated);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        isOpen,
        isLoading,
        openCart: () => setIsOpen(true),
        closeCart: () => setIsOpen(false),
        addToCart,
        updateQuantity,
        removeItem,
        applyDiscount,
        removeDiscount,
        refreshCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
