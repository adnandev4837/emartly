import React from 'react';
import { guardPlatformPage } from '@/lib/auth/platformGuard';
import PlatformForbiddenView from '@/components/platform/PlatformForbiddenView';
import { platformService } from '@/services/platformService';
import { AdminPageHeader } from '@/components/admin/ui';
import PlatformTrialsClient from '@/components/platform/PlatformTrialsClient';
import type { SerializedPlatformStoreRow } from '@/components/platform/PlatformStoresClient';

export const revalidate = 0;

export default async function PlatformTrialsPage() {
  const { authorized, admin } = await guardPlatformPage('/platform/trials');
  if (!authorized) {
    return <PlatformForbiddenView email={admin.email} />;
  }

  const stores = await platformService.listStores();
  const serializedStores: SerializedPlatformStoreRow[] = stores.map((s) => ({
    ...s,
    trialEndsAt: s.trialEndsAt ? s.trialEndsAt.toISOString() : null,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Trials & Billing"
        subtitle="Extend free trials, run monthly billing cycles, and monitor plan tiers."
        backHref="/platform"
        backLabel="Platform Overview"
      />

      <PlatformTrialsClient initialStores={serializedStores} />
    </div>
  );
}
