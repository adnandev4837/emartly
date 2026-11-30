import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import prisma from '@/lib/database/prisma';
import InventoryTable from '@/components/admin/InventoryTable';
import {
  AdminPageHeader,
  AdminBadge,
} from '@/components/admin/ui';
import { Boxes, AlertTriangle } from 'lucide-react';

export const revalidate = 0;

export default async function AdminInventoryPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');

  const variants = await prisma.productVariant.findMany({
    include: {
      product: {
        select: { id: true, title: true },
      },
    },
    orderBy: { inventoryQuantity: 'asc' },
  });

  const totalStock = variants.reduce((sum, v) => sum + v.inventoryQuantity, 0);
  const lowStockCount = variants.filter((v) => v.inventoryQuantity <= 5).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <AdminPageHeader
        title="Inventory"
        subtitle="Real-time warehouse stock control, on-hand counts, and low-stock threshold notifications."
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

      <InventoryTable initialVariants={variants} />
    </div>
  );
}
