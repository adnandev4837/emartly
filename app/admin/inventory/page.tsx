import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import prisma from '@/lib/database/prisma';
import { settingsService } from '@/services/settingsService';
import InventoryTable from '@/components/admin/InventoryTable';
import { AdminPageHeader, AdminBadge } from '@/components/admin/ui';

export const revalidate = 0;

export default async function AdminInventoryPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');
  const storeId = await resolveAdminStoreId(admin);

  const [variants, locations] = await Promise.all([
    prisma.productVariant.findMany({
      where: { product: { storeId } },
      include: {
        product: {
          select: { id: true, title: true },
        },
        inventoryLevels: true,
      },
      orderBy: { inventoryQuantity: 'asc' },
    }),
    settingsService.getLocations(storeId),
  ]);

  const totalStock = variants.reduce((sum, v) => sum + v.inventoryQuantity, 0);
  const lowStockCount = variants.filter((v) => v.inventoryQuantity <= 5).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <AdminPageHeader
        title="Inventory"
        subtitle="Real-time location-wise stock control, on-hand counts, and low-stock alerts."
        badge={
          <div className="flex items-center gap-2">
            <AdminBadge tone="neutral" size="sm">
              {totalStock} units total
            </AdminBadge>
            {lowStockCount > 0 && (
              <AdminBadge tone="attention" size="sm">
                {lowStockCount} low stock alerts
              </AdminBadge>
            )}
          </div>
        }
      />

      <InventoryTable
        initialVariants={JSON.parse(JSON.stringify(variants))}
        locations={JSON.parse(JSON.stringify(locations.filter((l) => l.isActive)))}
      />
    </div>
  );
}
