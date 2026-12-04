'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Trash2,
  Check,
  Search,
  ChevronDown,
  Info,
  Sparkles,
  ListChecks,
} from 'lucide-react';
import {
  AdminPageHeader,
  AdminSaveBar,
  AdminConfirmDialog,
  ImageUploadField,
  useAdminToast,
} from '@/components/admin/ui';
import { useAdminHref } from '@/components/admin/AdminRouteContext';

interface ConditionRule {
  field: 'title' | 'price' | 'vendor' | 'productType' | 'tag' | 'inventory';
  operator: 'equals' | 'not_equals' | 'contains' | 'starts_with' | 'greater_than' | 'less_than';
  value: string;
}

interface CollectionFormProps {
  initialCollection?: any;
  allProducts: Array<{
    id: string;
    title: string;
    vendor?: string | null;
    productType?: string | null;
    tags?: string | null;
    variants?: Array<{ price: any; inventoryQuantity: number }>;
  }>;
}

const SORT_LABELS: Record<string, string> = {
  manual: 'Manual / Position',
  'price-asc': 'Price: Low to High',
  'price-desc': 'Price: High to Low',
  'best-selling': 'Best Selling',
  newest: 'Newest First',
};

const selectClassName =
  'w-full appearance-none bg-white border border-[#c9cccf] rounded-xl pl-3.5 pr-9 py-2 text-xs text-[#1a1a1a] cursor-pointer focus:outline-none focus:border-[#1a1a1a] focus:ring-1 focus:ring-[#1a1a1a] transition-colors';

