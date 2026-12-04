'use client';

import React, { createContext, useContext } from 'react';
import { buildStorefrontPath } from '@/lib/stores/storePaths';

const StorefrontRouteContext = createContext<string>('');

export function StorefrontRouteProvider({
  slug,
  children,
}: {
  slug: string;
  children: React.ReactNode;
}) {
  return (
    <StorefrontRouteContext.Provider value={slug}>
      {children}
    </StorefrontRouteContext.Provider>
  );
}

export function useStorefrontSlug(): string {
  return useContext(StorefrontRouteContext);
}

export function useStorefrontHref() {
  const slug = useStorefrontSlug();
  return (href: string) => (slug ? buildStorefrontPath(slug, href) : href);
}
