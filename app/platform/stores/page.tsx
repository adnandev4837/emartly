import React from 'react';
import { guardPlatformPage } from '@/lib/auth/platformGuard';
import PlatformForbiddenView from '@/components/platform/PlatformForbiddenView';
import { platformService } from '@/services/platformService';
import { AdminPageHeader } from '@/components/admin/ui';
import PlatformStoresClient, {
  SerializedPlatformStoreRow,
} from '@/components/platform/PlatformStoresClient';

export const revalidate = 0;

export default async function PlatformStoresPage(props: {
  searchParams?: Promise<{ status?: string }>;
}) {
  const { authorized, admin } = await guardPlatformPage('/platform/stores');
  if (!authorized) {
    return <PlatformForbiddenView email={admin.email} />;
  }

  const searchParams = props.searchParams ? await props.searchParams : {};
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
        title="Tenant Stores"
        subtitle="Search, filter, suspend, and inspect every merchant store on the platform."
        backHref="/platform"
        backLabel="Platform Overview"
      />

      <PlatformStoresClient
        initialStores={serializedStores}
        defaultStatusFilter={searchParams.status?.toUpperCase() || 'ALL'}
      />
    </div>
  );
}
