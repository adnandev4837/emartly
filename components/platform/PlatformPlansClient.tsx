'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Edit3,
  Trash2,
  Play,
  Layers,
  Store,
} from 'lucide-react';
import {
  AdminPageHeader,
  AdminCard,
  AdminBadge,
  AdminButton,
} from '@/components/admin/ui';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import PlanCard from '@/components/billing/PlanCard';
import type { PlatformPlanEditorItem } from '@/components/platform/PlatformPlanEditorClient';

export type PlatformPlanItem = PlatformPlanEditorItem;

export default function PlatformPlansClient({
  initialPlans,
}: {
  initialPlans: PlatformPlanItem[];
}) {
  const router = useRouter();
  const { showToast } = useAdminToast();
  const [plans, setPlans] = useState<PlatformPlanItem[]>(initialPlans);
  const [runningBilling, setRunningBilling] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = async (plan: PlatformPlanItem) => {
    setDeletingId(plan.id);
    try {
      const res = await fetch(`/api/platform/plans/${plan.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete plan');

      setPlans((prev) => prev.filter((p) => p.id !== plan.id));
      showToast(`Deleted plan "${plan.name}".`, 'success');
      router.refresh();
    } catch (err: any) {
      showToast(err?.message || 'Could not delete plan', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const handleRunMonthlyBilling = async () => {
    setRunningBilling(true);
    try {
      const res = await fetch('/api/platform/billing/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to run billing cycle');

      showToast(
        `Billing cycle completed: ${data.generatedCount} invoice(s) generated, ${data.skippedExistingCount} existing skipped, ${data.markedOverdueCount} marked overdue.`,
        'success'
      );
      router.refresh();
    } catch (err: any) {
      showToast(err?.message || 'Billing cycle failed', 'error');
    } finally {
      setRunningBilling(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="SaaS Plans & Billing Rules"
        subtitle="Manage Free Starter, Fixed Monthly, and Pay-As-You-Go plans displayed across storefronts and merchant settings."
        backHref="/platform"
        backLabel="Platform Overview"
        secondaryActions={
          <AdminButton
            type="button"
            variant="secondary"
            loading={runningBilling}
            onClick={handleRunMonthlyBilling}
            icon={<Play className="w-3.5 h-3.5 text-emerald-600" />}
          >
            Run Monthly Billing &amp; Grace Check
          </AdminButton>
        }
        primaryAction={
          <AdminButton
            href="/platform/plans/new"
            variant="primary"
            icon={<Plus className="w-3.5 h-3.5" />}
          >
            New Plan
          </AdminButton>
        }
      />

      {plans.length === 0 ? (
        <AdminCard>
          <div className="p-10 text-center space-y-3">
            <Layers className="w-8 h-8 text-neutral-300 mx-auto" />
            <p className="text-sm font-semibold text-[#202223]">
              No plans created yet
            </p>
            <p className="text-xs text-[#6d7175]">
              Create a Free Starter, Fixed Monthly, or Pay-As-You-Go plan to get started.
            </p>
            <div className="pt-1">
              <AdminButton
                href="/platform/plans/new"
                variant="primary"
                icon={<Plus className="w-3.5 h-3.5" />}
              >
                New Plan
              </AdminButton>
            </div>
          </div>
        </AdminCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {plans.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              footerSlot={
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] text-[#6d7175]">
                    <span className="inline-flex items-center gap-1">
                      <Store className="w-3.5 h-3.5" />
                      <span>{plan._count?.stores ?? 0} store(s)</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      {plan.isDefault && (
                        <AdminBadge tone="success" size="sm">
                          Default
                        </AdminBadge>
                      )}
                      <AdminBadge
                        tone={plan.isActive ? 'neutral' : 'subdued'}
                        size="sm"
                      >
                        {plan.isActive ? 'Active' : 'Inactive'}
                      </AdminBadge>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/platform/plans/${plan.id}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#202223] text-white hover:bg-neutral-800 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Plan</span>
                    </Link>

                    <AdminButton
                      type="button"
                      variant="destructive"
                      size="sm"
                      loading={deletingId === plan.id}
                      onClick={() => handleDelete(plan)}
                      icon={<Trash2 className="w-3.5 h-3.5" />}
                      aria-label={`Delete ${plan.name}`}
                    />
                  </div>
                </div>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
