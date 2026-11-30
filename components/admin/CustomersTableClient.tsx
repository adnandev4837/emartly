'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AdminButton,
  AdminBadge,
  AdminCard,
  AdminEmptyState,
  AdminModal,
  AdminInput,
  AdminSelect,
} from '@/components/admin/ui';
import { formatPrice, formatDate } from '@/lib/utilities';
import {
  Users,
  Search,
  Filter,
  Download,
  Upload,
  Plus,
  Trash2,
  Tag,
  Mail,
  Shield,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Check,
  X,
  Layers,
  ShoppingBag,
  TrendingUp,
  MapPin,
  ExternalLink,
} from 'lucide-react';

interface CustomersTableClientProps {
  initialCustomers: any[];
  total: number;
  page: number;
  limit: number;
  analytics: {
    totalCustomers: number;
    newCustomers30Days: number;
    returningCustomers: number;
    customersWithOrders: number;
    customersWithNoOrders: number;
    totalRevenue: number;
    averageCustomerLifetimeValue: number;
    averageOrderValue: number;
    repeatPurchaseRate: number;
    emailSubscriberRate: number;
  };
  availableTags: string[];
  availableCountries: string[];
}

export default function CustomersTableClient({
  initialCustomers,
  total,
  page,
  limit,
  analytics,
  availableTags,
  availableCountries,
}: CustomersTableClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Selection state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isPerformingBulkAction, setIsPerformingBulkAction] = useState(false);

  // Modals state
  const [showExportModal, setShowExportModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showTagModal, setShowTagModal] = useState(false);
  const [tagAction, setTagAction] = useState<'add' | 'remove'>('add');
  const [tagsInput, setTagsInput] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Import state
  const [importFile, setImportFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    success: boolean;
    importedCount: number;
    updatedCount: number;
    failedCount: number;
    errors: string[];
  } | null>(null);

  // URL query params
  const currentSearch = searchParams.get('search') || '';
  const currentStatus = searchParams.get('status') || '';
  const currentOrdersCategory = searchParams.get('ordersCountCategory') || '';
  const currentEmailConsent = searchParams.get('emailConsent') || '';
  const currentTag = searchParams.get('tag') || '';
  const currentCountry = searchParams.get('country') || '';
  const currentTaxExempt = searchParams.get('taxExempt') || '';
  const currentSort = searchParams.get('sortBy') || 'created_desc';

  const totalPages = Math.ceil(total / limit) || 1;

  // Filter updates
  const updateQuery = (key: string, value: string | undefined) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== 'ALL') {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.set('page', '1');
    router.push(`/admin/customers?${params.toString()}`);
  };

  const clearAllFilters = () => {
    router.push('/admin/customers');
  };

  // Selection handlers
  const handleSelectAll = () => {
    if (selectedIds.length === initialCustomers.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(initialCustomers.map((c) => c.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // Bulk actions executor
  const handleBulkAction = async (action: string, payload?: any) => {
    if (selectedIds.length === 0) return;
    setIsPerformingBulkAction(true);

    try {
      const res = await fetch('/api/admin/customers/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          customerIds: selectedIds,
          payload,
        }),
      });

      if (!res.ok) throw new Error('Bulk action failed');
      const data = await res.json();

      setToastMessage(data.message || 'Bulk action completed');
      setSelectedIds([]);
      setShowTagModal(false);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error executing action');
    } finally {
      setIsPerformingBulkAction(false);
    }
  };

  // CSV Export
  const handleExport = (exportType: 'all' | 'selected') => {
    let url = '/api/admin/customers/export';
    if (exportType === 'selected') {
      if (selectedIds.length === 0) {
        alert('No customers selected');
        return;
      }
      url += `?ids=${selectedIds.join(',')}`;
    }
    window.location.href = url;
    setShowExportModal(false);
  };

  // CSV Import
  const handleImportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importFile) return;

    setImporting(true);
    setImportResult(null);

    try {
      const formData = new FormData();
      formData.append('file', importFile);

      const res = await fetch('/api/admin/customers/import', {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      setImportResult(data);
      if (data.importedCount > 0 || data.updatedCount > 0) {
        router.refresh();
      }
    } catch (err: any) {
      setImportResult({
        success: false,
        importedCount: 0,
        updatedCount: 0,
        failedCount: 1,
        errors: [err.message || 'Import failed'],
      });
    } finally {
      setImporting(false);
    }
  };

  const hasActiveFilters = Boolean(
    currentSearch ||
      currentStatus ||
      currentOrdersCategory ||
      currentEmailConsent ||
      currentTag ||
      currentCountry ||
      currentTaxExempt
  );

  return (
    <div className="space-y-5">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-4 right-4 z-50 bg-neutral-900 text-white text-xs px-4 py-2.5 rounded-lg shadow-lg flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="ml-2 text-neutral-400 hover:text-white"
          >
            ×
          </button>
        </div>
      )}

      {/* Top Analytics Summary Metrics Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 bg-white border border-[#e1e3e5] rounded-xl shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6d7175]">
            Total Customers
          </p>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-xl sm:text-2xl font-bold text-[#202223]">
              {analytics.totalCustomers.toLocaleString()}
            </span>
            <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
              +{analytics.newCustomers30Days} (30d)
            </span>
          </div>
        </div>

        <div className="p-4 bg-white border border-[#e1e3e5] rounded-xl shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6d7175]">
            Repeat Purchase Rate
          </p>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-xl sm:text-2xl font-bold text-[#202223]">
              {analytics.repeatPurchaseRate}%
            </span>
            <span className="text-xs text-[#6d7175]">
              {analytics.returningCustomers} returning
            </span>
          </div>
        </div>

        <div className="p-4 bg-white border border-[#e1e3e5] rounded-xl shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6d7175]">
            Average Lifetime Value
          </p>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-xl sm:text-2xl font-bold text-[#202223]">
              {formatPrice(analytics.averageCustomerLifetimeValue)}
            </span>
            <span className="text-xs text-[#6d7175]">
              AOV: {formatPrice(analytics.averageOrderValue)}
            </span>
          </div>
        </div>

        <div className="p-4 bg-white border border-[#e1e3e5] rounded-xl shadow-xs">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6d7175]">
            Email Marketing
          </p>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-xl sm:text-2xl font-bold text-[#202223]">
              {analytics.emailSubscriberRate}%
            </span>
            <span className="text-xs text-emerald-700 font-medium">Subscribed</span>
          </div>
        </div>
      </div>

      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <AdminButton
            size="sm"
            variant="secondary"
            icon={<Upload className="w-3.5 h-3.5" />}
            onClick={() => setShowImportModal(true)}
          >
            Import
          </AdminButton>
          <AdminButton
            size="sm"
            variant="secondary"
            icon={<Download className="w-3.5 h-3.5" />}
            onClick={() => setShowExportModal(true)}
          >
            Export
          </AdminButton>
          <AdminButton
            size="sm"
            variant="secondary"
            icon={<Layers className="w-3.5 h-3.5" />}
            href="/admin/customers/segments"
          >
            Segments
          </AdminButton>
        </div>

        <AdminButton
          variant="primary"
          icon={<Plus className="w-4 h-4" />}
          href="/admin/customers/new"
        >
          Add customer
        </AdminButton>
      </div>

      {/* Main Customers Table Card */}
      <AdminCard padding="none">
        {/* Quick Filter Tabs */}
        <div className="border-b border-[#e1e3e5] px-4 pt-1 flex items-center gap-1 overflow-x-auto scrollbar-none">
          {[
            { label: 'All', key: '', val: '' },
            { label: 'Subscribed', key: 'emailConsent', val: 'SUBSCRIBED' },
            { label: 'Returning', key: 'ordersCountCategory', val: 'atLeastOne' },
            { label: 'No Orders', key: 'ordersCountCategory', val: 'none' },
            { label: 'Tax Exempt', key: 'taxExempt', val: 'true' },
          ].map((tab) => {
            const isActive =
              (!tab.key && !hasActiveFilters) ||
              (tab.key === 'emailConsent' && currentEmailConsent === 'SUBSCRIBED') ||
              (tab.key === 'ordersCountCategory' && currentOrdersCategory === tab.val) ||
              (tab.key === 'taxExempt' && currentTaxExempt === 'true');

            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  if (!tab.key) {
                    clearAllFilters();
                  } else {
                    updateQuery(tab.key, tab.val);
                  }
                }}
                className={`py-2.5 px-3 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                  isActive
                    ? 'border-neutral-900 text-[#202223]'
                    : 'border-transparent text-[#6d7175] hover:text-[#202223] hover:border-neutral-300'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search & Filter Controls */}
        <div className="p-3 sm:p-4 border-b border-[#e1e3e5] space-y-3">
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                defaultValue={currentSearch}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    updateQuery('search', (e.target as HTMLInputElement).value || undefined);
                  }
                }}
                placeholder="Search customers by name, email, phone, or tags..."
                className="w-full pl-9 pr-4 py-1.5 bg-[#f6f6f7] hover:bg-[#edeef0] focus:bg-white border border-transparent focus:border-neutral-300 rounded-lg text-xs text-[#202223] focus:outline-none transition-colors"
              />
            </div>

            {/* Filter Dropdowns */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Account Status */}
              <select
                value={currentStatus}
                onChange={(e) => updateQuery('status', e.target.value)}
                className="text-xs bg-white border border-[#c9cccf] rounded-lg py-1.5 px-2.5 text-[#202223] focus:outline-none"
              >
                <option value="">All Statuses</option>
                <option value="ENABLED">Active</option>
                <option value="DISABLED">Disabled</option>
                <option value="INVITED">Invited</option>
              </select>

              {/* Tag Filter */}
              <select
                value={currentTag}
                onChange={(e) => updateQuery('tag', e.target.value)}
                className="text-xs bg-white border border-[#c9cccf] rounded-lg py-1.5 px-2.5 text-[#202223] focus:outline-none"
              >
                <option value="">All Tags</option>
                {availableTags.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              {/* Country Filter */}
              <select
                value={currentCountry}
                onChange={(e) => updateQuery('country', e.target.value)}
                className="text-xs bg-white border border-[#c9cccf] rounded-lg py-1.5 px-2.5 text-[#202223] focus:outline-none"
              >
                <option value="">All Countries</option>
                {availableCountries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              {/* Sort By */}
              <select
                value={currentSort}
                onChange={(e) => updateQuery('sortBy', e.target.value)}
                className="text-xs bg-white border border-[#c9cccf] rounded-lg py-1.5 px-2.5 text-[#202223] focus:outline-none"
              >
                <option value="created_desc">Newest customers</option>
                <option value="created_asc">Oldest customers</option>
                <option value="spent_desc">Highest spending</option>
                <option value="spent_asc">Lowest spending</option>
                <option value="orders_desc">Most orders</option>
                <option value="name_asc">Name A–Z</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center gap-1 text-xs text-[#6d7175] hover:text-[#202223] px-2 py-1"
                  title="Clear filters"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>

          {/* Floating Bulk Action Bar */}
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-2.5 bg-neutral-900 text-white rounded-lg text-xs animate-in fade-in duration-150">
              <div className="flex items-center gap-2">
                <span className="font-semibold">{selectedIds.length} customer(s) selected</span>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-neutral-400 hover:text-white underline text-[11px]"
                >
                  Deselect all
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTagAction('add');
                    setShowTagModal(true);
                  }}
                  disabled={isPerformingBulkAction}
                  className="px-2.5 py-1 rounded bg-white/20 hover:bg-white/30 font-medium flex items-center gap-1"
                >
                  <Tag className="w-3 h-3" /> Add tags
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setTagAction('remove');
                    setShowTagModal(true);
                  }}
                  disabled={isPerformingBulkAction}
                  className="px-2.5 py-1 rounded bg-white/20 hover:bg-white/30 font-medium"
                >
                  Remove tags
                </button>

                <button
                  type="button"
                  onClick={() => handleBulkAction('SUBSCRIBE_EMAIL')}
                  disabled={isPerformingBulkAction}
                  className="px-2.5 py-1 rounded bg-white/20 hover:bg-white/30 font-medium flex items-center gap-1"
                >
                  <Mail className="w-3 h-3" /> Subscribe email
                </button>

                <button
                  type="button"
                  onClick={() => handleBulkAction('UNSUBSCRIBE_EMAIL')}
                  disabled={isPerformingBulkAction}
                  className="px-2.5 py-1 rounded bg-white/20 hover:bg-white/30 font-medium"
                >
                  Unsubscribe email
                </button>

                <button
                  type="button"
                  onClick={() => handleBulkAction('SET_TAX_EXEMPT')}
                  disabled={isPerformingBulkAction}
                  className="px-2.5 py-1 rounded bg-white/20 hover:bg-white/30 font-medium"
                >
                  Tax exempt
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (
                      confirm(
                        `Delete ${selectedIds.length} customer(s)? Customers with orders will have personal data anonymized to preserve accounting records.`
                      )
                    ) {
                      handleBulkAction('DELETE');
                    }
                  }}
                  disabled={isPerformingBulkAction}
                  className="px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 font-medium flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Delete
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Customer Table Body */}
        {initialCustomers.length === 0 ? (
          <AdminEmptyState
            title="No customers found"
            description="There are no customers matching your search or active filters. Try clearing filters or create a customer."
            icon={<Users className="w-8 h-8 text-[#8c9196]" />}
            primaryAction={
              <AdminButton href="/admin/customers/new" variant="primary" size="sm">
                Add customer
              </AdminButton>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#fcfcfc] text-[#6d7175] font-semibold border-b border-[#e1e3e5]">
                <tr>
                  <th className="py-3 px-4 w-10">
                    <input
                      type="checkbox"
                      checked={
                        selectedIds.length === initialCustomers.length && initialCustomers.length > 0
                      }
                      onChange={handleSelectAll}
                      className="w-4 h-4 rounded text-neutral-900 focus:ring-neutral-900"
                    />
                  </th>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Customer</th>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Status</th>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Location</th>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Orders</th>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Marketing</th>
                  <th className="py-3 px-4 text-right uppercase tracking-wider text-[11px]">
                    Total Spent
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e1e3e5]">
                {initialCustomers.map((customer) => {
                  const isChecked = selectedIds.includes(customer.id);
                  const fullName = `${customer.firstName} ${customer.lastName}`.trim() || 'Customer';
                  const initials = `${customer.firstName?.[0] || ''}${customer.lastName?.[0] || ''}`.toUpperCase() || 'C';
                  const isSubscribed = customer.emailMarketingConsent === 'SUBSCRIBED';

                  return (
                    <tr
                      key={customer.id}
                      className={`hover:bg-[#f6f6f7]/80 transition-colors ${
                        isChecked ? 'bg-neutral-50/80' : ''
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleSelect(customer.id)}
                          className="w-4 h-4 rounded text-neutral-900 focus:ring-neutral-900"
                        />
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#f1f2f4] text-neutral-700 border border-[#e1e3e5] flex items-center justify-center font-bold text-[10px] shrink-0">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <Link
                              href={`/admin/customers/${customer.id}`}
                              className="font-semibold text-[#202223] hover:text-emerald-700 hover:underline block truncate"
                            >
                              {fullName}
                            </Link>
                            <span className="text-[11px] text-[#6d7175] block truncate">
                              {customer.email}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            customer.state === 'ENABLED'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : customer.state === 'DISABLED'
                              ? 'bg-neutral-100 text-neutral-700 border border-neutral-300'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {customer.state || 'ENABLED'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-[#6d7175] truncate max-w-[160px]">
                        {customer.location || '—'}
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-[#202223]">
                        {customer.ordersCount} {customer.ordersCount === 1 ? 'order' : 'orders'}
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                            isSubscribed
                              ? 'bg-[#cbf4c9] text-[#0e6245]'
                              : 'bg-[#f1f2f4] text-[#6d7175]'
                          }`}
                        >
                          <Mail className="w-2.5 h-2.5" />
                          {isSubscribed ? 'Subscribed' : 'Not subscribed'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-right font-bold text-[#202223]">
                        {formatPrice(customer.totalSpent)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Controls */}
        {total > 0 && (
          <div className="p-3 sm:p-4 border-t border-[#e1e3e5] flex items-center justify-between text-xs text-[#6d7175]">
            <span>
              Showing {initialCustomers.length} of {total} customer(s)
            </span>

            <div className="flex items-center gap-2">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => updateQuery('page', String(page - 1))}
                  className="p-1 rounded border border-[#c9cccf] hover:bg-[#f6f6f7] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => updateQuery('page', String(page + 1))}
                  className="p-1 rounded border border-[#c9cccf] hover:bg-[#f6f6f7] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        )}
      </AdminCard>

      {/* Export Modal */}
      {showExportModal && (
        <AdminModal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          title="Export customers"
          footer={
            <div className="flex justify-end gap-2">
              <AdminButton variant="secondary" onClick={() => setShowExportModal(false)}>
                Cancel
              </AdminButton>
            </div>
          }
        >
          <div className="space-y-4 text-xs">
            <p className="text-[#6d7175]">
              Download customer records formatted as a Shopify-compatible CSV file.
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleExport('all')}
                className="w-full text-left p-3 rounded-lg border border-[#e1e3e5] hover:bg-[#f6f6f7] transition-colors"
              >
                <p className="font-semibold text-[#202223]">Export all customers</p>
                <p className="text-[11px] text-[#6d7175]">All {total} customers in your database</p>
              </button>

              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleExport('selected')}
                  className="w-full text-left p-3 rounded-lg border border-[#e1e3e5] hover:bg-[#f6f6f7] transition-colors"
                >
                  <p className="font-semibold text-[#202223]">Export selected customers</p>
                  <p className="text-[11px] text-[#6d7175]">
                    {selectedIds.length} customer(s) selected
                  </p>
                </button>
              )}
            </div>
          </div>
        </AdminModal>
      )}

      {/* Import Modal */}
      {showImportModal && (
        <AdminModal
          isOpen={showImportModal}
          onClose={() => {
            setShowImportModal(false);
            setImportResult(null);
          }}
          title="Import customers by CSV"
          footer={
            <div className="flex justify-end gap-2">
              <AdminButton
                variant="secondary"
                onClick={() => {
                  setShowImportModal(false);
                  setImportResult(null);
                }}
              >
                {importResult ? 'Close' : 'Cancel'}
              </AdminButton>
            </div>
          }
        >
          <div className="space-y-4 text-xs">
            {importResult ? (
              <div className="space-y-3">
                <div
                  className={`p-3 rounded-lg border ${
                    importResult.success
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}
                >
                  <p className="font-bold">
                    Import summary: {importResult.importedCount} created, {importResult.updatedCount}{' '}
                    updated, {importResult.failedCount} failed.
                  </p>
                </div>

                {importResult.errors && importResult.errors.length > 0 && (
                  <div className="max-h-40 overflow-y-auto space-y-1 p-2 bg-red-50 text-red-700 rounded border border-red-200 text-[11px]">
                    {importResult.errors.map((err, i) => (
                      <p key={i}>• {err}</p>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleImportSubmit} className="space-y-4">
                <p className="text-[#6d7175]">
                  Upload a Shopify-formatted customer CSV file. Existing customers matching by email
                  will be updated with new tags or addresses.
                </p>

                <div className="border-2 border-dashed border-[#c9cccf] rounded-xl p-6 text-center bg-[#fafbfb]">
                  <Upload className="w-8 h-8 text-[#8c9196] mx-auto mb-2" />
                  <input
                    type="file"
                    accept=".csv"
                    onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                    className="text-xs"
                  />
                  {importFile && (
                    <p className="text-xs font-semibold text-neutral-900 mt-2">
                      Selected: {importFile.name} ({(importFile.size / 1024).toFixed(1)} KB)
                    </p>
                  )}
                </div>

                <div className="flex justify-end">
                  <AdminButton
                    type="submit"
                    variant="primary"
                    disabled={!importFile || importing}
                  >
                    {importing ? 'Importing CSV...' : 'Start import'}
                  </AdminButton>
                </div>
              </form>
            )}
          </div>
        </AdminModal>
      )}

      {/* Add / Remove Tags Modal */}
      {showTagModal && (
        <AdminModal
          isOpen={showTagModal}
          onClose={() => setShowTagModal(false)}
          title={tagAction === 'add' ? 'Add customer tags' : 'Remove customer tags'}
          footer={
            <div className="flex justify-end gap-2">
              <AdminButton variant="secondary" onClick={() => setShowTagModal(false)}>
                Cancel
              </AdminButton>
              <AdminButton
                variant="primary"
                onClick={() =>
                  handleBulkAction(tagAction === 'add' ? 'ADD_TAGS' : 'REMOVE_TAGS', {
                    tags: tagsInput,
                  })
                }
                disabled={!tagsInput.trim()}
              >
                Apply tags
              </AdminButton>
            </div>
          }
        >
          <div className="space-y-3 text-xs">
            <p className="text-[#6d7175]">
              Enter tags separated by commas to {tagAction} to {selectedIds.length} selected
              customer(s).
            </p>
            <AdminInput
              placeholder="e.g. VIP, Wholesale, Preferred"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
            />
          </div>
        </AdminModal>
      )}
    </div>
  );
}
