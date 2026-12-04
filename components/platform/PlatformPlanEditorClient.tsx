'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, Sparkles, Trash2 } from 'lucide-react';
import {
  AdminPageHeader,
  AdminCard,
  AdminButton,
} from '@/components/admin/ui';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import PlanCard from '@/components/billing/PlanCard';
import {
  DEFAULT_FREE_DURATION_UNIT,
  DEFAULT_FREE_DURATION_VALUE,
  DEFAULT_GRACE_PERIOD_DAYS,
  DEFAULT_TRIAL_DAYS,
  PlanCardData,
} from '@/lib/billingHelpers';

export interface PlatformPlanEditorItem extends PlanCardData {
  _count?: {
    stores: number;
    invoices: number;
  };
}

interface FormState {
  id: string | null;
  name: string;
  slug: string;
  description: string;
  billingType: 'FREE' | 'FIXED_MONTHLY' | 'PAY_AS_YOU_GO';
  monthlyPrice: string;
  percentageRate: string;
  minimumMonthlyFee: string;
  freeDurationValue: string;
  freeDurationUnit: 'DAYS' | 'MONTHS';
  gracePeriodDays: string;
  trialDays: string;
  creemProductId: string;
  featuresText: string;
  badgeText: string;
  sortOrder: string;
  isActive: boolean;
  isFeatured: boolean;
  isDefault: boolean;
}

function toInitialFormState(plan?: PlatformPlanEditorItem | null): FormState {
  if (!plan) {
    return {
      id: null,
      name: '',
      slug: '',
      description: '',
      billingType: 'FIXED_MONTHLY',
      monthlyPrice: '4900',
      percentageRate: '2.5',
      minimumMonthlyFee: '',
      freeDurationValue: String(DEFAULT_FREE_DURATION_VALUE),
      freeDurationUnit: DEFAULT_FREE_DURATION_UNIT,
      gracePeriodDays: String(DEFAULT_GRACE_PERIOD_DAYS),
      trialDays: String(DEFAULT_TRIAL_DAYS),
      creemProductId: '',
      featuresText:
        'Unlimited products\nCustom storefront theme\nEmail & analytics reporting',
      badgeText: '',
      sortOrder: '0',
      isActive: true,
      isFeatured: false,
      isDefault: false,
    };
  }

  return {
    id: plan.id,
    name: plan.name,
    slug: plan.slug,
    description: plan.description || '',
    billingType:
      plan.billingType === 'FREE'
        ? 'FREE'
        : plan.billingType === 'PAY_AS_YOU_GO'
          ? 'PAY_AS_YOU_GO'
          : 'FIXED_MONTHLY',
    monthlyPrice:
      plan.monthlyPrice !== null && plan.monthlyPrice !== undefined
        ? String(plan.monthlyPrice)
        : '0',
    percentageRate:
      plan.percentageRate !== null && plan.percentageRate !== undefined
        ? String(plan.percentageRate)
        : '2.5',
    minimumMonthlyFee:
      plan.minimumMonthlyFee !== null && plan.minimumMonthlyFee !== undefined
        ? String(plan.minimumMonthlyFee)
        : '',
    freeDurationValue: String(
      plan.freeDurationValue ?? DEFAULT_FREE_DURATION_VALUE
    ),
    freeDurationUnit: plan.freeDurationUnit === 'MONTHS' ? 'MONTHS' : 'DAYS',
    gracePeriodDays: String(plan.gracePeriodDays ?? DEFAULT_GRACE_PERIOD_DAYS),
    trialDays: String(plan.trialDays ?? DEFAULT_TRIAL_DAYS),
    creemProductId: plan.creemProductId || '',
    featuresText: (plan.features || []).join('\n'),
    badgeText: plan.badgeText || '',
    sortOrder: String(plan.sortOrder ?? 0),
    isActive: plan.isActive,
    isFeatured: plan.isFeatured,
    isDefault: Boolean(plan.isDefault),
  };
}

