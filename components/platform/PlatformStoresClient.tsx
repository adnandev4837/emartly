'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  ExternalLink,
  Eye,
  Ban,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Store,
  ArrowUpRight,
} from 'lucide-react';
import {
  AdminCard,
  AdminBadge,
  AdminButton,
  getStatusTone,
} from '@/components/admin/ui';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import { STORE_PLAN_TIERS } from '@/lib/stores/storeHelpers';

export interface SerializedPlatformStoreRow {
  id: string;
  name: string;
  slug: string;
  planTier: string;
  subscriptionStatus: string;
  effectiveStatus: string;
  trialEndsAt: string | null;
  trialDaysRemaining: number | null;
  isTrialExpired: boolean;
  isSuspended: boolean;
  suspensionReason?: string | null;
  createdAt: string;
  updatedAt: string;
  owner: {
    id: string;
    name: string;
    email: string;
    isSuperAdmin: boolean;
  } | null;
  counts: {
    products: number;
    orders: number;
    customers: number;
    members: number;
  };
}

interface PlatformStoresClientProps {
  initialStores: SerializedPlatformStoreRow[];
  title?: string;
  subtitle?: string;
  defaultStatusFilter?: string;
}

const STATUS_TABS = [
  { key: 'ALL', label: 'All Stores' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'TRIALING', label: 'Trialing' },
  { key: 'SUSPENDED', label: 'Suspended' },
  { key: 'EXPIRED', label: 'Expired' },
  { key: 'CANCELED', label: 'Canceled' },
  { key: 'PAST_DUE', label: 'Past Due' },
];

