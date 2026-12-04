import React from 'react';
import { notFound } from 'next/navigation';
import { guardPlatformPage } from '@/lib/auth/platformGuard';
import PlatformForbiddenView from '@/components/platform/PlatformForbiddenView';
import { platformService } from '@/services/platformService';
import { serializePlan } from '@/lib/billing';
import PlatformStoreDetailClient, {
  SerializedStoreDetail,
} from '@/components/platform/PlatformStoreDetailClient';

export const revalidate = 0;

export default async function PlatformStoreDetailPage(props: {
  params: Promise<{ storeId: string }>;
}) {
  const { storeId } = await props.params;
  const { authorized, admin } = await guardPlatformPage(`/platform/stores/${storeId}`);
  if (!authorized) {
    return <PlatformForbiddenView email={admin.email} />;
  }

  const detail = await platformService.getStoreDetail(storeId);
  if (!detail) {
    notFound();
  }

  const serialized: SerializedStoreDetail = {
    store: {
      id: detail.store.id,
      name: detail.store.name,
      slug: detail.store.slug,
      planId: detail.store.planId,
      plan: detail.store.plan ? serializePlan(detail.store.plan) : null,
      planTier: detail.store.planTier,
      subscriptionStatus: detail.store.subscriptionStatus,
      trialEndsAt: detail.store.trialEndsAt
        ? detail.store.trialEndsAt.toISOString()
        : null,
      isSuspended: detail.store.isSuspended,
      suspensionReason: detail.store.suspensionReason,
      createdAt: detail.store.createdAt.toISOString(),
      updatedAt: detail.store.updatedAt.toISOString(),
      storeSettings: detail.store.storeSettings,
      members: detail.store.members.map((m) => ({
        id: m.id,
        role: m.role,
        createdAt: m.createdAt.toISOString(),
        user: {
          id: m.user.id,
          name: m.user.name,
          email: m.user.email,
          isActive: m.user.isActive,
          isSuperAdmin: m.user.isSuperAdmin,
          emailVerified: m.user.emailVerified,
          lastLoginAt: m.user.lastLoginAt ? m.user.lastLoginAt.toISOString() : null,
          roleName: m.user.role?.name || 'Member',
        },
      })),
      counts: detail.store._count,
    },
    invoices: detail.store.invoices.map((inv) => ({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      billingType: inv.billingType,
      planName: inv.plan?.name || null,
      periodStart: inv.periodStart.toISOString(),
      periodEnd: inv.periodEnd.toISOString(),
      orderVolumeTotal: inv.orderVolumeTotal,
      rateSnapshot: inv.rateSnapshot,
      amountDue: inv.amountDue,
      amountPaid: inv.amountPaid,
      status: inv.status,
      issuedAt: inv.issuedAt.toISOString(),
      dueDate: inv.dueDate.toISOString(),
      paidAt: inv.paidAt ? inv.paidAt.toISOString() : null,
    })),
    availablePlans: detail.availablePlans,
    access: detail.access,
    grossRevenue: detail.grossRevenue,
    recentAuditLogs: detail.recentAuditLogs.map((log) => ({
      id: log.id,
      userName: log.userName,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      details: log.details,
      createdAt: log.createdAt.toISOString(),
    })),
  };

  return <PlatformStoreDetailClient initialDetail={serialized} />;
}
