'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  AdminPageHeader,
  AdminCard,
  AdminButton,
  AdminBadge,
  AdminSaveBar,
} from '@/components/admin/ui';
import {
  ArrowLeft,
  Save,
  RotateCcw,
  Search,
  Package,
  Check,
  Percent,
} from 'lucide-react';
import { BulkVariantUpdateItem } from '@/types/product';
import { formatPrice } from '@/lib/utilities';

interface BulkEditorClientProps {
  initialProducts: any[];
}

interface FlatRow {
  productId: string;
  productTitle: string;
  productImage?: string;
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

  // Flatten all variants from products into editable rows
  const [rows, setRows] = useState<FlatRow[]>(() => {
    const list: FlatRow[] = [];
    for (const prod of initialProducts) {
      for (const v of prod.variants) {
        list.push({
          productId: prod.id,
          productTitle: prod.title,
          productImage: prod.featuredImage || prod.images?.[0]?.url,
          variantId: v.id,
          variantTitle: v.title,
          sku: v.sku || '',
          price: v.price,
          compareAtPrice: v.compareAtPrice,
          costPerItem: v.costPerItem,
          inventoryQuantity: v.inventoryQuantity,
          barcode: v.barcode || '',
          trackInventory: v.trackInventory ?? true,
          continueSellingOutOfStock: v.continueSellingOutOfStock ?? false,
        });
      }
    }
    return list;
  });

  const [savedRows, setSavedRows] = useState<FlatRow[]>(() => rows);
  // Track dirty changes by variant ID
  const [dirtyMap, setDirtyMap] = useState<Record<string, Partial<BulkVariantUpdateItem>>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [saving, setSaving] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const dirtyCount = Object.keys(dirtyMap).length;

  const handleDiscard = () => {
    setRows(savedRows);
    setDirtyMap({});
  };

