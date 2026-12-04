import React from 'react';
import { guardPlatformPage } from '@/lib/auth/platformGuard';
import PlatformForbiddenView from '@/components/platform/PlatformForbiddenView';
import PlatformPlanEditorClient from '@/components/platform/PlatformPlanEditorClient';

export const revalidate = 0;

export default async function NewPlatformPlanPage() {
  const { authorized, admin } = await guardPlatformPage('/platform/plans/new');
  if (!authorized) {
    return <PlatformForbiddenView email={admin.email} />;
  }

  return <PlatformPlanEditorClient initialPlan={null} />;
}
