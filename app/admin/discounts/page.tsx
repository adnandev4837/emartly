'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Percent,
  Search,
  MoreHorizontal,
  Copy,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
  Ban,
  SlidersHorizontal,
  Check,
  Loader2,
} from 'lucide-react';
import {
  AdminPageHeader,
  AdminEmptyState,
  AdminConfirmDialog,
  AdminDropdown,
} from '@/components/admin/ui';
import { useAdminHref } from '@/components/admin/AdminRouteContext';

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
  minimumRequirementType: string;
  minimumRequirementValue: number;
  startsAt: string;
  endsAt?: string | null;
  usageLimit?: number | null;
  usageCount: number;
  isActive: boolean;
  createdAt: string;
}

function formatDiscountValue(d: DiscountRecord) {
  if (d.valueType === 'FREE') return 'Free shipping';
  if (d.valueType === 'PERCENTAGE') return `${d.value}% off`;
  if (d.valueType === 'FIXED_PRICE') return `$${d.value.toFixed(2)} / item`;
  if (d.valueType === 'BUY_X_GET_Y') return 'Buy X Get Y';
  return `$${d.value.toFixed(2)} off`;
}

function formatCategoryLabel(category: DiscountRecord['category']) {
  if (category === 'PRODUCT') return 'Product';
  if (category === 'SHIPPING') return 'Shipping';
  return 'Order';
}

