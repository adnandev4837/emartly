'use client';

import React, { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Percent,
  Tag,
  Zap,
  Calendar,
  Users,
  ShoppingBag,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Copy,
  Edit2,
  Trash2,
  Power,
  CreditCard,
  Truck,
  DollarSign,
  Layers,
} from 'lucide-react';
import { formatPrice, formatDate } from '@/lib/utilities';

export default function AdminDiscountDetailPage(
  props: {
    params: Promise<{ id: string }>;
  }
) {
  const params = use(props.params);
  const router = useRouter();
  const [discount, setDiscount] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const fetchDiscount = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/discounts/${params.id}`);
      if (!res.ok) throw new Error('Discount not found');
      const data = await res.json();
      setDiscount(data);
    } catch (err: any) {
      setError(err.message || 'Error loading discount');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiscount();
  }, [params.id]);

  const handleToggle = async () => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/discounts/${params.id}/toggle`, { method: 'POST' });
      if (res.ok) {
        await fetchDiscount();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDuplicate = async () => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/discounts/${params.id}/duplicate`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        router.push(`/admin/discounts/${data.discount.id}`);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete discount "${discount?.title}"?`)) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/discounts/${params.id}`, { method: 'DELETE' });
      if (res.ok) {
        router.push('/admin/discounts');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <div className="p-12 text-center text-xs text-gray-400">Loading discount details...</div>;
  }

  if (error || !discount) {
    return (
      <div className="max-w-xl mx-auto p-8 text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-gray-900">Discount Not Found</h2>
        <p className="text-xs text-gray-500">{error || 'This discount record does not exist.'}</p>
        <Link
          href="/admin/discounts"
          className="inline-block px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold transition-all"
        >
          Back to Discounts
        </Link>
      </div>
    );
  }

  const isAuto = discount.method === 'AUTOMATIC';
  const remainingUses =
    discount.usageLimit !== null && discount.usageLimit !== undefined
      ? Math.max(0, discount.usageLimit - discount.usageCount)
      : 'Unlimited';

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-20">
      {/* Top Header & Action Buttons */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 pb-4 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/discounts"
            className="p-2 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-900">{discount.title}</h1>
              {discount.computedStatus === 'ACTIVE' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Active
                </span>
              )}
              {discount.computedStatus === 'SCHEDULED' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  <Clock className="w-3 h-3 text-blue-600" /> Scheduled
                </span>
              )}
              {discount.computedStatus === 'EXPIRED' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                  <AlertTriangle className="w-3 h-3 text-amber-600" /> Expired
                </span>
              )}
              {discount.computedStatus === 'DISABLED' && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-600 border border-gray-200">
                  <XCircle className="w-3 h-3 text-gray-400" /> Disabled
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Created on {formatDate(discount.createdAt)} • {discount.category} DISCOUNT
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleToggle}
            disabled={actionLoading}
            className="px-4 py-2 border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-semibold transition-colors"
          >
            {discount.isActive ? 'Disable' : 'Enable'}
          </button>

          <button
            onClick={handleDuplicate}
            disabled={actionLoading}
            className="px-4 py-2 border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
          >
            Duplicate
          </button>

          <Link
            href={`/admin/discounts/${discount.id}/edit`}
            className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold shadow-sm transition-all"
          >
            Edit
          </Link>

          <button
            onClick={handleDelete}
            disabled={actionLoading}
            className="p-2 border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-lg text-xs font-semibold transition-colors"
            title="Delete discount"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Analytics KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-sm">
          <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Total Redemptions</span>
          <p className="text-2xl font-bold text-gray-900 mt-1">{discount.usageCount}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">Times used in checkout</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-sm">
          <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Remaining Limit</span>
          <p className="text-2xl font-bold text-gray-900 mt-1">{remainingUses}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">
            {discount.usageLimit ? `Out of ${discount.usageLimit} total` : 'No total usage limit'}
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-sm">
          <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Total Discount Saved</span>
          <p className="text-2xl font-bold text-emerald-700 mt-1">
            {formatPrice(discount.totalSaved || 0)}
          </p>
          <p className="text-[11px] text-gray-500 mt-0.5">Given to customers</p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-sm">
          <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Orders Converted</span>
          <p className="text-2xl font-bold text-indigo-700 mt-1">{discount.usages?.length || 0}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">Recorded orders</p>
        </div>
      </div>

      {/* Main Details Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Rules & Details */}
        <div className="lg:col-span-7 space-y-6">
          {/* Summary Card */}
          <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-gray-900 pb-2 border-b border-gray-100">
              Promotion Details & Method
            </h2>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <span className="text-gray-400 block text-[11px]">Method</span>
                <p className="font-bold text-gray-800 mt-0.5">
                  {isAuto ? 'Automatic Discount' : 'Discount Code'}
                </p>
              </div>

              {discount.code && (
                <div>
                  <span className="text-gray-400 block text-[11px]">Coupon Code</span>
                  <p className="font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 inline-block mt-0.5">
                    {discount.code}
                  </p>
                </div>
              )}

              <div>
                <span className="text-gray-400 block text-[11px]">Category</span>
                <p className="font-bold text-gray-800 mt-0.5">{discount.category} Discount</p>
              </div>

              <div>
                <span className="text-gray-400 block text-[11px]">Discount Value</span>
                <p className="font-bold text-emerald-700 text-sm mt-0.5">
                  {discount.valueType === 'FREE'
                    ? 'Free Shipping'
                    : discount.valueType === 'PERCENTAGE'
                    ? `${discount.value}% Off`
                    : discount.valueType === 'FIXED_PRICE'
                    ? `$${discount.value.toFixed(2)} per item`
                    : `$${discount.value.toFixed(2)} Off`}
                </p>
              </div>

              {discount.maximumDiscountAmount && (
                <div>
                  <span className="text-gray-400 block text-[11px]">Max Discount Cap</span>
                  <p className="font-semibold text-gray-800 mt-0.5">
                    ${discount.maximumDiscountAmount.toFixed(2)}
                  </p>
                </div>
              )}

              <div>
                <span className="text-gray-400 block text-[11px]">Applies To</span>
                <p className="font-semibold text-gray-800 mt-0.5">{discount.appliesTo}</p>
              </div>
            </div>

            {discount.description && (
              <div className="pt-2 text-xs">
                <span className="text-gray-400 block text-[11px]">Description</span>
                <p className="text-gray-700 italic mt-0.5">{discount.description}</p>
              </div>
            )}
          </div>

          {/* Eligibility & Conditions Card */}
          <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-gray-900 pb-2 border-b border-gray-100">
              Configured Conditions & Combinations
            </h2>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-gray-50">
                <span className="text-gray-500">Minimum Purchase Requirement:</span>
                <span className="font-semibold text-gray-900">
                  {discount.minimumRequirementType === 'NONE'
                    ? 'None'
                    : discount.minimumRequirementType === 'AMOUNT'
                    ? `Order subtotal >= $${discount.minimumRequirementValue.toFixed(2)}`
                    : `Item count >= ${discount.minimumRequirementValue}`}
                </span>
              </div>

              <div className="flex justify-between py-1.5 border-b border-gray-50">
                <span className="text-gray-500">Customer Eligibility:</span>
                <span className="font-semibold text-gray-900 capitalize">
                  {discount.customerEligibility.replace('_', ' ').toLowerCase()}
                </span>
              </div>

              <div className="flex justify-between py-1.5 border-b border-gray-50">
                <span className="text-gray-500">Usage Limit per Customer:</span>
                <span className="font-semibold text-gray-900">
                  {discount.oncePerCustomer ? '1 use per customer / email' : 'Unlimited'}
                </span>
              </div>

              {/* Conditions List */}
              {discount.conditions && discount.conditions.length > 0 && (
                <div className="pt-2">
                  <span className="text-gray-500 block mb-1.5 font-semibold">Specific Conditions:</span>
                  <div className="space-y-1.5">
                    {discount.conditions.map((c: any) => (
                      <div
                        key={c.id}
                        className="p-2 bg-gray-50 rounded-lg border border-gray-200 text-gray-800 flex items-center justify-between"
                      >
                        <span className="font-bold text-[11px] text-gray-700">
                          {c.conditionType.replace('_', ' ')}
                        </span>
                        <span className="font-mono text-[11px] text-emerald-800">{c.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Combinations List */}
              <div className="pt-2">
                <span className="text-gray-500 block mb-1.5 font-semibold">Combinations Allowed:</span>
                <div className="flex flex-wrap gap-2">
                  {discount.combinesWithProductDiscounts && (
                    <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-semibold">
                      Combines with Product Discounts
                    </span>
                  )}
                  {discount.combinesWithOrderDiscounts && (
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold">
                      Combines with Order Discounts
                    </span>
                  )}
                  {discount.combinesWithShippingDiscounts && (
                    <span className="px-2 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200 text-[10px] font-semibold">
                      Combines with Shipping Discounts
                    </span>
                  )}
                  {!discount.combinesWithProductDiscounts &&
                    !discount.combinesWithOrderDiscounts &&
                    !discount.combinesWithShippingDiscounts && (
                      <span className="text-gray-400 italic">Does not combine with other promotions.</span>
                    )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Schedule & Active Dates */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
            <h2 className="text-sm font-bold text-gray-900 pb-2 border-b border-gray-100 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-700" />
              <span>Schedule & Timeline</span>
            </h2>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-gray-400 block text-[11px]">Starts At</span>
                <p className="font-semibold text-gray-900 mt-0.5">{formatDate(discount.startsAt)}</p>
                <p className="text-[10px] text-gray-400">
                  {new Date(discount.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>

              <div>
                <span className="text-gray-400 block text-[11px]">Ends At</span>
                <p className="font-semibold text-gray-900 mt-0.5">
                  {discount.endsAt ? formatDate(discount.endsAt) : 'No expiration date (Ongoing)'}
                </p>
                {discount.endsAt && (
                  <p className="text-[10px] text-gray-400">
                    {new Date(discount.endsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Quick Actions Panel */}
          <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-3 text-xs">
            <h3 className="font-bold text-gray-900">Manage Discount</h3>
            <p className="text-gray-500 text-[11px]">
              Need to adjust discount amounts, update eligible payment or shipping methods?
            </p>
            <div className="pt-2 flex flex-col gap-2">
              <Link
                href={`/admin/discounts/${discount.id}/edit`}
                className="w-full text-center py-2 px-3 bg-gray-50 hover:bg-gray-100 text-gray-800 rounded-lg font-semibold border border-gray-200 transition-colors"
              >
                Edit Discount Configuration
              </Link>
              <button
                onClick={handleDuplicate}
                className="w-full text-center py-2 px-3 bg-gray-50 hover:bg-gray-100 text-gray-800 rounded-lg font-semibold border border-gray-200 transition-colors"
              >
                Duplicate Promotion
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Usage History Table */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-gray-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-emerald-700" />
            <h2 className="text-sm font-bold text-gray-900">Discount Usage History ({discount.usages?.length || 0})</h2>
          </div>
          <span className="text-xs text-gray-400">Recent redemptions</span>
        </div>

        {discount.usages?.length === 0 ? (
          <div className="p-8 text-center text-xs text-gray-400">
            No customer redemptions recorded for this discount yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 uppercase font-semibold border-b border-gray-200 text-[10px]">
                <tr>
                  <th className="py-2.5 px-4">Order</th>
                  <th className="py-2.5 px-4">Customer</th>
                  <th className="py-2.5 px-4">Date Used</th>
                  <th className="py-2.5 px-4">Discount Amount</th>
                  <th className="py-2.5 px-4 text-right">Order Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {discount.usages.map((u: any) => (
                  <tr key={u.id} className="hover:bg-gray-50/70">
                    <td className="py-3 px-4 font-bold text-emerald-700">
                      <Link href={`/admin/orders/${u.orderId}`} className="hover:underline">
                        {u.order?.orderNumber || 'Order'}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-gray-800">
                      {u.customer
                        ? `${u.customer.firstName} ${u.customer.lastName} (${u.customer.email})`
                        : u.customerEmail || 'Guest Customer'}
                    </td>
                    <td className="py-3 px-4 text-gray-500">
                      {formatDate(u.usedAt || u.createdAt)}
                    </td>
                    <td className="py-3 px-4 font-bold text-emerald-700">
                      -{formatPrice(u.discountAmount || 0)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-gray-900">
                      {formatPrice(u.order?.totalPrice || 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
