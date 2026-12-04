import React from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import { analyticsService } from '@/services/analyticsService';
import { buildAdminPath } from '@/lib/stores/storePaths';
import { formatPrice, formatDate } from '@/lib/utilities';
import StatusBadge from '@/components/admin/StatusBadge';
import SalesChart from '@/components/admin/SalesChart';
import {
  AdminPageHeader,
  AdminCard,
  AdminButton,
  AdminBadge,
} from '@/components/admin/ui';
import {
  DollarSign,
  ShoppingCart,
  Users,
  TrendingUp,
  ArrowRight,
  AlertTriangle,
  Package,
  Plus,
  Palette,
  Percent,
  CheckCircle2,
  Boxes,
} from 'lucide-react';

export const revalidate = 0;

export default async function AdminDashboardPage() {
  const admin = await getAdminSession();
  if (!admin) {
    redirect('/login');
  }

  const storeId = await resolveAdminStoreId(admin);
  const storeSlug = admin.storeSlug;
  const metrics = await analyticsService.getDashboardMetrics(storeId);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <AdminPageHeader
        title="Dashboard"
        subtitle="Real-time performance metrics, customer orders, and store velocity."
        primaryAction={
          <AdminButton
            href="/admin/online-store/customize"
            variant="primary"
            icon={<Palette className="w-4 h-4 text-emerald-400" />}
          >
            Customizer
          </AdminButton>
        }
        secondaryActions={
          <div className="flex items-center gap-2">
            <AdminButton
              href="/admin/products/new"
              variant="secondary"
              icon={<Plus className="w-3.5 h-3.5" />}
            >
              Add Product
            </AdminButton>
            <AdminButton
              href="/admin/discounts/new"
              variant="secondary"
              icon={<Percent className="w-3.5 h-3.5" />}
            >
              Create Discount
            </AdminButton>
          </div>
        }
      />

      {/* KPI Cards (Shopify Polaris Metric Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Sales */}
        <AdminCard padding="sm">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[#6d7175]">
              <span className="text-xs font-semibold uppercase tracking-wider">Total Sales</span>
              <div className="p-1.5 bg-[#cbf4c9] text-[#0e6245] rounded-md">
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between pt-1">
              <span className="text-2xl font-bold text-[#202223] tracking-tight">
                {formatPrice(metrics.totalSales)}
              </span>
              <AdminBadge tone="success" size="sm" dot>
                +14.2%
              </AdminBadge>
            </div>
            <p className="text-[11px] text-[#6d7175]">Net recorded revenue</p>
          </div>
        </AdminCard>

        {/* Total Orders */}
        <AdminCard padding="sm">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[#6d7175]">
              <span className="text-xs font-semibold uppercase tracking-wider">Total Orders</span>
              <div className="p-1.5 bg-[#cbe5fe] text-[#0c4a8a] rounded-md">
                <ShoppingCart className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between pt-1">
              <span className="text-2xl font-bold text-[#202223] tracking-tight">
                {metrics.totalOrders}
              </span>
              <span className="text-[11px] font-semibold text-neutral-500">All channels</span>
            </div>
            <p className="text-[11px] text-[#6d7175]">Customer checkout transactions</p>
          </div>
        </AdminCard>

        {/* Average Order Value */}
        <AdminCard padding="sm">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[#6d7175]">
              <span className="text-xs font-semibold uppercase tracking-wider">Average Order Value</span>
              <div className="p-1.5 bg-[#f3e8ff] text-[#6b21a8] rounded-md">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between pt-1">
              <span className="text-2xl font-bold text-[#202223] tracking-tight">
                {formatPrice(metrics.averageOrderValue)}
              </span>
              <AdminBadge tone="success" size="sm">
                +8.5%
              </AdminBadge>
            </div>
            <p className="text-[11px] text-[#6d7175]">Average cart basket size</p>
          </div>
        </AdminCard>

        {/* Total Customers */}
        <AdminCard padding="sm">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-[#6d7175]">
              <span className="text-xs font-semibold uppercase tracking-wider">Total Customers</span>
              <div className="p-1.5 bg-[#ffea8a] text-[#5c4400] rounded-md">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline justify-between pt-1">
              <span className="text-2xl font-bold text-[#202223] tracking-tight">
                {metrics.totalCustomers}
              </span>
              <span className="text-[11px] font-semibold text-emerald-700">Active</span>
            </div>
            <p className="text-[11px] text-[#6d7175]">Registered client accounts</p>
          </div>
        </AdminCard>
      </div>

      {/* Main Two-Column Row: Sales Chart & Low Stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sales Chart Card */}
        <div className="lg:col-span-8">
          <AdminCard
            title="Revenue Over Time"
            subtitle="Daily gross revenue recorded in USD across all payment channels"
            actions={
              <AdminBadge tone="neutral" size="sm">
                Past 7 Days
              </AdminBadge>
            }
          >
            <div className="pt-2">
              <SalesChart data={metrics.salesChartData} />
            </div>
          </AdminCard>
        </div>

        {/* Inventory / Stock Alerts Card */}
        <div className="lg:col-span-4">
          <AdminCard
            title={
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <span>Inventory Alerts</span>
              </div>
            }
            subtitle="Items requiring restocking"
            actions={
              <Link
                href={buildAdminPath(storeSlug, '/admin/inventory')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                View all
              </Link>
            }
            footer={
              <AdminButton href="/admin/inventory" variant="secondary" size="sm" className="w-full">
                Manage Stock Levels
              </AdminButton>
            }
          >
            <div className="divide-y divide-[#e1e3e5]">
              {metrics.lowStockVariants.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#6d7175]">
                  <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto mb-2" />
                  All inventory stock levels are healthy.
                </div>
              ) : (
                metrics.lowStockVariants.slice(0, 5).map((v) => (
                  <div key={v.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div className="truncate pr-2">
                      <p className="font-semibold text-[#202223] truncate">{v.product.title}</p>
                      <p className="text-[11px] text-[#6d7175]">{v.title}</p>
                    </div>
                    <span className="font-semibold px-2 py-0.5 rounded-full text-[10px] bg-[#fed3d1] text-[#8e1f0b] border border-[#fca39e] shrink-0">
                      {v.inventoryQuantity} left
                    </span>
                  </div>
                ))
              )}
            </div>
          </AdminCard>
        </div>
      </div>

      {/* Bottom Row: Recent Orders & Top Performing Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Customer Orders Table */}
        <div className="lg:col-span-8">
          <AdminCard
            title="Recent Customer Orders"
            subtitle="Latest orders received through online checkout"
            actions={
              <Link
                href={buildAdminPath(storeSlug, '/admin/orders')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
              >
                All Orders <ArrowRight className="w-3 h-3" />
              </Link>
            }
            padding="none"
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[#fcfcfc] text-[#6d7175] font-semibold border-b border-[#e1e3e5]">
                  <tr>
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4">Fulfillment</th>
                    <th className="py-3 px-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e1e3e5]">
                  {metrics.recentOrders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#6d7175]">
                        No orders recorded yet.
                      </td>
                    </tr>
                  ) : (
                    metrics.recentOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-[#f6f6f7]/80 transition-colors">
                        <td className="py-3 px-4 font-bold text-[#202223]">
                          <Link href={buildAdminPath(storeSlug, `/admin/orders/${order.id}`)} className="hover:underline">
                            {order.orderNumber}
                          </Link>
                        </td>
                        <td className="py-3 px-4 text-[#6d7175]">{formatDate(order.createdAt)}</td>
                        <td className="py-3 px-4 text-[#202223]">
                          {order.customer
                            ? `${order.customer.firstName} ${order.customer.lastName}`
                            : order.guestEmail || 'Guest'}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={order.financialStatus} type="financial" />
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={order.fulfillmentStatus} type="fulfillment" />
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-[#202223]">
                          {formatPrice(order.totalPrice)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </AdminCard>
        </div>

        {/* Top Performing Products */}
        <div className="lg:col-span-4">
          <AdminCard
            title="Top Performing Products"
            subtitle="Ranked by gross sales volume"
            actions={
              <Link
                href={buildAdminPath(storeSlug, '/admin/products')}
                className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
              >
                View all
              </Link>
            }
          >
            <div className="space-y-3">
              {metrics.topProducts.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#6d7175]">
                  No sales recorded yet.
                </div>
              ) : (
                metrics.topProducts.map((p, idx) => (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2.5 min-w-0 pr-2">
                      <span className="w-5 h-5 rounded-full bg-[#f1f2f4] text-[#202223] flex items-center justify-center font-bold text-[10px] shrink-0 border border-neutral-200">
                        {idx + 1}
                      </span>
                      <p className="font-semibold text-[#202223] truncate">{p.title}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-bold text-[#202223]">{formatPrice(p.total)}</p>
                      <p className="text-[10px] text-[#6d7175]">{p.count} units sold</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </AdminCard>
        </div>
      </div>
    </div>
  );
}
