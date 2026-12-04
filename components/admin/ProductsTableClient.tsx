'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AdminPageHeader,
  AdminEmptyState,
  AdminDropdown,
  AdminConfirmDialog,
  AdminPortal,
} from '@/components/admin/ui';
import { formatPrice } from '@/lib/utilities';
import {
  Package,
  Search,
  SlidersHorizontal,
  Download,
  Upload,
  Plus,
  Pencil,
  Trash2,
  Tag,
  FolderPlus,
  FolderMinus,
  CheckCircle2,
  Archive,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  X,
  FileSpreadsheet,
  MoreHorizontal,
  ExternalLink,
  Loader2,
  Edit,
  Copy,
  ChevronDown,
} from 'lucide-react';

interface ProductsTableClientProps {
  initialProducts: any[];
  total: number;
  page: number;
  limit: number;
  categories: any[];
  collections: any[];
  vendors: string[];
  productTypes: string[];
}

export default function ProductsTableClient({
  initialProducts,
  total,
  page,
  limit,
  categories,
  collections,
  vendors,
  productTypes,
}: ProductsTableClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<any[]>(initialProducts);
  useEffect(() => {
    setProducts(initialProducts);
  }, [initialProducts]);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isPerformingBulkAction, setIsPerformingBulkAction] = useState(false);
  const [navigatingId, setNavigatingId] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  // Modals
  const [showExportModal, setShowExportModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showTagModal, setShowTagModal] = useState(false);
  const [tagAction, setTagAction] = useState<'add' | 'remove'>('add');
  const [tagsInput, setTagsInput] = useState('');
  const [showCollectionModal, setShowCollectionModal] = useState(false);
  const [collectionAction, setCollectionAction] = useState<'add' | 'remove'>('add');
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<string[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deletingSingle, setDeletingSingle] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);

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

  const [searchValue, setSearchValue] = useState(searchParams.get('search') || '');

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

  const currentStatus = searchParams.get('status') || '';
  const currentStockStatus = searchParams.get('stockStatus') || '';
  const currentSearch = searchParams.get('search') || '';
  const currentCategory = searchParams.get('categoryId') || '';
  const currentVendor = searchParams.get('vendor') || '';
  const currentType = searchParams.get('productType') || '';
  const currentSort = searchParams.get('sortBy') || 'created_desc';

  const [titleTooltip, setTitleTooltip] = useState<{
    text: string;
    top: number;
    left: number;
    below: boolean;
  } | null>(null);

  const totalPages = Math.ceil(total / limit) || 1;

  const updateQuery = (key: string, value: string | undefined) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== 'ALL') {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.set('page', '1');
    router.push(`/admin/products?${params.toString()}`);
  };

  const clearAllFilters = () => {
    setSearchValue('');
    router.push('/admin/products');
  };

  const handleSelectAll = () => {
    if (selectedIds.length === products.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map((p) => p.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleStatus = async (product: any) => {
    const nextStatus = product.status === 'ACTIVE' ? 'DRAFT' : 'ACTIVE';
    setTogglingId(product.id);
    setProducts((prev) =>
      prev.map((p) => (p.id === product.id ? { ...p, status: nextStatus } : p))
    );
    try {
      const res = await fetch(`/api/admin/products/${product.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      router.refresh();
    } catch {
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, status: product.status } : p))
      );
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteSingle = async () => {
    if (!deleteTarget) return;
    setDeletingSingle(true);
    try {
      const res = await fetch(`/api/admin/products/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setProducts((prev) => prev.filter((p) => p.id !== deleteTarget.id));
        setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
        setDeleteTarget(null);
        router.refresh();
      }
    } finally {
      setDeletingSingle(false);
    }
  };

  const handleDuplicateSingle = async (productId: string) => {
    setTogglingId(productId);
    try {
      const res = await fetch(`/api/admin/products/${productId}/duplicate`, {
        method: 'POST',
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setTogglingId(null);
    }
  };

  const handleBulkDuplicate = async () => {
    if (selectedIds.length === 0) return;
    setIsPerformingBulkAction(true);
    try {
      await Promise.all(
        selectedIds.map((id) =>
          fetch(`/api/admin/products/${id}/duplicate`, { method: 'POST' })
        )
      );
      setSelectedIds([]);
      router.refresh();
    } finally {
      setIsPerformingBulkAction(false);
    }
  };

  const handleBulkAction = async (action: string, payload?: any) => {
    if (selectedIds.length === 0) return;
    setIsPerformingBulkAction(true);

    try {
      const res = await fetch('/api/admin/products/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          productIds: selectedIds,
          payload,
        }),
      });

      if (!res.ok) throw new Error('Bulk action failed');
      setSelectedIds([]);
      setShowTagModal(false);
      setShowCollectionModal(false);
      setSelectedCollectionIds([]);
      setBulkDeleteOpen(false);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error executing action');
    } finally {
      setIsPerformingBulkAction(false);
    }
  };

  const handleExport = (exportType: 'all' | 'selected') => {
    let url = '/api/admin/products/export';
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

      const res = await fetch('/api/admin/products/import', {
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
    currentStatus ||
    currentStockStatus ||
    currentSearch ||
    currentCategory ||
    currentVendor ||
    currentType
  );

  const extraFilterCount = [
    currentStockStatus,
    currentCategory,
    currentVendor,
    currentType,
  ].filter(Boolean).length;

  return (
    <>
      <div className="space-y-6">
        <AdminPageHeader
          title="Products"
          subtitle="Manage your product catalog, inventory, pricing, and variants"
        />

        {/* Unified Products Card */}
        <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs">
          {/* Card Header: Select All / Bulk Actions OR Search Bar, Filter & Add Product */}
          <div className="px-5 py-3.5 border-b border-[#f1f2f4] rounded-t-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {selectedIds.length > 0 ? (
              <div className="flex items-center justify-between gap-3 w-full">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={
                      products.length > 0 && selectedIds.length === products.length
                    }
                    onChange={handleSelectAll}
                    aria-label="Select all products"
                    className="w-4 h-4 rounded border-gray-300 accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-[#202223]">
                    {selectedIds.length} {selectedIds.length === 1 ? 'product' : 'products'} selected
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
                    width="w-56"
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
                        label: 'Activate selected',
                        icon: <CheckCircle2 className="w-3.5 h-3.5 text-[#1a1a1a]" />,
                        onClick: () => handleBulkAction('SET_ACTIVE'),
                      },
                      {
                        label: 'Deactivate selected',
                        icon: <Package className="w-3.5 h-3.5" />,
                        onClick: () => handleBulkAction('SET_DRAFT'),
                      },
                      {
                        label: 'Duplicate selected',
                        icon: <Copy className="w-3.5 h-3.5" />,
                        onClick: handleBulkDuplicate,
                      },
                      {
                        label: 'Archive selected',
                        icon: <Archive className="w-3.5 h-3.5" />,
                        onClick: () => handleBulkAction('ARCHIVE'),
                      },
                      {
                        label: 'Add tags',
                        icon: <Tag className="w-3.5 h-3.5" />,
                        onClick: () => {
                          setTagAction('add');
                          setShowTagModal(true);
                        },
                      },
                      {
                        label: 'Remove tags',
                        icon: <Tag className="w-3.5 h-3.5" />,
                        onClick: () => {
                          setTagAction('remove');
                          setShowTagModal(true);
                        },
                      },
                      {
                        label: 'Add to collection(s)',
                        icon: <FolderPlus className="w-3.5 h-3.5" />,
                        onClick: () => {
                          setCollectionAction('add');
                          setSelectedCollectionIds([]);
                          setShowCollectionModal(true);
                        },
                      },
                      {
                        label: 'Remove from collection(s)',
                        icon: <FolderMinus className="w-3.5 h-3.5" />,
                        onClick: () => {
                          setCollectionAction('remove');
                          setSelectedCollectionIds([]);
                          setShowCollectionModal(true);
                        },
                      },
                      { label: '', divider: true },
                      {
                        label: 'Delete',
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
                <div className="flex-1 min-w-0">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      updateQuery('search', searchValue.trim() || undefined);
                    }}
                    className="relative flex-1 max-w-md"
                  >
                    <Search className="w-4 h-4 text-[#8c9196] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      placeholder="Search products, SKU, vendor..."
                      value={searchValue}
                      onChange={(e) => setSearchValue(e.target.value)}
                      className="w-full bg-[#f9fafb] border border-[#e1e3e5] rounded-xl pl-9 pr-8 py-2 text-xs text-[#202223] placeholder:text-[#8c9196] focus:outline-none focus:bg-white focus:border-[#1a1a1a] transition-colors"
                    />
                    {searchValue && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchValue('');
                          if (currentSearch) updateQuery('search', undefined);
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8c9196] hover:text-[#202223] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </form>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <Link
                    href="/admin/products/bulk"
                    className="inline-flex items-center px-3 py-2 bg-white border border-[#c9cccf] hover:bg-[#f6f6f7] text-[#202223] rounded-xl text-xs font-semibold shadow-2xs transition-colors"
                  >
                    <span>Bulk edit</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setShowImportModal(true)}
                    className="inline-flex items-center px-3 py-2 bg-white border border-[#c9cccf] hover:bg-[#f6f6f7] text-[#202223] rounded-xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                  >
                    <span>Import</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowExportModal(true)}
                    className="inline-flex items-center px-3 py-2 bg-white border border-[#c9cccf] hover:bg-[#f6f6f7] text-[#202223] rounded-xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                  >
                    <span>Export</span>
                  </button>

                  <Link
                    href="/admin/products/new"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add product</span>
                  </Link>

                  {/* Borderless Filter Popover */}
                  <div className="relative" ref={filterRef}>
                    <button
                      type="button"
                      onClick={() => setFilterOpen((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#6d7175] hover:text-[#202223] hover:bg-[#f6f6f7] transition-colors cursor-pointer"
                      title="Filter & Sort"
                    >
                      <SlidersHorizontal className="w-4 h-4" />
                      {extraFilterCount + (currentStatus ? 1 : 0) > 0 && (
                        <span className="px-1.5 py-0.2 rounded-full bg-[#1a1a1a] text-white text-[10px] font-semibold">
                          {extraFilterCount + (currentStatus ? 1 : 0)}
                        </span>
                      )}
                    </button>

                    {filterOpen && (
                      <div className="absolute right-0 top-full mt-1.5 w-72 rounded-xl bg-white shadow-xl border border-neutral-200 p-4 space-y-3 z-40 animate-in fade-in zoom-in-95 duration-100">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-[#1a1a1a]">
                              Filter &amp; Sort
                            </span>
                            {hasActiveFilters && (
                              <button
                                type="button"
                                onClick={() => {
                                  clearAllFilters();
                                  setFilterOpen(false);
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
                                Status
                              </label>
                              <div className="relative">
                                <select
                                  value={currentStatus}
                                  onChange={(e) => updateQuery('status', e.target.value)}
                                  className="w-full appearance-none bg-white border border-[#c9cccf] rounded-lg pl-2.5 pr-8 py-1.5 text-xs text-[#1a1a1a] cursor-pointer focus:outline-none focus:border-[#1a1a1a]"
                                >
                                  <option value="">All statuses</option>
                                  <option value="ACTIVE">Active</option>
                                  <option value="DRAFT">Draft</option>
                                  <option value="ARCHIVED">Archived</option>
                                </select>
                                <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              </div>
                            </div>

                            <div>
                              <label className="block text-[11px] font-medium text-[#6d7175] mb-1">
                                Stock status
                              </label>
                              <div className="relative">
                                <select
                                  value={currentStockStatus}
                                  onChange={(e) => updateQuery('stockStatus', e.target.value)}
                                  className="w-full appearance-none bg-white border border-[#c9cccf] rounded-lg pl-2.5 pr-8 py-1.5 text-xs text-[#1a1a1a] cursor-pointer focus:outline-none focus:border-[#1a1a1a]"
                                >
                                  <option value="">All inventory</option>
                                  <option value="inStock">In stock</option>
                                  <option value="lowStock">Low stock (≤ 5)</option>
                                  <option value="outOfStock">Out of stock</option>
                                </select>
                                <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              </div>
                            </div>

                            <div>
                              <label className="block text-[11px] font-medium text-[#6d7175] mb-1">
                                Category
                              </label>
                              <div className="relative">
                                <select
                                  value={currentCategory}
                                  onChange={(e) => updateQuery('categoryId', e.target.value)}
                                  className="w-full appearance-none bg-white border border-[#c9cccf] rounded-lg pl-2.5 pr-8 py-1.5 text-xs text-[#1a1a1a] cursor-pointer focus:outline-none focus:border-[#1a1a1a]"
                                >
                                  <option value="">All categories</option>
                                  {categories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.name}
                                    </option>
                                  ))}
                                </select>
                                <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              </div>
                            </div>

                            <div>
                              <label className="block text-[11px] font-medium text-[#6d7175] mb-1">
                                Vendor
                              </label>
                              <div className="relative">
                                <select
                                  value={currentVendor}
                                  onChange={(e) => updateQuery('vendor', e.target.value)}
                                  className="w-full appearance-none bg-white border border-[#c9cccf] rounded-lg pl-2.5 pr-8 py-1.5 text-xs text-[#1a1a1a] cursor-pointer focus:outline-none focus:border-[#1a1a1a]"
                                >
                                  <option value="">All vendors</option>
                                  {vendors.map((v) => (
                                    <option key={v} value={v}>
                                      {v}
                                    </option>
                                  ))}
                                </select>
                                <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              </div>
                            </div>

                            <div>
                              <label className="block text-[11px] font-medium text-[#6d7175] mb-1">
                                Product type
                              </label>
                              <div className="relative">
                                <select
                                  value={currentType}
                                  onChange={(e) => updateQuery('productType', e.target.value)}
                                  className="w-full appearance-none bg-white border border-[#c9cccf] rounded-lg pl-2.5 pr-8 py-1.5 text-xs text-[#1a1a1a] cursor-pointer focus:outline-none focus:border-[#1a1a1a]"
                                >
                                  <option value="">All types</option>
                                  {productTypes.map((t) => (
                                    <option key={t} value={t}>
                                      {t}
                                    </option>
                                  ))}
                                </select>
                                <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              </div>
                            </div>

                            <div>
                              <label className="block text-[11px] font-medium text-[#6d7175] mb-1">
                                Sort by
                              </label>
                              <div className="relative">
                                <select
                                  value={currentSort}
                                  onChange={(e) => updateQuery('sortBy', e.target.value)}
                                  className="w-full appearance-none bg-white border border-[#c9cccf] rounded-lg pl-2.5 pr-8 py-1.5 text-xs text-[#1a1a1a] cursor-pointer focus:outline-none focus:border-[#1a1a1a]"
                                >
                                  <option value="created_desc">Newest first</option>
                                  <option value="title_asc">Title A–Z</option>
                                  <option value="title_desc">Title Z–A</option>
                                  <option value="price_asc">Price: Low to High</option>
                                  <option value="price_desc">Price: High to Low</option>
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

            {/* Product Rows */}
            {products.length === 0 ? (
              <div className="p-8">
                <AdminEmptyState
                  icon={<Package className="w-6 h-6" />}
                  title={hasActiveFilters ? 'No products match your filters' : 'No products yet'}
                  description={
                    hasActiveFilters
                      ? 'Try adjusting or clearing your search and filters.'
                      : 'Add your first product to start selling on your storefront.'
                  }
                  primaryAction={
                    hasActiveFilters ? (
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="px-4 py-2 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-xl hover:bg-[#f6f6f7] transition-colors shadow-2xs cursor-pointer"
                      >
                        Clear filters
                      </button>
                    ) : (
                      <Link
                        href="/admin/products/new"
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add product</span>
                      </Link>
                    )
                  }
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#f1f2f4] text-[11px] font-semibold text-[#6d7175] bg-[#fafbfb]">
                      <th className="py-2.5 pl-5 pr-2 w-8">
                        <input
                          type="checkbox"
                          checked={
                            products.length > 0 && selectedIds.length === products.length
                          }
                          onChange={handleSelectAll}
                          aria-label="Select all products"
                          className="w-4 h-4 rounded border-gray-300 accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                        />
                      </th>
                      <th className="py-2.5 px-3">Product</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3">Inventory</th>
                      <th className="py-2.5 px-3">Price</th>
                      <th className="py-2.5 pr-5 pl-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f1f2f4] text-xs">
                    {products.map((product) => {
                      const isSelected = selectedIds.includes(product.id);
                      const isNav = navigatingId === product.id;
                      const isActive = product.status === 'ACTIVE';
                      const displayImage =
                        product.featuredImage || product.images?.[0]?.url || null;
                      const variantCount = product._count?.variants || product.variants?.length || 1;
                      const totalInventory =
                        typeof product.totalInventory === 'number'
                          ? product.totalInventory
                          : product.variants?.reduce(
                              (s: number, v: any) => s + (v.inventoryQuantity || 0),
                              0
                            ) || 0;

                      let priceDisplay = '—';
                      if (product.priceRange) {
                        if (product.priceRange.min !== product.priceRange.max) {
                          priceDisplay = `${formatPrice(product.priceRange.min)} – ${formatPrice(
                            product.priceRange.max
                          )}`;
                        } else {
                          priceDisplay = formatPrice(product.priceRange.min);
                        }
                      } else if (product.variants?.[0]) {
                        priceDisplay = formatPrice(product.variants[0].price);
                      }

                      return (
                        <tr
                          key={product.id}
                          onClick={() => {
                            setNavigatingId(product.id);
                            router.push(`/admin/products/${product.id}`);
                          }}
                          className={`group transition-colors cursor-pointer ${
                            isSelected ? 'bg-[#f4f6f8]' : 'hover:bg-[#f6f6f7]'
                          }`}
                        >
                          {/* Checkbox */}
                          <td
                            className="py-2.5 pl-5 pr-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => handleToggleSelect(product.id)}
                              aria-label={`Select ${product.title}`}
                              className="w-4 h-4 rounded border-gray-300 accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                            />
                          </td>

                          {/* Product: Thumbnail + Title + Collection badges */}
                          <td className="py-2.5 px-3 max-w-[260px] sm:max-w-[340px]">
                            <div className="flex items-start gap-3 min-w-0">
                              <div className="w-10 h-10 rounded-lg bg-[#f6f6f7] relative overflow-hidden shrink-0 border border-[#e1e3e5]">
                                {displayImage ? (
                                  <Image
                                    src={displayImage}
                                    alt={product.title}
                                    fill
                                    sizes="40px"
                                    className="object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-[#8c9196]">
                                    <Package className="w-4 h-4" />
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-start gap-2 min-w-0">
                                  <span
                                    onMouseEnter={(e) => {
                                      const el = e.currentTarget;
                                      const isTruncated =
                                        el.scrollHeight > el.clientHeight + 1 ||
                                        product.title.length > 55;
                                      if (!isTruncated) return;
                                      const rect = el.getBoundingClientRect();
                                      const clampedLeft = Math.max(
                                        144,
                                        Math.min(window.innerWidth - 144, rect.left + rect.width / 2)
                                      );
                                      const below = rect.top < 140;
                                      setTitleTooltip({
                                        text: product.title,
                                        top: below ? rect.bottom + 10 : rect.top - 10,
                                        left: clampedLeft,
                                        below,
                                      });
                                    }}
                                    onMouseLeave={() => setTitleTooltip(null)}
                                    className="text-[13px] font-semibold text-[#202223] group-hover:text-[var(--brand-primary,#1a1a1a)] transition-colors [overflow-wrap:anywhere] leading-snug line-clamp-2"
                                  >
                                    {product.title}
                                  </span>
                                  {product.status === 'ARCHIVED' && (
                                    <span className="px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-[#f3f4f6] text-[#6d7175] shrink-0">
                                      Archived
                                    </span>
                                  )}
                                </div>
                                {(() => {
                                  const collectionNames = (product.collectionProducts || [])
                                    .map((cp: any) => cp.collection?.title)
                                    .filter(Boolean);
                                  if (collectionNames.length === 0) return null;
                                  return (
                                    <p className="text-[11px] text-[#6d7175] mt-0.5 [overflow-wrap:anywhere]">
                                      {collectionNames.join(', ')}
                                    </p>
                                  );
                                })()}
                              </div>
                            </div>
                          </td>

                          {/* Status */}
                          <td
                            className="py-2.5 px-3"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isActive}
                              disabled={togglingId === product.id}
                              onClick={() => handleToggleStatus(product)}
                              className="inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                              title={isActive ? 'Set to Draft' : 'Set to Active'}
                            >
                              <span
                                className="relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors"
                                style={{
                                  backgroundColor: isActive
                                    ? 'var(--brand-primary, #1a1a1a)'
                                    : '#d2d5d8',
                                }}
                              >
                                <span
                                  className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                                    isActive ? 'translate-x-4' : 'translate-x-0'
                                  }`}
                                />
                              </span>
                              <span
                                className={`hidden md:inline text-xs font-medium w-[44px] text-left ${
                                  isActive ? 'text-[#202223]' : 'text-[#8c9196]'
                                }`}
                              >
                                {isActive ? 'Active' : 'Draft'}
                              </span>
                            </button>
                          </td>

                          {/* Inventory */}
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span
                              className={
                                totalInventory <= 0
                                  ? 'text-red-600 font-medium'
                                  : totalInventory <= 5
                                    ? 'text-amber-600 font-medium'
                                    : 'text-[#202223]'
                              }
                            >
                              {totalInventory} in stock
                            </span>
                            <span className="text-[#6d7175] ml-1">
                              for {variantCount} variant{variantCount === 1 ? '' : 's'}
                            </span>
                          </td>

                          {/* Price */}
                          <td className="py-2.5 px-3 font-medium text-[#202223] tabular-nums whitespace-nowrap">
                            {priceDisplay}
                          </td>

                          {/* Actions */}
                          <td
                            className="py-2.5 pr-5 pl-3 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center">
                              {isNav && (
                                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#202223] shrink-0 mr-1.5" />
                              )}
                              <AdminDropdown
                                align="right"
                                width="w-44"
                                trigger={
                                  <button
                                    type="button"
                                    className="inline-flex items-center justify-center w-8 h-8 text-[#6d7175] hover:text-[#202223] hover:bg-[#f1f2f4] rounded-lg transition-colors cursor-pointer"
                                    aria-label={`Actions for ${product.title}`}
                                  >
                                    <MoreHorizontal className="w-4 h-4" />
                                  </button>
                                }
                                items={[
                                  {
                                    label: 'Edit product',
                                    icon: <Pencil className="w-3.5 h-3.5" />,
                                    href: `/admin/products/${product.id}`,
                                  },
                                  {
                                    label: 'Duplicate',
                                    icon: <Copy className="w-3.5 h-3.5" />,
                                    onClick: () => handleDuplicateSingle(product.id),
                                  },
                                  ...(isActive && product.handle
                                    ? [
                                        {
                                          label: 'View on storefront',
                                          icon: <ExternalLink className="w-3.5 h-3.5" />,
                                          href: `/products/${product.handle}`,
                                        },
                                      ]
                                    : []),
                                  { label: '', divider: true },
                                  {
                                    label: 'Delete',
                                    icon: <Trash2 className="w-3.5 h-3.5 text-red-500" />,
                                    destructive: true,
                                    onClick: () => setDeleteTarget(product),
                                  },
                                ]}
                              />
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Footer */}
            {totalPages > 1 && (
              <div className="px-5 py-3 bg-[#fcfcfc] border-t border-[#f1f2f4] rounded-b-2xl flex items-center justify-between text-xs text-[#6d7175]">
                <span>
                  Page <strong className="text-[#202223]">{page}</strong> of{' '}
                  <strong className="text-[#202223]">{totalPages}</strong> ({total} products)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => updateQuery('page', String(page - 1))}
                    className="p-1.5 rounded-lg border border-[#e1e3e5] bg-white hover:bg-[#f6f6f7] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => updateQuery('page', String(page + 1))}
                    className="p-1.5 rounded-lg border border-[#e1e3e5] bg-white hover:bg-[#f6f6f7] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Delete Single Confirm */}
        <AdminConfirmDialog
          isOpen={!!deleteTarget}
          title="Delete product"
          message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
          confirmText="Delete product"
          loading={deletingSingle}
          onConfirm={handleDeleteSingle}
          onClose={() => setDeleteTarget(null)}
        />

        {/* Bulk Delete Confirm */}
        <AdminConfirmDialog
          isOpen={bulkDeleteOpen}
          title={`Delete ${selectedIds.length} products`}
          message={`Are you sure you want to permanently delete ${selectedIds.length} selected products?`}
          confirmText="Delete products"
          loading={isPerformingBulkAction}
          onConfirm={() => handleBulkAction('DELETE')}
          onClose={() => setBulkDeleteOpen(false)}
        />

        {/* Tag Modal */}
        {showTagModal && (
          <AdminPortal>
            <div
              className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
              onClick={() => setShowTagModal(false)}
            >
              <div
                className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-[#e1e3e5] overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-5 py-3 border-b border-[#f1f2f4] flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#1a1a1a]">
                    {tagAction === 'add' ? 'Add tags' : 'Remove tags'} ({selectedIds.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowTagModal(false)}
                    className="p-1 text-[#6d7175] hover:text-[#1a1a1a] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-5 space-y-3">
                  <input
                    type="text"
                    placeholder="Enter comma-separated tags (e.g. summer, sale)"
                    value={tagsInput}
                    onChange={(e) => setTagsInput(e.target.value)}
                    className="w-full border border-[#c9cccf] rounded-xl px-3.5 py-2 text-xs text-[#1a1a1a] focus:outline-none focus:border-[#1a1a1a]"
                  />
                </div>
                <div className="px-5 py-3 border-t border-[#f1f2f4] flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowTagModal(false)}
                    className="px-3.5 py-1.5 rounded-xl border border-[#c9cccf] text-xs font-semibold text-[#202223] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!tagsInput.trim() || isPerformingBulkAction}
                    onClick={() =>
                      handleBulkAction(tagAction === 'add' ? 'ADD_TAGS' : 'REMOVE_TAGS', {
                        tags: tagsInput,
                      })
                    }
                    className="px-4 py-1.5 rounded-xl bg-[var(--brand-primary,#1a1a1a)] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    Apply
                  </button>
                </div>
              </div>
            </div>
          </AdminPortal>
        )}

        {/* Collection Modal */}
        {showCollectionModal && (
          <AdminPortal>
            <div
              className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
              onClick={() => setShowCollectionModal(false)}
            >
              <div
                className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-[#e1e3e5] overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-5 py-3 border-b border-[#f1f2f4] flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#1a1a1a]">
                    {collectionAction === 'add' ? 'Add to collection(s)' : 'Remove from collection(s)'} ({selectedIds.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowCollectionModal(false)}
                    className="p-1 text-[#6d7175] hover:text-[#1a1a1a] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-5 space-y-2.5">
                  {collections.length === 0 ? (
                    <p className="text-xs text-[#6d7175] text-center py-4">
                      No collections available.
                    </p>
                  ) : (
                    <>
                      <div className="flex items-center justify-between text-[11px] text-[#6d7175]">
                        <span>{selectedCollectionIds.length} selected</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedCollectionIds(
                              selectedCollectionIds.length === collections.length
                                ? []
                                : collections.map((c) => c.id)
                            )
                          }
                          className="text-[#1a1a1a] hover:underline font-medium cursor-pointer"
                        >
                          {selectedCollectionIds.length === collections.length
                            ? 'Clear all'
                            : 'Select all'}
                        </button>
                      </div>
                      <div className="max-h-56 overflow-y-auto divide-y divide-[#f1f2f4] border border-[#e1e3e5] rounded-xl">
                        {collections.map((c) => {
                          const checked = selectedCollectionIds.includes(c.id);
                          return (
                            <label
                              key={c.id}
                              className="px-3.5 py-2.5 flex items-center gap-2.5 hover:bg-[#fafafa] text-xs text-[#1a1a1a] cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setSelectedCollectionIds((prev) =>
                                    prev.includes(c.id)
                                      ? prev.filter((id) => id !== c.id)
                                      : [...prev, c.id]
                                  )
                                }
                                className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                              />
                              <span className="truncate font-medium">{c.title}</span>
                            </label>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
                <div className="px-5 py-3 border-t border-[#f1f2f4] flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCollectionModal(false)}
                    className="px-3.5 py-1.5 rounded-xl border border-[#c9cccf] text-xs font-semibold text-[#202223] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={selectedCollectionIds.length === 0 || isPerformingBulkAction}
                    onClick={() =>
                      handleBulkAction(
                        collectionAction === 'add'
                          ? 'ASSIGN_COLLECTIONS'
                          : 'REMOVE_COLLECTIONS',
                        {
                          collectionIds: selectedCollectionIds,
                        }
                      )
                    }
                    className="px-4 py-1.5 rounded-xl bg-[var(--brand-primary,#1a1a1a)] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {collectionAction === 'add' ? 'Add' : 'Remove'}
                  </button>
                </div>
              </div>
            </div>
          </AdminPortal>
        )}

        {/* Export Modal */}
        {showExportModal && (
          <AdminPortal>
            <div
              className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
              onClick={() => setShowExportModal(false)}
            >
              <div
                className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-[#e1e3e5] overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-5 py-3 border-b border-[#f1f2f4] flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#1a1a1a]">Export products</h3>
                  <button
                    type="button"
                    onClick={() => setShowExportModal(false)}
                    className="p-1 text-[#6d7175] hover:text-[#1a1a1a] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-5 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => handleExport('all')}
                    className="w-full px-4 py-2.5 bg-[var(--brand-primary,#1a1a1a)] text-white rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    Export all products (CSV)
                  </button>
                  {selectedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleExport('selected')}
                      className="w-full px-4 py-2.5 bg-white border border-[#c9cccf] text-[#202223] rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      Export {selectedIds.length} selected products (CSV)
                    </button>
                  )}
                </div>
              </div>
            </div>
          </AdminPortal>
        )}

        {/* Import Modal */}
        {showImportModal && (
          <AdminPortal>
            <div
              className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
              onClick={() => setShowImportModal(false)}
            >
              <form
                onSubmit={handleImportSubmit}
                className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-[#e1e3e5] overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-5 py-3 border-b border-[#f1f2f4] flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#1a1a1a]">Import products</h3>
                  <button
                    type="button"
                    onClick={() => setShowImportModal(false)}
                    className="p-1 text-[#6d7175] hover:text-[#1a1a1a] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="p-5 space-y-3">
                  <label className="block border-2 border-dashed border-[#c9cccf] hover:border-[#1a1a1a] rounded-xl p-5 text-center cursor-pointer transition-colors">
                    <FileSpreadsheet className="w-6 h-6 text-[#6d7175] mx-auto mb-2" />
                    <span className="text-xs font-medium text-[#1a1a1a] block">
                      {importFile ? importFile.name : 'Choose a CSV file to import'}
                    </span>
                    <input
                      type="file"
                      accept=".csv"
                      onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>

                  {importResult && (
                    <div
                      className={`p-3 rounded-xl text-xs ${importResult.success
                          ? 'bg-[#eff6ff] text-[#1e40af]'
                          : 'bg-[#fff4f4] text-[#d72c0d]'
                        }`}
                    >
                      {importResult.success ? (
                        <div className="flex items-center gap-1.5 font-medium">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>
                            Imported {importResult.importedCount}, updated{' '}
                            {importResult.updatedCount}.
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-start gap-1.5">
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                          <span>{importResult.errors?.[0] || 'Import failed'}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
                <div className="px-5 py-3 border-t border-[#f1f2f4] flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowImportModal(false)}
                    className="px-3.5 py-1.5 rounded-xl border border-[#c9cccf] text-xs font-semibold text-[#202223] cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={!importFile || importing}
                    className="px-4 py-1.5 rounded-xl bg-[var(--brand-primary,#1a1a1a)] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {importing ? 'Importing...' : 'Import CSV'}
                  </button>
                </div>
              </form>
            </div>
          </AdminPortal>
        )}

        {titleTooltip && (
          <AdminPortal>
            <div
              className={`fixed z-[120] -translate-x-1/2 ${
                titleTooltip.below ? '' : '-translate-y-full'
              } w-72 p-3 rounded-xl bg-white text-[#202223] text-[11px] font-medium leading-relaxed shadow-[0_10px_30px_rgba(0,0,0,0.14)] border border-neutral-200 pointer-events-none animate-in fade-in duration-100 [overflow-wrap:anywhere]`}
              style={{ top: titleTooltip.top, left: titleTooltip.left }}
            >
              {titleTooltip.text}
              {titleTooltip.below ? (
                <div className="absolute -top-[7px] left-1/2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 bg-white border-l border-t border-neutral-200" />
              ) : (
                <div className="absolute -bottom-[7px] left-1/2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 bg-white border-r border-b border-neutral-200" />
              )}
            </div>
          </AdminPortal>
        )}
      </>
      );
}
