import React, { Suspense } from 'react';
import { redirect } from 'next/navigation';
import prisma from '@/lib/database/prisma';
import { getAdminSession } from '@/lib/auth/session';
import { checkUserHasPermission } from '@/lib/auth/permissions';
import { settingsService } from '@/services/settingsService';
import { shippingService } from '@/services/shippingService';
import { paymentService } from '@/services/paymentService';
import { checkoutSettingsService } from '@/services/checkoutSettingsService';
import AdminSettingsTabs from '@/components/admin/AdminSettingsTabs';
import { StaffUserItem, RoleItem } from '@/components/admin/StaffAndRolesManager';
import { Loader2 } from 'lucide-react';

export const revalidate = 0;

export default async function AdminSettingsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');

  const canViewStaff =
    checkUserHasPermission(admin, 'staff:view') ||
    checkUserHasPermission(admin, 'roles:view');
  const canViewShipping = checkUserHasPermission(admin, 'shipping:view');
  const canViewPayments = checkUserHasPermission(admin, 'payments:view');
  const canViewCheckout = checkUserHasPermission(admin, 'checkout:view');

  const [settings, staffDb, rolesDb, zones, paymentMethods, checkoutSettings, taxRegions, locations, metafieldDefinitions] =
    await Promise.all([
      settingsService.getStoreSettings(),
      canViewStaff
        ? prisma.user.findMany({
            include: {
              role: {
                select: { id: true, name: true, description: true, isSystem: true },
              },
            },
            orderBy: [{ isSuperAdmin: 'desc' }, { createdAt: 'desc' }],
          })
        : Promise.resolve([]),
      canViewStaff
        ? prisma.role.findMany({
            include: {
              _count: {
                select: { users: true },
              },
              permissions: {
                include: { permission: true },
              },
            },
            orderBy: [{ isSystem: 'desc' }, { createdAt: 'asc' }],
          })
        : Promise.resolve([]),
      canViewShipping ? shippingService.getAllZones() : Promise.resolve([]),
      canViewPayments ? paymentService.getAllMethods() : Promise.resolve([]),
      canViewCheckout ? checkoutSettingsService.getSettings() : Promise.resolve(null),
      settingsService.getTaxRegions(),
      settingsService.getLocations(),
      prisma.metafieldDefinition.findMany({ orderBy: { createdAt: 'asc' } }),
    ]);

  const safeStaff: StaffUserItem[] = staffDb.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    roleId: u.roleId,
    avatar: u.avatar,
    isActive: u.isActive,
    isSuperAdmin: Boolean(u.isSuperAdmin || u.role.name === 'Owner' || u.role.name === 'Super Admin'),
    emailVerified: u.emailVerified,
    invitationStatus: u.invitationStatus,
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
    createdAt: u.createdAt.toISOString(),
  }));

  const safeRoles: RoleItem[] = rolesDb.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    isSystem: r.isSystem,
    usersCount: r._count.users,
    permissions: r.permissions.map((p) => p.permission.code),
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
  }));

  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[50vh]">
          <Loader2
            className="w-7 h-7 animate-spin"
            style={{ color: 'var(--brand-primary, #1a1a1a)' }}
          />
        </div>
      }
    >
      <AdminSettingsTabs
        initialSettings={settings}
        canViewStaff={canViewStaff}
        initialStaff={safeStaff}
        initialRoles={safeRoles}
        currentUserEmail={admin.email}
        isSuperAdminUser={admin.isSuperAdmin}
        canViewShipping={canViewShipping}
        initialZones={zones}
        canViewPayments={canViewPayments}
        initialPaymentMethods={paymentMethods}
        canViewCheckout={canViewCheckout}
        initialCheckoutSettings={checkoutSettings}
        initialTaxRegions={JSON.parse(JSON.stringify(taxRegions))}
        initialLocations={JSON.parse(JSON.stringify(locations))}
        initialMetafieldDefinitions={JSON.parse(JSON.stringify(metafieldDefinitions))}
      />
    </Suspense>
  );
}