export default function PlatformPlanEditorClient({
  initialPlan = null,
}: {
  initialPlan?: PlatformPlanEditorItem | null;
}) {
  const router = useRouter();
  const { showToast } = useAdminToast();
  const isEdit = Boolean(initialPlan?.id);

  const [form, setForm] = useState<FormState>(() => toInitialFormState(initialPlan));
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const previewPlan: PlanCardData = useMemo(
    () => ({
      id: form.id || 'preview',
      name: form.name.trim() || 'New SaaS Plan',
      slug: form.slug.trim() || 'new-plan',
      description:
        form.description.trim() ||
        'Configure free starter, fixed monthly, or pay-as-you-go transaction pricing.',
      billingType: form.billingType,
      monthlyPrice:
        form.billingType === 'FIXED_MONTHLY'
          ? Number(form.monthlyPrice || 0)
          : form.billingType === 'FREE'
            ? 0
            : null,
      percentageRate:
        form.billingType === 'PAY_AS_YOU_GO'
          ? Number(form.percentageRate || 0)
          : null,
      minimumMonthlyFee:
        form.billingType === 'PAY_AS_YOU_GO' && form.minimumMonthlyFee !== ''
          ? Number(form.minimumMonthlyFee || 0)
          : null,
      freeDurationValue:
        form.billingType === 'FREE'
          ? Math.max(1, parseInt(form.freeDurationValue || '14', 10) || 14)
          : null,
      freeDurationUnit: form.billingType === 'FREE' ? form.freeDurationUnit : null,
      gracePeriodDays: Math.max(
        0,
        parseInt(form.gracePeriodDays || String(DEFAULT_GRACE_PERIOD_DAYS), 10) ||
          DEFAULT_GRACE_PERIOD_DAYS
      ),
      trialDays:
        form.billingType === 'FREE'
          ? 0
          : Math.max(0, parseInt(form.trialDays || '14', 10) || 0),
      creemProductId: form.creemProductId.trim() || null,
      features: form.featuresText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
      badgeText: form.badgeText.trim() || null,
      sortOrder: parseInt(form.sortOrder || '0', 10) || 0,
      isActive: form.isActive,
      isFeatured: form.isFeatured,
      isDefault: form.isDefault,
    }),
    [form]
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        slug: form.slug.trim() || undefined,
        description: form.description.trim() || null,
        billingType: form.billingType,
        monthlyPrice:
          form.billingType === 'FIXED_MONTHLY'
            ? Number(form.monthlyPrice || 0)
            : form.billingType === 'FREE'
              ? 0
              : null,
        percentageRate:
          form.billingType === 'PAY_AS_YOU_GO' ? Number(form.percentageRate || 0) : null,
        minimumMonthlyFee:
          form.billingType === 'PAY_AS_YOU_GO' && form.minimumMonthlyFee !== ''
            ? Number(form.minimumMonthlyFee)
            : null,
        freeDurationValue:
          form.billingType === 'FREE'
            ? Math.max(1, parseInt(form.freeDurationValue || '14', 10) || 14)
            : null,
        freeDurationUnit: form.billingType === 'FREE' ? form.freeDurationUnit : null,
        gracePeriodDays: parseInt(form.gracePeriodDays || '15', 10),
        trialDays:
          form.billingType === 'FREE' ? 0 : parseInt(form.trialDays || '14', 10),
        creemProductId:
          form.billingType === 'FREE' ? null : form.creemProductId.trim() || null,
        features: form.featuresText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        badgeText: form.badgeText.trim() || null,
        sortOrder: parseInt(form.sortOrder || '0', 10) || 0,
        isActive: form.isActive,
        isFeatured: form.isFeatured,
        isDefault: form.isDefault,
      };

      const url = isEdit
        ? `/api/platform/plans/${form.id}`
        : '/api/platform/plans';
      const method = isEdit ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save plan');

      showToast(
        isEdit
          ? `Updated plan "${data.plan.name}".`
          : `Created plan "${data.plan.name}".`,
        'success'
      );
      router.push('/platform/plans');
      router.refresh();
    } catch (err: any) {
      showToast(err?.message || 'Failed to save plan', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!form.id) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/platform/plans/${form.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not delete plan');

      showToast(`Deleted plan "${form.name}".`, 'success');
      router.push('/platform/plans');
      router.refresh();
    } catch (err: any) {
      showToast(err?.message || 'Could not delete plan', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={isEdit ? `Edit Plan: ${initialPlan?.name}` : 'Create New SaaS Plan'}
        subtitle="Configure pricing, billing model, Creem product mapping, grace period, and preview the merchant plan card live."
        backHref="/platform/plans"
        backLabel="Back to Plans"
        secondaryActions={
          isEdit ? (
            <AdminButton
              type="button"
              variant="destructive"
              loading={deleting}
              onClick={handleDelete}
              icon={<Trash2 className="w-3.5 h-3.5" />}
            >
              Delete Plan
            </AdminButton>
          ) : null
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2">
          <AdminCard
            title="Plan Configuration"
            subtitle="Changes reflect immediately in the live card preview on the right."
          >
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#202223] mb-1">
                    Plan Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="e.g. Starter Monthly or Pay As You Go"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202223] mb-1">
                    Slug (URL identifier)
                  </label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                    placeholder="auto-generated if blank"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#202223] mb-1">
                  Card Description
                </label>
                <input
                  type="text"
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="Short summary shown under plan title"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#202223] mb-1">
                    Billing Type *
                  </label>
                  <select
                    value={form.billingType}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        billingType: e.target.value as
                          | 'FREE'
                          | 'FIXED_MONTHLY'
                          | 'PAY_AS_YOU_GO',
                      }))
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg"
                  >
                    <option value="FREE">FREE</option>
                    <option value="FIXED_MONTHLY">FIXED_MONTHLY</option>
                    <option value="PAY_AS_YOU_GO">PAY_AS_YOU_GO</option>
                  </select>
                </div>

                {form.billingType === 'FREE' ? (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-[#202223] mb-1">
                        Free Duration *
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={form.freeDurationValue}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            freeDurationValue: e.target.value,
                          }))
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#202223] mb-1">
                        Duration Unit *
                      </label>
                      <select
                        value={form.freeDurationUnit}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            freeDurationUnit: e.target.value as 'DAYS' | 'MONTHS',
                          }))
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg"
                      >
                        <option value="DAYS">Days</option>
                        <option value="MONTHS">Months</option>
                      </select>
                    </div>
                  </>
                ) : form.billingType === 'FIXED_MONTHLY' ? (
                  <div>
                    <label className="block text-xs font-semibold text-[#202223] mb-1">
                      Monthly Price (PKR) *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={form.monthlyPrice}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, monthlyPrice: e.target.value }))
                      }
                      className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg"
                    />
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-xs font-semibold text-[#202223] mb-1">
                        Order Percentage Rate (%) *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        max="100"
                        required
                        value={form.percentageRate}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, percentageRate: e.target.value }))
                        }
                        className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#202223] mb-1">
                        Min Monthly Floor (PKR, optional)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={form.minimumMonthlyFee}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            minimumMonthlyFee: e.target.value,
                          }))
                        }
                        placeholder="0.00"
                        className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg"
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#202223] mb-1">
                    Grace Period (Days)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.gracePeriodDays}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, gracePeriodDays: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202223] mb-1">
                    Free Trial (Days)
                  </label>
                  <input
                    type="number"
                    min="0"
                    disabled={form.billingType === 'FREE'}
                    value={form.billingType === 'FREE' ? '0' : form.trialDays}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, trialDays: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg disabled:bg-neutral-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202223] mb-1">
                    Badge Text
                  </label>
                  <input
                    type="text"
                    value={form.badgeText}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, badgeText: e.target.value }))
                    }
                    placeholder="Popular / Zero Base"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#202223] mb-1">
                    Sort Order
                  </label>
                  <input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, sortOrder: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg"
                  />
                </div>
              </div>

              {form.billingType === 'FIXED_MONTHLY' ? (
                <div>
                  <label className="block text-xs font-semibold text-[#202223] mb-1">
                    Creem Product ID (optional, for Credit Card checkout)
                  </label>
                  <input
                    type="text"
                    value={form.creemProductId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, creemProductId: e.target.value }))
                    }
                    placeholder="e.g. prod_1234567890"
                    className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg font-mono"
                  />
                </div>
              ) : form.billingType === 'PAY_AS_YOU_GO' ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-xs text-emerald-900">
                  Pay-As-You-Go plans use <strong>Bank Transfer</strong> settlement only. Stores activate immediately and receive an auto-generated month-end invoice based on monthly order volume.
                </div>
              ) : null}

              <div>
                <label className="block text-xs font-semibold text-[#202223] mb-1">
                  Plan Features (one per line)
                </label>
                <textarea
                  rows={4}
                  value={form.featuresText}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, featuresText: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg font-sans"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#e1e3e5]">
                <div className="flex flex-wrap items-center gap-5 text-xs">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, isActive: e.target.checked }))
                      }
                      className="rounded border-neutral-300"
                    />
                    <span className="font-medium text-[#202223]">
                      Active (visible to stores)
                    </span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isFeatured}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, isFeatured: e.target.checked }))
                      }
                      className="rounded border-neutral-300"
                    />
                    <span className="font-medium text-[#202223]">Featured highlight</span>
                  </label>

                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.isDefault}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, isDefault: e.target.checked }))
                      }
                      className="rounded border-neutral-300"
                    />
                    <span className="font-medium text-[#202223]">
                      Default plan for new stores
                    </span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <AdminButton href="/platform/plans" variant="secondary">
                    Cancel
                  </AdminButton>
                  <AdminButton
                    type="submit"
                    variant="primary"
                    loading={saving}
                    icon={<Check className="w-3.5 h-3.5" />}
                  >
                    {isEdit ? 'Save Plan Changes' : 'Create Plan'}
                  </AdminButton>
                </div>
              </div>
            </form>
          </AdminCard>
        </div>

        {/* Live Merchant Card Preview */}
        <div className="space-y-3 lg:sticky lg:top-6">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6d7175] px-1">
            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
            <span>Live Merchant Plan Card Preview</span>
          </div>
          <PlanCard plan={previewPlan} previewMode />
        </div>
      </div>
    </div>
  );
}