  const handleCellChange = (
    variantId: string,
    field: keyof BulkVariantUpdateItem,
    value: any
  ) => {
    // Update local state
    setRows((prev) =>
      prev.map((r) => (r.variantId === variantId ? { ...r, [field]: value } : r))
    );

    // Record in dirty map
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
    try {
      const res = await fetch('/api/admin/products/variants/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });

      if (!res.ok) throw new Error('Failed to save variants');
      const data = await res.json();

      setSavedRows(rows);
      setDirtyMap({});
      setToastMessage(`Saved changes to ${data.updatedCount} variant(s)`);
      router.refresh();
    } catch (err: any) {
      alert(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  // Filtered rows
  const filteredRows = useMemo(() => {
    if (!searchTerm.trim()) return rows;
    const q = searchTerm.toLowerCase();
    return rows.filter(
      (r) =>
        r.productTitle.toLowerCase().includes(q) ||
        r.variantTitle.toLowerCase().includes(q) ||
        r.sku.toLowerCase().includes(q) ||
        r.barcode.toLowerCase().includes(q)
    );
  }, [rows, searchTerm]);

  return (
    <div className="space-y-4 pb-20">
      <AdminSaveBar
        isDirty={dirtyCount > 0}
        saving={saving}
        onSave={handleSave}
        onDiscard={handleDiscard}
        message={`${dirtyCount} unsaved change${dirtyCount === 1 ? '' : 's'}`}
      />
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

      {/* Header */}
      <AdminPageHeader
        breadcrumbs={[
          { label: 'Products', href: '/admin/products' },
          { label: 'Bulk editor' },
        ]}
        title="Spreadsheet Bulk Editor"
        subtitle="Quickly adjust pricing, compare-at prices, inventory quantities, SKUs, and barcodes across products."
        badge={
          dirtyCount > 0 ? (
            <AdminBadge tone="attention">
              {dirtyCount} unsaved change(s)
            </AdminBadge>
          ) : (
            <AdminBadge tone="neutral">
              {rows.length} variants loaded
            </AdminBadge>
          )
        }
        secondaryActions={
          <AdminButton
            href="/admin/products"
            variant="secondary"
            icon={<ArrowLeft className="w-4 h-4" />}
          >
            Back to products
          </AdminButton>
        }
      />

      {/* Search within spreadsheet */}
      <div className="flex items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search within this sheet by title, SKU, or barcode..."
            className="w-full pl-9 pr-4 py-1.5 bg-white border border-[#c9cccf] rounded-lg text-xs text-[#202223] focus:outline-none focus:border-neutral-900"
          />
        </div>

        {dirtyCount > 0 && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-1 text-xs text-[#6d7175] hover:text-[#202223]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Discard all edits</span>
          </button>
        )}
      </div>

      {/* Spreadsheet Table */}
      <AdminCard padding="none">
        <div className="overflow-x-auto max-h-[70vh] relative border-b border-[#e1e3e5]">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#f6f6f7] text-[#6d7175] font-semibold sticky top-0 z-10 border-b border-[#e1e3e5] shadow-sm">
              <tr>
                <th className="py-2.5 px-3 uppercase tracking-wider text-[11px] min-w-[220px]">
                  Product / Variant
                </th>
                <th className="py-2.5 px-3 uppercase tracking-wider text-[11px] min-w-[120px]">
                  Price ($)
                </th>
                <th className="py-2.5 px-3 uppercase tracking-wider text-[11px] min-w-[120px]">
                  Compare At ($)
                </th>
                <th className="py-2.5 px-3 uppercase tracking-wider text-[11px] min-w-[120px]">
                  Cost ($)
                </th>
                <th className="py-2.5 px-3 uppercase tracking-wider text-[11px] min-w-[100px]">
                  Margin
                </th>
                <th className="py-2.5 px-3 uppercase tracking-wider text-[11px] min-w-[140px]">
                  SKU
                </th>
                <th className="py-2.5 px-3 uppercase tracking-wider text-[11px] min-w-[110px]">
                  Quantity
                </th>
                <th className="py-2.5 px-3 uppercase tracking-wider text-[11px] min-w-[140px]">
                  Barcode
                </th>
                <th className="py-2.5 px-3 uppercase tracking-wider text-[11px] min-w-[90px] text-center">
                  Continue Selling
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e1e3e5] bg-white">
              {filteredRows.map((row) => {
                const isDirty = Boolean(dirtyMap[row.variantId]);
                const cost = row.costPerItem || 0;
                const profit = row.price - cost;
                const margin = row.price > 0 ? Math.round((profit / row.price) * 100) : 0;

                return (
                  <tr
                    key={row.variantId}
                    className={`hover:bg-[#fcfcfc] transition-colors ${
                      isDirty ? 'bg-amber-50/40' : ''
                    }`}
                  >
                    {/* Product & Variant Title */}
                    <td className="py-2 px-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded bg-[#f6f6f7] relative overflow-hidden shrink-0 border border-[#e1e3e5]">
                          {row.productImage ? (
                            <Image
                              src={row.productImage}
                              alt=""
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
                          <Link
                            href={`/admin/products/${row.productId}`}
                            className="font-semibold text-[#202223] hover:underline truncate block"
                          >
                            {row.productTitle}
                          </Link>
                          {row.variantTitle !== 'Default Title' && (
                            <span className="text-[11px] text-[#6d7175] block truncate">
                              {row.variantTitle}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Price Input */}
                    <td className="py-1 px-2">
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
                        className="w-full px-2 py-1 text-xs border border-[#c9cccf] rounded focus:outline-none focus:border-neutral-900 bg-white"
                      />
                    </td>

                    {/* Compare At Price Input */}
                    <td className="py-1 px-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={row.compareAtPrice ?? ''}
                        onChange={(e) =>
                          handleCellChange(
                            row.variantId,
                            'compareAtPrice',
                            e.target.value ? parseFloat(e.target.value) : null
                          )
                        }
                        placeholder="0.00"
                        className="w-full px-2 py-1 text-xs border border-[#c9cccf] rounded focus:outline-none focus:border-neutral-900 bg-white"
                      />
                    </td>

                    {/* Cost Per Item Input */}
                    <td className="py-1 px-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={row.costPerItem ?? ''}
                        onChange={(e) =>
                          handleCellChange(
                            row.variantId,
                            'costPerItem',
                            e.target.value ? parseFloat(e.target.value) : null
                          )
                        }
                        placeholder="0.00"
                        className="w-full px-2 py-1 text-xs border border-[#c9cccf] rounded focus:outline-none focus:border-neutral-900 bg-white"
                      />
                    </td>

                    {/* Margin Indicator */}
                    <td className="py-2 px-3 text-[#6d7175]">
                      {cost > 0 ? (
                        <span
                          className={`font-semibold ${
                            margin >= 40
                              ? 'text-emerald-700'
                              : margin > 0
                              ? 'text-neutral-800'
                              : 'text-red-600'
                          }`}
                        >
                          {margin}%
                        </span>
                      ) : (
                        <span>—</span>
                      )}
                    </td>

                    {/* SKU Input */}
                    <td className="py-1 px-2">
                      <input
                        type="text"
                        value={row.sku}
                        onChange={(e) =>
                          handleCellChange(row.variantId, 'sku', e.target.value)
                        }
                        placeholder="SKU"
                        className="w-full px-2 py-1 text-xs border border-[#c9cccf] rounded focus:outline-none focus:border-neutral-900 bg-white"
                      />
                    </td>

                    {/* Inventory Quantity Input */}
                    <td className="py-1 px-2">
                      <input
                        type="number"
                        min="0"
                        value={row.inventoryQuantity}
                        onChange={(e) =>
                          handleCellChange(
                            row.variantId,
                            'inventoryQuantity',
                            parseInt(e.target.value, 10) || 0
                          )
                        }
                        className="w-full px-2 py-1 text-xs border border-[#c9cccf] rounded focus:outline-none focus:border-neutral-900 bg-white font-medium"
                      />
                    </td>

                    {/* Barcode Input */}
                    <td className="py-1 px-2">
                      <input
                        type="text"
                        value={row.barcode}
                        onChange={(e) =>
                          handleCellChange(row.variantId, 'barcode', e.target.value)
                        }
                        placeholder="Barcode"
                        className="w-full px-2 py-1 text-xs border border-[#c9cccf] rounded focus:outline-none focus:border-neutral-900 bg-white"
                      />
                    </td>

                    {/* Continue Selling Checkbox */}
                    <td className="py-2 px-3 text-center">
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
                        className="w-3.5 h-3.5 rounded text-neutral-900 focus:ring-neutral-900 cursor-pointer"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </AdminCard>

      {/* Floating Save Bar when edits made */}
      {dirtyCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-neutral-900 text-white px-6 py-3 z-30 flex items-center justify-between shadow-2xl animate-in slide-in-from-bottom-3 duration-200">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold">
              {dirtyCount} variant(s) modified in this session
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="text-xs text-neutral-300 hover:text-white underline"
            >
              Discard changes
            </button>
            <AdminButton
              variant="primary"
              size="sm"
              icon={<Save className="w-3.5 h-3.5" />}
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save all changes'}
            </AdminButton>
          </div>
        </div>
      )}
    </div>
  );
}
