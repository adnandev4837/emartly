'use client';

import React, { createContext, useContext } from 'react';
import { buildAdminPath } from '@/lib/stores/storePaths';

const AdminRouteContext = createContext<string | null>(null);

export function AdminRouteProvider({
  storeSlug,
  children,
}: {
  storeSlug?: string | null;
  children: React.ReactNode;
}) {
  return (
    <AdminRouteContext.Provider value={storeSlug ?? null}>
      {children}
    </AdminRouteContext.Provider>
  );
}

export function useAdminStoreSlug(): string | null {
  return useContext(AdminRouteContext);
}

export function useAdminHref() {
  const storeSlug = useAdminStoreSlug();
  return (href: string) => buildAdminPath(storeSlug, href);
}
