'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Percent,
  Search,
  Tag,
  Zap,
  MoreVertical,
  Copy,
  Edit2,
  Trash2,
  Power,
  Calendar,
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Truck,
  ShoppingBag,
  Layers,
  ArrowUpDown,
  Filter,
} from 'lucide-react';
import { formatPrice } from '@/lib/utilities';

interface DiscountRecord {
  id: string;
  title: string;
  description?: string | null;
  category: 'PRODUCT' | 'ORDER' | 'SHIPPING';
  method: 'CODE' | 'AUTOMATIC';
  status: string;
  computedStatus: 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'DISABLED';
  code?: string | null;
  valueType: string;
  value: number;
  maximumDiscountAmount?: number | null;
  minimumPurchaseAmount?: number | null;
  minimumQuantity?: number | null;
  minimumRequirementType: string;
  minimumRequirementValue: number;
  appliesTo: string;
  startsAt: string;
  endsAt?: string | null;
  usageLimit?: number | null;
  usageCount: number;
  oncePerCustomer: boolean;
  customerEligibility?: string;
  combinesWithProductDiscounts: boolean;
  combinesWithOrderDiscounts: boolean;
  combinesWithShippingDiscounts: boolean;
  isActive: boolean;
  createdAt: string;
  _count?: { usages: number };
  targets?: Array<{ targetType: string; targetId: string }>;
  conditions?: Array<{ conditionType: string; value: string }>;
}

