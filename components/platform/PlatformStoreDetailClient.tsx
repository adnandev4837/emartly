'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Ban,
  CheckCircle2,
  Package,
  ShoppingCart,
  Users,
  FileText,
  Palette,
  Percent,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import {
  AdminPageHeader,
  AdminCard,
  AdminBadge,
  AdminButton,
  AdminModal,
  getStatusTone,
} from '@/components/admin/ui';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import type { PlanCardData } from '@/lib/billingHelpers';
import type { StoreAccessResult } from '@/lib/stores/storeAccess';

export interface SerializedStoreInvoice {
  id: string;
  invoiceNumber: string;
  billingType: string;
  planName: string | null;
  periodStart: string;
  periodEnd: string;
  orderVolumeTotal: number;
  rateSnapshot: number | null;
  amountDue: number;
  amountPaid: number;
  status: string;
  issuedAt: string;
  dueDate: string;
  paidAt: string | null;
}

export interface SerializedStoreDetail {
  store: {
    id: string;
    name: string;
    slug: string;
    planId: string | null;
    plan: PlanCardData | null;
    planTier: string;
    subscriptionStatus: string;
    trialEndsAt: string | null;
    isSuspended: boolean;
    suspensionReason?: string | null;
    createdAt: string;
    updatedAt: string;
    storeSettings: {
      storeName: string;
      storeEmail: string;
      storePhone: string | null;
      currency: string;
      currencySymbol: string;
      country: string;
    } | null;
    members: Array<{
      id: string;
      role: string;
      createdAt: string;
      user: {
        id: string;
        name: string;
        email: string;
        isActive: boolean;
        isSuperAdmin: boolean;
        emailVerified: boolean;
        lastLoginAt: string | null;
        roleName: string;
      };
    }>;
    counts: {
      products: number;
      orders: number;
      customers: number;
      collections: number;
      pages: number;
      themes: number;
      discounts: number;
      installedApps: number;
      media: number;
    };
  };
  invoices: SerializedStoreInvoice[];
  availablePlans: PlanCardData[];
  access: StoreAccessResult;
  grossRevenue: number;
  recentAuditLogs: Array<{
    id: string;
    userName: string | null;
    action: string;
    entityType: string;
    entityId: string | null;
    details: string | null;
    createdAt: string;
  }>;
}

