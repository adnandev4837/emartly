'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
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
import StatusBadge from '@/components/admin/StatusBadge';
import { formatPrice } from '@/lib/utilities';
import {
  Package,
  Search,
  Filter,
  Download,
  Upload,
  Plus,
  Edit,
  Trash2,
  Tag,
  FolderPlus,
  CheckCircle,
  Archive,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  AlertTriangle,
  X,
  FileSpreadsheet,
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

  // Selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isPerformingBulkAction, setIsPerformingBulkAction] = useState(false);

  // Modals
  const [showExportModal, setShowExportModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showTagModal, setShowTagModal] = useState(false);
  const [tagAction, setTagAction] = useState<'add' | 'remove'>('add');
  const [tagsInput, setTagsInput] = useState('');
  const [showCollectionModal, setShowCollectionModal] = useState(false);
  const [selectedCollectionId, setSelectedCollectionId] = useState('');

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

  // Active filter params from URL
  const currentStatus = searchParams.get('status') || '';
  const currentStockStatus = searchParams.get('stockStatus') || '';
  const currentSearch = searchParams.get('search') || '';
  const currentCategory = searchParams.get('categoryId') || '';
  const currentVendor = searchParams.get('vendor') || '';
  const currentType = searchParams.get('productType') || '';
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
    params.set('page', '1'); // reset to page 1 on filter change
    router.push(`/admin/products?${params.toString()}`);
  };

  const clearAllFilters = () => {
    router.push('/admin/products');
  };

  // Selection handlers
  const handleSelectAll = () => {
    if (selectedIds.length === initialProducts.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(initialProducts.map((p) => p.id));
    }
  };

  const handleToggleSelect = (id: string) => {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  };

  // Bulk action executor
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
      const data = await res.json();

      setSelectedIds([]);
      setShowTagModal(false);
      setShowCollectionModal(false);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Error executing action');
    } finally {
      setIsPerformingBulkAction(false);
    }
  };

  // Export CSV
  const handleExport = (exportType: 'all' | 'selected' | 'filtered') => {
    let url = '/api/admin/products/export';
    if (exportType === 'selected') {
      if (selectedIds.length === 0) {
        alert('No products selected');
        return;
      }
      url += `?ids=${selectedIds.join(',')}`;
    }
    window.location.href = url;
    setShowExportModal(false);
  };

  // Import CSV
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

  return (
    <div className="space-y-4">
      {/* Top Controls: Import, Export, Add Product */}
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
            icon={<FileSpreadsheet className="w-3.5 h-3.5" />}
            href="/admin/products/bulk"
          >
            Spreadsheet Editor
          </AdminButton>
        </div>

        <AdminButton
          variant="primary"
          icon={<Plus className="w-4 h-4" />}
          href="/admin/products/new"
        >
          Add product
        </AdminButton>
      </div>

      {/* Main Table Card */}
      <AdminCard padding="none">
        {/* Status Tabs */}
        <div className="border-b border-[#e1e3e5] px-4 pt-1 flex items-center gap-1 overflow-x-auto scrollbar-none">
          {[
            { label: 'All', value: '' },
            { label: 'Active', value: 'ACTIVE' },
            { label: 'Draft', value: 'DRAFT' },
            { label: 'Archived', value: 'ARCHIVED' },
          ].map((tab) => {
            const isActive = currentStatus === tab.value;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => updateQuery('status', tab.value || undefined)}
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

        {/* Filter & Search Bar */}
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
                placeholder="Search products by title, SKU, tags or vendor..."
                className="w-full pl-9 pr-4 py-1.5 bg-[#f6f6f7] hover:bg-[#edeef0] focus:bg-white border border-transparent focus:border-neutral-300 rounded-lg text-xs text-[#202223] focus:outline-none transition-colors"
              />
            </div>

            {/* Dropdown Filters */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Category Filter */}
              <select
                value={currentCategory}
                onChange={(e) => updateQuery('categoryId', e.target.value)}
                className="text-xs bg-white border border-[#c9cccf] rounded-lg py-1.5 px-2.5 text-[#202223] focus:outline-none"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>

              {/* Vendor Filter */}
              <select
                value={currentVendor}
                onChange={(e) => updateQuery('vendor', e.target.value)}
                className="text-xs bg-white border border-[#c9cccf] rounded-lg py-1.5 px-2.5 text-[#202223] focus:outline-none"
              >
                <option value="">All Vendors</option>
                {vendors.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>

              {/* Stock Status Filter */}
              <select
                value={currentStockStatus}
                onChange={(e) => updateQuery('stockStatus', e.target.value)}
                className="text-xs bg-white border border-[#c9cccf] rounded-lg py-1.5 px-2.5 text-[#202223] focus:outline-none"
              >
                <option value="">All Inventory</option>
                <option value="inStock">In Stock</option>
                <option value="lowStock">Low Stock (≤10)</option>
                <option value="outOfStock">Out of Stock</option>
              </select>

              {/* Sort By */}
              <select
                value={currentSort}
                onChange={(e) => updateQuery('sortBy', e.target.value)}
                className="text-xs bg-white border border-[#c9cccf] rounded-lg py-1.5 px-2.5 text-[#202223] focus:outline-none"
              >
                <option value="created_desc">Newest first</option>
                <option value="created_asc">Oldest first</option>
                <option value="title_asc">Title A–Z</option>
                <option value="title_desc">Title Z–A</option>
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
                <span className="font-semibold">{selectedIds.length} product(s) selected</span>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-neutral-400 hover:text-white underline text-[11px]"
                >
                  Deselect all
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Bulk Edit in Spreadsheet */}
                <Link
                  href={`/admin/products/bulk?ids=${selectedIds.join(',')}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white/20 hover:bg-white/30 text-white font-medium"
                >
                  <FileSpreadsheet className="w-3 h-3" /> Edit products
                </Link>

                <button
                  type="button"
                  onClick={() => handleBulkAction('SET_ACTIVE')}
                  disabled={isPerformingBulkAction}
                  className="px-2.5 py-1 rounded bg-white/20 hover:bg-white/30 font-medium"
                >
                  Set active
                </button>

                <button
                  type="button"
                  onClick={() => handleBulkAction('SET_DRAFT')}
                  disabled={isPerformingBulkAction}
                  className="px-2.5 py-1 rounded bg-white/20 hover:bg-white/30 font-medium"
                >
                  Set draft
                </button>

                <button
                  type="button"
                  onClick={() => handleBulkAction('ARCHIVE')}
                  disabled={isPerformingBulkAction}
                  className="px-2.5 py-1 rounded bg-white/20 hover:bg-white/30 font-medium"
                >
                  Archive
                </button>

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
                  onClick={() => setShowCollectionModal(true)}
                  disabled={isPerformingBulkAction}
                  className="px-2.5 py-1 rounded bg-white/20 hover:bg-white/30 font-medium flex items-center gap-1"
                >
                  <FolderPlus className="w-3 h-3" /> Add to collection
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (
                      confirm(
                        `Are you sure you want to delete ${selectedIds.length} product(s)? Products with orders will be archived.`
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

        {/* Table Body */}
        {initialProducts.length === 0 ? (
          <AdminEmptyState
            title="No products found"
            description="There are no products matching your active filters. Try resetting filters or create a new product."
            icon={<Package className="w-8 h-8 text-[#8c9196]" />}
            primaryAction={
              <AdminButton href="/admin/products/new" variant="primary" size="sm">
                Add product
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
                        selectedIds.length === initialProducts.length && initialProducts.length > 0
                      }
                      onChange={handleSelectAll}
                      className="w-4 h-4 rounded text-neutral-900 focus:ring-neutral-900"
                    />
                  </th>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Product</th>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Status</th>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Inventory</th>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Category / Type</th>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Vendor</th>
                  <th className="py-3 px-4 text-right uppercase tracking-wider text-[11px]">
                    Price
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e1e3e5]">
                {initialProducts.map((product) => {
                  const isChecked = selectedIds.includes(product.id);
                  const displayImage = product.featuredImage || product.images?.[0]?.url;
                  const totalInventory =
                    product.totalInventory ??
                    product.variants?.reduce(
                      (sum: number, v: any) => sum + (v.inventoryQuantity || 0),
                      0
                    ) ??
                    0;
                  const variantCount = product.variants?.length || 1;

                  // Price range rendering
                  let priceDisplay = '—';
                  if (product.priceRange) {
                    if (product.priceRange.isRange) {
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
                      className={`hover:bg-[#f6f6f7]/80 transition-colors ${
                        isChecked ? 'bg-neutral-50/80' : ''
                      }`}
                    >
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleSelect(product.id)}
                          className="w-4 h-4 rounded text-neutral-900 focus:ring-neutral-900"
                        />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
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
                          <div className="min-w-0">
                            <Link
                              href={`/admin/products/${product.id}`}
                              className="font-semibold text-[#202223] hover:text-emerald-700 hover:underline transition-colors block truncate"
                            >
                              {product.title}
                            </Link>
                            <div className="flex items-center gap-1.5 text-[11px] text-[#6d7175]">
                              {variantCount > 1 ? (
                                <span>{variantCount} variants</span>
                              ) : (
                                <span>{product.variants?.[0]?.sku || '1 variant'}</span>
                              )}
                              {!product.publishedOnlineStore && (
                                <span className="text-amber-700 font-medium">• Draft channel</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={product.status} type="product" />
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`font-semibold ${
                            totalInventory <= 0
                              ? 'text-red-600'
                              : totalInventory <= 5
                              ? 'text-amber-600'
                              : 'text-neutral-700'
                          }`}
                        >
                          {totalInventory} in stock
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#6d7175]">
                        <span className="text-[#202223] font-medium">
                          {product.category?.name || '—'}
                        </span>
                        {product.productType && (
                          <span className="block text-[11px] text-[#8c9196]">
                            {product.productType}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-[#6d7175]">{product.vendor || '—'}</td>
                      <td className="py-3 px-4 text-right font-bold text-[#202223]">
                        {priceDisplay}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        {total > 0 && (
          <div className="p-3 sm:p-4 border-t border-[#e1e3e5] flex items-center justify-between text-xs text-[#6d7175]">
            <span>
              Showing {initialProducts.length} of {total} product(s)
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
          title="Export products"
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
              This CSV file can be used as a backup or to bulk update products and variants in Excel
              or Google Sheets.
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => handleExport('all')}
                className="w-full text-left p-3 rounded-lg border border-[#e1e3e5] hover:bg-[#f6f6f7] transition-colors"
              >
                <p className="font-semibold text-[#202223]">Export all products</p>
                <p className="text-[11px] text-[#6d7175]">All {total} products in your store</p>
              </button>

              {selectedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleExport('selected')}
                  className="w-full text-left p-3 rounded-lg border border-[#e1e3e5] hover:bg-[#f6f6f7] transition-colors"
                >
                  <p className="font-semibold text-[#202223]">Export selected products</p>
                  <p className="text-[11px] text-[#6d7175]">{selectedIds.length} product(s) selected</p>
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
          title="Import products by CSV"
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
                  Upload a Shopify-formatted CSV file to create new products or update existing ones
                  matching by handle.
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
          title={tagAction === 'add' ? 'Add tags' : 'Remove tags'}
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
              product(s).
            </p>
            <AdminInput
              placeholder="e.g. Summer, Clearance, Featured"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
            />
          </div>
        </AdminModal>
      )}

      {/* Assign to Collection Modal */}
      {showCollectionModal && (
        <AdminModal
          isOpen={showCollectionModal}
          onClose={() => setShowCollectionModal(false)}
          title="Add to collection"
          footer={
            <div className="flex justify-end gap-2">
              <AdminButton variant="secondary" onClick={() => setShowCollectionModal(false)}>
                Cancel
              </AdminButton>
              <AdminButton
                variant="primary"
                onClick={() =>
                  handleBulkAction('ASSIGN_COLLECTIONS', {
                    collectionIds: [selectedCollectionId],
                  })
                }
                disabled={!selectedCollectionId}
              >
                Save
              </AdminButton>
            </div>
          }
        >
          <div className="space-y-3 text-xs">
            <p className="text-[#6d7175]">
              Select a collection to assign {selectedIds.length} selected product(s) to.
            </p>
            <AdminSelect
              value={selectedCollectionId}
              onChange={(e) => setSelectedCollectionId(e.target.value)}
            >
              <option value="">Choose collection...</option>
              {collections.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </AdminSelect>
          </div>
        </AdminModal>
      )}
    </div>
  );
}