export default function AdminDiscountsPage() {
  const router = useRouter();
  const [discounts, setDiscounts] = useState<DiscountRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'ALL' | 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'DISABLED' | 'AUTOMATIC' | 'CODE'>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | 'PRODUCT' | 'ORDER' | 'SHIPPING'>('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'usage' | 'title'>('newest');

  // Action Menu state
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchDiscounts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/discounts');
      if (!res.ok) throw new Error('Failed to load discounts');
      const data = await res.json();
      setDiscounts(data);
    } catch (err: any) {
      setError(err.message || 'Error loading discounts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiscounts();
  }, []);

  // Quick Action Handlers
  const handleToggle = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setActionLoading(id);
    setActiveMenuId(null);
    try {
      const res = await fetch(`/api/admin/discounts/${id}/toggle`, { method: 'POST' });
      if (res.ok) {
        await fetchDiscounts();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDuplicate = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setActionLoading(id);
    setActiveMenuId(null);
    try {
      const res = await fetch(`/api/admin/discounts/${id}/duplicate`, { method: 'POST' });
      if (res.ok) {
        await fetchDiscounts();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (id: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm(`Are you sure you want to delete discount "${title}"? This action cannot be undone.`)) {
      return;
    }
    setActionLoading(id);
    setActiveMenuId(null);
    try {
      const res = await fetch(`/api/admin/discounts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchDiscounts();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActionLoading(null);
    }
  };

  // Filter & Sort Logic
  const filteredDiscounts = discounts
    .filter((d) => {
      // Tab filter
      if (activeTab === 'ACTIVE' && d.computedStatus !== 'ACTIVE') return false;
      if (activeTab === 'SCHEDULED' && d.computedStatus !== 'SCHEDULED') return false;
      if (activeTab === 'EXPIRED' && d.computedStatus !== 'EXPIRED') return false;
      if (activeTab === 'DISABLED' && d.computedStatus !== 'DISABLED') return false;
      if (activeTab === 'AUTOMATIC' && d.method !== 'AUTOMATIC') return false;
      if (activeTab === 'CODE' && d.method !== 'CODE') return false;

      // Category filter
      if (categoryFilter !== 'ALL' && d.category !== categoryFilter) return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = d.title.toLowerCase().includes(q);
        const matchesCode = d.code ? d.code.toLowerCase().includes(q) : false;
        const matchesDesc = d.description ? d.description.toLowerCase().includes(q) : false;
        if (!matchesTitle && !matchesCode && !matchesDesc) return false;
      }

      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (sortBy === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (sortBy === 'usage') return b.usageCount - a.usageCount;
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      return 0;
    });

  // Analytics Metrics Summary
  const totalCount = discounts.length;
  const activeCount = discounts.filter((d) => d.computedStatus === 'ACTIVE').length;
  const automaticCount = discounts.filter((d) => d.method === 'AUTOMATIC').length;
  const totalRedemptions = discounts.reduce((sum, d) => sum + d.usageCount, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12" onClick={() => setActiveMenuId(null)}>
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Discounts & Promotions</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
              {totalCount} Total
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Create and manage product discounts, order discounts, shipping promotions, and payment conditions.
          </p>
        </div>

        <Link
          href="/admin/discounts/new"
          className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold shadow-sm transition-all self-start sm:self-auto"
        >
          Create Discount
        </Link>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-sm">
          <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Active Deals</span>
          <p className="text-2xl font-bold text-emerald-700 mt-1">{activeCount}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">Currently applying</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-sm">
          <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Automatic Rules</span>
          <p className="text-2xl font-bold text-indigo-600 mt-1">{automaticCount}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">No code required</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-sm">
          <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Discount Codes</span>
          <p className="text-2xl font-bold text-gray-900 mt-1">{totalCount - automaticCount}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">Entered at checkout</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200/80 shadow-sm">
          <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Total Redemptions</span>
          <p className="text-2xl font-bold text-gray-900 mt-1">{totalRedemptions}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">Orders with discounts</p>
        </div>
      </div>

      {/* Table Container Card */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm overflow-hidden">
        {/* Navigation Tabs */}
        <div className="border-b border-gray-200 px-4 pt-3 flex flex-wrap gap-2 text-xs font-medium">
          {[
            { id: 'ALL', label: 'All Discounts' },
            { id: 'ACTIVE', label: 'Active' },
            { id: 'SCHEDULED', label: 'Scheduled' },
            { id: 'EXPIRED', label: 'Expired' },
            { id: 'DISABLED', label: 'Disabled' },
            { id: 'AUTOMATIC', label: 'Automatic Discounts' },
            { id: 'CODE', label: 'Discount Codes' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`pb-3 px-2 border-b-2 font-medium transition-colors ${
                activeTab === tab.id
                  ? 'border-emerald-700 text-emerald-800 font-bold'
                  : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Filter and Search Bar */}
        <div className="p-4 bg-gray-50/50 border-b border-gray-200 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter by title, code, or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-lg text-xs bg-white text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600 focus:border-emerald-600"
            />
          </div>

          <div className="flex items-center gap-2">
            {/* Category Dropdown */}
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as any)}
              className="px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            >
              <option value="ALL">All Categories</option>
              <option value="PRODUCT">Product Discounts</option>
              <option value="ORDER">Order Discounts</option>
              <option value="SHIPPING">Shipping Discounts</option>
            </select>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            >
              <option value="newest">Sort: Newest First</option>
              <option value="oldest">Sort: Oldest First</option>
              <option value="usage">Sort: Most Used</option>
              <option value="title">Sort: Title A-Z</option>
            </select>
          </div>
        </div>

        {/* Table Content */}
        {loading ? (
          <div className="p-12 text-center text-xs text-gray-400">Loading discount promotions...</div>
        ) : filteredDiscounts.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center mx-auto">
              <Percent className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-gray-900">No discounts found</h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto">
              No promotions matched your active filter or search criteria. Try modifying your search or create a new discount.
            </p>
            <Link
              href="/admin/discounts/new"
              className="inline-flex items-center px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold shadow-sm transition-all"
            >
              Create Discount
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 text-gray-500 uppercase tracking-wider font-semibold border-b border-gray-200">
                <tr>
                  <th className="py-3 px-4">Discount</th>
                  <th className="py-3 px-4">Category & Method</th>
                  <th className="py-3 px-4">Value</th>
                  <th className="py-3 px-4">Eligibility & Conditions</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Usage</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredDiscounts.map((discount) => {
                  const isAuto = discount.method === 'AUTOMATIC';
                  const hasPaymentCondition = discount.conditions?.some((c) => c.conditionType === 'PAYMENT_METHOD');
                  const hasShippingCondition = discount.conditions?.some((c) => c.conditionType === 'SHIPPING_METHOD');

                  return (
                    <tr
                      key={discount.id}
                      onClick={() => router.push(`/admin/discounts/${discount.id}`)}
                      className="hover:bg-gray-50/80 transition-colors cursor-pointer group"
                    >
                      {/* Title & Code */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <p className="font-bold text-gray-900 group-hover:text-emerald-700 transition-colors text-sm">
                            {discount.title}
                          </p>
                          {discount.code ? (
                            <div className="inline-flex items-center gap-1.5 bg-gray-100 px-2 py-0.5 rounded font-mono font-bold text-gray-800 border border-gray-200 text-[11px]">
                              <Tag className="w-3 h-3 text-emerald-600" />
                              <span>{discount.code}</span>
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                              <Zap className="w-3 h-3" /> Automatic (Applied at checkout)
                            </span>
                          )}
                          {discount.description && (
                            <p className="text-[11px] text-gray-400 line-clamp-1">{discount.description}</p>
                          )}
                        </div>
                      </td>

                      {/* Category & Method */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1">
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide ${
                              discount.category === 'PRODUCT'
                                ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                : discount.category === 'SHIPPING'
                                ? 'bg-teal-50 text-teal-700 border border-teal-200'
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}
                          >
                            {discount.category} DISCOUNT
                          </span>
                          <p className="text-[11px] text-gray-500 font-medium">
                            {isAuto ? 'Automatic Application' : 'Coupon Code'}
                          </p>
                        </div>
                      </td>

                      {/* Value */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-0.5">
                          <p className="font-bold text-gray-900 text-sm">
                            {discount.valueType === 'FREE'
                              ? 'Free Shipping'
                              : discount.valueType === 'PERCENTAGE'
                              ? `${discount.value}% Off`
                              : discount.valueType === 'FIXED_PRICE'
                              ? `$${discount.value.toFixed(2)} per item`
                              : discount.valueType === 'BUY_X_GET_Y'
                              ? 'Buy X Get Y'
                              : `$${discount.value.toFixed(2)} Off`}
                          </p>
                          {discount.maximumDiscountAmount && (
                            <p className="text-[10px] text-gray-400">
                              Cap: ${discount.maximumDiscountAmount.toFixed(2)}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Eligibility & Conditions */}
                      <td className="py-3.5 px-4 text-gray-600">
                        <div className="space-y-1 text-[11px]">
                          {discount.minimumRequirementType === 'AMOUNT' && (
                            <p className="text-gray-700">Min. subtotal: ${discount.minimumRequirementValue.toFixed(2)}</p>
                          )}
                          {discount.minimumRequirementType === 'QUANTITY' && (
                            <p className="text-gray-700">Min. items: {discount.minimumRequirementValue}</p>
                          )}
                          {hasPaymentCondition && (
                            <span className="inline-block px-1.5 py-0.5 bg-amber-50 text-amber-800 font-semibold rounded text-[10px] border border-amber-200">
                              Payment condition
                            </span>
                          )}
                          {hasShippingCondition && (
                            <span className="inline-block px-1.5 py-0.5 bg-blue-50 text-blue-800 font-semibold rounded text-[10px] border border-blue-200 ml-1">
                              Shipping condition
                            </span>
                          )}
                          {discount.customerEligibility && discount.customerEligibility !== 'ALL' && (
                            <p className="text-[10px] text-gray-500 capitalize">
                              For: {discount.customerEligibility.replace('_', ' ').toLowerCase()}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {discount.computedStatus === 'ACTIVE' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Active
                          </span>
                        )}
                        {discount.computedStatus === 'SCHEDULED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                            <Clock className="w-3 h-3 text-blue-600" /> Scheduled
                          </span>
                        )}
                        {discount.computedStatus === 'EXPIRED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            <AlertTriangle className="w-3 h-3 text-amber-600" /> Expired
                          </span>
                        )}
                        {discount.computedStatus === 'DISABLED' && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-600 border border-gray-200">
                            <XCircle className="w-3 h-3 text-gray-400" /> Disabled
                          </span>
                        )}
                      </td>

                      {/* Usage */}
                      <td className="py-3.5 px-4 text-gray-600">
                        <div>
                          <p className="font-semibold text-gray-900">
                            {discount.usageCount}{' '}
                            <span className="font-normal text-gray-400">
                              {discount.usageLimit ? `/ ${discount.usageLimit}` : 'used'}
                            </span>
                          </p>
                          {discount.usageLimit && (
                            <div className="w-20 bg-gray-100 rounded-full h-1.5 mt-1 overflow-hidden">
                              <div
                                className="bg-emerald-600 h-full rounded-full"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    Math.round((discount.usageCount / discount.usageLimit) * 100)
                                  )}%`,
                                }}
                              />
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right relative" onClick={(e) => e.stopPropagation()}>
                        <div className="inline-block text-left">
                          <button
                            onClick={() => setActiveMenuId(activeMenuId === discount.id ? null : discount.id)}
                            className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>

                          {activeMenuId === discount.id && (
                            <div className="origin-top-right absolute right-4 mt-1 w-44 rounded-xl shadow-lg bg-white ring-1 ring-black ring-opacity-5 z-20 py-1.5 text-xs text-gray-700 divide-y divide-gray-100">
                              <div className="py-1">
                                <Link
                                  href={`/admin/discounts/${discount.id}`}
                                  className="flex items-center gap-2 px-3.5 py-2 hover:bg-gray-50 text-gray-800"
                                >
                                  <Percent className="w-3.5 h-3.5 text-gray-400" /> View Analytics
                                </Link>
                                <Link
                                  href={`/admin/discounts/${discount.id}/edit`}
                                  className="flex items-center gap-2 px-3.5 py-2 hover:bg-gray-50 text-gray-800"
                                >
                                  <Edit2 className="w-3.5 h-3.5 text-gray-400" /> Edit Discount
                                </Link>
                                <button
                                  onClick={(e) => handleDuplicate(discount.id, e)}
                                  className="w-full text-left flex items-center gap-2 px-3.5 py-2 hover:bg-gray-50 text-gray-800"
                                >
                                  <Copy className="w-3.5 h-3.5 text-gray-400" /> Duplicate
                                </button>
                              </div>

                              <div className="py-1">
                                <button
                                  onClick={(e) => handleToggle(discount.id, e)}
                                  className="w-full text-left flex items-center gap-2 px-3.5 py-2 hover:bg-gray-50 text-gray-800"
                                >
                                  <Power className="w-3.5 h-3.5 text-gray-400" />
                                  {discount.isActive ? 'Disable Discount' : 'Enable Discount'}
                                </button>
                                <button
                                  onClick={(e) => handleDelete(discount.id, discount.title, e)}
                                  className="w-full text-left flex items-center gap-2 px-3.5 py-2 hover:bg-rose-50 text-rose-600"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-rose-500" /> Delete
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
