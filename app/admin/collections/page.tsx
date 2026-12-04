import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import { collectionService } from '@/services/collectionService';
import CollectionsListClient, {
  CollectionListItem,
} from '@/components/admin/CollectionsListClient';

export const revalidate = 0;

export default async function AdminCollectionsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');
  const storeId = await resolveAdminStoreId(admin);

  const collections = await collectionService.getAll(storeId);

  const items: CollectionListItem[] = collections.map((col) => ({
    id: col.id,
    title: col.title,
    handle: col.handle,
    status: col.status,
    isAutomated: Boolean(col.isAutomated),
    sortOrder: col.sortOrder,
    productCount: col.products.length,
  }));

  return <CollectionsListClient initialCollections={items} />;
}
