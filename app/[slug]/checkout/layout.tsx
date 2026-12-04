import React from 'react';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const metadata = {
  title: 'Checkout — Secure Order',
  description: 'Fast, secure Shopify-inspired checkout.',
};

export default function TenantCheckoutLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
