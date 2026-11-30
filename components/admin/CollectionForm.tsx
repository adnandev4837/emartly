'use client';

import React, { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  AdminPageHeader,
  AdminCard,
  AdminButton,
  AdminBadge,
  AdminFormField,
  AdminInput,
  AdminTextarea,
  AdminSelect,
  ImageUploadField,
  AdminSaveBar,
} from '@/components/admin/ui';
import { ArrowLeft, Save, Trash2, Check, Plus, Filter, Sparkles, Layers } from 'lucide-react';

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

export default function CollectionForm({ initialCollection, allProducts }: CollectionFormProps) {
  const router = useRouter();
  const isEditing = Boolean(initialCollection);

  const [title, setTitle] = useState(initialCollection?.title || '');
  const [handle, setHandle] = useState(initialCollection?.handle || '');
  const [description, setDescription] = useState(initialCollection?.description || '');
  const [image, setImage] = useState(initialCollection?.image || '');
  const [status, setStatus] = useState(initialCollection?.status || 'ACTIVE');
  const [sortOrder, setSortOrder] = useState(initialCollection?.sortOrder || 'manual');

  // Collection Type: Manual vs Automated
  const [isAutomated, setIsAutomated] = useState<boolean>(
    initialCollection?.isAutomated ?? false
  );

  // Automated conditions state
  let parsedConditions: { matchType: 'all' | 'any'; rules: ConditionRule[] } = {
    matchType: 'all',
    rules: [
      { field: 'price', operator: 'greater_than', value: '100' },
    ],
  };

  if (initialCollection?.conditionsJson) {
    try {
      parsedConditions = JSON.parse(initialCollection.conditionsJson);
    } catch (e) {
      // fallback
    }
  }

  const [matchType, setMatchType] = useState<'all' | 'any'>(parsedConditions.matchType || 'all');
  const [rules, setRules] = useState<ConditionRule[]>(
    parsedConditions.rules?.length > 0
      ? parsedConditions.rules
      : [{ field: 'title', operator: 'contains', value: '' }]
  );

  // Selected product IDs for manual mode
  const initialProductIds = initialCollection?.products?.map((cp: any) => cp.productId) || [];
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>(initialProductIds);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [productSearch, setProductSearch] = useState('');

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
    setLoading(true);
    setError('');

    // Determine final product IDs to associate
    const finalProductIds = isAutomated
      ? matchingAutomatedProducts.map((p) => p.id)
      : selectedProductIds;

    const payload = {
      title,
      handle: handle || undefined,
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

      router.push('/admin/collections');
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Error saving collection');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveCollection();
  };

  const handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this collection?')) return;
    setLoading(true);
    try {
      await fetch(`/api/admin/collections/${initialCollection.id}`, { method: 'DELETE' });
      router.push('/admin/collections');
      router.refresh();
    } catch (e) {
      alert('Failed to delete collection');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <AdminSaveBar
        isDirty={isDirty}
        saving={loading}
        onSave={saveCollection}
        onDiscard={handleDiscard}
      />
      <AdminPageHeader
        backHref="/admin/collections"
        backLabel="Collections"
        title={isEditing ? `Edit: ${initialCollection.title}` : 'Create Collection'}
        subtitle="Curate products manually or configure automated condition filters."
        secondaryActions={
          isEditing ? (
            <AdminButton
              type="button"
              variant="destructive"
              onClick={handleDelete}
              disabled={loading}
              icon={<Trash2 className="w-3.5 h-3.5" />}
            >
              Delete
            </AdminButton>
          ) : undefined
        }
      />

      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded-lg text-xs border border-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Content Area */}
        <div className="lg:col-span-8 space-y-6">
          {/* General Information */}
          <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Collection Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Minimalist Timepieces, Audio, Summer Sale"
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Handle</label>
              <input
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="auto-generated-from-title"
                className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-600 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Description (HTML / Rich Text)</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Editorial intro describing this curated collection..."
                className="w-full p-3 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
            </div>
          </div>

          {/* Collection Type: Manual vs Automated */}
          <div className="bg-white p-6 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
            <div>
              <h2 className="text-sm font-bold text-gray-900">Collection Type</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Choose how products are assigned to this collection.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${!isAutomated
                  ? 'border-emerald-600 bg-emerald-50/30 ring-1 ring-emerald-600'
                  : 'border-gray-200 hover:border-gray-300'
                  }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-gray-700" />
                    <span className="text-xs font-bold text-gray-900">Manual</span>
                  </div>
                  <input
                    type="radio"
                    name="collectionType"
                    checked={!isAutomated}
                    onChange={() => setIsAutomated(false)}
                    className="text-emerald-600 focus:ring-emerald-600"
                  />
                </div>
                <p className="text-[11px] text-gray-500">
                  Select and arrange products individually by hand.
                </p>
              </label>

              <label
                className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${isAutomated
                  ? 'border-emerald-600 bg-emerald-50/30 ring-1 ring-emerald-600'
                  : 'border-gray-200 hover:border-gray-300'
                  }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Filter className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-bold text-gray-900">Automated (Filter Conditions)</span>
                  </div>
                  <input
                    type="radio"
                    name="collectionType"
                    checked={isAutomated}
                    onChange={() => setIsAutomated(true)}
                    className="text-emerald-600 focus:ring-emerald-600"
                  />
                </div>
                <p className="text-[11px] text-gray-500">
                  Products matching your conditions will automatically be included.
                </p>
              </label>
            </div>

            {/* AUTOMATED CONDITIONS BUILDER */}
            {isAutomated ? (
              <div className="pt-4 border-t border-gray-100 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-gray-700 font-medium">Products must match:</span>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="radio"
                        name="matchType"
                        value="all"
                        checked={matchType === 'all'}
                        onChange={() => setMatchType('all')}
                        className="text-emerald-600 focus:ring-emerald-600"
                      />
                      <span className="font-semibold text-gray-900">All conditions (AND)</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer ml-3">
                      <input
                        type="radio"
                        name="matchType"
                        value="any"
                        checked={matchType === 'any'}
                        onChange={() => setMatchType('any')}
                        className="text-emerald-600 focus:ring-emerald-600"
                      />
                      <span className="font-semibold text-gray-900">Any condition (OR)</span>
                    </label>
                  </div>

                  <span className="text-xs px-2.5 py-1 bg-emerald-50 text-emerald-800 font-semibold rounded-full border border-emerald-200 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-emerald-600" />
                    {matchingAutomatedProducts.length} {matchingAutomatedProducts.length === 1 ? 'product' : 'products'} match
                  </span>
                </div>

                {/* Condition Rows */}
                <div className="space-y-3">
                  {rules.map((rule, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-gray-50 border border-gray-200 rounded-xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 text-xs"
                    >
                      {/* Field selector */}
                      <select
                        value={rule.field}
                        onChange={(e) =>
                          updateRule(idx, {
                            field: e.target.value as any,
                            operator: e.target.value === 'price' || e.target.value === 'inventory' ? 'greater_than' : 'contains',
                          })
                        }
                        className="bg-white border border-gray-200 rounded-lg px-3 py-2 font-medium text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                      >
                        <option value="title">Product Title</option>
                        <option value="price">Product Price ($)</option>
                        <option value="vendor">Vendor / Brand</option>
                        <option value="productType">Product Type</option>
                        <option value="tag">Product Tag</option>
                        <option value="inventory">Inventory Stock</option>
                      </select>

                      {/* Operator selector */}
                      <select
                        value={rule.operator}
                        onChange={(e) => updateRule(idx, { operator: e.target.value as any })}
                        className="bg-white border border-gray-200 rounded-lg px-3 py-2 font-medium text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                      >
                        {rule.field === 'price' || rule.field === 'inventory' ? (
                          <>
                            <option value="greater_than">is greater than</option>
                            <option value="less_than">is less than</option>
                            <option value="equals">is equal to</option>
                          </>
                        ) : (
                          <>
                            <option value="contains">contains</option>
                            <option value="equals">is equal to</option>
                            <option value="not_equals">is not equal to</option>
                            <option value="starts_with">starts with</option>
                          </>
                        )}
                      </select>

                      {/* Value input */}
                      <input
                        type={rule.field === 'price' || rule.field === 'inventory' ? 'number' : 'text'}
                        value={rule.value}
                        onChange={(e) => updateRule(idx, { value: e.target.value })}
                        placeholder={
                          rule.field === 'price'
                            ? '100'
                            : rule.field === 'vendor'
                              ? 'Aura Studio'
                              : rule.field === 'tag'
                                ? 'leather'
                                : 'value...'
                        }
                        className="flex-1 bg-white border border-gray-200 rounded-lg px-3 py-2 text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                      />

                      {/* Delete rule button */}
                      <button
                        type="button"
                        onClick={() => removeRule(idx)}
                        disabled={rules.length <= 1}
                        className="p-2 text-gray-400 hover:text-red-600 disabled:opacity-30 disabled:hover:text-gray-400"
                        title="Remove condition"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={addRule}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg border border-emerald-200 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" /> Add another condition
                </button>

                {/* Live Match Preview */}
                <div className="mt-4 p-4 bg-emerald-50/40 border border-emerald-100 rounded-xl space-y-2">
                  <span className="text-xs font-semibold text-emerald-900">
                    Live Match Preview ({matchingAutomatedProducts.length} objects):
                  </span>
                  {matchingAutomatedProducts.length === 0 ? (
                    <p className="text-xs text-gray-500 italic">
                      No products match these conditions yet. Adjust conditions above.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                      {matchingAutomatedProducts.map((p) => {
                        const price = Math.min(...(p.variants?.map((v) => Number(v.price)) || [0]));
                        return (
                          <span
                            key={p.id}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-emerald-200 rounded-lg text-xs text-gray-800 shadow-2xs"
                          >
                            <span className="font-medium">{p.title}</span>
                            <span className="text-emerald-700 font-semibold">${price}</span>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* MANUAL PRODUCT SELECTOR */
              <div className="pt-4 border-t border-gray-100 space-y-3">
                <div className="flex justify-between items-center pb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-900">
                    Assigned Products ({selectedProductIds.length})
                  </h3>
                  <input
                    type="text"
                    placeholder="Search catalog to assign..."
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    className="px-2.5 py-1 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-emerald-600"
                  />
                </div>

                <div className="divide-y divide-gray-100 max-h-60 overflow-y-auto border border-gray-100 rounded-lg">
                  {allProducts
                    .filter((p) =>
                      p.title.toLowerCase().includes(productSearch.toLowerCase())
                    )
                    .map((p) => {
                      const isSelected = selectedProductIds.includes(p.id);
                      return (
                        <div
                          key={p.id}
                          onClick={() => toggleProduct(p.id)}
                          className="py-2.5 px-3 flex items-center justify-between hover:bg-gray-50 cursor-pointer text-xs transition-colors"
                        >
                          <div>
                            <span className="font-medium text-gray-900">{p.title}</span>
                            {p.vendor && <span className="text-gray-400 ml-2">({p.vendor})</span>}
                          </div>
                          <div
                            className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${isSelected
                              ? 'bg-emerald-700 border-emerald-700 text-white'
                              : 'border-gray-300 bg-white'
                              }`}
                          >
                            {isSelected && <Check className="w-3.5 h-3.5" />}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Sidebar Options */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-900">Status</h3>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs font-medium text-gray-900"
            >
              <option value="ACTIVE">Active</option>
              <option value="DRAFT">Draft</option>
            </select>
          </div>

          <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-900">
              Default Product Sort Order
            </h3>
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs font-medium text-gray-900"
            >
              <option value="manual">Manual / Position</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="best-selling">Best Selling</option>
              <option value="newest">Newest First</option>
            </select>
          </div>

          <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-sm space-y-2">
            <ImageUploadField
              label="Collection Feature Image"
              value={image}
              onChange={(url) => setImage(url)}
              aspectRatio="video"
              helpText="Upload a feature image or banner for this collection."
            />
          </div>
        </div>
      </div>
    </form>
  );
}
