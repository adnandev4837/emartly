import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import { buildAdminPath } from '@/lib/stores/storePaths';
import { orderService } from '@/services/orderService';
import { formatPrice, formatDate } from '@/lib/utilities';
import StatusBadge from '@/components/admin/StatusBadge';
import {
  AdminPageHeader,
  AdminCard,
  AdminButton,
  AdminBadge,
  AdminEmptyState,
} from '@/components/admin/ui';
import { ShoppingCart, Search, Filter, RotateCcw, ArrowRight } from 'lucide-react';

export const revalidate = 0;

interface AdminOrdersPageProps {
  searchParams: Promise<{
    status?: string;
    financialStatus?: string;
    fulfillmentStatus?: string;
    search?: string;
  }>;
}

export default async function AdminOrdersPage(props: AdminOrdersPageProps) {
  const searchParams = await props.searchParams;
  const admin = await getAdminSession();
  if (!admin) redirect('/login');
  const storeId = await resolveAdminStoreId(admin);
  const storeSlug = admin.storeSlug;

  const orders = await orderService.getAll(storeId, {
    status: searchParams.status,
    financialStatus: searchParams.financialStatus,
    fulfillmentStatus: searchParams.fulfillmentStatus,
    search: searchParams.search,
  });

  const tabs = [
    { label: 'All', href: buildAdminPath(storeSlug, '/admin/orders'), active: !searchParams.status },
    { label: 'Confirmed', href: buildAdminPath(storeSlug, '/admin/orders?status=CONFIRMED'), active: searchParams.status === 'CONFIRMED' },
    { label: 'Processing', href: buildAdminPath(storeSlug, '/admin/orders?status=PROCESSING'), active: searchParams.status === 'PROCESSING' },
    { label: 'Completed', href: buildAdminPath(storeSlug, '/admin/orders?status=COMPLETED'), active: searchParams.status === 'COMPLETED' },
    { label: 'Cancelled', href: buildAdminPath(storeSlug, '/admin/orders?status=CANCELLED'), active: searchParams.status === 'CANCELLED' },
  ];

  const hasActiveFilters = Boolean(
    searchParams.status ||
      searchParams.financialStatus ||
      searchParams.fulfillmentStatus ||
      searchParams.search
  );

  return (
    <div className="max-w-6xl mx-auto w-full space-y-6">
      {/* Page Header */}
      <AdminPageHeader
        title="Orders"
        subtitle="Manage customer orders, track payments, process fulfillment shipments, and handle returns."
        badge={
          <AdminBadge tone="neutral" size="md">
            {orders.length} orders
          </AdminBadge>
        }
      />

      {/* Main Table Card */}
      <AdminCard padding="none">
        {/* Status Tabs Row (Shopify style) */}
        <div className="border-b border-[#e1e3e5] px-5 pt-1 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {tabs.map((tab) => (
            <Link
              key={tab.label}
              href={tab.href}
              className={`py-3 px-3.5 text-[13px] font-semibold border-b-2 transition-all whitespace-nowrap ${
                tab.active
                  ? 'border-[var(--brand-primary,#1a1a1a)] text-[#202223]'
                  : 'border-transparent text-[#6d7175] hover:text-[#202223] hover:border-neutral-300'
              }`}
            >
              {tab.label}
            </Link>
          ))}
        </div>

        {/* Search & Filter Controls */}
        <div className="p-4 sm:p-5 border-b border-[#e1e3e5] flex flex-col md:flex-row items-center justify-between gap-3">
          <form className="relative w-full md:w-96">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              name="search"
              defaultValue={searchParams.search || ''}
              placeholder="Search by order #, email or name..."
              className="w-full pl-10 pr-4 py-2 bg-[#f6f6f7] hover:bg-[#edeef0] focus:bg-white border border-transparent focus:border-neutral-300 rounded-lg text-[13px] text-[#202223] focus:outline-none transition-colors"
            />
          </form>

          {/* Quick Filter Badges */}
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto text-[13px]">
            <Link
              href={buildAdminPath(storeSlug, `/admin/orders?financialStatus=PAID${searchParams.status ? `&status=${searchParams.status}` : ''}`)}
              className={`px-3.5 py-2 rounded-lg text-[13px] font-medium border transition-colors ${
                searchParams.financialStatus === 'PAID'
                  ? 'bg-[#cbf4c9] text-[#0e6245] border-[#a4e7a0] font-semibold'
                  : 'bg-white text-[#202223] border-[#c9cccf] hover:bg-[#f6f6f7]'
              }`}
            >
              Paid
            </Link>
            <Link
              href={buildAdminPath(storeSlug, `/admin/orders?fulfillmentStatus=UNFULFILLED${searchParams.status ? `&status=${searchParams.status}` : ''}`)}
              className={`px-3.5 py-2 rounded-lg text-[13px] font-medium border transition-colors ${
                searchParams.fulfillmentStatus === 'UNFULFILLED'
                  ? 'bg-[#fed3d1] text-[#8e1f0b] border-[#fca39e] font-semibold'
                  : 'bg-white text-[#202223] border-[#c9cccf] hover:bg-[#f6f6f7]'
              }`}
            >
              Unfulfilled
            </Link>

            {hasActiveFilters && (
              <Link
                href={buildAdminPath(storeSlug, '/admin/orders')}
                className="inline-flex items-center gap-1.5 text-[13px] text-[#6d7175] hover:text-[#202223] px-2.5 py-1.5"
                title="Clear all filters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </Link>
            )}
          </div>
        </div>

        {/* Table Content */}
        {orders.length === 0 ? (
          <AdminEmptyState
            title="No orders found"
            description="There are no customer orders matching your active status or search query."
            icon={<ShoppingCart className="w-7 h-7 text-[#8c9196]" />}
            primaryAction={
              hasActiveFilters ? (
                <AdminButton href="/admin/orders" variant="secondary" size="sm">
                  Clear Filters
                </AdminButton>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-[#fcfcfc] text-[#6d7175] font-semibold border-b border-[#e1e3e5]">
                <tr>
                  <th className="py-3.5 px-5 uppercase tracking-wider text-xs">Order</th>
                  <th className="py-3.5 px-5 uppercase tracking-wider text-xs">Date</th>
                  <th className="py-3.5 px-5 uppercase tracking-wider text-xs">Customer</th>
                  <th className="py-3.5 px-5 uppercase tracking-wider text-xs">Payment</th>
                  <th className="py-3.5 px-5 uppercase tracking-wider text-xs">Fulfillment</th>
                  <th className="py-3.5 px-5 uppercase tracking-wider text-xs">Order Status</th>
                  <th className="py-3.5 px-5 text-right uppercase tracking-wider text-xs">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e1e3e5]">
                {orders.map((order) => {
                  const customerName = order.customer
                    ? `${order.customer.firstName} ${order.customer.lastName}`
                    : order.guestEmail || 'Guest Shopper';

                  return (
                    <tr key={order.id} className="hover:bg-[#f6f6f7]/80 transition-colors">
                      <td className="py-4 px-5 font-bold text-[#202223]">
                        <Link
                          href={buildAdminPath(storeSlug, `/admin/orders/${order.id}`)}
                          className="hover:underline text-emerald-800"
                        >
                          {order.orderNumber}
                        </Link>
                      </td>
                      <td className="py-4 px-5 text-[#6d7175] whitespace-nowrap">{formatDate(order.createdAt)}</td>
                      <td className="py-4 px-5 text-[#202223] font-medium">{customerName}</td>
                      <td className="py-4 px-5">
                        <StatusBadge status={order.financialStatus} type="financial" />
                      </td>
                      <td className="py-4 px-5">
                        <StatusBadge status={order.fulfillmentStatus} type="fulfillment" />
                      </td>
                      <td className="py-4 px-5">
                        <StatusBadge status={order.status} type="order" />
                      </td>
                      <td className="py-4 px-5 text-right font-bold text-[#202223] whitespace-nowrap">
                        {formatPrice(order.totalPrice)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}
