'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Clock, CheckCircle2, AlertTriangle, Plus, Play } from 'lucide-react';
import {
  AdminCard,
  AdminBadge,
  AdminButton,
  getStatusTone,
} from '@/components/admin/ui';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import type { SerializedPlatformStoreRow } from './PlatformStoresClient';

export default function PlatformTrialsClient({
  initialStores,
}: {
  initialStores: SerializedPlatformStoreRow[];
}) {
  const router = useRouter();
  const { showToast } = useAdminToast();
  const [stores, setStores] = useState(initialStores);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [runningBilling, setRunningBilling] = useState(false);

  const handleRunMonthlyBilling = async () => {
    setRunningBilling(true);
    try {
      const res = await fetch('/api/platform/billing/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to run monthly billing');

      showToast(
        `Monthly cycle finished: ${data.generatedCount} generated, ${data.skippedExistingCount} skipped, ${data.markedOverdueCount} marked overdue.`,
        'success'
      );
      router.refresh();
    } catch (err: any) {
      showToast(err.message || 'Billing cycle failed', 'error');
    } finally {
      setRunningBilling(false);
    }
  };

  const extendTrial = async (store: SerializedPlatformStoreRow, days: number) => {
    const key = `${store.id}-extend-${days}`;
    setBusyKey(key);
    try {
      const res = await fetch(`/api/platform/stores/${store.id}/subscription`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ extendDays: days }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to extend trial');

      const updatedTrialEndsAt = data.store?.trialEndsAt || null;
      const updatedStatus = data.store?.subscriptionStatus || store.subscriptionStatus;

      setStores((prev) =>
        prev.map((s) =>
          s.id === store.id
            ? {
                ...s,
                trialEndsAt: updatedTrialEndsAt,
                subscriptionStatus: updatedStatus,
                effectiveStatus: s.isSuspended ? 'SUSPENDED' : updatedStatus,
                isTrialExpired: false,
                trialDaysRemaining: updatedTrialEndsAt
                  ? Math.max(
                      1,
                      Math.ceil(
                        (new Date(updatedTrialEndsAt).getTime() - Date.now()) /
                          (24 * 60 * 60 * 1000)
                      )
                    )
                  : null,
              }
            : s
        )
      );

      showToast(`Extended "${store.name}" trial by +${days} days.`, 'success');
      router.refresh();
    } catch (err: any) {
      showToast(err.message || 'Failed to extend trial', 'error');
    } finally {
      setBusyKey(null);
    }
  };

  const activatePaid = async (store: SerializedPlatformStoreRow) => {
    const key = `${store.id}-activate`;
    setBusyKey(key);
    try {
      const nextTier = store.planTier === 'TRIAL' ? 'STARTER' : store.planTier;
      const res = await fetch(`/api/platform/stores/${store.id}/subscription`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planTier: nextTier,
          subscriptionStatus: 'ACTIVE',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to activate subscription');

      setStores((prev) =>
        prev.map((s) =>
          s.id === store.id
            ? {
                ...s,
                planTier: data.store?.planTier || nextTier,
                subscriptionStatus: 'ACTIVE',
                effectiveStatus: s.isSuspended ? 'SUSPENDED' : 'ACTIVE',
                isTrialExpired: false,
              }
            : s
        )
      );

      showToast(`Activated "${store.name}" on ${nextTier} plan.`, 'success');
      router.refresh();
    } catch (err: any) {
      showToast(err.message || 'Activation failed', 'error');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <AdminCard
      title="Trials & Subscription Lifecycle"
      subtitle="Quickly extend store trials or upgrade stores to active paid plans."
      badge={
        <AdminBadge tone="neutral" size="sm">
          {stores.length} stores
        </AdminBadge>
      }
      actions={
        <AdminButton
          type="button"
          variant="primary"
          size="sm"
          loading={runningBilling}
          onClick={handleRunMonthlyBilling}
          icon={<Play className="w-3.5 h-3.5 text-emerald-400" />}
        >
          Run Monthly Billing Cycle
        </AdminButton>
      }
      padding="none"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#e1e3e5] bg-[#fbfbfb] text-[11px] font-semibold uppercase tracking-wider text-[#6d7175]">
              <th className="py-3 px-4">Store</th>
              <th className="py-3 px-4">Owner</th>
              <th className="py-3 px-4">Plan Tier</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Trial End</th>
              <th className="py-3 px-4 text-right">Quick Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e1e3e5] text-xs">
            {stores.map((store) => (
              <tr key={store.id} className="hover:bg-[#fafafa] transition-colors">
                <td className="py-3.5 px-4">
                  <Link
                    href={`/platform/stores/${store.id}`}
                    className="font-semibold text-[#202223] hover:underline block"
                  >
                    {store.name}
                  </Link>
                  <span className="text-[11px] text-[#6d7175] font-mono">/{store.slug}</span>
                </td>

                <td className="py-3.5 px-4 text-[#4a4d50]">
                  {store.owner ? (
                    <>
                      <div className="font-medium text-[#202223]">{store.owner.name}</div>
                      <div className="text-[11px] text-[#6d7175]">{store.owner.email}</div>
                    </>
                  ) : (
                    '—'
                  )}
                </td>

                <td className="py-3.5 px-4">
                  <AdminBadge tone="neutral" size="sm">
                    {store.planTier}
                  </AdminBadge>
                </td>

                <td className="py-3.5 px-4">
                  <AdminBadge
                    tone={
                      store.effectiveStatus === 'SUSPENDED'
                        ? 'critical'
                        : store.effectiveStatus === 'TRIALING'
                          ? 'info'
                          : getStatusTone(store.effectiveStatus)
                    }
                    size="sm"
                    dot
                  >
                    {store.effectiveStatus}
                  </AdminBadge>
                </td>

                <td className="py-3.5 px-4">
                  {store.trialEndsAt ? (
                    <div>
                      <div className="font-medium text-[#202223]">
                        {new Date(store.trialEndsAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </div>
                      {store.subscriptionStatus === 'TRIALING' && (
                        <div
                          className={`text-[11px] flex items-center gap-1 mt-0.5 ${
                            store.isTrialExpired ? 'text-rose-600' : 'text-[#6d7175]'
                          }`}
                        >
                          {store.isTrialExpired ? (
                            <>
                              <AlertTriangle className="w-3 h-3" />
                              <span>Expired</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3 h-3" />
                              <span>{store.trialDaysRemaining}d remaining</span>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <span className="text-[#8A8A8A]">—</span>
                  )}
                </td>

                <td className="py-3.5 px-4 text-right">
                  <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                    {[7, 14, 30].map((days) => (
                      <AdminButton
                        key={days}
                        variant="secondary"
                        size="sm"
                        loading={busyKey === `${store.id}-extend-${days}`}
                        onClick={() => extendTrial(store, days)}
                        icon={<Plus className="w-3 h-3" />}
                      >
                        {days}d
                      </AdminButton>
                    ))}
                    {store.subscriptionStatus !== 'ACTIVE' && (
                      <AdminButton
                        variant="primary"
                        size="sm"
                        loading={busyKey === `${store.id}-activate`}
                        onClick={() => activatePaid(store)}
                        icon={<CheckCircle2 className="w-3 h-3 text-emerald-400" />}
                      >
                        Set Active
                      </AdminButton>
                    )}
                    <AdminButton href={`/platform/stores/${store.id}`} variant="tertiary" size="sm">
                      Manage
                    </AdminButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminCard>
  );
}