export default function AdminDiscountsPage() {
  const router = useRouter();
  const buildAdminHref = useAdminHref();
  const [discounts, setDiscounts] = useState<DiscountRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilters, setStatusFilters] = useState<
    Array<'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'DISABLED'>
  >([]);
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    };
    if (filterOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [filterOpen]);

  const toggleStatusFilter = (status: 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'DISABLED') => {
    setStatusFilters((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
  };

  // Selection & Actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DiscountRecord | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyCode = (code: string, id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(code);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1500);
  };

  const fetchDiscounts = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/discounts');
      if (!res.ok) throw new Error('Failed to load discounts');
      const data = await res.json();
      setDiscounts(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(err.message || 'Error loading discounts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDiscounts();
  }, []);

  const handleToggle = async (discount: DiscountRecord) => {
    if (togglingId === discount.id) return;
    setTogglingId(discount.id);
    try {
      const res = await fetch(`/api/admin/discounts/${discount.id}/toggle`, {
        method: 'POST',
      });
      if (res.ok) {
        await fetchDiscounts();
      }
    } finally {
      setTogglingId(null);
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/discounts/${id}/duplicate`, {
        method: 'POST',
      });
      if (res.ok) {
        await fetchDiscounts();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/discounts/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setDiscounts((prev) => prev.filter((d) => d.id !== deleteTarget.id));
        setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      }
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedIds.length === 0 || deleting) return;
    setDeleting(true);
    try {
      const results = await Promise.all(
        selectedIds.map((id) => fetch(`/api/admin/discounts/${id}`, { method: 'DELETE' }))
      );
      const deletedSet = new Set(selectedIds.filter((_, idx) => results[idx]?.ok));
      setDiscounts((prev) => prev.filter((d) => !deletedSet.has(d.id)));
      setSelectedIds([]);
      setBulkDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkToggle = async (enable: boolean) => {
    if (selectedIds.length === 0 || bulkUpdating) return;
    setBulkUpdating(true);
    try {
      const targets = discounts.filter(
        (d) => selectedIds.includes(d.id) && d.isActive !== enable
      );
      await Promise.all(
        targets.map((d) => fetch(`/api/admin/discounts/${d.id}/toggle`, { method: 'POST' }))
      );
      await fetchDiscounts();
      setSelectedIds([]);
    } finally {
      setBulkUpdating(false);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredDiscounts = discounts.filter((d) => {
    if (statusFilters.length > 0 && !statusFilters.includes(d.computedStatus)) return false;
    if (!normalizedQuery) return true;
    return (
      d.title.toLowerCase().includes(normalizedQuery) ||
      (d.code ? d.code.toLowerCase().includes(normalizedQuery) : false)
    );
  });

  const filteredIds = filteredDiscounts.map((d) => d.id);
  const allSelected =
    filteredIds.length > 0 && filteredIds.every((id) => selectedIds.includes(id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Discounts"
        subtitle="Create and manage discount codes and automatic storefront promotions."
        primaryAction={
          <Link
            href={buildAdminHref('/admin/discounts/new')}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create discount</span>
          </Link>
        }
      />

      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
          {error}
        </div>
      )}

      {/* Discounts List Card */}
      <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs">
        {/* Card Header: Bulk Actions OR Search + Status Filter */}
        <div className="px-5 py-3.5 border-b border-[#f1f2f4] rounded-t-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {selectedIds.length > 0 ? (
            <div className="flex items-center justify-between gap-3 w-full">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                  aria-label="Select all discounts"
                  className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                />
                <span className="text-xs font-semibold text-[#202223]">
                  {selectedIds.length}{' '}
                  {selectedIds.length === 1 ? 'discount' : 'discounts'} selected
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="px-3.5 h-8 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-lg hover:bg-[#f6f6f7] transition-colors shadow-2xs cursor-pointer"
                >
                  Clear
                </button>

                <AdminDropdown
                  align="right"
                  width="w-52"
                  trigger={
                    <button
                      type="button"
                      disabled={bulkUpdating}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#c9cccf] hover:bg-[#f6f6f7] text-[#202223] shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                      aria-label="Bulk actions"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  }
                  items={[
                    {
                      label: 'Activate selected',
                      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
                      onClick: () => handleBulkToggle(true),
                    },
                    {
                      label: 'Deactivate selected',
                      icon: <Ban className="w-3.5 h-3.5 text-neutral-500" />,
                      onClick: () => handleBulkToggle(false),
                    },
                    { label: '', divider: true },
                    {
                      label: `Delete selected (${selectedIds.length})`,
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
              <div className="flex items-center gap-3 flex-1 sm:max-w-md">
                {filteredDiscounts.length > 0 && (
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all discounts"
                    className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer shrink-0"
                  />
                )}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#8c9196] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search discounts or codes..."
                    className="w-full pl-10 pr-9 py-2 bg-[#f6f6f7] focus:bg-white border border-transparent focus:border-[#c9cccf] rounded-xl text-xs text-[#202223] placeholder:text-[#8c9196] focus:outline-none transition-all"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8c9196] hover:text-[#202223] cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="relative" ref={filterRef}>
                <button
                  type="button"
                  onClick={() => setFilterOpen((prev) => !prev)}
                  aria-label="Filter discounts"
                  title="Filter discounts"
                  className={`relative inline-flex items-center justify-center w-9 h-9 rounded-lg transition-colors cursor-pointer ${
                    filterOpen || statusFilters.length > 0
                      ? 'bg-[#f1f2f4] text-[#202223]'
                      : 'text-[#6d7175] hover:text-[#202223] hover:bg-[#f1f2f4]'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  {statusFilters.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[var(--brand-primary,#1a1a1a)]" />
                  )}
                </button>

                {filterOpen && (
                  <div className="absolute right-0 mt-1.5 w-52 rounded-xl bg-white shadow-xl border border-neutral-200 py-2 z-40 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-3.5 py-1.5 flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[#6d7175] uppercase tracking-wider">
                        Status
                      </span>
                      {statusFilters.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setStatusFilters([])}
                          className="text-[11px] font-medium text-[var(--brand-secondary,#0284c7)] hover:underline cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>

                    <div className="mt-1 space-y-0.5">
                      {(
                        [
                          { id: 'ACTIVE', label: 'Active' },
                          { id: 'SCHEDULED', label: 'Scheduled' },
                          { id: 'EXPIRED', label: 'Expired' },
                          { id: 'DISABLED', label: 'Disabled' },
                        ] as const
                      ).map((opt) => {
                        const checked = statusFilters.includes(opt.id);
                        return (
                          <label
                            key={opt.id}
                            className="flex items-center gap-2.5 px-3.5 py-1.5 text-xs text-[#202223] hover:bg-[#f6f6f7] cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleStatusFilter(opt.id)}
                              className="w-3.5 h-3.5 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                            />
                            <span className={checked ? 'font-semibold' : 'font-medium'}>
                              {opt.label}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        {/* Content */}
        {loading ? (
          <div className="py-16 flex items-center justify-center">
            <Loader2
              className="w-8 h-8 animate-spin"
              style={{ color: 'var(--brand-primary, #1a1a1a)' }}
            />
          </div>
        ) : discounts.length === 0 ? (
          <AdminEmptyState
            title="No discounts yet"
            description="Create discount codes or automatic promotions to boost conversions."
            icon={<Percent className="w-6 h-6 text-[#8c9196]" />}
            primaryAction={
              <Link
                href={buildAdminHref('/admin/discounts/new')}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create discount</span>
              </Link>
            }
          />
        ) : filteredDiscounts.length === 0 ? (
          <AdminEmptyState
            title="No discounts found"
            description="Try adjusting your search or status filter."
            icon={<Search className="w-6 h-6 text-[#8c9196]" />}
            primaryAction={
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilters([]);
                }}
                className="px-4 py-2 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-xl hover:bg-[#f6f6f7] transition-colors shadow-2xs cursor-pointer"
              >
                Clear filters
              </button>
            }
          />
        ) : (
          <div className="divide-y divide-[#f1f2f4]">
            {filteredDiscounts.map((discount) => {
              const isSelected = selectedIds.includes(discount.id);
              const isActive = discount.computedStatus === 'ACTIVE';
              const isDisabled = discount.computedStatus === 'DISABLED';

              return (
                <div
                  key={discount.id}
                  onClick={() => router.push(buildAdminHref(`/admin/discounts/${discount.id}/edit`))}
                  className={`group px-5 py-1.5 flex items-center justify-between gap-4 transition-all cursor-pointer last:rounded-b-2xl ${
                    isSelected ? 'bg-[#f4f6f8]' : 'hover:bg-[#fafafa]'
                  }`}
                >
                  {/* Left: Checkbox + Title, Value & Meta */}
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div
                      className="flex items-center shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(discount.id)}
                        aria-label={`Select ${discount.title}`}
                        className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                      />
                    </div>

                    <div className={`min-w-0 flex-1 ${isDisabled ? 'opacity-70' : ''}`}>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-[14px] font-semibold text-[#202223] group-hover:text-[var(--brand-primary,#1a1a1a)] transition-colors truncate">
                          {discount.title}
                        </p>
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-[#f3f4f6] text-[#202223] shrink-0">
                          {formatDiscountValue(discount)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 mt-0.5 text-[11.5px] text-[#6d7175] flex-wrap">
                        {discount.code ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[#202223]">
                            <span>{discount.code}</span>
                            <button
                              type="button"
                              onClick={(e) => handleCopyCode(discount.code!, discount.id, e)}
                              className="p-0.5 text-[#8c9196] hover:text-[#202223] rounded transition-colors cursor-pointer"
                              title="Copy discount code"
                            >
                              {copiedId === discount.id ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </span>
                        ) : (
                          <span className="font-mono text-[#202223]">Automatic</span>
                        )}
                        <span>·</span>
                        <span>{formatCategoryLabel(discount.category)}</span>
                        <span>·</span>
                        <span>
                          {discount.usageCount}
                          {discount.usageLimit ? ` / ${discount.usageLimit}` : ''} used
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Status Toggle & Actions */}
                  <div
                    className="flex items-center gap-3 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {discount.computedStatus === 'SCHEDULED' ||
                    discount.computedStatus === 'EXPIRED' ? (
                      <span
                        className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                          discount.computedStatus === 'SCHEDULED'
                            ? 'bg-blue-50 text-blue-700 border-blue-200/70'
                            : 'bg-amber-50 text-amber-700 border-amber-200/70'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            discount.computedStatus === 'SCHEDULED'
                              ? 'bg-blue-500'
                              : 'bg-amber-500'
                          }`}
                        />
                        <span>
                          {discount.computedStatus === 'SCHEDULED' ? 'Scheduled' : 'Expired'}
                        </span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isActive}
                        disabled={togglingId === discount.id}
                        onClick={() => handleToggle(discount)}
                        title={isActive ? 'Active — click to disable' : 'Disabled — click to enable'}
                        className="inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <span
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
                            isActive ? 'bg-[var(--brand-primary,#1a1a1a)]' : 'bg-[#d2d5d8]'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                              isActive ? 'translate-x-[18px]' : 'translate-x-[3px]'
                            }`}
                          />
                        </span>
                        <span
                          className={`hidden sm:inline text-xs font-medium w-[62px] text-left ${
                            isActive ? 'text-[#202223]' : 'text-[#8c9196]'
                          }`}
                        >
                          {isActive ? 'Active' : 'Disabled'}
                        </span>
                      </button>
                    )}

                    <div className="flex items-center pl-1 border-l border-[#eceef0]">
                      <AdminDropdown
                        align="right"
                        width="w-44"
                        trigger={
                          <button
                            type="button"
                            className="inline-flex items-center justify-center w-8 h-8 text-[#6d7175] hover:text-[#202223] hover:bg-[#f1f2f4] rounded-lg transition-colors cursor-pointer"
                            aria-label={`Actions for ${discount.title}`}
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                        }
                        items={[
                          {
                            label: 'Edit discount',
                            icon: <Pencil className="w-3.5 h-3.5" />,
                            href: `/admin/discounts/${discount.id}/edit`,
                          },
                          {
                            label: 'Duplicate',
                            icon: <Copy className="w-3.5 h-3.5" />,
                            onClick: () => handleDuplicate(discount.id),
                          },
                          { label: '', divider: true },
                          {
                            label: 'Delete',
                            icon: <Trash2 className="w-3.5 h-3.5 text-red-500" />,
                            destructive: true,
                            onClick: () => setDeleteTarget(discount),
                          },
                        ]}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Single Delete Dialog */}
      <AdminConfirmDialog
        isOpen={!!deleteTarget}
        title="Delete Discount"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmText="Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      {/* Bulk Delete Dialog */}
      <AdminConfirmDialog
        isOpen={bulkDeleteOpen}
        title="Delete Selected Discounts"
        message={`Are you sure you want to delete ${selectedIds.length} ${
          selectedIds.length === 1 ? 'discount' : 'discounts'
        }? This action cannot be undone.`}
        confirmText={`Delete ${selectedIds.length}`}
        loading={deleting}
        onConfirm={handleConfirmBulkDelete}
        onClose={() => setBulkDeleteOpen(false)}
      />
    </div>
  );
}