export default function PlatformStoreDetailClient({
  initialDetail,
}: {
  initialDetail: SerializedStoreDetail;
}) {
  const router = useRouter();
  const { showToast } = useAdminToast();
  const { store, access } = initialDetail;

  const [isSuspended, setIsSuspended] = useState(store.isSuspended);
  const [suspendModalOpen, setSuspendModalOpen] = useState(false);
  const [suspendReason, setSuspendReason] = useState('');
  const [suspendLoading, setSuspendLoading] = useState(false);

  const handleToggleSuspension = async () => {
    setSuspendLoading(true);
    try {
      const nextValue = !isSuspended;
      const res = await fetch(`/api/platform/stores/${store.id}/suspend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          isSuspended: nextValue,
          reason: suspendReason.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update suspension state');

      setIsSuspended(nextValue);
      setSuspendReason('');
      setSuspendModalOpen(false);
      showToast(
        nextValue
          ? `Store "${store.name}" has been suspended.`
          : `Store "${store.name}" suspension has been lifted.`,
        'success'
      );
      router.refresh();
    } catch (err: any) {
      showToast(err.message || 'Suspension action failed', 'error');
    } finally {
      setSuspendLoading(false);
    }
  };

  const isOverdueSuspended = Boolean(
    isSuspended &&
      (store.suspensionReason === 'OVERDUE_INVOICE' ||
        access.suspensionReason === 'OVERDUE_INVOICE')
  );

  const statusTone =
    access.effectiveStatus === 'SUSPENDED'
      ? 'critical'
      : access.effectiveStatus === 'TRIALING'
        ? 'info'
        : access.effectiveStatus === 'PAST_DUE'
          ? 'attention'
          : getStatusTone(access.effectiveStatus);

  const usageStats = [
    { label: 'Products', value: store.counts.products, icon: Package },
    { label: 'Orders', value: store.counts.orders, icon: ShoppingCart },
    { label: 'Customers', value: store.counts.customers, icon: Users },
    { label: 'Collections', value: store.counts.collections, icon: Layers },
    { label: 'Pages', value: store.counts.pages, icon: FileText },
    { label: 'Themes', value: store.counts.themes, icon: Palette },
    { label: 'Discounts', value: store.counts.discounts, icon: Percent },
    { label: 'Apps Installed', value: store.counts.installedApps, icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={store.name}
        subtitle={
          <span className="inline-flex items-center gap-2 flex-wrap">
            <code className="px-1.5 py-0.5 bg-neutral-200/70 rounded text-xs font-mono text-[#202223]">
              /{store.slug}
            </code>
            <span>Store ID: {store.id}</span>
          </span>
        }
        badge={
          <div className="inline-flex items-center gap-1.5">
            <AdminBadge tone={statusTone} dot>
              {access.effectiveStatus}
            </AdminBadge>
            <AdminBadge tone="neutral">
              {store.plan?.name || store.planTier}
            </AdminBadge>
          </div>
        }
        backHref="/platform/stores"
        backLabel="All Stores"
        primaryAction={
          isOverdueSuspended ? (
            <AdminButton
              href="/platform/payments"
              variant="secondary"
              size="sm"
              icon={<Ban className="w-4 h-4 text-rose-600" />}
              title="Cannot manually unsuspend an overdue-invoice suspension. Approve the overdue invoice under Payments."
            >
              Approve Overdue Invoice to Unsuspend
            </AdminButton>
          ) : (
            <AdminButton
              type="button"
              variant={isSuspended ? 'primary' : 'destructive'}
              size="sm"
              onClick={() => setSuspendModalOpen(true)}
              icon={
                isSuspended ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Ban className="w-4 h-4" />
                )
              }
            >
              {isSuspended ? 'Unsuspend Store' : 'Suspend Store'}
            </AdminButton>
          )
        }
      />

      {/* Access Status Banner */}
      {!access.allowed ? (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold text-rose-800 uppercase tracking-wider">
              Store Access Blocked ({access.reason})
            </p>
            <p className="text-sm text-rose-900">{access.message}</p>
          </div>
        </div>
      ) : access.inGracePeriod ? (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-bold text-amber-800 uppercase tracking-wider">
              Invoice Grace Period Active
            </p>
            <p className="text-sm text-amber-900">{access.message}</p>
          </div>
        </div>
      ) : null}

      {/* Store Usage Counts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {usageStats.map((stat) => {
          const Icon = stat.icon;
          return (
            <AdminCard key={stat.label} padding="sm">
              <div className="flex items-center justify-between text-[#6d7175]">
                <span className="text-[11px] font-medium">{stat.label}</span>
                <Icon className="w-3.5 h-3.5" />
              </div>
              <p className="text-lg font-bold text-[#202223] mt-1 tabular-nums">
                {stat.value.toLocaleString()}
              </p>
            </AdminCard>
          );
        })}
      </div>

      {/* Store Members */}
      <AdminCard
        title="Owner & Store Members"
        subtitle="Authenticated users linked to this tenant via StoreMember."
        badge={
          <AdminBadge tone="neutral" size="sm">
            {store.members.length}
          </AdminBadge>
        }
        padding="none"
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e1e3e5] bg-[#fbfbfb] text-[11px] font-semibold uppercase tracking-wider text-[#6d7175]">
                <th className="py-2.5 px-4">Member</th>
                <th className="py-2.5 px-4">Store Role</th>
                <th className="py-2.5 px-4">RBAC Role</th>
                <th className="py-2.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e1e3e5] text-xs">
              {store.members.map((m) => (
                <tr key={m.id}>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-[#202223] flex items-center gap-1.5">
                      <span>{m.user.name}</span>
                      {m.user.isSuperAdmin && (
                        <AdminBadge tone="info" size="sm">
                          Super
                        </AdminBadge>
                      )}
                    </div>
                    <div className="text-[11px] text-[#6d7175]">{m.user.email}</div>
                  </td>
                  <td className="py-3 px-4">
                    <AdminBadge tone={m.role === 'OWNER' ? 'success' : 'neutral'} size="sm">
                      {m.role}
                    </AdminBadge>
                  </td>
                  <td className="py-3 px-4 text-[#4a4d50]">{m.user.roleName}</td>
                  <td className="py-3 px-4">
                    <AdminBadge tone={m.user.isActive ? 'success' : 'critical'} size="sm" dot>
                      {m.user.isActive ? 'Active' : 'Disabled'}
                    </AdminBadge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AdminCard>

      {/* Suspend / Unsuspend Store Modal */}
      <AdminModal
        isOpen={suspendModalOpen}
        onClose={() => {
          if (!suspendLoading) {
            setSuspendModalOpen(false);
            setSuspendReason('');
          }
        }}
        title={isSuspended ? 'Unsuspend Store' : 'Suspend Store'}
        subtitle={`${store.name} (/${store.slug})`}
        size="md"
        footer={
          <>
            <AdminButton
              type="button"
              variant="secondary"
              disabled={suspendLoading}
              onClick={() => {
                setSuspendModalOpen(false);
                setSuspendReason('');
              }}
            >
              Cancel
            </AdminButton>
            <AdminButton
              type="button"
              variant={isSuspended ? 'primary' : 'destructive'}
              loading={suspendLoading}
              onClick={handleToggleSuspension}
              icon={
                isSuspended ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Ban className="w-4 h-4" />
                )
              }
            >
              {isSuspended ? 'Confirm Unsuspend' : 'Confirm Suspend'}
            </AdminButton>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-xs text-[#6d7175]">
            {isSuspended
              ? 'Restoring this store will immediately re-enable merchant admin and public storefront access.'
              : 'Suspending this store will immediately block merchant admin and public storefront access until lifted.'}
          </p>

          <div>
            <label className="block text-xs font-semibold text-[#202223] mb-1.5">
              Suspension Reason (optional)
            </label>
            <textarea
              rows={3}
              value={suspendReason}
              onChange={(e) => setSuspendReason(e.target.value)}
              placeholder="e.g. Policy review, chargeback dispute, or non-payment"
              className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg text-[#202223] placeholder:text-[#8A8A8A] focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
            />
            <p className="text-[11px] text-[#8A8A8A] mt-1">
              Recorded in the platform audit log for this action.
            </p>
          </div>
        </div>
      </AdminModal>
    </div>
  );
}
