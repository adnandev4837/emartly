import React from 'react';
import { CartProvider } from '@/components/storefront/CartContext';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata = {
  title: 'Checkout — Secure Order',
  description: 'Fast, secure Shopify-inspired checkout.',
};

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return <CartProvider>{children}</CartProvider>;
}
