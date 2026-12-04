import React from 'react';
import Link from 'next/link';
import {
  Store,
  CheckCircle2,
  Clock,
  Ban,
  AlertTriangle,
  Users,
  Package,
  ShoppingCart,
  ArrowRight,
} from 'lucide-react';
import { guardPlatformPage } from '@/lib/auth/platformGuard';
import PlatformForbiddenView from '@/components/platform/PlatformForbiddenView';
import { platformService } from '@/services/platformService';
import { AdminPageHeader, AdminCard, AdminButton } from '@/components/admin/ui';
import PlatformStoresClient, {
  SerializedPlatformStoreRow,
} from '@/components/platform/PlatformStoresClient';

export const revalidate = 0;

export default async function PlatformOverviewPage() {
  const { authorized, admin } = await guardPlatformPage('/platform');
  if (!authorized) {
    return <PlatformForbiddenView email={admin.email} />;
  }

  const [metrics, stores] = await Promise.all([
    platformService.getPlatformMetrics(),
    platformService.listStores(),
  ]);

  const serializedStores: SerializedPlatformStoreRow[] = stores.map((s) => ({
    ...s,
    trialEndsAt: s.trialEndsAt ? s.trialEndsAt.toISOString() : null,
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  }));

  const metricCards = [
    {
      label: 'Total Stores',
      value: metrics.totalStores,
      sub: `${metrics.activeStores} paid · ${metrics.trialingStores} trialing`,
      icon: Store,
      tone: 'text-[#202223] bg-neutral-100',
    },
    {
      label: 'Active Paid Plans',
      value: metrics.activeStores,
      sub: 'Subscription active',
      icon: CheckCircle2,
      tone: 'text-emerald-700 bg-emerald-50',
    },
    {
      label: 'Active Trials',
      value: metrics.trialingStores,
      sub: 'Within trial window',
      icon: Clock,
      tone: 'text-sky-700 bg-sky-50',
    },
    {
      label: 'Suspended Stores',
      value: metrics.suspendedStores,
      sub: 'Admin blocked',
      icon: Ban,
      tone: 'text-rose-700 bg-rose-50',
    },
    {
      label: 'Expired / Canceled',
      value: metrics.expiredOrCanceledStores + metrics.pastDueStores,
      sub: `${metrics.expiredOrCanceledStores} expired/canceled · ${metrics.pastDueStores} past due`,
      icon: AlertTriangle,
      tone: 'text-amber-700 bg-amber-50',
    },
    {
      label: 'Total Users',
      value: metrics.totalUsers,
      sub: `${metrics.superAdminCount} super admin(s)`,
      icon: Users,
      tone: 'text-indigo-700 bg-indigo-50',
    },
    {
      label: 'Total Products',
      value: metrics.totalProducts,
      sub: 'Across all tenants',
      icon: Package,
      tone: 'text-violet-700 bg-violet-50',
    },
    {
      label: 'Total Orders',
      value: metrics.totalOrders,
      sub: `$${metrics.grossPlatformRevenue.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })} GMV`,
      icon: ShoppingCart,
      tone: 'text-emerald-700 bg-emerald-50',
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Platform Overview"
        subtitle="Multi-tenant health metrics, trial expirations, and store governance across Neon PostgreSQL."
        secondaryActions={
          <div className="flex items-center gap-2">
            <AdminButton href="/platform/plans" variant="secondary">
              SaaS Plans
            </AdminButton>
            <AdminButton href="/platform/payments" variant="secondary">
              Payments
            </AdminButton>
            <AdminButton href="/platform/users" variant="secondary">
              Users ({metrics.totalUsers})
            </AdminButton>
          </div>
        }
        primaryAction={
          <Link
            href="/platform/stores"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#202223] text-white hover:bg-neutral-800 transition-colors"
          >
            <span>All Stores</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        }
      />

      {/* High-Level Platform KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <AdminCard key={card.label} padding="sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-[#6d7175]">{card.label}</p>
                  <p className="text-2xl font-bold text-[#202223] tracking-tight mt-1 tabular-nums">
                    {card.value.toLocaleString()}
                  </p>
                  <p className="text-[11px] text-[#8A8A8A] mt-1">{card.sub}</p>
                </div>
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${card.tone}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
            </AdminCard>
          );
        })}
      </div>

      {/* Store Directory Table */}
      <PlatformStoresClient initialStores={serializedStores} />
    </div>
  );
}
