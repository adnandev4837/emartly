import React from 'react';
import { guardPlatformPage } from '@/lib/auth/platformGuard';
import PlatformForbiddenView from '@/components/platform/PlatformForbiddenView';
import { billingService, serializePlan } from '@/lib/billing';
import PlatformPlansClient, {
  PlatformPlanItem,
} from '@/components/platform/PlatformPlansClient';

export const revalidate = 0;

export default async function PlatformPlansPage() {
  const { authorized, admin } = await guardPlatformPage('/platform/plans');
  if (!authorized) {
    return <PlatformForbiddenView email={admin.email} />;
  }

  const plans = await billingService.listPlans();
  const serialized: PlatformPlanItem[] = plans.map((p) => ({
    ...serializePlan(p),
    _count: p._count,
  }));

  return <PlatformPlansClient initialPlans={serialized} />;
}
