import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import { settingsService } from '@/services/settingsService';
import { collectionService } from '@/services/collectionService';
import MenuEditor from '@/components/admin/MenuEditor';
import { AdminPageHeader, AdminBadge } from '@/components/admin/ui';

export const revalidate = 0;

export default async function AdminMenusPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');
  const storeId = await resolveAdminStoreId(admin);

  const [menus, pages, collections] = await Promise.all([
    settingsService.getMenus(storeId),
    settingsService.getPages(storeId),
    collectionService.getAll(storeId),
  ]);

  const cleanPages = pages.map((p) => ({ id: p.id, title: p.title, handle: p.handle }));
  const cleanCollections = collections.map((c) => ({ id: c.id, title: c.title, handle: c.handle }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Menus"
        subtitle="Configure header navigation bars, nested dropdown menus, and footer site maps."
        badge={
          <AdminBadge tone="neutral" size="sm">
            {menus.length} {menus.length === 1 ? 'menu' : 'menus'}
          </AdminBadge>
        }
      />

      <MenuEditor initialMenus={menus} pages={cleanPages} collections={cleanCollections} />
    </div>
  );
}
