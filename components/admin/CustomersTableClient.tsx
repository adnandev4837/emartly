'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Users,
  Search,
  SlidersHorizontal,
  Download,
  Upload,
  Plus,
  Trash2,
  Tag,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  MoreHorizontal,
  Pencil,
  User,
  Loader2,
} from 'lucide-react';
import {
  AdminEmptyState,
  AdminModal,
  AdminConfirmDialog,
  AdminDropdown,
  AdminPortal,
  useAdminToast,
} from '@/components/admin/ui';
import { useAdminHref } from '@/components/admin/AdminRouteContext';

interface CustomersTableClientProps {
  initialCustomers: any[];
  total: number;
  page: number;
  limit: number;
  analytics: any;
  availableTags: string[];
  availableCountries: string[];
}

export default function CustomersTableClient({
  initialCustomers,
  total,
  page,
  limit,
}: CustomersTableClientProps) {
  const router = useRouter();
  const buildAdminHref = useAdminHref();
  const searchParams = useSearchParams();

  const [customers, setCustomers] = useState<any[]>(initialCustomers);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    setCustomers(initialCustomers);
  }, [initialCustomers]);

  const handleToggleStatus = async (customer: any) => {
    if (togglingId === customer.id) return;
    setTogglingId(customer.id);
    const isActive = customer.state !== 'DISABLED';
    const nextState = isActive ? 'DISABLED' : 'ENABLED';
    try {
      const res = await fetch(`/api/admin/customers/${customer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: nextState }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      setCustomers((prev) =>
        prev.map((c) => (c.id === customer.id ? { ...c, state: nextState } : c))
      );
      router.refresh();
    } catch {
      // keep existing state on error
    } finally {
      setTogglingId(null);
    }
  };

  // Selection & Bulk Actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isPerformingBulkAction, setIsPerformingBulkAction] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [navigatingId, setNavigatingId] = useState<string | null>(null);

  // Filter Popover
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  // Search Input
  const currentSearch = searchParams.get('search') || '';
  const [searchValue, setSearchValue] = useState(currentSearch);

  useEffect(() => {
    setSearchValue(currentSearch);
  }, [currentSearch]);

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

  // Modals state
  const [showExportModal, setShowExportModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showTagModal, setShowTagModal] = useState(false);
  const [tagAction, setTagAction] = useState<'add' | 'remove'>('add');
  const [tagsInput, setTagsInput] = useState('');
  const { showToast } = useAdminToast();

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

  const currentStatus = searchParams.get('status') || '';
  const currentOrdersCategory = searchParams.get('ordersCountCategory') || '';
  const currentEmailConsent = searchParams.get('emailConsent') || '';
  const currentTaxExempt = searchParams.get('taxExempt') || '';

  const totalPages = Math.ceil(total / limit) || 1;

  const updateQuery = (key: string, value: string | undefined) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== 'ALL') {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.set('page', '1');
    router.push(buildAdminHref(`/admin/customers?${params.toString()}`));
  };

  const clearAllFilters = () => {
    setSearchValue('');
    router.push(buildAdminHref('/admin/customers'));
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateQuery('search', searchValue.trim() || undefined);
  };

  const hasActiveFilters = Boolean(
    currentSearch ||
      currentStatus ||
      currentOrdersCategory ||
      currentEmailConsent ||
      currentTaxExempt
  );

  const activeFilterCount = [
    currentStatus,
    currentOrdersCategory,
    currentEmailConsent,
    currentTaxExempt,
  ].filter(Boolean).length;

  const visibleIds = customers.map((c) => c.id);
  const allSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleBulkAction = async (
    action: string,
    payload?: any,
    targetIds: string[] = selectedIds
  ) => {
    if (targetIds.length === 0) return;
    setIsPerformingBulkAction(true);

    try {
      const res = await fetch('/api/admin/customers/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          customerIds: targetIds,
          payload,
        }),
      });

      if (!res.ok) throw new Error('Bulk action failed');
      const data = await res.json();

      showToast(data.message || 'Action completed', action === 'delete' ? 'delete' : 'success');
      setSelectedIds([]);
      setShowTagModal(false);
      setBulkDeleteOpen(false);
      setDeleteTarget(null);
      router.refresh();
    } catch (err: any) {
      showToast(err.message || 'Error executing action', 'error');
    } finally {
      setIsPerformingBulkAction(false);
    }
  };

  const handleExport = (exportType: 'all' | 'selected') => {
    let url = '/api/admin/customers/export';
    if (exportType === 'selected') {
      if (selectedIds.length === 0) return;
      url += `?ids=${selectedIds.join(',')}`;
    }
    window.location.href = url;
    setShowExportModal(false);
  };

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

  return (
    <div className="space-y-4">
      {/* Customers Card */}
      <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs">
        {/* Card Header: Bulk Actions OR Search + Filter + Import/Export */}
        <div className="px-5 py-3.5 border-b border-[#f1f2f4] rounded-t-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {selectedIds.length > 0 ? (
            <div className="flex items-center justify-between gap-3 w-full">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                  aria-label="Select all customers"
                  className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                />
                <span className="text-xs font-semibold text-[#202223]">
                  {selectedIds.length}{' '}
                  {selectedIds.length === 1 ? 'customer' : 'customers'} selected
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
                      disabled={isPerformingBulkAction}
                      className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#c9cccf] hover:bg-[#f6f6f7] text-[#202223] shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                      aria-label="Bulk actions"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  }
                  items={[
                    {
                      label: 'Add tags',
                      icon: <Tag className="w-3.5 h-3.5" />,
                      onClick: () => {
                        setTagAction('add');
                        setTagsInput('');
                        setShowTagModal(true);
                      },
                    },
                    {
                      label: 'Remove tags',
                      icon: <Tag className="w-3.5 h-3.5" />,
                      onClick: () => {
                        setTagAction('remove');
                        setTagsInput('');
                        setShowTagModal(true);
                      },
                    },
                    {
                      label: 'Export selected',
                      icon: <Download className="w-3.5 h-3.5" />,
                      onClick: () => handleExport('selected'),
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
              <form
                onSubmit={handleSearchSubmit}
                className="flex items-center gap-3 flex-1 sm:max-w-md"
              >
                {customers.length > 0 && (
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all customers"
                    className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer shrink-0"
                  />
                )}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#8c9196] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchValue}
                    onChange={(e) => setSearchValue(e.target.value)}
                    placeholder="Search customers by name, email, or phone..."
                    className="w-full pl-10 pr-9 py-2 bg-[#f6f6f7] focus:bg-white border border-transparent focus:border-[#c9cccf] rounded-xl text-xs text-[#202223] placeholder:text-[#8c9196] focus:outline-none transition-all"
                  />
                  {searchValue && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchValue('');
                        if (currentSearch) updateQuery('search', undefined);
                      }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8c9196] hover:text-[#202223] cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </form>

              <div className="flex items-center gap-1.5 shrink-0">
                {/* Borderless Filter Popover */}
                <div className="relative" ref={filterRef}>
                  <button
                    type="button"
                    onClick={() => setFilterOpen((prev) => !prev)}
                    aria-label="Filter customers"
                    title="Filter customers"
                    className={`relative inline-flex items-center justify-center w-9 h-9 rounded-lg transition-colors cursor-pointer ${
                      filterOpen || activeFilterCount > 0
                        ? 'bg-[#f1f2f4] text-[#202223]'
                        : 'text-[#6d7175] hover:text-[#202223] hover:bg-[#f1f2f4]'
                    }`}
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    {activeFilterCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[var(--brand-primary,#1a1a1a)]" />
                    )}
                  </button>

                  {filterOpen && (
                    <div className="absolute right-0 mt-1.5 w-60 rounded-xl bg-white shadow-xl border border-neutral-200 py-2.5 z-40 animate-in fade-in zoom-in-95 duration-100 space-y-2.5">
                      <div className="px-3.5 flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-[#6d7175] uppercase tracking-wider">
                          Filters
                        </span>
                        {hasActiveFilters && (
                          <button
                            type="button"
                            onClick={() => {
                              clearAllFilters();
                              setFilterOpen(false);
                            }}
                            className="text-[11px] font-medium text-[var(--brand-primary,#1a1a1a)] hover:underline cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                      </div>

                      <div className="px-3.5 space-y-1">
                        <span className="text-[11px] font-medium text-[#6d7175]">Status</span>
                        <div className="space-y-0.5">
                          {[
                            { id: '', label: 'All' },
                            { id: 'ENABLED', label: 'Active' },
                            { id: 'DISABLED', label: 'Blocked' },
                          ].map((opt) => (
                            <label
                              key={opt.id || 'ALL'}
                              className="flex items-center gap-2 py-1 text-xs text-[#202223] cursor-pointer"
                            >
                              <input
                                type="radio"
                                name="custStatusFilter"
                                checked={currentStatus === opt.id}
                                onChange={() => updateQuery('status', opt.id || undefined)}
                                className="w-3.5 h-3.5 accent-[var(--brand-primary,#1a1a1a)]"
                              />
                              <span>{opt.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="px-3.5 pt-2 border-t border-[#f1f2f4] space-y-1">
                        <span className="text-[11px] font-medium text-[#6d7175]">
                          Email marketing
                        </span>
                        <div className="space-y-0.5">
                          {[
                            { id: '', label: 'Any' },
                            { id: 'SUBSCRIBED', label: 'Subscribed' },
                            { id: 'NOT_SUBSCRIBED', label: 'Not subscribed' },
                          ].map((opt) => (
                            <label
                              key={opt.id || 'ANY'}
                              className="flex items-center gap-2 py-1 text-xs text-[#202223] cursor-pointer"
                            >
                              <input
                                type="radio"
                                name="custEmailFilter"
                                checked={currentEmailConsent === opt.id}
                                onChange={() => updateQuery('emailConsent', opt.id || undefined)}
                                className="w-3.5 h-3.5 accent-[var(--brand-primary,#1a1a1a)]"
                              />
                              <span>{opt.label}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Import / Export Menu */}
                <AdminDropdown
                  align="right"
                  width="w-44"
                  trigger={
                    <button
                      type="button"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#6d7175] hover:text-[#202223] hover:bg-[#f1f2f4] transition-colors cursor-pointer"
                      aria-label="More options"
                      title="Import / Export"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  }
                  items={[
                    {
                      label: 'Import CSV',
                      icon: <Upload className="w-3.5 h-3.5" />,
                      onClick: () => setShowImportModal(true),
                    },
                    {
                      label: 'Export CSV',
                      icon: <Download className="w-3.5 h-3.5" />,
                      onClick: () => setShowExportModal(true),
                    },
                  ]}
                />
              </div>
            </>
          )}
        </div>

        {/* Customers List */}
        {customers.length === 0 ? (
          hasActiveFilters ? (
            <AdminEmptyState
              title="No customers found"
              description="Try adjusting your search or filters."
              icon={<Search className="w-6 h-6 text-[#8c9196]" />}
              primaryAction={
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="px-4 py-2 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-xl hover:bg-[#f6f6f7] transition-colors shadow-2xs cursor-pointer"
                >
                  Clear filters
                </button>
              }
            />
          ) : (
            <AdminEmptyState
              title="No customers yet"
              description="Add customers manually or import a CSV to build your directory."
              icon={<Users className="w-6 h-6 text-[#8c9196]" />}
              primaryAction={
                <Link
                  href={buildAdminHref('/admin/customers/new')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add customer</span>
                </Link>
              }
            />
          )
        ) : (
          <div className="divide-y divide-[#f1f2f4]">
            {customers.map((c) => {
              const isSelected = selectedIds.includes(c.id);
              const fullName = `${c.firstName || ''} ${c.lastName || ''}`.trim() || c.email;
              const isCustomerActive = c.state !== 'DISABLED';

              return (
                <div
                  key={c.id}
                  onClick={() => {
                    setNavigatingId(c.id);
                    router.push(buildAdminHref(`/admin/customers/${c.id}`));
                  }}
                  className={`group px-5 py-1.5 flex items-center justify-between gap-4 transition-all cursor-pointer ${totalPages <= 1 ? 'last:rounded-b-2xl ' : ''}${
                    isSelected ? 'bg-[#f4f6f8]' : 'hover:bg-[#fafafa]'
                  }`}
                >
                  {/* Left: Checkbox + Name, Badges & Meta */}
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div
                      className="flex items-center shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelect(c.id)}
                        aria-label={`Select ${fullName}`}
                        className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-semibold text-[#202223] group-hover:text-[var(--brand-primary,#1a1a1a)] transition-colors truncate">
                        {fullName}
                      </p>
                      <p className="text-[11.5px] text-[#6d7175] truncate mt-0.5">
                        {c.email}
                      </p>
                    </div>
                  </div>

                  {/* Right: Status Toggle & Actions */}
                  <div
                    className="flex items-center gap-3 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {navigatingId === c.id && (
                      <Loader2
                        className="w-4 h-4 animate-spin"
                        style={{ color: 'var(--brand-primary, #1a1a1a)' }}
                      />
                    )}

                    <button
                      type="button"
                      role="switch"
                      aria-checked={isCustomerActive}
                      disabled={togglingId === c.id}
                      onClick={() => handleToggleStatus(c)}
                      title={
                        isCustomerActive
                          ? 'Active — click to block'
                          : 'Blocked — click to activate'
                      }
                      className="inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <span
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
                          isCustomerActive
                            ? 'bg-[var(--brand-primary,#1a1a1a)]'
                            : 'bg-[#d2d5d8]'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                            isCustomerActive ? 'translate-x-[18px]' : 'translate-x-[3px]'
                          }`}
                        />
                      </span>
                      <span
                        className={`hidden sm:inline text-xs font-medium w-[52px] text-left ${
                          isCustomerActive ? 'text-[#202223]' : 'text-[#8c9196]'
                        }`}
                      >
                        {isCustomerActive ? 'Active' : 'Blocked'}
                      </span>
                    </button>

                    <div className="flex items-center pl-1 border-l border-[#eceef0]">
                      <AdminDropdown
                        align="right"
                        width="w-44"
                        trigger={
                          <button
                            type="button"
                            className="inline-flex items-center justify-center w-8 h-8 text-[#6d7175] hover:text-[#202223] hover:bg-[#f1f2f4] rounded-lg transition-colors cursor-pointer"
                            aria-label={`Actions for ${fullName}`}
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                        }
                        items={[
                          {
                            label: 'Edit customer',
                            icon: <Pencil className="w-3.5 h-3.5" />,
                            href: `/admin/customers/${c.id}/edit`,
                          },
                          {
                            label: 'View profile',
                            icon: <User className="w-3.5 h-3.5" />,
                            href: `/admin/customers/${c.id}`,
                          },
                          { label: '', divider: true },
                          {
                            label: 'Delete',
                            icon: <Trash2 className="w-3.5 h-3.5 text-red-500" />,
                            destructive: true,
                            onClick: () => setDeleteTarget(c),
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

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-5 py-3 bg-[#fcfcfc] border-t border-[#f1f2f4] rounded-b-2xl flex items-center justify-between text-xs text-[#6d7175]">
            <span>
              Page <strong className="text-[#202223]">{page}</strong> of{' '}
              <strong className="text-[#202223]">{totalPages}</strong> ({total} customers)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => updateQuery('page', String(page - 1))}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#c9cccf] bg-white hover:bg-[#f6f6f7] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => updateQuery('page', String(page + 1))}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-[#c9cccf] bg-white hover:bg-[#f6f6f7] disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Single Delete Dialog */}
      <AdminConfirmDialog
        isOpen={!!deleteTarget}
        title="Delete Customer"
        message={`Are you sure you want to delete "${deleteTarget?.firstName || ''} ${deleteTarget?.lastName || deleteTarget?.email || ''}"? This action cannot be undone.`}
        confirmText="Delete"
        loading={isPerformingBulkAction}
        onConfirm={() => deleteTarget && handleBulkAction('delete', undefined, [deleteTarget.id])}
        onClose={() => setDeleteTarget(null)}
      />

      {/* Bulk Delete Dialog */}
      <AdminConfirmDialog
        isOpen={bulkDeleteOpen}
        title="Delete Selected Customers"
        message={`Are you sure you want to delete ${selectedIds.length} ${
          selectedIds.length === 1 ? 'customer' : 'customers'
        }? This action cannot be undone.`}
        confirmText={`Delete ${selectedIds.length}`}
        loading={isPerformingBulkAction}
        onConfirm={() => handleBulkAction('delete')}
        onClose={() => setBulkDeleteOpen(false)}
      />

      {/* Tag Modal */}
      {showTagModal && (
        <AdminModal
          isOpen={showTagModal}
          onClose={() => setShowTagModal(false)}
          title={tagAction === 'add' ? 'Add tags' : 'Remove tags'}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const parsed = tagsInput
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean);
              if (parsed.length > 0) {
                handleBulkAction(tagAction === 'add' ? 'addTags' : 'removeTags', {
                  tags: parsed,
                });
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                placeholder="vip, wholesale"
                className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223]"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowTagModal(false)}
                className="px-4 py-2 border border-[#c9cccf] rounded-xl text-xs font-semibold text-[#202223] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPerformingBulkAction}
                className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] text-white rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {isPerformingBulkAction ? 'Saving...' : 'Apply'}
              </button>
            </div>
          </form>
        </AdminModal>
      )}

      {/* Export Modal */}
      {showExportModal && (
        <AdminModal
          isOpen={showExportModal}
          onClose={() => setShowExportModal(false)}
          title="Export customers"
        >
          <div className="space-y-4">
            <p className="text-xs text-[#6d7175]">
              Download your customer directory as a CSV file.
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => handleExport('all')}
                className="w-full px-4 py-2.5 bg-[var(--brand-primary,#1a1a1a)] text-white rounded-xl text-xs font-semibold cursor-pointer"
              >
                Export all customers ({total})
              </button>
              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleExport('selected')}
                  className="w-full px-4 py-2.5 bg-white border border-[#c9cccf] text-[#202223] rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Export selected ({selectedIds.length})
                </button>
              )}
            </div>
          </div>
        </AdminModal>
      )}

      {/* Import Modal */}
      {showImportModal && (
        <AdminPortal>
          <div
            className="fixed inset-0 z-[120] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => !importing && setShowImportModal(false)}
          >
            <form
              onSubmit={handleImportSubmit}
              className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-[#e1e3e5] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-5 py-3 border-b border-[#f1f2f4] flex items-center justify-between gap-4">
                <h3 className="text-sm font-semibold text-[#202223]">Import customers</h3>
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  disabled={importing}
                  className="p-1 text-[#8c9196] hover:text-[#202223] rounded-lg hover:bg-[#f1f2f4] transition-colors cursor-pointer disabled:opacity-40"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="px-5 py-3.5 space-y-3">
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#c9cccf] hover:border-[var(--brand-primary,#1a1a1a)] rounded-xl p-5 text-center cursor-pointer bg-[#fafbfb] hover:bg-[#f6f6f7] transition-colors">
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={(e) => {
                      setImportFile(e.target.files?.[0] || null);
                      setImportResult(null);
                    }}
                    className="sr-only"
                    required={!importFile}
                  />
                  {importFile ? (
                    <>
                      <Upload className="w-6 h-6 text-emerald-600 mb-1.5" />
                      <span className="text-xs font-semibold text-[#202223] truncate max-w-full">
                        {importFile.name}
                      </span>
                      <span className="text-[11px] text-[#6d7175] mt-0.5">
                        {(importFile.size / 1024).toFixed(1)} KB · Click to change file
                      </span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-6 h-6 text-[#8c9196] mb-1.5" />
                      <span className="text-xs font-semibold text-[#202223]">
                        Choose a CSV file
                      </span>
                      <span className="text-[11px] text-[#6d7175] mt-0.5">
                        Upload customer directory `.csv`
                      </span>
                    </>
                  )}
                </label>

                {importResult && (
                  <div className="p-3 rounded-xl bg-[#f6f6f7] border border-[#e1e3e5] text-xs space-y-1">
                    <p className="font-semibold text-[#202223]">
                      Imported: {importResult.importedCount} · Updated: {importResult.updatedCount} ·
                      Failed: {importResult.failedCount}
                    </p>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-5 py-2.5 border-t border-[#f1f2f4] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowImportModal(false)}
                  disabled={importing}
                  className="px-3.5 py-1.5 bg-white border border-[#c9cccf] hover:bg-[#f6f6f7] rounded-xl text-xs font-semibold text-[#202223] transition-colors cursor-pointer disabled:opacity-50"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={!importFile || importing}
                  className="px-3.5 py-1.5 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  {importing ? 'Importing...' : 'Upload CSV'}
                </button>
              </div>
            </form>
          </div>
        </AdminPortal>
      )}
    </div>
  );
}