export default function PlatformStoresClient({
  initialStores,
  title = 'Stores Directory',
  subtitle = 'Inspect tenant storefronts, subscription health, trial windows, and suspension controls.',
  defaultStatusFilter = 'ALL',
}: PlatformStoresClientProps) {
  const router = useRouter();
  const { showToast } = useAdminToast();
  const [stores, setStores] = useState<SerializedPlatformStoreRow[]>(initialStores);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(defaultStatusFilter);
  const [planFilter, setPlanFilter] = useState('ALL');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredStores = useMemo(() => {
    const q = search.trim().toLowerCase();
    return stores.filter((s) => {
      if (q) {
        const hit =
          s.name.toLowerCase().includes(q) ||
          s.slug.toLowerCase().includes(q) ||
          (s.owner?.name || '').toLowerCase().includes(q) ||
          (s.owner?.email || '').toLowerCase().includes(q);
        if (!hit) return false;
      }

      if (statusFilter !== 'ALL') {
        if (statusFilter === 'SUSPENDED') {
          if (!s.isSuspended) return false;
        } else if (s.effectiveStatus !== statusFilter) {
          return false;
        }
      }

      if (planFilter !== 'ALL' && s.planTier.toUpperCase() !== planFilter) {
        return false;
      }

      return true;
    });
  }, [stores, search, statusFilter, planFilter]);

  const handleToggleSuspend = async (store: SerializedPlatformStoreRow) => {
    setBusyId(store.id);
    try {
      const nextSuspended = !store.isSuspended;
      const res = await fetch(`/api/platform/stores/${store.id}/suspend`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isSuspended: nextSuspended }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update suspension status');
      }

      setStores((prev) =>
        prev.map((item) =>
          item.id === store.id
            ? {
                ...item,
                isSuspended: nextSuspended,
                effectiveStatus: nextSuspended
                  ? 'SUSPENDED'
                  : item.isTrialExpired
                    ? 'EXPIRED'
                    : item.subscriptionStatus,
              }
            : item
        )
      );

      showToast(
        nextSuspended
          ? `Suspended "${store.name}" (/${store.slug}).`
          : `Restored "${store.name}" (/${store.slug}).`,
        'success'
      );
      router.refresh();
    } catch (err: any) {
      showToast(err.message || 'Action failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <AdminCard
      title={title}
      subtitle={subtitle}
      badge={
        <AdminBadge tone="neutral" size="sm">
          {filteredStores.length} of {stores.length}
        </AdminBadge>
      }
      padding="none"
    >
      {/* Filters & Search Toolbar */}
      <div className="p-4 border-b border-[#e1e3e5] space-y-3 bg-[#fbfbfb]">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#8A8A8A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search store name, slug, owner name, or email..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg text-[#202223] placeholder:text-[#8A8A8A] focus:outline-none focus:ring-2 focus:ring-black/10"
            />
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="plan-filter" className="text-xs font-medium text-[#6d7175]">
              Plan:
            </label>
            <select
              id="plan-filter"
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-[#e1e3e5] rounded-lg text-[#202223] focus:outline-none"
            >
              <option value="ALL">All Plans</option>
              {STORE_PLAN_TIERS.map((tier) => (
                <option key={tier} value={tier}>
                  {tier}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#202223] text-white'
                    : 'bg-white border border-[#e1e3e5] text-[#6d7175] hover:text-[#202223]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Table */}
      {filteredStores.length === 0 ? (
        <div className="p-12 text-center space-y-2">
          <Store className="w-8 h-8 text-neutral-300 mx-auto" />
          <p className="text-sm font-semibold text-[#202223]">No matching stores</p>
          <p className="text-xs text-[#6d7175]">
            Try clearing your search query or changing the status/plan filters.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e1e3e5] bg-[#fbfbfb] text-[11px] font-semibold uppercase tracking-wider text-[#6d7175]">
                <th className="py-3 px-4">Store &amp; Slug</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4">Plan &amp; Status</th>
                <th className="py-3 px-4">Trial Window</th>
                <th className="py-3 px-4">Suspension</th>
                <th className="py-3 px-4 text-right">Usage</th>
                <th className="py-3 px-4">Created</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e1e3e5] text-xs">
              {filteredStores.map((store) => {
                const subTone =
                  store.effectiveStatus === 'SUSPENDED'
                    ? 'critical'
                    : store.effectiveStatus === 'TRIALING'
                      ? 'info'
                      : store.effectiveStatus === 'PAST_DUE'
                        ? 'attention'
                        : getStatusTone(store.effectiveStatus);

                const trialDateLabel = store.trialEndsAt
                  ? new Date(store.trialEndsAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : '—';

                return (
                  <tr key={store.id} className="hover:bg-[#fafafa] transition-colors">
                    <td className="py-3.5 px-4 align-top">
                      <Link
                        href={`/platform/stores/${store.id}`}
                        className="font-semibold text-[#202223] hover:underline block"
                      >
                        {store.name}
                      </Link>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-[#6d7175]">
                        <code className="px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-700 font-mono">
                          /{store.slug}
                        </code>
                        <a
                          href={`/${store.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 text-emerald-700 hover:underline"
                          title="Open tenant storefront in new tab"
                        >
                          <span>Storefront</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      {store.owner ? (
                        <div>
                          <div className="font-medium text-[#202223] flex items-center gap-1.5">
                            <span>{store.owner.name}</span>
                            {store.owner.isSuperAdmin && (
                              <AdminBadge tone="info" size="sm">
                                Super
                              </AdminBadge>
                            )}
                          </div>
                          <div className="text-[11px] text-[#6d7175] mt-0.5">
                            {store.owner.email}
                          </div>
                        </div>
                      ) : (
                        <span className="text-[#8A8A8A]">Unassigned</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top space-y-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <AdminBadge tone="neutral" size="sm">
                          {store.planTier}
                        </AdminBadge>
                        <AdminBadge tone={subTone} size="sm" dot>
                          {store.effectiveStatus}
                        </AdminBadge>
                      </div>
                      {store.effectiveStatus !== store.subscriptionStatus && (
                        <div className="text-[10px] text-[#8A8A8A]">
                          Stored: {store.subscriptionStatus}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      {store.trialEndsAt ? (
                        <div className="space-y-0.5">
                          <div className="font-medium text-[#202223]">{trialDateLabel}</div>
                          {store.subscriptionStatus === 'TRIALING' && (
                            <div
                              className={`text-[11px] inline-flex items-center gap-1 font-medium ${
                                store.isTrialExpired
                                  ? 'text-rose-600'
                                  : (store.trialDaysRemaining ?? 0) <= 3
                                    ? 'text-amber-700'
                                    : 'text-[#6d7175]'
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
                                  <span>{store.trialDaysRemaining}d left</span>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      ) : (
                        <span className="text-[#8A8A8A]">No trial limit</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top">
                      {store.isSuspended ? (
                        <AdminBadge tone="critical" size="sm" dot>
                          Suspended
                        </AdminBadge>
                      ) : (
                        <AdminBadge tone="success" size="sm" dot>
                          Active
                        </AdminBadge>
                      )}
                    </td>

                    <td className="py-3.5 px-4 align-top text-right tabular-nums">
                      <div className="font-medium text-[#202223]">
                        {store.counts.products} products
                      </div>
                      <div className="text-[11px] text-[#6d7175]">
                        {store.counts.orders} orders &middot; {store.counts.customers} customers
                      </div>
                    </td>

                    <td className="py-3.5 px-4 align-top text-[#6d7175] whitespace-nowrap">
                      {new Date(store.createdAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>

                    <td className="py-3.5 px-4 align-top text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <AdminButton
                          href={`/platform/stores/${store.id}`}
                          variant="secondary"
                          size="sm"
                          icon={<Eye className="w-3.5 h-3.5" />}
                        >
                          Inspect
                        </AdminButton>

                        {store.isSuspended &&
                        store.suspensionReason === 'OVERDUE_INVOICE' ? (
                          <AdminButton
                            href="/platform/payments"
                            variant="secondary"
                            size="sm"
                            icon={<Ban className="w-3.5 h-3.5 text-rose-600" />}
                            title="Suspended for overdue invoice — approve the overdue invoice in Payments to unsuspend"
                          >
                            Approve Invoice to Unsuspend
                          </AdminButton>
                        ) : (
                          <AdminButton
                            variant={store.isSuspended ? 'secondary' : 'destructive'}
                            size="sm"
                            loading={busyId === store.id}
                            onClick={() => handleToggleSuspend(store)}
                            icon={
                              store.isSuspended ? (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Ban className="w-3.5 h-3.5" />
                              )
                            }
                          >
                            {store.isSuspended ? 'Unsuspend' : 'Suspend'}
                          </AdminButton>
                        )}

                        <a
                          href={`/${store.slug}/preview`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 rounded-lg border border-[#e1e3e5] text-[#6d7175] hover:text-[#202223] hover:bg-neutral-50 transition-colors"
                          title="Preview theme canvas"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </AdminCard>
  );
}
