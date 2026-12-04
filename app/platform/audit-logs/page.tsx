import React from 'react';
import { guardPlatformPage } from '@/lib/auth/platformGuard';
import PlatformForbiddenView from '@/components/platform/PlatformForbiddenView';
import {
  getAuditLogFilterOptions,
  getPlatformAuditLogs,
} from '@/lib/platformAuditLogs';
import PlatformAuditLogsClient from '@/components/platform/PlatformAuditLogsClient';

export const revalidate = 0;

export default async function PlatformAuditLogsPage() {
  const { authorized, admin } = await guardPlatformPage('/platform/audit-logs');
  if (!authorized) {
    return <PlatformForbiddenView email={admin.email} />;
  }

  const [initialResult, filterOptions] = await Promise.all([
    getPlatformAuditLogs({ page: 1, pageSize: 25 }),
    getAuditLogFilterOptions(),
  ]);

  return (
    <PlatformAuditLogsClient
      initialResult={initialResult}
      filterOptions={filterOptions}
    />
  );
}
