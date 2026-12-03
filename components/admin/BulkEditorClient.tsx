'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { AdminPageHeader, AdminSaveBar, AdminEmptyState, useAdminToast } from '@/components/admin/ui';
import { Search, Package, Check, X, SlidersHorizontal } from 'lucide-react';
import { BulkVariantUpdateItem } from '@/types/product';

interface BulkEditorClientProps {
  initialProducts: any[];
}

interface FlatRow {
  productId: string;
  productTitle: string;
  productImage?: string;
  isMultiVariant: boolean;
  variantId: string;
  variantTitle: string;
  sku: string;
  price: number;
  compareAtPrice: number | null;
  costPerItem: number | null;
  inventoryQuantity: number;
  barcode: string;
  trackInventory: boolean;
  continueSellingOutOfStock: boolean;
}

export default function BulkEditorClient({ initialProducts }: BulkEditorClientProps) {
  const router = useRouter();

  const [rows, setRows] = useState<FlatRow[]>(() => {
    const list: FlatRow[] = [];
    for (const prod of initialProducts) {
      for (const v of prod.variants) {
        list.push({
          productId: prod.id,
          productTitle: prod.title,
          productImage: prod.featuredImage || prod.images?.[0]?.url,
          isMultiVariant: prod.variants.length > 1,
          variantId: v.id,
          variantTitle: v.title,
          sku: v.sku || '',
          price: Number(v.price) || 0,
          compareAtPrice: v.compareAtPrice !== null ? Number(v.compareAtPrice) : null,
          costPerItem: v.costPerItem !== null ? Number(v.costPerItem) : null,
          inventoryQuantity: Number(v.inventoryQuantity) || 0,
          barcode: v.barcode || '',
          trackInventory: v.trackInventory ?? true,
          continueSellingOutOfStock: v.continueSellingOutOfStock ?? false,
        });
      }
    }
    return list;
  });

  const [savedRows, setSavedRows] = useState<FlatRow[]>(() => rows);
  const [dirtyMap, setDirtyMap] = useState<Record<string, Partial<BulkVariantUpdateItem>>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [variantFilter, setVariantFilter] = useState<'all' | 'simple' | 'variants'>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'inStock' | 'lowStock' | 'outOfStock'>('all');
  const [sortBy, setSortBy] = useState<
    'default' | 'title_asc' | 'title_desc' | 'price_asc' | 'price_desc' | 'stock_asc' | 'stock_desc'
  >('default');
  const [rowLimit, setRowLimit] = useState<number>(0); // 0 = All
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const { showToast } = useAdminToast();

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

  const activeFilterCount =
    (variantFilter !== 'all' ? 1 : 0) +
    (stockFilter !== 'all' ? 1 : 0) +
    (sortBy !== 'default' ? 1 : 0) +
    (rowLimit > 0 ? 1 : 0);

  const dirtyCount = Object.keys(dirtyMap).length;

  const handleDiscard = () => {
    setRows(savedRows);
    setDirtyMap({});
    setErrorMsg('');
  };

  const handleCellChange = (
    variantId: string,
    field: keyof BulkVariantUpdateItem,
    value: any
  ) => {
    setRows((prev) =>
      prev.map((r) => (r.variantId === variantId ? { ...r, [field]: value } : r))
    );

    setDirtyMap((prev) => ({
      ...prev,
      [variantId]: {
        ...(prev[variantId] || {}),
        id: variantId,
        [field]: value,
      },
    }));
  };

  const handleSave = async () => {
    const items = Object.values(dirtyMap);
    if (items.length === 0) return;

    setSaving(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/products/variants/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to save variants');
      }
      const data = await res.json();

      setSavedRows(rows);
      setDirtyMap({});
      showToast(`Saved changes to ${data.updatedCount} variant(s)`, 'success');
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err.message || 'Save failed');
      showToast(err.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const filteredRows = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    let list = rows.filter((r) => {
      if (variantFilter === 'simple' && r.isMultiVariant) return false;
      if (variantFilter === 'variants' && !r.isMultiVariant) return false;

      if (stockFilter === 'inStock' && r.inventoryQuantity <= 0) return false;
      if (stockFilter === 'lowStock' && (r.inventoryQuantity <= 0 || r.inventoryQuantity > 5)) {
        return false;
      }
      if (stockFilter === 'outOfStock' && r.inventoryQuantity > 0) return false;

      if (!q) return true;
      return (
        r.productTitle.toLowerCase().includes(q) ||
        r.variantTitle.toLowerCase().includes(q) ||
        r.sku.toLowerCase().includes(q) ||
        r.barcode.toLowerCase().includes(q)
      );
    });

    if (sortBy !== 'default') {
      list = [...list].sort((a, b) => {
        switch (sortBy) {
          case 'title_asc':
            return a.productTitle.localeCompare(b.productTitle);
          case 'title_desc':
            return b.productTitle.localeCompare(a.productTitle);
          case 'price_asc':
            return a.price - b.price;
          case 'price_desc':
            return b.price - a.price;
          case 'stock_asc':
            return a.inventoryQuantity - b.inventoryQuantity;
          case 'stock_desc':
            return b.inventoryQuantity - a.inventoryQuantity;
          default:
            return 0;
        }
      });
    }

    if (rowLimit > 0) {
      list = list.slice(0, rowLimit);
    }

    return list;
  }, [rows, searchTerm, variantFilter, stockFilter, sortBy, rowLimit]);

  const cellInputClass =
    'w-full bg-transparent border border-transparent hover:border-[#e1e3e5] focus:border-[#1a1a1a] focus:bg-white rounded-lg px-2 py-1 text-xs text-[#202223] focus:outline-none transition-colors';

  return (
    <div className="space-y-6">
      <AdminSaveBar
        isDirty={dirtyCount > 0}
        saving={saving}
        onSave={handleSave}
        onDiscard={handleDiscard}
        message={`${dirtyCount} unsaved change${dirtyCount === 1 ? '' : 's'}`}
      />

      <AdminPageHeader
        title="Bulk editor"
        subtitle="Edit pricing, compare-at prices, inventory, SKUs, and barcodes across variants"
      />

      {errorMsg && (
        <div className="bg-[#fff4f4] border border-[#ffd8d8] text-[#d72c0d] px-4 py-3 rounded-xl text-xs font-medium">
          {errorMsg}
        </div>
      )}

      {/* Unified Minimal Spreadsheet Card */}
      <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs overflow-hidden">
        {/* Toolbar */}
        <div className="px-5 py-3.5 border-b border-[#f1f2f4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#8c9196] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by product, variant, SKU, or barcode..."
              className="w-full bg-[#f9fafb] border border-[#e1e3e5] rounded-xl pl-9 pr-8 py-2 text-xs text-[#202223] placeholder:text-[#8c9196] focus:outline-none focus:bg-white focus:border-[#1a1a1a] transition-colors"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8c9196] hover:text-[#202223] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs text-[#6d7175]">
            <span>
              <strong className="text-[#202223]">{filteredRows.length}</strong>{' '}
              {filteredRows.length === 1 ? 'variant' : 'variants'}
            </span>

            {/* Borderless Filter / Sort / Limit Popover */}
            <div className="relative" ref={filterRef}>
              <button
                type="button"
                onClick={() => setFilterOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#6d7175] hover:text-[#202223] hover:bg-[#f6f6f7] transition-colors cursor-pointer"
                title="Filter, Sort & Limit"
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
                      Filter, Sort &amp; Limit
                    </span>
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setVariantFilter('all');
                          setStockFilter('all');
                          setSortBy('default');
                          setRowLimit(0);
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
                        Product type
                      </label>
                      <select
                        value={variantFilter}
                        onChange={(e) => setVariantFilter(e.target.value as any)}
                        className="w-full bg-white border border-[#c9cccf] rounded-lg px-2.5 py-1.5 text-xs text-[#1a1a1a]"
                      >
                        <option value="all">All products</option>
                        <option value="simple">Simple (single variant)</option>
                        <option value="variants">Variant-wise (multi-variant)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#6d7175] mb-1">
                        Stock status
                      </label>
                      <select
                        value={stockFilter}
                        onChange={(e) => setStockFilter(e.target.value as any)}
                        className="w-full bg-white border border-[#c9cccf] rounded-lg px-2.5 py-1.5 text-xs text-[#1a1a1a]"
                      >
                        <option value="all">All inventory</option>
                        <option value="inStock">In stock</option>
                        <option value="lowStock">Low stock (≤ 5)</option>
                        <option value="outOfStock">Out of stock</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#6d7175] mb-1">
                        Sort by
                      </label>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as any)}
                        className="w-full bg-white border border-[#c9cccf] rounded-lg px-2.5 py-1.5 text-xs text-[#1a1a1a]"
                      >
                        <option value="default">Default order</option>
                        <option value="title_asc">Title A–Z</option>
                        <option value="title_desc">Title Z–A</option>
                        <option value="price_asc">Price: Low to High</option>
                        <option value="price_desc">Price: High to Low</option>
                        <option value="stock_asc">Stock: Low to High</option>
                        <option value="stock_desc">Stock: High to Low</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#6d7175] mb-1">
                        Row limit
                      </label>
                      <select
                        value={rowLimit}
                        onChange={(e) => setRowLimit(Number(e.target.value))}
                        className="w-full bg-white border border-[#c9cccf] rounded-lg px-2.5 py-1.5 text-xs text-[#1a1a1a]"
                      >
                        <option value={0}>Show all</option>
                        <option value={25}>25 rows</option>
                        <option value={50}>50 rows</option>
                        <option value={100}>100 rows</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {filteredRows.length === 0 ? (
          <div className="p-8">
            <AdminEmptyState
              icon={<Package className="w-6 h-6" />}
              title="No matching variants"
              description="Try adjusting your search query."
              primaryAction={
                searchTerm ? (
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    className="px-4 py-2 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-xl hover:bg-[#f6f6f7] transition-colors shadow-2xs cursor-pointer"
                  >
                    Clear search
                  </button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[72vh]">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#f9fafb] text-[#6d7175] font-medium sticky top-0 z-10 border-b border-[#f1f2f4]">
                <tr>
                  <th className="py-2.5 px-4 text-[11px] min-w-[230px]">Product / Variant</th>
                  <th className="py-2.5 px-2 text-[11px] min-w-[100px]">Price</th>
                  <th className="py-2.5 px-2 text-[11px] min-w-[100px]">Compare at</th>
                  <th className="py-2.5 px-2 text-[11px] min-w-[100px]">Cost</th>
                  <th className="py-2.5 px-2 text-[11px] min-w-[75px]">Margin</th>
                  <th className="py-2.5 px-2 text-[11px] min-w-[130px]">SKU</th>
                  <th className="py-2.5 px-2 text-[11px] min-w-[90px]">Quantity</th>
                  <th className="py-2.5 px-2 text-[11px] min-w-[130px]">Barcode</th>
                  <th className="py-2.5 px-4 text-[11px] min-w-[110px] text-center">
                    Oversell
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f2f4] bg-white">
                {filteredRows.map((row) => {
                  const isDirty = Boolean(dirtyMap[row.variantId]);
                  const cost = row.costPerItem || 0;
                  const profit = row.price - cost;
                  const margin = row.price > 0 ? Math.round((profit / row.price) * 100) : 0;

                  return (
                    <tr
                      key={row.variantId}
                      className={`transition-colors ${
                        isDirty ? 'bg-[#f4f6f8]' : 'hover:bg-[#fafafa]'
                      }`}
                    >
                      {/* Product & Variant */}
                      <td className="py-1.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-[#f6f6f7] relative overflow-hidden shrink-0 border border-[#e1e3e5]">
                            {row.productImage ? (
                              <Image
                                src={row.productImage}
                                alt={row.productTitle}
                                fill
                                sizes="32px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-[#8c9196]">
                                <Package className="w-3.5 h-3.5" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#202223] truncate max-w-[180px]">
                              {row.productTitle}
                            </p>
                            <p className="text-[11px] text-[#6d7175] truncate max-w-[180px]">
                              {row.variantTitle === 'Default Title'
                                ? 'Default'
                                : row.variantTitle}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Price */}
                      <td className="py-1.5 px-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={row.price}
                          onChange={(e) =>
                            handleCellChange(
                              row.variantId,
                              'price',
                              parseFloat(e.target.value) || 0
                            )
                          }
                          className={cellInputClass}
                        />
                      </td>

                      {/* Compare at */}
                      <td className="py-1.5 px-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="—"
                          value={row.compareAtPrice ?? ''}
                          onChange={(e) =>
                            handleCellChange(
                              row.variantId,
                              'compareAtPrice',
                              e.target.value ? parseFloat(e.target.value) : null
                            )
                          }
                          className={cellInputClass}
                        />
                      </td>

                      {/* Cost */}
                      <td className="py-1.5 px-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          placeholder="—"
                          value={row.costPerItem ?? ''}
                          onChange={(e) =>
                            handleCellChange(
                              row.variantId,
                              'costPerItem',
                              e.target.value ? parseFloat(e.target.value) : null
                            )
                          }
                          className={cellInputClass}
                        />
                      </td>

                      {/* Margin */}
                      <td className="py-1.5 px-2 text-[#6d7175] font-medium">
                        {row.costPerItem ? `${margin}%` : '—'}
                      </td>

                      {/* SKU */}
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          placeholder="SKU"
                          value={row.sku}
                          onChange={(e) =>
                            handleCellChange(row.variantId, 'sku', e.target.value)
                          }
                          className={`${cellInputClass} font-mono`}
                        />
                      </td>

                      {/* Quantity */}
                      <td className="py-1.5 px-2">
                        <input
                          type="number"
                          value={row.inventoryQuantity}
                          onChange={(e) =>
                            handleCellChange(
                              row.variantId,
                              'inventoryQuantity',
                              parseInt(e.target.value, 10) || 0
                            )
                          }
                          className={cellInputClass}
                        />
                      </td>

                      {/* Barcode */}
                      <td className="py-1.5 px-2">
                        <input
                          type="text"
                          placeholder="Barcode"
                          value={row.barcode}
                          onChange={(e) =>
                            handleCellChange(row.variantId, 'barcode', e.target.value)
                          }
                          className={`${cellInputClass} font-mono`}
                        />
                      </td>

                      {/* Continue selling */}
                      <td className="py-1.5 px-4 text-center">
                        <input
                          type="checkbox"
                          checked={row.continueSellingOutOfStock}
                          onChange={(e) =>
                            handleCellChange(
                              row.variantId,
                              'continueSellingOutOfStock',
                              e.target.checked
                            )
                          }
                          className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                        />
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
