import React, { Suspense } from 'react';
import { redirect } from 'next/navigation';
import prisma from '@/lib/database/prisma';
import { getAdminSession } from '@/lib/auth/session';
import { checkUserHasPermission } from '@/lib/auth/permissions';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import { settingsService } from '@/services/settingsService';
import { shippingService } from '@/services/shippingService';
import { paymentService } from '@/services/paymentService';
import { checkoutSettingsService } from '@/services/checkoutSettingsService';
import { getStoreAccessForStoreId } from '@/lib/stores/storeAccess';
import { billingService, filterPlansForStore, serializePlan } from '@/lib/billing';
import AdminSettingsTabs from '@/components/admin/AdminSettingsTabs';
import { StaffUserItem, RoleItem } from '@/components/admin/StaffAndRolesManager';
import { Loader2 } from 'lucide-react';

export const revalidate = 0;

export default async function AdminSettingsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/login');
  const storeId = await resolveAdminStoreId(admin);

  const canViewStaff =
    checkUserHasPermission(admin, 'staff:view') ||
    checkUserHasPermission(admin, 'roles:view');
  const canViewShipping = checkUserHasPermission(admin, 'shipping:view');
  const canViewPayments = checkUserHasPermission(admin, 'payments:view');
  const canViewCheckout = checkUserHasPermission(admin, 'checkout:view');

  await billingService.syncStorePeriodInvoices(storeId).catch(() => {});

  const [
    settings,
    staffDb,
    rolesDb,
    zones,
    paymentMethods,
    checkoutSettings,
    taxRegions,
    locations,
    metafieldDefinitions,
    billingAccessRes,
    activePlans,
    storeInvoices,
    paymentConfig,
  ] = await Promise.all([
      settingsService.getStoreSettings(storeId),
      canViewStaff
        ? prisma.user.findMany({
            where: { storeMembers: { some: { storeId } } },
            include: {
              role: {
                select: { id: true, name: true, description: true, isSystem: true },
              },
              storeMembers: {
                where: { storeId },
                select: { role: true },
                take: 1,
              },
            },
            orderBy: [{ createdAt: 'asc' }],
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
      canViewShipping ? shippingService.getAllZones(storeId) : Promise.resolve([]),
      canViewPayments ? paymentService.getAllMethods(storeId) : Promise.resolve([]),
      canViewCheckout ? checkoutSettingsService.getSettings(storeId) : Promise.resolve(null),
      settingsService.getTaxRegions(storeId),
      settingsService.getLocations(storeId),
      prisma.metafieldDefinition.findMany({ orderBy: { createdAt: 'asc' } }),
      getStoreAccessForStoreId(storeId),
      billingService.listPlans({ activeOnly: true }),
      prisma.storeInvoice.findMany({
        where: { storeId },
        include: {
          plan: { select: { name: true } },
          proofs: { orderBy: { createdAt: 'desc' }, take: 3 },
        },
        orderBy: [{ periodEnd: 'desc' }, { createdAt: 'desc' }],
        take: 25,
      }),
      billingService.getPaymentConfig(),
    ]);

  const safeStaff: StaffUserItem[] = staffDb.map((u) => {
    const memberRole = u.storeMembers?.[0]?.role || 'STAFF';
    return {
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      roleId: u.roleId,
      memberRole,
      avatar: u.avatar,
      isActive: u.isActive,
      isStoreOwner: Boolean(
        memberRole === 'OWNER' || u.role.name === 'Owner' || u.role.name === 'Super Admin'
      ),
      emailVerified: u.emailVerified,
      invitationStatus: u.invitationStatus,
      lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
      createdAt: u.createdAt.toISOString(),
    };
  });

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
        isStoreOwnerUser={Boolean(
          admin.memberRole === 'OWNER' || admin.role === 'Owner' || admin.role === 'Super Admin'
        )}
        canViewShipping={canViewShipping}
        initialZones={zones}
        canViewPayments={canViewPayments}
        initialPaymentMethods={paymentMethods}
        canViewCheckout={canViewCheckout}
        initialCheckoutSettings={checkoutSettings}
        initialTaxRegions={JSON.parse(JSON.stringify(taxRegions))}
        initialLocations={JSON.parse(JSON.stringify(locations))}
        initialMetafieldDefinitions={JSON.parse(JSON.stringify(metafieldDefinitions))}
        billingStore={
          billingAccessRes.store
            ? {
                id: billingAccessRes.store.id,
                name: billingAccessRes.store.name,
                slug: billingAccessRes.store.slug,
                planId: billingAccessRes.store.planId,
                planTier: billingAccessRes.store.planTier,
                subscriptionStatus: billingAccessRes.store.subscriptionStatus,
                trialEndsAt: billingAccessRes.store.trialEndsAt
                  ? billingAccessRes.store.trialEndsAt.toISOString()
                  : null,
                currentPeriodStart: billingAccessRes.store.currentPeriodStart
                  ? billingAccessRes.store.currentPeriodStart.toISOString()
                  : null,
                currentPeriodEnd: billingAccessRes.store.currentPeriodEnd
                  ? billingAccessRes.store.currentPeriodEnd.toISOString()
                  : null,
                hasUsedFreePlan: billingAccessRes.store.hasUsedFreePlan,
                isSuspended: billingAccessRes.store.isSuspended,
                suspensionReason: billingAccessRes.store.suspensionReason,
              }
            : null
        }
        billingAccess={billingAccessRes.access}
        billingOnlyMode={!billingAccessRes.access.allowed}
        availablePlans={(billingAccessRes.store
          ? filterPlansForStore(
              activePlans,
              billingAccessRes.store,
              billingAccessRes.access.isTrialExpired ||
                billingAccessRes.access.reason === 'EXPIRED' ||
                billingAccessRes.store.suspensionReason === 'FREE_PLAN_EXPIRED'
            )
          : activePlans
        ).map(serializePlan)}
        storeInvoices={storeInvoices.map((inv) => ({
          id: inv.id,
          invoiceNumber: inv.invoiceNumber,
          paymentMethod: inv.paymentMethod,
          billingType: inv.billingType,
          planName: inv.plan?.name || null,
          periodStart: inv.periodStart.toISOString(),
          periodEnd: inv.periodEnd.toISOString(),
          orderVolumeTotal: inv.orderVolumeTotal,
          rateSnapshot: inv.rateSnapshot,
          baseAmount: inv.baseAmount > 0 ? inv.baseAmount : inv.amountDue,
          processingFeeAmount: inv.processingFeeAmount,
          totalAmount: inv.totalAmount > 0 ? inv.totalAmount : inv.amountDue,
          amountDue: inv.amountDue,
          amountPaid: inv.amountPaid,
          status: inv.status,
          objectionReason: inv.objectionReason,
          merchantStance: inv.merchantStance,
          submittedAt: inv.submittedAt ? inv.submittedAt.toISOString() : null,
          dueDate: inv.dueDate.toISOString(),
          paidAt: inv.paidAt ? inv.paidAt.toISOString() : null,
          proofs: inv.proofs.map((p) => ({
            id: p.id,
            proofUrl: p.proofUrl,
            fileName: p.fileName,
            transactionRef: p.transactionRef,
            merchantStance: p.merchantStance,
            objectionReason: p.objectionReason,
            status: p.status,
            rejectionReason: p.rejectionReason,
            createdAt: p.createdAt.toISOString(),
          })),
        }))}
        paymentConfig={paymentConfig}
      />
    </Suspense>
  );
}
