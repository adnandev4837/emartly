'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Layers,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  X,
  SlidersHorizontal,
  ExternalLink,
  CheckCircle2,
  Ban,
  Loader2,
} from 'lucide-react';
import {
  AdminPageHeader,
  AdminEmptyState,
  AdminConfirmDialog,
  AdminDropdown,
} from '@/components/admin/ui';
import { useAdminHref } from '@/components/admin/AdminRouteContext';

export interface CollectionListItem {
  id: string;
  title: string;
  handle: string;
  status: string;
  isAutomated: boolean;
  sortOrder: string;
  productCount: number;
}

interface CollectionsListClientProps {
  initialCollections: CollectionListItem[];
}

export default function CollectionsListClient({
  initialCollections,
}: CollectionsListClientProps) {
  const router = useRouter();
  const buildAdminHref = useAdminHref();
  const [collections, setCollections] = useState<CollectionListItem[]>(initialCollections);

  useEffect(() => {
    setCollections(initialCollections);
  }, [initialCollections]);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilters, setStatusFilters] = useState<Array<'ACTIVE' | 'DRAFT'>>([]);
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

  // Selection & Actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<CollectionListItem | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [navigatingId, setNavigatingId] = useState<string | null>(null);

  const toggleStatusFilter = (status: 'ACTIVE' | 'DRAFT') => {
    setStatusFilters((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
  };

  const handleToggleStatus = async (col: CollectionListItem) => {
    if (togglingId === col.id) return;
    setTogglingId(col.id);
    const isActive = col.status === 'ACTIVE';
    const nextStatus = isActive ? 'DRAFT' : 'ACTIVE';
    try {
      const res = await fetch(`/api/admin/collections/${col.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      setCollections((prev) =>
        prev.map((c) => (c.id === col.id ? { ...c, status: nextStatus } : c))
      );
      router.refresh();
    } finally {
      setTogglingId(null);
    }
  };

  const handleBulkStatusChange = async (nextStatus: 'ACTIVE' | 'DRAFT') => {
    if (selectedIds.length === 0 || bulkUpdating) return;
    setBulkUpdating(true);
    try {
      const results = await Promise.all(
        selectedIds.map((id) =>
          fetch(`/api/admin/collections/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: nextStatus }),
          })
        )
      );
      const updatedIds = new Set(selectedIds.filter((_, idx) => results[idx]?.ok));
      setCollections((prev) =>
        prev.map((c) => (updatedIds.has(c.id) ? { ...c, status: nextStatus } : c))
      );
      setSelectedIds([]);
      router.refresh();
    } finally {
      setBulkUpdating(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/collections/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setCollections((prev) => prev.filter((c) => c.id !== deleteTarget.id));
        setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
        router.refresh();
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
        selectedIds.map((id) => fetch(`/api/admin/collections/${id}`, { method: 'DELETE' }))
      );
      const deletedSet = new Set(selectedIds.filter((_, idx) => results[idx]?.ok));
      setCollections((prev) => prev.filter((c) => !deletedSet.has(c.id)));
      setSelectedIds([]);
      setBulkDeleteOpen(false);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredCollections = collections.filter((c) => {
    const normalizedStatus = c.status === 'ACTIVE' ? 'ACTIVE' : 'DRAFT';
    if (statusFilters.length > 0 && !statusFilters.includes(normalizedStatus)) return false;
    if (!normalizedQuery) return true;
    return (
      c.title.toLowerCase().includes(normalizedQuery) ||
      c.handle.toLowerCase().includes(normalizedQuery)
    );
  });

  const filteredIds = filteredCollections
    .filter((c) => c.handle !== 'uncategorized')
    .map((c) => c.id);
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
        title="Collections"
        subtitle="Group products into curated collections for your storefront."
        primaryAction={
          <Link
            href={buildAdminHref('/admin/collections/new')}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create collection</span>
          </Link>
        }
      />

      {/* Collections List Card */}
      <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs">
        {/* Card Header: Bulk Actions OR Search + Filter */}
        <div className="px-5 py-3.5 border-b border-[#f1f2f4] rounded-t-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {selectedIds.length > 0 ? (
            <div className="flex items-center justify-between gap-3 w-full">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                  aria-label="Select all collections"
                  className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                />
                <span className="text-xs font-semibold text-[#202223]">
                  {selectedIds.length}{' '}
                  {selectedIds.length === 1 ? 'collection' : 'collections'} selected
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
                      label: 'Set as Active',
                      icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
                      onClick: () => handleBulkStatusChange('ACTIVE'),
                    },
                    {
                      label: 'Set as Draft',
                      icon: <Ban className="w-3.5 h-3.5 text-neutral-500" />,
                      onClick: () => handleBulkStatusChange('DRAFT'),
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
                {filteredIds.length > 0 && (
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all collections"
                    className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer shrink-0"
                  />
                )}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#8c9196] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search collections..."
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
                  aria-label="Filter collections"
                  title="Filter collections"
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
                  <div className="absolute right-0 mt-1.5 w-48 rounded-xl bg-white shadow-xl border border-neutral-200 py-2 z-40 animate-in fade-in zoom-in-95 duration-100">
                    <div className="px-3.5 py-1.5 flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-[#6d7175] uppercase tracking-wider">
                        Status
                      </span>
                      {statusFilters.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setStatusFilters([])}
                          className="text-[11px] font-medium text-[var(--brand-primary,#1a1a1a)] hover:underline cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>

                    <div className="mt-1 space-y-0.5">
                      {(
                        [
                          { id: 'ACTIVE', label: 'Active' },
                          { id: 'DRAFT', label: 'Draft' },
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

        {/* Collections List */}
        {collections.length === 0 ? (
          <AdminEmptyState
            title="No collections yet"
            description="Create curated collections to organize products on your storefront."
            icon={<Layers className="w-6 h-6 text-[#8c9196]" />}
            primaryAction={
              <Link
                href={buildAdminHref('/admin/collections/new')}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create collection</span>
              </Link>
            }
          />
        ) : filteredCollections.length === 0 ? (
          <AdminEmptyState
            title="No collections found"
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
            {filteredCollections.map((col) => {
              const isSelected = selectedIds.includes(col.id);
              const isActive = col.status === 'ACTIVE';
              const isSystemUncategorized = col.handle === 'uncategorized';

              return (
                <div
                  key={col.id}
                  onClick={() => {
                    if (isSystemUncategorized) return;
                    setNavigatingId(col.id);
                    router.push(buildAdminHref(`/admin/collections/${col.id}`));
                  }}
                  className={`group px-5 py-1.5 flex items-center justify-between gap-4 transition-all last:rounded-b-2xl ${
                    isSystemUncategorized ? 'cursor-default' : 'cursor-pointer'
                  } ${isSelected ? 'bg-[#f4f6f8]' : 'hover:bg-[#fafafa]'}`}
                >
                  {/* Left: Checkbox + Title, Type & Meta */}
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div
                      className="flex items-center shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        disabled={isSystemUncategorized}
                        onChange={() => !isSystemUncategorized && toggleSelect(col.id)}
                        aria-label={`Select ${col.title}`}
                        className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                      />
                    </div>

                    <div className={`min-w-0 flex-1 ${!isActive ? 'opacity-70' : ''}`}>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-[14px] font-semibold text-[#202223] group-hover:text-[var(--brand-primary,#1a1a1a)] transition-colors truncate">
                          {col.title}
                        </p>
                        {!isSystemUncategorized && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-[#f3f4f6] text-[#5c5f62] shrink-0">
                            {col.isAutomated ? 'Automated' : 'Manual'}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 mt-0.5 text-[11.5px] text-[#6d7175] flex-wrap">
                        <span className="font-mono">/{col.handle}</span>
                        <span>·</span>
                        <span>
                          {col.productCount} {col.productCount === 1 ? 'product' : 'products'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right: Status Toggle & Actions */}
                  <div
                    className="flex items-center gap-3 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {navigatingId === col.id && (
                      <Loader2
                        className="w-4 h-4 animate-spin"
                        style={{ color: 'var(--brand-primary, #1a1a1a)' }}
                      />
                    )}

                    {!isSystemUncategorized && (
                      <>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={isActive}
                          disabled={togglingId === col.id}
                          onClick={() => handleToggleStatus(col)}
                          title={isActive ? 'Active — click to set as Draft' : 'Draft — click to activate'}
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
                            className={`hidden sm:inline text-xs font-medium w-[48px] text-left ${
                              isActive ? 'text-[#202223]' : 'text-[#8c9196]'
                            }`}
                          >
                            {isActive ? 'Active' : 'Draft'}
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
                                aria-label={`Actions for ${col.title}`}
                              >
                                <MoreHorizontal className="w-4 h-4" />
                              </button>
                            }
                            items={[
                              {
                                label: 'Edit collection',
                                icon: <Pencil className="w-3.5 h-3.5" />,
                                href: `/admin/collections/${col.id}`,
                              },
                              ...(isActive
                                ? [
                                    {
                                      label: 'View on storefront',
                                      icon: <ExternalLink className="w-3.5 h-3.5" />,
                                      href: `/collections/${col.handle}`,
                                    },
                                  ]
                                : []),
                              { label: '', divider: true },
                              {
                                label: 'Delete',
                                icon: <Trash2 className="w-3.5 h-3.5 text-red-500" />,
                                destructive: true,
                                onClick: () => setDeleteTarget(col),
                              },
                            ]}
                          />
                        </div>
                      </>
                    )}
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
        title="Delete Collection"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? Products in this collection will not be deleted.`}
        confirmText="Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      {/* Bulk Delete Dialog */}
      <AdminConfirmDialog
        isOpen={bulkDeleteOpen}
        title="Delete Selected Collections"
        message={`Are you sure you want to delete ${selectedIds.length} ${
          selectedIds.length === 1 ? 'collection' : 'collections'
        }? Products in these collections will not be deleted.`}
        confirmText={`Delete ${selectedIds.length}`}
        loading={deleting}
        onConfirm={handleConfirmBulkDelete}
        onClose={() => setBulkDeleteOpen(false)}
      />
    </div>
  );
}
