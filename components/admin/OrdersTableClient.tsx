'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AdminPageHeader,
  AdminEmptyState,
  AdminDropdown,
  AdminConfirmDialog,
} from '@/components/admin/ui';
import StatusBadge from '@/components/admin/StatusBadge';
import { formatPrice, formatDate } from '@/lib/utilities';
import {
  ShoppingCart,
  Search,
  SlidersHorizontal,
  Download,
  RotateCcw,
  Loader2,
  X,
  MoreHorizontal,
  Truck,
  CreditCard,
  CheckCircle2,
  Clock,
  Ban,
  Trash2,
  ChevronDown,
} from 'lucide-react';

interface OrdersTableClientProps {
  initialOrders: any[];
}

export default function OrdersTableClient({ initialOrders }: OrdersTableClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [orders, setOrders] = useState<any[]>(initialOrders);
  useEffect(() => {
    setOrders(initialOrders);
  }, [initialOrders]);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isPerformingBulkAction, setIsPerformingBulkAction] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  const handleSelectAll = () => {
    if (orders.length > 0 && selectedIds.length === orders.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(orders.map((o) => o.id));
    }
  };

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleBulkAction = async (action: string) => {
    if (selectedIds.length === 0) return;
    setIsPerformingBulkAction(true);
    try {
      const res = await fetch('/api/admin/orders/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ids: selectedIds }),
      });
      if (res.ok) {
        if (action === 'DELETE') {
          setOrders((prev) => prev.filter((o) => !selectedIds.includes(o.id)));
        } else if (action === 'MARK_READ') {
          setOrders((prev) =>
            prev.map((o) => (selectedIds.includes(o.id) ? { ...o, isRead: true } : o))
          );
        } else if (action === 'MARK_UNREAD') {
          setOrders((prev) =>
            prev.map((o) => (selectedIds.includes(o.id) ? { ...o, isRead: false } : o))
          );
        }
        setSelectedIds([]);
        setBulkDeleteOpen(false);
        router.refresh();
      }
    } finally {
      setIsPerformingBulkAction(false);
    }
  };

  const [searchValue, setSearchValue] = useState(searchParams.get('search') || '');
  useEffect(() => {
    setSearchValue(searchParams.get('search') || '');
  }, [searchParams]);

  const [navigatingId, setNavigatingId] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentStatus = searchParams.get('status') || '';
  const currentFinancial = searchParams.get('financialStatus') || '';
  const currentFulfillment = searchParams.get('fulfillmentStatus') || '';
  const currentSearch = searchParams.get('search') || '';

  const updateQuery = (updates: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(updates).forEach(([k, v]) => {
      if (v) params.set(k, v);
      else params.delete(k);
    });
    const qs = params.toString();
    router.push(qs ? `/admin/orders?${qs}` : '/admin/orders');
  };

  const tabs = [
    {
      label: 'All',
      active: !currentStatus && !currentFinancial && !currentFulfillment,
      onClick: () => router.push('/admin/orders'),
    },
    {
      label: 'Unfulfilled',
      active: currentFulfillment === 'UNFULFILLED' && !currentStatus,
      onClick: () =>
        router.push('/admin/orders?fulfillmentStatus=UNFULFILLED'),
    },
    {
      label: 'Unpaid',
      active: currentFinancial === 'PENDING' && !currentStatus,
      onClick: () => router.push('/admin/orders?financialStatus=PENDING'),
    },
    {
      label: 'Processing',
      active: currentStatus === 'PROCESSING',
      onClick: () => router.push('/admin/orders?status=PROCESSING'),
    },
    {
      label: 'Completed',
      active: currentStatus === 'COMPLETED',
      onClick: () => router.push('/admin/orders?status=COMPLETED'),
    },
    {
      label: 'Cancelled',
      active: currentStatus === 'CANCELLED',
      onClick: () => router.push('/admin/orders?status=CANCELLED'),
    },
  ];

  const activeFilterCount = [currentFinancial, currentFulfillment].filter(Boolean).length;
  const hasActiveFilters = Boolean(
    currentStatus || currentFinancial || currentFulfillment || currentSearch
  );

  const handleExportCsv = () => {
    const headers = [
      'Order',
      'Date',
      'Customer',
      'Email',
      'Payment Status',
      'Fulfillment Status',
      'Order Status',
      'Items',
      'Total',
    ];
    const rows = orders.map((order) => {
      const customerName = order.customer
        ? `${order.customer.firstName} ${order.customer.lastName}`.trim()
        : 'Guest';
      const email = order.customer?.email || order.guestEmail || '';
      const itemCount = (order.items || []).reduce(
        (sum: number, item: any) => sum + (item.quantity || 1),
        0
      );
      return [
        order.orderNumber,
        new Date(order.createdAt).toISOString(),
        customerName,
        email,
        order.financialStatus,
        order.fulfillmentStatus,
        order.status,
        String(itemCount),
        String(order.totalPrice ?? 0),
      ]
        .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
        .join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Orders"
        subtitle="View, fulfill, and manage customer orders"
      />

      {/* Main Unified Shopify Card */}
      <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs">
        {/* Top Tabs */}
        <div className="px-5 pt-2 border-b border-[#e1e3e5] flex items-center gap-1 overflow-x-auto scrollbar-none">
          {tabs.map((tab) => (
            <button
              key={tab.label}
              type="button"
              onClick={tab.onClick}
              className={`px-3 py-2.5 text-[13px] font-medium border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                tab.active
                  ? 'border-[#1a1a1a] text-[#202223] font-semibold'
                  : 'border-transparent text-[#6d7175] hover:text-[#202223]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & Filter Toolbar OR Bulk Selection Toolbar */}
        <div className="px-5 py-3.5 border-b border-[#f1f2f4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {selectedIds.length > 0 ? (
            <div className="flex items-center justify-between gap-3 w-full">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={orders.length > 0 && selectedIds.length === orders.length}
                  onChange={handleSelectAll}
                  aria-label="Select all orders"
                  className="w-4 h-4 rounded border-gray-300 accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                />
                <span className="text-xs font-semibold text-[#202223]">
                  {selectedIds.length} {selectedIds.length === 1 ? 'order' : 'orders'} selected
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="px-3 py-1.5 text-xs font-medium text-[#202223] bg-white border border-[#c9cccf] rounded-xl hover:bg-[#f6f6f7] transition-colors shadow-2xs cursor-pointer"
                >
                  Clear
                </button>

                <AdminDropdown
                  align="right"
                  width="w-52"
                  trigger={
                    <button
                      type="button"
                      disabled={isPerformingBulkAction}
                      className="inline-flex items-center justify-center w-8 h-8 text-[#6d7175] hover:text-[#202223] hover:bg-[#f1f2f4] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                      aria-label="Bulk actions"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  }
                  items={[
                    {
                      label: 'Mark as fulfilled',
                      icon: <Truck className="w-3.5 h-3.5 text-[#1a1a1a]" />,
                      onClick: () => handleBulkAction('MARK_FULFILLED'),
                    },
                    {
                      label: 'Mark as paid',
                      icon: <CreditCard className="w-3.5 h-3.5 text-[#1a1a1a]" />,
                      onClick: () => handleBulkAction('MARK_PAID'),
                    },
                    {
                      label: 'Mark as read',
                      icon: <CheckCircle2 className="w-3.5 h-3.5 text-[#6d7175]" />,
                      onClick: () => handleBulkAction('MARK_READ'),
                    },
                    {
                      label: 'Mark as unread',
                      icon: <Clock className="w-3.5 h-3.5 text-[#1a1a1a]" />,
                      onClick: () => handleBulkAction('MARK_UNREAD'),
                    },
                    { label: '', divider: true },
                    {
                      label: 'Mark as confirmed',
                      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
                      onClick: () => handleBulkAction('SET_CONFIRMED'),
                    },
                    {
                      label: 'Mark as processing',
                      icon: <Clock className="w-3.5 h-3.5" />,
                      onClick: () => handleBulkAction('SET_PROCESSING'),
                    },
                    {
                      label: 'Mark as completed',
                      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
                      onClick: () => handleBulkAction('SET_COMPLETED'),
                    },
                    {
                      label: 'Cancel orders',
                      icon: <Ban className="w-3.5 h-3.5" />,
                      onClick: () => handleBulkAction('SET_CANCELLED'),
                    },
                    { label: '', divider: true },
                    {
                      label: 'Delete orders',
                      icon: <Trash2 className="w-3.5 h-3.5 text-red-500" />,
                      destructive: true,
                      onClick: () => setBulkDeleteOpen(true),
                    },
                  ]}
                />
              </div>
            </div>
          ) : (
            <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateQuery({ search: searchValue.trim() || undefined });
            }}
            className="relative flex-1 max-w-md"
          >
            <Search className="w-4 h-4 text-[#8c9196] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Search by order #, email..."
              className="w-full h-9 pl-9 pr-8 bg-[#f6f6f7] hover:bg-[#f1f2f4] focus:bg-white border border-transparent focus:border-[#1a1a1a] rounded-xl text-[13px] text-[#202223] placeholder:text-[#8c9196] focus:outline-none transition-colors"
            />
            {searchValue && (
              <button
                type="button"
                onClick={() => {
                  setSearchValue('');
                  if (currentSearch) updateQuery({ search: undefined });
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8c9196] hover:text-[#202223] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </form>

          <div className="flex items-center gap-2 shrink-0">
            {orders.length > 0 && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center px-3 py-2 bg-white border border-[#c9cccf] hover:bg-[#f6f6f7] text-[#202223] rounded-xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
              >
                <span>Export</span>
              </button>
            )}

            {/* Borderless Filter Popover (matching Products) */}
            <div className="relative" ref={filterRef}>
              <button
                type="button"
                onClick={() => setFilterOpen((o) => !o)}
                className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#6d7175] hover:text-[#202223] hover:bg-[#f6f6f7] transition-colors cursor-pointer"
                title="Filter"
              >
                <SlidersHorizontal className="w-4 h-4" />
                {activeFilterCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-[#1a1a1a] text-white text-[10px] font-semibold">
                    {activeFilterCount}
                  </span>
                )}
              </button>

              {filterOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-72 rounded-xl bg-white shadow-xl border border-neutral-200 p-4 space-y-3 z-40 animate-in fade-in zoom-in-95 duration-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#1a1a1a]">
                      Filter
                    </span>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={() => {
                          setFilterOpen(false);
                          router.push('/admin/orders');
                        }}
                        className="text-[11px] text-[#6d7175] hover:text-[#1a1a1a] underline cursor-pointer"
                      >
                        Reset all
                      </button>
                    )}
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div>
                      <label className="block text-[11px] font-medium text-[#6d7175] mb-1">
                        Payment status
                      </label>
                      <div className="relative">
                        <select
                          value={currentFinancial}
                          onChange={(e) =>
                            updateQuery({ financialStatus: e.target.value || undefined })
                          }
                          className="w-full h-8 appearance-none pl-2.5 pr-8 bg-white border border-[#c9cccf] rounded-lg text-xs text-[#202223] focus:outline-none focus:border-[#1a1a1a] cursor-pointer"
                        >
                          <option value="">All</option>
                          <option value="PAID">Paid</option>
                          <option value="PENDING">Pending</option>
                          <option value="PARTIALLY_REFUNDED">Partially refunded</option>
                          <option value="REFUNDED">Refunded</option>
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#6d7175] mb-1">
                        Fulfillment status
                      </label>
                      <div className="relative">
                        <select
                          value={currentFulfillment}
                          onChange={(e) =>
                            updateQuery({ fulfillmentStatus: e.target.value || undefined })
                          }
                          className="w-full h-8 appearance-none pl-2.5 pr-8 bg-white border border-[#c9cccf] rounded-lg text-xs text-[#202223] focus:outline-none focus:border-[#1a1a1a] cursor-pointer"
                        >
                          <option value="">All</option>
                          <option value="UNFULFILLED">Unfulfilled</option>
                          <option value="FULFILLED">Fulfilled</option>
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
            </>
          )}
        </div>

        {/* Table or Empty State */}
        {orders.length === 0 ? (
          <AdminEmptyState
            title="No orders found"
            description="Orders placed from your storefront will appear here. Try adjusting your filters or search query."
            icon={<ShoppingCart className="w-7 h-7 text-[#8c9196]" />}
            primaryAction={
              hasActiveFilters ? (
                <button
                  type="button"
                  onClick={() => router.push('/admin/orders')}
                  className="px-3.5 py-2 bg-white border border-[#c9cccf] hover:bg-[#f6f6f7] text-[#202223] text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                >
                  Clear filters
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#f9fafb] border-b border-[#e1e3e5] text-[11px] font-semibold text-[#6d7175] uppercase tracking-wider">
                  <th className="py-3 pl-5 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={orders.length > 0 && selectedIds.length === orders.length}
                      onChange={handleSelectAll}
                      aria-label="Select all orders"
                      className="w-4 h-4 rounded border-gray-300 accent-[var(--brand-primary,#1a1a1a)] cursor-pointer align-middle"
                    />
                  </th>
                  <th className="py-3 px-3">Order</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4">Payment status</th>
                  <th className="py-3 px-4">Fulfillment status</th>
                  <th className="py-3 px-4">Items</th>
                  <th className="py-3 px-5">Order status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f2f4] text-[13px]">
                {orders.map((order) => {
                  const customerName = order.customer
                    ? `${order.customer.firstName} ${order.customer.lastName}`.trim()
                    : order.guestEmail || 'Guest';
                  const itemCount = (order.items || []).reduce(
                    (sum: number, item: any) => sum + (item.quantity || 1),
                    0
                  );
                  const isNavigating = navigatingId === order.id;
                  const isSelected = selectedIds.includes(order.id);
                  const isUnread = !order.isRead;

                  return (
                    <tr
                      key={order.id}
                      onClick={() => {
                        setNavigatingId(order.id);
                        if (isUnread) {
                          setOrders((prev) =>
                            prev.map((o) => (o.id === order.id ? { ...o, isRead: true } : o))
                          );
                        }
                        router.push(`/admin/orders/${order.id}`);
                      }}
                      className={`transition-colors cursor-pointer group ${
                        isSelected
                          ? 'bg-[#eef0f3]'
                          : isUnread
                            ? 'bg-[#f4f5f7]/80 hover:bg-[#eceef0]'
                            : 'bg-white hover:bg-[#f6f6f7]'
                      }`}
                    >
                      <td
                        className="py-3.5 pl-5 pr-2 w-10"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectRow(order.id)}
                          aria-label={`Select order ${order.orderNumber}`}
                          className="w-4 h-4 rounded border-gray-300 accent-[var(--brand-primary,#1a1a1a)] cursor-pointer align-middle"
                        />
                      </td>
                      <td
                        className={`py-3.5 px-3 whitespace-nowrap ${
                          isUnread ? 'font-bold text-[#111827]' : 'font-medium text-[#202223]'
                        }`}
                      >
                        <Link
                          href={`/admin/orders/${order.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setNavigatingId(order.id);
                          }}
                          className="inline-flex items-center gap-1.5 group-hover:underline"
                        >
                          <span>{order.orderNumber}</span>
                          {isNavigating && (
                            <Loader2 className="w-3 h-3 animate-spin text-[#6d7175]" />
                          )}
                        </Link>
                      </td>
                      <td
                        className={`py-3.5 px-4 whitespace-nowrap text-xs ${
                          isUnread ? 'font-semibold text-[#111827]' : 'text-[#6d7175]'
                        }`}
                      >
                        {formatDate(order.createdAt)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div
                          className={`leading-tight ${
                            isUnread ? 'font-bold text-[#111827]' : 'font-medium text-[#202223]'
                          }`}
                        >
                          {customerName}
                        </div>
                        {order.customer?.email && (
                          <div
                            className={`text-[11px] truncate max-w-[200px] ${
                              isUnread ? 'font-medium text-[#374151]' : 'text-[#6d7175]'
                            }`}
                          >
                            {order.customer.email}
                          </div>
                        )}
                      </td>
                      <td
                        className={`py-3.5 px-4 text-right whitespace-nowrap tabular-nums ${
                          isUnread ? 'font-bold text-[#111827]' : 'font-medium text-[#202223]'
                        }`}
                      >
                        {formatPrice(order.totalPrice)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={order.financialStatus} type="financial" />
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={order.fulfillmentStatus} type="fulfillment" />
                      </td>
                      <td
                        className={`py-3.5 px-4 text-xs whitespace-nowrap ${
                          isUnread ? 'font-semibold text-[#111827]' : 'text-[#6d7175]'
                        }`}
                      >
                        {itemCount} {itemCount === 1 ? 'item' : 'items'}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <StatusBadge status={order.status} type="order" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AdminConfirmDialog
        isOpen={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        onConfirm={() => handleBulkAction('DELETE')}
        title={`Delete ${selectedIds.length} ${selectedIds.length === 1 ? 'order' : 'orders'}?`}
        message="This will permanently delete the selected orders and their items, payments, and shipment records. This action cannot be undone."
        confirmText="Delete orders"
        tone="destructive"
        loading={isPerformingBulkAction}
      />
    </div>
  );
}
