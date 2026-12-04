import React from 'react';
import { notFound } from 'next/navigation';
import prisma from '@/lib/database/prisma';
import { guardPlatformPage } from '@/lib/auth/platformGuard';
import PlatformForbiddenView from '@/components/platform/PlatformForbiddenView';
import { serializePlan } from '@/lib/billing';
import PlatformPlanEditorClient, {
  PlatformPlanEditorItem,
} from '@/components/platform/PlatformPlanEditorClient';

export const revalidate = 0;

export default async function EditPlatformPlanPage(props: {
  params: Promise<{ planId: string }>;
}) {
  const { planId } = await props.params;
  const { authorized, admin } = await guardPlatformPage(
    `/platform/plans/${planId}`
  );
  if (!authorized) {
    return <PlatformForbiddenView email={admin.email} />;
  }

  const plan = await prisma.plan.findUnique({
    where: { id: planId },
    include: {
      _count: {
        select: { stores: true, invoices: true },
      },
    },
  });

  if (!plan) {
    notFound();
  }

  const serialized: PlatformPlanEditorItem = {
    ...serializePlan(plan),
    _count: plan._count,
  };

  return <PlatformPlanEditorClient initialPlan={serialized} />;
}
