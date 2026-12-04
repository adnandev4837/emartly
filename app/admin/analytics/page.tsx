import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import { buildAdminPath } from '@/lib/stores/storePaths';
import { analyticsService } from '@/services/analyticsService';
import { formatPrice } from '@/lib/utilities';
import SalesChart from '@/components/admin/SalesChart';
import {
  AdminPageHeader,
  AdminCard,
  AdminButton,
  AdminBadge,
} from '@/components/admin/ui';
import { Calendar, DollarSign, TrendingUp, ShoppingBag, Users, ArrowUpRight } from 'lucide-react';

export const revalidate = 0;

interface AdminAnalyticsPageProps {
  searchParams: Promise<{
    period?: string;
  }>;
}

export default async function AdminAnalyticsPage(props: AdminAnalyticsPageProps) {
  const searchParams = await props.searchParams;
  const admin = await getAdminSession();
  if (!admin) redirect('/login');

  const period = searchParams.period || '30d';
  const storeId = await resolveAdminStoreId(admin);
  const storeSlug = admin.storeSlug;
  const metrics = await analyticsService.getDashboardMetrics(storeId, period);

  const periods = [
    { label: 'Last 7 Days', value: '7d' },
    { label: 'Last 30 Days', value: '30d' },
    { label: 'Last 90 Days', value: '90d' },
    { label: 'Past 12 Months', value: '12m' },
    { label: 'All Time', value: 'all' },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <AdminPageHeader
        title="Analytics & Financial Reports"
        subtitle="Monitor store sales velocity, order conversion benchmarks, and product revenue performance."
        primaryAction={
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#e1e3e5] shadow-2xs">
            <Calendar className="w-3.5 h-3.5 text-[#6d7175] ml-2 mr-1" />
            {periods.map((p) => {
              const isActive = period === p.value;
              return (
                <Link
                  key={p.value}
                  href={buildAdminPath(storeSlug, `/admin/analytics?period=${p.value}`)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    isActive
                      ? 'bg-neutral-900 text-white shadow-xs'
                      : 'text-[#6d7175] hover:text-[#202223] hover:bg-[#f6f6f7]'
                  }`}
                >
                  {p.label}
                </Link>
              );
            })}
          </div>
        }
      />

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminCard padding="sm">
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6d7175]">
              Gross Sales ({period.toUpperCase()})
            </span>
            <p className="text-2xl font-bold text-[#202223] tracking-tight">
              {formatPrice(metrics.totalSales)}
            </p>
            <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
              <ArrowUpRight className="w-3 h-3" /> Real-time settled orders
            </span>
          </div>
        </AdminCard>

        <AdminCard padding="sm">
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6d7175]">
              Total Orders Placed
            </span>
            <p className="text-2xl font-bold text-[#202223] tracking-tight">{metrics.totalOrders}</p>
            <span className="text-[11px] text-[#0c4a8a] font-semibold">Across all sales channels</span>
          </div>
        </AdminCard>

        <AdminCard padding="sm">
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6d7175]">
              Average Order Value (AOV)
            </span>
            <p className="text-2xl font-bold text-[#202223] tracking-tight">
              {formatPrice(metrics.averageOrderValue)}
            </p>
            <span className="text-[11px] text-emerald-700 font-semibold">Per completed basket</span>
          </div>
        </AdminCard>

        <AdminCard padding="sm">
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#6d7175]">
              Active Customers
            </span>
            <p className="text-2xl font-bold text-[#202223] tracking-tight">
              {metrics.totalCustomers}
            </p>
            <span className="text-[11px] text-[#6d7175] font-semibold">Registered profiles</span>
          </div>
        </AdminCard>
      </div>

      {/* Revenue Trajectory Chart */}
      <AdminCard
        title="Revenue Trajectory"
        subtitle="Historical transactions aggregated by day"
        actions={
          <AdminBadge tone="info" size="sm">
            Period: {periods.find((p) => p.value === period)?.label}
          </AdminBadge>
        }
      >
        <div className="pt-2">
          <SalesChart data={metrics.salesChartData} />
        </div>
      </AdminCard>

      {/* Top Revenue Generating Products */}
      <AdminCard
        title="Top Revenue Generating Products"
        subtitle="Ranked performance for this period"
      >
        {metrics.topProducts.length === 0 ? (
          <p className="text-xs text-[#6d7175] py-8 text-center">
            No product revenue recorded for this period.
          </p>
        ) : (
          <div className="divide-y divide-[#e1e3e5]">
            {metrics.topProducts.map((p, idx) => (
              <div key={idx} className="py-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-3 min-w-0 pr-4">
                  <span className="w-5 text-[#6d7175] font-mono font-medium shrink-0">
                    #{idx + 1}
                  </span>
                  <span className="font-semibold text-[#202223] truncate">{p.title}</span>
                </div>
                <div className="flex items-center gap-6 shrink-0">
                  <span className="text-[#6d7175]">{p.count} units sold</span>
                  <span className="font-bold text-[#202223]">{formatPrice(p.total)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </AdminCard>
    </div>
  );
}
