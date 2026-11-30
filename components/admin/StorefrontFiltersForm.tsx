'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  AdminPageHeader,
  AdminCard,
  AdminButton,
  AdminBadge,
  AdminPortal,
  AdminSaveBar,
} from '@/components/admin/ui';
import {
  SlidersHorizontal,
  Save,
  Check,
  Filter,
  DollarSign,
  Tag,
  Store,
  Layers,
  ArrowUpDown,
  Sparkles,
  Plus,
  Trash2,
  Package,
  Search,
  ChevronDown,
  X,
  Eye,
} from 'lucide-react';
import { CustomFilterGroup, CustomFilterItem, StoreFilterConfig } from '@/types/filters';

interface StorefrontFiltersFormProps {
  initialSettings: any;
  availableCollections?: Array<{ id: string; title: string; handle: string }>;
  availableProducts?: Array<{
    id: string;
    title: string;
    vendor?: string | null;
    featuredImage?: string | null;
    images?: Array<{ url: string }>;
    variants?: Array<{ price: any }>;
  }>;
}

export default function StorefrontFiltersForm({
  initialSettings,
  availableCollections = [],
  availableProducts = [],
}: StorefrontFiltersFormProps) {
  let parsedConfig: StoreFilterConfig = {
    enableAvailability: true,
    enablePrice: true,
    enableVendor: true,
    enableTags: true,
    enableSort: true,
    defaultSort: 'featured',
    vendorLabel: 'Brand & Designer',
    tagLabel: 'Materials & Style',
    priceLabel: 'Price Range',
    customFilterGroups: [
      {
        id: 'curated-selections',
        name: 'Curated Selections',
        displayType: 'pills',
        items: [
          {
            id: 'filter-bestsellers',
            label: 'Bestselling Objects',
            type: 'collection',
            collectionHandle: 'bestsellers',
          },
          {
            id: 'filter-staff-picks',
            label: "Elena's Studio Picks",
            type: 'specific_products',
            productIds: availableProducts.slice(0, 3).map((p) => p.id),
          },
        ],
      },
    ],
  };

  if (initialSettings?.filterSettings) {
    try {
      const parsed = JSON.parse(initialSettings.filterSettings);
      parsedConfig = {
        ...parsedConfig,
        ...parsed,
        customFilterGroups: parsed.customFilterGroups || parsedConfig.customFilterGroups,
      };
    } catch (e) {
      // fallback
    }
  }

  const [config, setConfig] = useState<StoreFilterConfig>(parsedConfig);
  const [savedConfig, setSavedConfig] = useState<StoreFilterConfig>(parsedConfig);
  const [loading, setLoading] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const isDirty = JSON.stringify(config) !== JSON.stringify(savedConfig);

  // Modal / selector state for picking specific products
  const [activeItemForProductPicker, setActiveItemForProductPicker] = useState<{
    groupId: string;
    itemId: string;
  } | null>(null);
  const [productSearchTerm, setProductSearchTerm] = useState('');

  const toggleFilter = (key: keyof StoreFilterConfig) => {
    setConfig({
      ...config,
      [key]: !config[key],
    });
  };

  // Group Handlers
  const addFilterGroup = () => {
    const newGroup: CustomFilterGroup = {
      id: `group_${Date.now()}`,
      name: 'Custom Filter Group',
      displayType: 'pills',
      items: [
        {
          id: `item_${Date.now()}_1`,
          label: 'Special Collection',
          type: 'collection',
          collectionHandle: availableCollections[0]?.handle || '',
          collectionId: availableCollections[0]?.id || '',
        },
      ],
    };
    setConfig({
      ...config,
      customFilterGroups: [...config.customFilterGroups, newGroup],
    });
  };

  const updateGroupName = (groupId: string, name: string) => {
    setConfig({
      ...config,
      customFilterGroups: config.customFilterGroups.map((g) =>
        g.id === groupId ? { ...g, name } : g
      ),
    });
  };

  const removeFilterGroup = (groupId: string) => {
    setConfig({
      ...config,
      customFilterGroups: config.customFilterGroups.filter((g) => g.id !== groupId),
    });
  };

  // Item Handlers
  const addFilterItem = (groupId: string) => {
    const newItem: CustomFilterItem = {
      id: `item_${Date.now()}`,
      label: 'New Custom Filter',
      type: 'collection',
      collectionHandle: availableCollections[0]?.handle || '',
      collectionId: availableCollections[0]?.id || '',
    };
    setConfig({
      ...config,
      customFilterGroups: config.customFilterGroups.map((g) =>
        g.id === groupId ? { ...g, items: [...g.items, newItem] } : g
      ),
    });
  };

  const updateFilterItem = (
    groupId: string,
    itemId: string,
    updates: Partial<CustomFilterItem>
  ) => {
    setConfig({
      ...config,
      customFilterGroups: config.customFilterGroups.map((g) => {
        if (g.id !== groupId) return g;
        return {
          ...g,
          items: g.items.map((item) => (item.id === itemId ? { ...item, ...updates } : item)),
        };
      }),
    });
  };

  const removeFilterItem = (groupId: string, itemId: string) => {
    setConfig({
      ...config,
      customFilterGroups: config.customFilterGroups.map((g) => {
        if (g.id !== groupId) return g;
        return {
          ...g,
          items: g.items.filter((item) => item.id !== itemId),
        };
      }),
    });
  };

  const toggleProductSelection = (groupId: string, itemId: string, productId: string) => {
    const group = config.customFilterGroups.find((g) => g.id === groupId);
    const item = group?.items.find((i) => i.id === itemId);
    if (!item) return;

    const currentIds = item.productIds || [];
    const newIds = currentIds.includes(productId)
      ? currentIds.filter((id) => id !== productId)
      : [...currentIds, productId];

    updateFilterItem(groupId, itemId, { productIds: newIds });
  };

  const saveFilters = async () => {
    setLoading(true);

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filterSettings: JSON.stringify(config),
        }),
      });

      if (res.ok) {
        setSavedConfig(config);
        setSavedSuccess(true);
        setTimeout(() => setSavedSuccess(false), 2500);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveFilters();
  };

  // Find currently active item for product picker
  const activePickerItem = activeItemForProductPicker
    ? config.customFilterGroups
      .find((g) => g.id === activeItemForProductPicker.groupId)
      ?.items.find((i) => i.id === activeItemForProductPicker.itemId)
    : null;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <AdminSaveBar
        isDirty={isDirty}
        saving={loading}
        onSave={saveFilters}
        onDiscard={() => setConfig(savedConfig)}
      />
      <AdminPageHeader
        backHref="/admin/settings"
        backLabel="Settings"
        title="Storefront Filters"
        subtitle="Build custom filters to filter by collections, specific products, or attributes on the customer storefront."
      />

      {/* Banner */}
      <div className="bg-emerald-50/60 border border-emerald-200/80 rounded-2xl p-5 flex items-start gap-4">
        <Sparkles className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
        <div className="space-y-1 text-xs">
          <h2 className="font-bold text-emerald-950">Dynamic Custom Filters Active on Storefront</h2>
          <p className="text-emerald-800 leading-relaxed">
            Create custom filter groups that appear directly above catalog products on{' '}
            <a href="/collections/all" target="_blank" className="underline font-semibold">
              /collections/all
            </a>{' '}
            and{' '}
            <a href="/search?q=watch" target="_blank" className="underline font-semibold">
              /search
            </a>
            . Customers can click a collection filter to see all products in that collection, or click a specific product selection filter to view your chosen curated objects.
          </p>
        </div>
      </div>

      {/* SECTION 1: CUSTOM FILTERS BUILDER */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs overflow-hidden space-y-6 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-gray-100 gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-gray-900">
                Custom Storefront Filter Groups (Collection & Specific Product Selection)
              </h2>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Add custom filter groups that filter by specific collections or selected catalog products.
            </p>
          </div>

          <button
            type="button"
            onClick={addFilterGroup}
            className="px-4 py-2 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-lg transition-colors self-start sm:self-auto"
          >
            Add Filter Group
          </button>
        </div>

        {/* Filter Groups List */}
        {config.customFilterGroups.length === 0 ? (
          <div className="p-8 text-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
            <Layers className="w-8 h-8 text-gray-400 mx-auto mb-2" />
            <p className="text-xs text-gray-600 font-medium">No custom filter groups yet.</p>
            <p className="text-[11px] text-gray-400 mt-1 mb-3">
              Click the button above to add a Collection filter or Specific Products filter.
            </p>
            <button
              type="button"
              onClick={addFilterGroup}
              className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer"
            >
              Create First Custom Filter
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {config.customFilterGroups.map((group) => (
              <div
                key={group.id}
                className="p-5 bg-gray-50/70 border border-gray-200 rounded-xl space-y-4"
              >
                {/* Group Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-200">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                      Group Title:
                    </span>
                    <input
                      type="text"
                      value={group.name}
                      onChange={(e) => updateGroupName(group.id, e.target.value)}
                      placeholder="e.g. Curated Collections or Featured Selections"
                      className="px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-xs font-bold text-gray-900 w-64 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => addFilterItem(group.id)}
                      className="px-3 py-1 text-xs font-semibold text-emerald-800 bg-emerald-100/70 hover:bg-emerald-100 rounded-lg transition-colors"
                    >
                      Add Filter Option
                    </button>

                    <button
                      type="button"
                      onClick={() => removeFilterGroup(group.id)}
                      className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg transition-colors"
                      title="Delete entire group"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Filter Options List inside this Group */}
                <div className="space-y-3">
                  {group.items.map((item) => {
                    const isCollection = item.type === 'collection';
                    const isSpecificProducts = item.type === 'specific_products';
                    const isTag = item.type === 'tag';

                    const selectedProductCount = item.productIds?.length || 0;

                    return (
                      <div
                        key={item.id}
                        className="p-4 bg-white border border-gray-200 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs"
                      >
                        {/* Option Label */}
                        <div className="space-y-1 w-full md:w-56">
                          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block">
                            Option Label (Storefront)
                          </label>
                          <input
                            type="text"
                            value={item.label}
                            onChange={(e) =>
                              updateFilterItem(group.id, item.id, { label: e.target.value })
                            }
                            placeholder="e.g. Bestselling Watches"
                            className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                          />
                        </div>

                        {/* Filter Type Selector */}
                        <div className="space-y-1 w-full md:w-48">
                          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block">
                            Filter Behavior / Type
                          </label>
                          <select
                            value={item.type}
                            onChange={(e) => {
                              const newType = e.target.value as any;
                              updateFilterItem(group.id, item.id, {
                                type: newType,
                                collectionHandle:
                                  newType === 'collection'
                                    ? availableCollections[0]?.handle || ''
                                    : undefined,
                                productIds:
                                  newType === 'specific_products'
                                    ? item.productIds || []
                                    : undefined,
                              });
                            }}
                            className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-semibold text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                          >
                            <option value="collection">Select Collection</option>
                            <option value="specific_products">Specific Products Selection</option>
                            <option value="tag">Custom Tag / Keyword</option>
                          </select>
                        </div>

                        {/* Target Configuration (Collection dropdown or Product Picker button or Tag input) */}
                        <div className="flex-1 space-y-1">
                          <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block">
                            Target Value
                          </label>

                          {isCollection && (
                            <select
                              value={item.collectionHandle || ''}
                              onChange={(e) => {
                                const selectedCol = availableCollections.find(
                                  (c) => c.handle === e.target.value
                                );
                                updateFilterItem(group.id, item.id, {
                                  collectionHandle: e.target.value,
                                  collectionId: selectedCol?.id,
                                });
                              }}
                              className="w-full px-2.5 py-1.5 bg-emerald-50/50 border border-emerald-300 rounded-lg text-xs font-bold text-emerald-950 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                            >
                              <option value="">-- Choose Collection --</option>
                              {availableCollections.map((col) => (
                                <option key={col.id} value={col.handle}>
                                  {col.title} ({col.handle})
                                </option>
                              ))}
                            </select>
                          )}

                          {isSpecificProducts && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveItemForProductPicker({
                                    groupId: group.id,
                                    itemId: item.id,
                                  })
                                }
                                className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 rounded-lg text-xs font-bold transition-colors"
                              >
                                {selectedProductCount === 0
                                  ? 'Select Products (0 selected)'
                                  : `${selectedProductCount} Products Selected (Click to edit)`}
                              </button>
                            </div>
                          )}

                          {isTag && (
                            <input
                              type="text"
                              value={item.tag || ''}
                              onChange={(e) =>
                                updateFilterItem(group.id, item.id, { tag: e.target.value })
                              }
                              placeholder="e.g. ceramic, luxury, waterproof"
                              className="w-full px-2.5 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-900"
                            />
                          )}
                        </div>

                        {/* Delete Item */}
                        <div className="self-end md:self-center pt-2 md:pt-4">
                          <button
                            type="button"
                            onClick={() => removeFilterItem(group.id, item.id)}
                            className="p-1.5 text-gray-400 hover:text-red-600 transition-colors"
                            title="Remove option"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 2: STANDARD STOREFRONT FACET FILTERS */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-xs overflow-hidden">
        <div className="p-4 bg-gray-50/80 border-b border-gray-100 flex justify-between items-center">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-700">
            Standard Facet Filters Configuration
          </h2>
          <span className="text-xs text-gray-400">Toggle on/off default filtering facets</span>
        </div>

        <div className="divide-y divide-gray-100">
          {/* Availability */}
          <div className="p-5 flex items-center justify-between hover:bg-gray-50/50 transition-colors">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-gray-100 rounded-lg text-gray-700 mt-0.5">
                <Check className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Availability (In Stock)</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Allows customers to filter out sold-out items with a single click.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => toggleFilter('enableAvailability')}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${config.enableAvailability ? 'bg-emerald-600' : 'bg-gray-200'
                }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${config.enableAvailability ? 'translate-x-5' : 'translate-x-0'
                  }`}
              />
            </button>
          </div>

          {/* Price Range */}
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50/50 transition-colors">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-gray-100 rounded-lg text-gray-700 mt-0.5">
                <DollarSign className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Price Range & Presets</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Provides quick price pills (Under $100, $100–$250, $250–$500, $500+) and custom min/max inputs.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <input
                type="text"
                value={config.priceLabel}
                onChange={(e) => setConfig({ ...config, priceLabel: e.target.value })}
                placeholder="Price Label"
                className="px-2.5 py-1 text-xs border border-gray-200 rounded-lg w-36"
              />
              <button
                type="button"
                onClick={() => toggleFilter('enablePrice')}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${config.enablePrice ? 'bg-emerald-600' : 'bg-gray-200'
                  }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${config.enablePrice ? 'translate-x-5' : 'translate-x-0'
                    }`}
                />
              </button>
            </div>
          </div>

          {/* Brand / Vendor */}
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50/50 transition-colors">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-gray-100 rounded-lg text-gray-700 mt-0.5">
                <Store className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Brand / Vendor Filter</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Enables dropdown selection of manufacturers and designers present in the catalog.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <input
                type="text"
                value={config.vendorLabel}
                onChange={(e) => setConfig({ ...config, vendorLabel: e.target.value })}
                placeholder="Brand Label"
                className="px-2.5 py-1 text-xs border border-gray-200 rounded-lg w-36"
              />
              <button
                type="button"
                onClick={() => toggleFilter('enableVendor')}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${config.enableVendor ? 'bg-emerald-600' : 'bg-gray-200'
                  }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${config.enableVendor ? 'translate-x-5' : 'translate-x-0'
                    }`}
                />
              </button>
            </div>
          </div>

          {/* Material / Tag */}
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50/50 transition-colors">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-gray-100 rounded-lg text-gray-700 mt-0.5">
                <Tag className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Materials & Tags Filter</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Filter by product tags such as ceramic, leather, audio, or waterproof.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <input
                type="text"
                value={config.tagLabel}
                onChange={(e) => setConfig({ ...config, tagLabel: e.target.value })}
                placeholder="Tag Label"
                className="px-2.5 py-1 text-xs border border-gray-200 rounded-lg w-36"
              />
              <button
                type="button"
                onClick={() => toggleFilter('enableTags')}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${config.enableTags ? 'bg-emerald-600' : 'bg-gray-200'
                  }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${config.enableTags ? 'translate-x-5' : 'translate-x-0'
                    }`}
                />
              </button>
            </div>
          </div>

          {/* Sorting Menu */}
          <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50/50 transition-colors">
            <div className="flex items-start gap-3">
              <div className="p-2 bg-gray-100 rounded-lg text-gray-700 mt-0.5">
                <ArrowUpDown className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">Sorting Dropdown Menu</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Allows sorting by Price, Newest Arrivals, Featured, and Alphabetical.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <select
                value={config.defaultSort}
                onChange={(e) => setConfig({ ...config, defaultSort: e.target.value })}
                className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs font-medium text-gray-800"
              >
                <option value="featured">Default: Featured</option>
                <option value="price-asc">Default: Price Low to High</option>
                <option value="price-desc">Default: Price High to Low</option>
                <option value="date-desc">Default: Newest</option>
                <option value="alpha-asc">Default: Alphabetical</option>
              </select>

              <button
                type="button"
                onClick={() => toggleFilter('enableSort')}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${config.enableSort ? 'bg-emerald-600' : 'bg-gray-200'
                  }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${config.enableSort ? 'translate-x-5' : 'translate-x-0'
                    }`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* SPECIFIC PRODUCTS SELECTION MODAL */}
      {activeItemForProductPicker && activePickerItem && (
        <AdminPortal>
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] shadow-2xl flex flex-col overflow-hidden">
            <div className="p-5 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Select Specific Products for "{activePickerItem.label}"
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Check the products that should appear when a customer selects this custom filter.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveItemForProductPicker(null)}
                className="p-1.5 text-gray-400 hover:text-gray-900 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search Input inside modal */}
            <div className="p-4 border-b border-gray-100 bg-gray-50/50">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search catalog by product title or vendor..."
                  value={productSearchTerm}
                  onChange={(e) => setProductSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                />
              </div>
            </div>

            {/* Products List */}
            <div className="flex-1 overflow-y-auto p-4 divide-y divide-gray-100">
              {availableProducts
                .filter(
                  (p) =>
                    p.title.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
                    (p.vendor && p.vendor.toLowerCase().includes(productSearchTerm.toLowerCase()))
                )
                .map((product) => {
                  const isChecked = activePickerItem.productIds?.includes(product.id) || false;
                  const displayImg = product.featuredImage || product.images?.[0]?.url;
                  const price = product.variants?.[0]?.price;

                  return (
                    <div
                      key={product.id}
                      onClick={() =>
                        toggleProductSelection(
                          activeItemForProductPicker.groupId,
                          activeItemForProductPicker.itemId,
                          product.id
                        )
                      }
                      className="py-3 px-3 flex items-center justify-between hover:bg-gray-50 rounded-xl cursor-pointer transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gray-100 relative overflow-hidden shrink-0 border border-gray-200">
                          {displayImg ? (
                            <Image
                              src={displayImg}
                              alt={product.title}
                              fill
                              sizes="40px"
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-gray-400">
                              <Package className="w-4 h-4" />
                            </div>
                          )}
                        </div>

                        <div>
                          <p className="text-xs font-semibold text-gray-900">{product.title}</p>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-gray-500">
                            {product.vendor && <span>{product.vendor}</span>}
                            {price && <span className="font-semibold text-gray-900">${price}</span>}
                          </div>
                        </div>
                      </div>

                      <div
                        className={`w-5 h-5 rounded flex items-center justify-center border transition-colors ${isChecked
                          ? 'bg-emerald-700 border-emerald-700 text-white'
                          : 'border-gray-300 bg-white'
                          }`}
                      >
                        {isChecked && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </div>
                  );
                })}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-gray-100 bg-gray-50 flex items-center justify-between text-xs">
              <span className="font-semibold text-gray-700">
                {activePickerItem.productIds?.length || 0} products selected
              </span>

              <button
                type="button"
                onClick={() => setActiveItemForProductPicker(null)}
                className="px-4 py-2 bg-gray-900 text-white rounded-xl font-semibold text-xs"
              >
                Done Selecting
              </button>
            </div>
          </div>
        </div>
        </AdminPortal>
      )}
    </form>
  );
}