export function CollectionForm({ initialCollection, allProducts }: CollectionFormProps) {
  const router = useRouter();
  const buildAdminHref = useAdminHref();
  const isEditing = !!initialCollection;

  const [title, setTitle] = useState(initialCollection?.title || '');
  const [handle, setHandle] = useState(initialCollection?.handle || '');
  const [description, setDescription] = useState(initialCollection?.description || '');
  const [image, setImage] = useState(initialCollection?.image || '');
  const [status, setStatus] = useState(initialCollection?.status || 'ACTIVE');
  const [sortOrder, setSortOrder] = useState(initialCollection?.sortOrder || 'manual');
  const [isAutomated, setIsAutomated] = useState(initialCollection?.isAutomated || false);

  const initialConditions = initialCollection?.conditionsJson
    ? JSON.parse(initialCollection.conditionsJson)
    : { matchType: 'all', rules: [{ field: 'price', operator: 'greater_than', value: '0' }] };

  const [matchType, setMatchType] = useState<'all' | 'any'>(initialConditions.matchType || 'all');
  const [rules, setRules] = useState<ConditionRule[]>(
    initialConditions.rules?.length > 0
      ? initialConditions.rules
      : [{ field: 'price', operator: 'greater_than', value: '0' }]
  );

  const [selectedProductIds, setSelectedProductIds] = useState<string[]>(
    initialCollection?.products?.map((p: any) => p.productId) || []
  );

  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [error, setError] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const { showToast } = useAdminToast();

  const buildSnapshot = () => ({
    title,
    handle,
    description,
    image,
    status,
    sortOrder,
    isAutomated,
    matchType,
    rules,
    selectedProductIds,
  });

  const [savedSnapshot] = useState(() => buildSnapshot());
  const isDirty = JSON.stringify(buildSnapshot()) !== JSON.stringify(savedSnapshot);

  const handleDiscard = () => {
    setTitle(savedSnapshot.title);
    setHandle(savedSnapshot.handle);
    setDescription(savedSnapshot.description);
    setImage(savedSnapshot.image);
    setStatus(savedSnapshot.status);
    setSortOrder(savedSnapshot.sortOrder);
    setIsAutomated(savedSnapshot.isAutomated);
    setMatchType(savedSnapshot.matchType);
    setRules(savedSnapshot.rules);
    setSelectedProductIds(savedSnapshot.selectedProductIds);
    setError('');
  };

  // Evaluate matching products live when in Automated mode
  const matchingAutomatedProducts = useMemo(() => {
    if (!isAutomated) return [];

    return allProducts.filter((product) => {
      const minPrice = Math.min(...(product.variants?.map((v) => Number(v.price)) || [0]));
      const totalStock = product.variants?.reduce((sum, v) => sum + v.inventoryQuantity, 0) || 0;

      const ruleResults = rules.map((rule) => {
        const val = rule.value.toLowerCase().trim();
        if (!val && rule.operator !== 'greater_than' && rule.operator !== 'less_than') {
          return true;
        }

        switch (rule.field) {
          case 'title': {
            const prodTitle = product.title.toLowerCase();
            if (rule.operator === 'equals') return prodTitle === val;
            if (rule.operator === 'not_equals') return prodTitle !== val;
            if (rule.operator === 'contains') return prodTitle.includes(val);
            if (rule.operator === 'starts_with') return prodTitle.startsWith(val);
            return true;
          }
          case 'vendor': {
            const prodVendor = (product.vendor || '').toLowerCase();
            if (rule.operator === 'equals') return prodVendor === val;
            if (rule.operator === 'not_equals') return prodVendor !== val;
            if (rule.operator === 'contains') return prodVendor.includes(val);
            return true;
          }
          case 'productType': {
            const prodType = (product.productType || '').toLowerCase();
            if (rule.operator === 'equals') return prodType === val;
            if (rule.operator === 'not_equals') return prodType !== val;
            if (rule.operator === 'contains') return prodType.includes(val);
            return true;
          }
          case 'tag': {
            const prodTags = (product.tags || '').toLowerCase();
            if (rule.operator === 'contains') return prodTags.includes(val);
            if (rule.operator === 'equals') return prodTags === val;
            return true;
          }
          case 'price': {
            const targetPrice = parseFloat(rule.value) || 0;
            if (rule.operator === 'greater_than') return minPrice > targetPrice;
            if (rule.operator === 'less_than') return minPrice < targetPrice;
            if (rule.operator === 'equals') return minPrice === targetPrice;
            return true;
          }
          case 'inventory': {
            const targetStock = parseInt(rule.value, 10) || 0;
            if (rule.operator === 'greater_than') return totalStock > targetStock;
            if (rule.operator === 'less_than') return totalStock < targetStock;
            if (rule.operator === 'equals') return totalStock === targetStock;
            return true;
          }
          default:
            return true;
        }
      });

      if (rules.length === 0) return true;
      return matchType === 'all'
        ? ruleResults.every((r) => r === true)
        : ruleResults.some((r) => r === true);
    });
  }, [allProducts, isAutomated, matchType, rules]);

  const filteredManualProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return allProducts;
    return allProducts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        (p.vendor || '').toLowerCase().includes(q) ||
        (p.productType || '').toLowerCase().includes(q)
    );
  }, [allProducts, productSearch]);

  const addRule = () => {
    setRules([...rules, { field: 'price', operator: 'greater_than', value: '100' }]);
  };

  const updateRule = (index: number, updates: Partial<ConditionRule>) => {
    const updated = [...rules];
    updated[index] = { ...updated[index], ...updates };
    setRules(updated);
  };

  const removeRule = (index: number) => {
    if (rules.length <= 1) return;
    setRules(rules.filter((_, i) => i !== index));
  };

  const toggleProduct = (productId: string) => {
    if (selectedProductIds.includes(productId)) {
      setSelectedProductIds(selectedProductIds.filter((id) => id !== productId));
    } else {
      setSelectedProductIds([...selectedProductIds, productId]);
    }
  };

  const saveCollection = async () => {
    if (!title.trim()) {
      setError('Collection title is required.');
      return;
    }

    setLoading(true);
    setError('');

    const finalProductIds = isAutomated
      ? matchingAutomatedProducts.map((p) => p.id)
      : selectedProductIds;

    const payload = {
      title: title.trim(),
      handle: handle.trim() || undefined,
      description,
      image,
      status,
      sortOrder,
      isAutomated,
      conditions: isAutomated ? { matchType, rules } : null,
      productIds: finalProductIds,
    };

    try {
      const url = isEditing
        ? `/api/admin/collections/${initialCollection.id}`
        : '/api/admin/collections';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save collection');
      }

      showToast(isEditing ? 'Changes saved' : 'Collection created', 'success');
      router.push(buildAdminHref('/admin/collections'));
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Error saving collection');
      showToast(err.message || 'Error saving collection', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveCollection();
  };

  const handleDelete = async () => {
    if (!initialCollection?.id) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/collections/${initialCollection.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to delete collection');
      }
      setDeleteDialogOpen(false);
      showToast('Collection deleted', 'delete');
      router.push(buildAdminHref('/admin/collections'));
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Failed to delete collection');
      showToast(err.message || 'Failed to delete collection', 'error');
      setDeleteDialogOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  const productCount = isAutomated
    ? matchingAutomatedProducts.length
    : selectedProductIds.length;

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-6">
        <AdminSaveBar
          isDirty={isDirty}
          saving={loading}
          onSave={saveCollection}
          onDiscard={handleDiscard}
        />

        <AdminPageHeader
          title={isEditing ? initialCollection.title : 'Create collection'}
          subtitle={
            isEditing
              ? 'Update collection details, products, or automated rules'
              : 'Organize products manually or automatically by conditions'
          }
        />

        {error && (
          <div className="bg-[#fff4f4] border border-[#ffd8d8] text-[#d72c0d] px-4 py-3 rounded-xl text-xs font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column */}
          <div className="lg:col-span-8 space-y-5">
            {/* Collection Details Card */}
            <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-4">
              <h2 className="text-sm font-semibold text-[#1a1a1a]">Collection details</h2>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#1a1a1a]">
                  Title <span className="text-[#d72c0d]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Summer Essentials"
                  className="w-full bg-white border border-[#c9cccf] rounded-xl px-3.5 py-2 text-xs text-[#1a1a1a] placeholder:text-[#8c9196] focus:outline-none focus:border-[#1a1a1a] focus:ring-1 focus:ring-[#1a1a1a] transition-colors"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#1a1a1a]">
                  URL handle
                </label>
                <div className="flex items-center border border-[#c9cccf] rounded-xl overflow-hidden focus-within:border-[#1a1a1a] focus-within:ring-1 focus-within:ring-[#1a1a1a] transition-colors">
                  <span className="px-3 py-2 bg-[#f6f6f7] border-r border-[#e1e3e5] text-xs text-[#6d7175] select-none shrink-0">
                    /collections/
                  </span>
                  <input
                    type="text"
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="auto-generated-from-title"
                    className="w-full bg-white px-3 py-2 text-xs text-[#1a1a1a] placeholder:text-[#8c9196] focus:outline-none"
                  />
                </div>
                <p className="text-[11px] text-[#6d7175]">
                  Leave blank to automatically generate a handle from the collection title.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#1a1a1a]">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what customers will find in this collection..."
                  className="w-full bg-white border border-[#c9cccf] rounded-xl px-3.5 py-2 text-xs text-[#1a1a1a] placeholder:text-[#8c9196] focus:outline-none focus:border-[#1a1a1a] focus:ring-1 focus:ring-[#1a1a1a] transition-colors resize-y"
                />
              </div>
            </div>

            {/* Collection Type & Products Card */}
            <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-[#1a1a1a]">Collection type</h2>
                  <p className="text-xs text-[#6d7175] mt-0.5">
                    Choose whether products are added manually or matched automatically.
                  </p>
                </div>

                <div className="inline-flex bg-[#f6f6f7] p-1 rounded-xl border border-[#e1e3e5]">
                  <button
                    type="button"
                    onClick={() => setIsAutomated(false)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      !isAutomated
                        ? 'bg-white text-[#1a1a1a] shadow-2xs'
                        : 'text-[#6d7175] hover:text-[#1a1a1a]'
                    }`}
                  >
                    <ListChecks className="w-3.5 h-3.5" />
                    Manual
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAutomated(true)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                      isAutomated
                        ? 'bg-white text-[#1a1a1a] shadow-2xs'
                        : 'text-[#6d7175] hover:text-[#1a1a1a]'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Automated
                  </button>
                </div>
              </div>

              {isAutomated ? (
                <div className="pt-3 border-t border-[#f1f2f3] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#1a1a1a]">
                      Products must match:
                    </span>
                    <div className="inline-flex items-center gap-4">
                      <label className="inline-flex items-center gap-2 text-xs text-[#1a1a1a] cursor-pointer">
                        <input
                          type="radio"
                          name="matchType"
                          checked={matchType === 'all'}
                          onChange={() => setMatchType('all')}
                          className="accent-[var(--brand-primary,#1a1a1a)]"
                        />
                        All conditions
                      </label>
                      <label className="inline-flex items-center gap-2 text-xs text-[#1a1a1a] cursor-pointer">
                        <input
                          type="radio"
                          name="matchType"
                          checked={matchType === 'any'}
                          onChange={() => setMatchType('any')}
                          className="accent-[var(--brand-primary,#1a1a1a)]"
                        />
                        Any condition
                      </label>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {rules.map((rule, index) => (
                      <div
                        key={index}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                      >
                        <div className="sm:col-span-4 relative">
                          <select
                            value={rule.field}
                            onChange={(e) =>
                              updateRule(index, {
                                field: e.target.value as ConditionRule['field'],
                              })
                            }
                            className={selectClassName}
                          >
                            <option value="title">Product title</option>
                            <option value="price">Product price</option>
                            <option value="vendor">Product vendor</option>
                            <option value="productType">Product type</option>
                            <option value="tag">Product tag</option>
                            <option value="inventory">Inventory stock</option>
                          </select>
                          <ChevronDown className="w-4 h-4 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>

                        <div className="sm:col-span-4 relative">
                          <select
                            value={rule.operator}
                            onChange={(e) =>
                              updateRule(index, {
                                operator: e.target.value as ConditionRule['operator'],
                              })
                            }
                            className={selectClassName}
                          >
                            <option value="equals">is equal to</option>
                            <option value="not_equals">is not equal to</option>
                            <option value="contains">contains</option>
                            <option value="starts_with">starts with</option>
                            <option value="greater_than">is greater than</option>
                            <option value="less_than">is less than</option>
                          </select>
                          <ChevronDown className="w-4 h-4 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>

                        <div className="sm:col-span-3">
                          <input
                            type="text"
                            value={rule.value}
                            onChange={(e) => updateRule(index, { value: e.target.value })}
                            placeholder="Value..."
                            className="w-full bg-white border border-[#c9cccf] rounded-xl px-3 py-2 text-xs text-[#1a1a1a] placeholder:text-[#8c9196] focus:outline-none focus:border-[#1a1a1a] focus:ring-1 focus:ring-[#1a1a1a]"
                          />
                        </div>

                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() => removeRule(index)}
                            disabled={rules.length <= 1}
                            title="Remove condition"
                            className="p-2 rounded-lg text-[#6d7175] hover:text-[#d72c0d] hover:bg-[#fff4f4] disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[#6d7175] transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={addRule}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#c9cccf] bg-white hover:bg-[#f6f6f7] text-xs font-medium text-[#1a1a1a] transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add another condition
                  </button>

                  {/* Live Matching Preview */}
                  <div className="bg-[#f6f6f7] border border-[#e1e3e5] rounded-xl p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#1a1a1a]">
                        Matching products preview
                      </span>
                      <span className="text-[11px] font-medium text-[#6d7175]">
                        {matchingAutomatedProducts.length}{' '}
                        {matchingAutomatedProducts.length === 1 ? 'product' : 'products'}
                      </span>
                    </div>

                    {matchingAutomatedProducts.length === 0 ? (
                      <p className="text-xs text-[#6d7175]">
                        No products currently match these conditions.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto pt-1">
                        {matchingAutomatedProducts.map((p) => {
                          const price = Math.min(
                            ...(p.variants?.map((v) => Number(v.price)) || [0])
                          );
                          return (
                            <span
                              key={p.id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-white border border-[#e1e3e5] rounded-lg text-xs text-[#1a1a1a]"
                            >
                              <span className="font-medium">{p.title}</span>
                              <span className="text-[#6d7175]">${price}</span>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="pt-3 border-t border-[#f1f2f3] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#1a1a1a]">
                      Products ({selectedProductIds.length} selected)
                    </span>
                    <div className="relative w-full sm:w-64">
                      <Search className="w-3.5 h-3.5 text-[#8c9196] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Search products..."
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        className="w-full bg-white border border-[#c9cccf] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[#1a1a1a] placeholder:text-[#8c9196] focus:outline-none focus:border-[#1a1a1a] focus:ring-1 focus:ring-[#1a1a1a]"
                      />
                    </div>
                  </div>

                  <div className="divide-y divide-[#f1f2f3] max-h-64 overflow-y-auto border border-[#e1e3e5] rounded-xl">
                    {filteredManualProducts.length === 0 ? (
                      <div className="py-8 text-center text-xs text-[#6d7175]">
                        No products found matching your search.
                      </div>
                    ) : (
                      filteredManualProducts.map((p) => {
                        const isSelected = selectedProductIds.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => toggleProduct(p.id)}
                            className="w-full py-2.5 px-3.5 flex items-center justify-between hover:bg-[#f9fafb] text-left text-xs transition-colors"
                          >
                            <div className="min-w-0 pr-3">
                              <span className="font-medium text-[#1a1a1a]">{p.title}</span>
                              {p.vendor && (
                                <span className="text-[#6d7175] ml-2">({p.vendor})</span>
                              )}
                            </div>
                            <span
                              className={`w-4 h-4 rounded-[4px] flex items-center justify-center border shrink-0 transition-colors ${
                                isSelected
                                  ? 'border-transparent text-white'
                                  : 'border-[#c9cccf] bg-white'
                              }`}
                              style={
                                isSelected
                                  ? { backgroundColor: 'var(--brand-primary, #1a1a1a)' }
                                  : undefined
                              }
                            >
                              {isSelected && <Check className="w-3 h-3 stroke-[2.5]" />}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Collection Image Card */}
            <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5">
              <ImageUploadField
                label="Collection image"
                value={image}
                onChange={(url) => setImage(url)}
                aspectRatio="collection-banner"
                hideUrlToggle
                requiredDimensions={{ width: 1920, height: 600 }}
                helpText="Upload a 1920×600px banner image for this collection."
              />
            </div>
          </div>

          {/* Right Sticky Sidebar */}
          <div className="lg:col-span-4 lg:sticky lg:top-6 space-y-4">
            {/* Status Card */}
            <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-3">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-semibold text-[#1a1a1a]">Status</h2>
                <div className="relative group inline-flex items-center">
                  <Info className="w-3.5 h-3.5 text-[#8c9196] hover:text-[#1a1a1a] cursor-help transition-colors" />
                  <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-0 bottom-full mb-2 w-56 px-3 py-2 bg-[#1a1a1a] text-white text-[11px] leading-relaxed font-medium rounded-lg shadow-lg z-50 border border-white/10">
                    {status === 'ACTIVE'
                      ? 'Active collections are visible on your storefront.'
                      : 'Draft collections are hidden from your storefront.'}
                  </div>
                </div>
              </div>

              <div className="relative">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className={selectClassName}
                >
                  <option value="ACTIVE">Active</option>
                  <option value="DRAFT">Draft</option>
                </select>
                <ChevronDown className="w-4 h-4 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Sort Order Card */}
            <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[#1a1a1a]">Product sort order</h2>
              <div className="relative">
                <select
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                  className={selectClassName}
                >
                  <option value="manual">Manual / Position</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="best-selling">Best Selling</option>
                  <option value="newest">Newest First</option>
                </select>
                <ChevronDown className="w-4 h-4 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Summary Card */}
            <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-5 space-y-3">
              <h2 className="text-sm font-semibold text-[#1a1a1a]">Summary</h2>

              <div className="text-xs font-medium text-[#1a1a1a] truncate">
                {title.trim() || 'Untitled collection'}
              </div>

              <ul className="space-y-1.5 text-xs text-[#6d7175] list-disc pl-4">
                <li>Type: {isAutomated ? 'Automated' : 'Manual'}</li>
                <li>
                  {productCount} {productCount === 1 ? 'product' : 'products'}
                </li>
                <li>Sort: {SORT_LABELS[sortOrder] || sortOrder}</li>
                <li>Status: {status === 'ACTIVE' ? 'Active' : 'Draft'}</li>
              </ul>

              {isEditing && initialCollection?.handle !== 'uncategorized' && (
                <div className="pt-3 border-t border-[#f1f2f3]">
                  <button
                    type="button"
                    onClick={() => setDeleteDialogOpen(true)}
                    className="w-full py-2 px-3 rounded-xl border border-[#ffd8d8] text-[#d72c0d] hover:bg-[#fff4f4] text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete collection
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </form>

      <AdminConfirmDialog
        isOpen={deleteDialogOpen}
        title="Delete collection"
        message={`Are you sure you want to delete "${initialCollection?.title || 'this collection'}"? Products in this collection will not be deleted.`}
        confirmText="Delete collection"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteDialogOpen(false)}
      />
    </>
  );
}

export default CollectionForm;
