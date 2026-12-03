'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Minus, Check, Search, MapPin, ChevronDown } from 'lucide-react';
import { AdminCard, AdminBadge } from './ui';

interface InventoryLevelItem {
  locationId: string;
  available: number;
  unavailable?: number;
  committed?: number;
}

interface VariantItem {
  id: string;
  title: string;
  sku: string | null;
  inventoryQuantity: number;
  inventoryLevels?: InventoryLevelItem[];
  product: {
    id: string;
    title: string;
  };
}

interface LocationOption {
  id: string;
  name: string;
  isDefault: boolean;
}

interface InventoryTableProps {
  initialVariants: VariantItem[];
  locations?: LocationOption[];
}

export default function InventoryTable({
  initialVariants,
  locations = [],
}: InventoryTableProps) {
  const router = useRouter();
  const [variants, setVariants] = useState(initialVariants);
  const [selectedLocationId, setSelectedLocationId] = useState<string>(
    locations.find((l) => l.isDefault)?.id || locations[0]?.id || 'ALL'
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<number>(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const getDisplayQty = (v: VariantItem) => {
    if (selectedLocationId === 'ALL' || !v.inventoryLevels?.length) {
      return v.inventoryQuantity;
    }
    const lv = v.inventoryLevels.find((l) => l.locationId === selectedLocationId);
    return lv ? lv.available : 0;
  };

  const handleAdjust = async (variantId: string, change: number) => {
    setLoading(true);
    try {
      const targetLocId =
        selectedLocationId !== 'ALL'
          ? selectedLocationId
          : locations.find((l) => l.isDefault)?.id || locations[0]?.id;
      const res = await fetch('/api/admin/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variantId, locationId: targetLocId, change }),
      });
      if (res.ok) {
        const data = await res.json();
        setVariants((prev) =>
          prev.map((v) =>
            v.id === variantId
              ? {
                  ...v,
                  inventoryQuantity: data.variant?.inventoryQuantity ?? v.inventoryQuantity + change,
                  inventoryLevels: data.variant?.inventoryLevels ?? v.inventoryLevels,
                }
              : v
          )
        );
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSetStock = async (variantId: string) => {
    setLoading(true);
    try {
      const targetLocId =
        selectedLocationId !== 'ALL'
          ? selectedLocationId
          : locations.find((l) => l.isDefault)?.id || locations[0]?.id;
      const res = await fetch('/api/admin/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variantId, locationId: targetLocId, newQuantity: editValue }),
      });
      if (res.ok) {
        const data = await res.json();
        setVariants((prev) =>
          prev.map((v) =>
            v.id === variantId
              ? {
                  ...v,
                  inventoryQuantity: data.variant?.inventoryQuantity ?? editValue,
                  inventoryLevels: data.variant?.inventoryLevels ?? v.inventoryLevels,
                }
              : v
          )
        );
        setEditingId(null);
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  const filteredVariants = variants.filter(
    (v) =>
      v.product.title.toLowerCase().includes(search.toLowerCase()) ||
      v.title.toLowerCase().includes(search.toLowerCase()) ||
      (v.sku && v.sku.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <AdminCard padding="none">
      {/* Search Bar & Location Selector */}
      <div className="p-3 sm:p-4 border-b border-[#e1e3e5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter inventory by product title or SKU..."
            className="w-full pl-9 pr-4 py-1.5 bg-[#f6f6f7] hover:bg-[#edeef0] focus:bg-white border border-transparent focus:border-neutral-300 rounded-lg text-xs text-[#202223] focus:outline-none transition-colors"
          />
        </div>

        {locations.length > 0 && (
          <div className="relative shrink-0">
            <MapPin className="w-3.5 h-3.5 text-[#6d7175] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              value={selectedLocationId}
              onChange={(e) => setSelectedLocationId(e.target.value)}
              className="appearance-none bg-white border border-[#c9cccf] rounded-lg pl-8 pr-8 py-1.5 text-xs font-medium text-[#202223] focus:outline-none focus:border-[#1a1a1a] cursor-pointer"
            >
              <option value="ALL">All locations</option>
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        )}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead className="bg-[#fcfcfc] text-[#6d7175] font-semibold border-b border-[#e1e3e5]">
            <tr>
              <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Product Variant</th>
              <th className="py-3 px-4 uppercase tracking-wider text-[11px]">SKU</th>
              <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Stock Status</th>
              <th className="py-3 px-4 text-center uppercase tracking-wider text-[11px]">
                Quick Adjust
              </th>
              <th className="py-3 px-4 text-right uppercase tracking-wider text-[11px]">
                On Hand
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e1e3e5]">
            {filteredVariants.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-[#6d7175]">
                  No inventory records match your search.
                </td>
              </tr>
            ) : (
              filteredVariants.map((v) => {
                const displayQty = getDisplayQty(v);
                const isLow = displayQty <= 5 && displayQty > 0;
                const isOut = displayQty <= 0;

                return (
                  <tr key={v.id} className="hover:bg-[#f6f6f7]/80 transition-colors">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#202223]">{v.product.title}</p>
                      <p className="text-[11px] text-[#6d7175]">{v.title}</p>
                    </td>
                    <td className="py-3 px-4 font-mono text-[#6d7175] text-xs">{v.sku || '—'}</td>
                    <td className="py-3 px-4">
                      {isOut ? (
                        <AdminBadge tone="critical" size="sm">
                          Out of stock
                        </AdminBadge>
                      ) : isLow ? (
                        <AdminBadge tone="attention" size="sm">
                          Low stock ({displayQty})
                        </AdminBadge>
                      ) : (
                        <AdminBadge tone="success" size="sm">
                          Available
                        </AdminBadge>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="inline-flex items-center gap-1 bg-[#f6f6f7] p-1 rounded-lg border border-[#e1e3e5]">
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => handleAdjust(v.id, -1)}
                          className="w-6 h-6 rounded flex items-center justify-center hover:bg-white text-neutral-600 hover:text-black transition-colors disabled:opacity-40"
                          title="Decrease by 1"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => handleAdjust(v.id, 1)}
                          className="w-6 h-6 rounded flex items-center justify-center hover:bg-white text-neutral-600 hover:text-black transition-colors disabled:opacity-40"
                          title="Increase by 1"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {editingId === v.id ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <input
                            type="number"
                            value={editValue}
                            onChange={(e) => setEditValue(Number(e.target.value))}
                            className="w-16 px-2 py-1 text-xs border border-neutral-300 rounded text-right focus:outline-none focus:ring-1 focus:ring-neutral-900"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleSetStock(v.id)}
                            className="p-1 text-emerald-700 hover:text-emerald-800"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <span
                          onClick={() => {
                            setEditingId(v.id);
                            setEditValue(displayQty);
                          }}
                          className="font-bold text-[#202223] cursor-pointer hover:underline text-sm"
                          title="Click to edit stock directly"
                        >
                          {displayQty}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </AdminCard>
  );
}
