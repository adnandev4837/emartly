import React from 'react';
import { guardPlatformPage } from '@/lib/auth/platformGuard';
import PlatformForbiddenView from '@/components/platform/PlatformForbiddenView';
import { platformService } from '@/services/platformService';
import { AdminPageHeader } from '@/components/admin/ui';
import PlatformUsersClient, {
  SerializedPlatformUserRow,
} from '@/components/platform/PlatformUsersClient';

export const revalidate = 0;

export default async function PlatformUsersPage() {
  const { authorized, admin } = await guardPlatformPage('/platform/users');
  if (!authorized) {
    return <PlatformForbiddenView email={admin.email} />;
  }

  const users = await platformService.listUsersWithStores();

  const serializedUsers: SerializedPlatformUserRow[] = users.map((u) => {
    const primary = u.storeMembers[0] || null;
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      isSuperAdmin: u.isSuperAdmin,
      isActive: u.isActive,
      emailVerified: u.emailVerified,
      roleName: u.role?.name || 'Member',
      lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
      createdAt: u.createdAt.toISOString(),
      membership: primary
        ? {
            role: primary.role,
            store: {
              id: primary.store.id,
              name: primary.store.name,
              slug: primary.store.slug,
              planTier: primary.store.planTier,
              subscriptionStatus: primary.store.subscriptionStatus,
              isSuspended: primary.store.isSuspended,
            },
          }
        : null,
    };
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Users & Owners"
        subtitle="Inspect platform super admins, store owners, and merchant staff accounts."
        backHref="/platform"
        backLabel="Platform Overview"
      />

      <PlatformUsersClient users={serializedUsers} />
    </div>
  );
}
