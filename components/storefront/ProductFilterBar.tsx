'use client';

import React, { useState, useTransition } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { Filter, X, SlidersHorizontal, ArrowUpDown, Check, ChevronDown, Sparkles, Layers } from 'lucide-react';
import { StoreFilterConfig } from '@/types/filters';

interface ProductFilterBarProps {
  totalCount: number;
  availableVendors: string[];
  availableTags: string[];
  minPriceLimit?: number;
  maxPriceLimit?: number;
  filterConfig?: StoreFilterConfig;
}

export default function ProductFilterBar({
  totalCount,
  availableVendors = [],
  availableTags = [],
  minPriceLimit = 0,
  maxPriceLimit = 1000,
  filterConfig = {
    enableAvailability: true,
    enablePrice: true,
    enableVendor: true,
    enableTags: true,
    enableSort: true,
    defaultSort: 'featured',
    vendorLabel: 'Brand & Designer',
    tagLabel: 'Materials & Style',
    priceLabel: 'Price Range',
    customFilterGroups: [],
  },
}: ProductFilterBarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  // Mobile drawer open state
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Active filter params
  const currentSort = searchParams.get('sort') || filterConfig?.defaultSort || 'featured';
  const currentInStock = searchParams.get('inStock') === 'true';
  const currentMinPrice = searchParams.get('minPrice') || '';
  const currentMaxPrice = searchParams.get('maxPrice') || '';
  const currentVendor = searchParams.get('vendor') || '';
  const currentTag = searchParams.get('tag') || '';
  const currentCustomFilter = searchParams.get('customFilter') || '';

  // Local state for price inputs
  const [minPriceInput, setMinPriceInput] = useState(currentMinPrice);
  const [maxPriceInput, setMaxPriceInput] = useState(currentMaxPrice);

  // Find active custom filter item
  const activeCustomFilterItem = filterConfig?.customFilterGroups
    ?.flatMap((g) => g.items)
    ?.find((item) => item.id === currentCustomFilter);

  // Calculate active filter count
  let activeFilterCount = 0;
  if (currentInStock) activeFilterCount++;
  if (currentMinPrice || currentMaxPrice) activeFilterCount++;
  if (currentVendor) activeFilterCount++;
  if (currentTag) activeFilterCount++;
  if (currentCustomFilter) activeFilterCount++;

  const updateFilters = (newParams: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(newParams).forEach(([key, val]) => {
      if (val === null || val === '') {
        params.delete(key);
      } else {
        params.set(key, val);
      }
    });

    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handleApplyPrice = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters({
      minPrice: minPriceInput || null,
      maxPrice: maxPriceInput || null,
    });
  };

  const handlePricePreset = (min: string | null, max: string | null) => {
    setMinPriceInput(min || '');
    setMaxPriceInput(max || '');
    updateFilters({
      minPrice: min,
      maxPrice: max,
    });
  };

  const clearAllFilters = () => {
    setMinPriceInput('');
    setMaxPriceInput('');
    const params = new URLSearchParams();
    const q = searchParams.get('q');
    if (q) params.set('q', q);
    startTransition(() => {
      router.push(`${pathname}${params.toString() ? '?' + params.toString() : ''}`);
    });
  };

  const hasCustomFilterGroups =
    filterConfig?.customFilterGroups && filterConfig.customFilterGroups.length > 0;

  return (
    <div className="mb-8 space-y-4">
      {/* 1. CUSTOM FILTERS BAR (Collections & Specific Product Selections) */}
      {hasCustomFilterGroups && (
        <div className="space-y-3 p-4 bg-gradient-to-r from-gray-50/80 to-white border border-gray-200/90 rounded-2xl shadow-2xs">
          {filterConfig.customFilterGroups.map((group) => (
            <div key={group.id} className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5 mr-2">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                {group.name}:
              </span>

              {/* "All" chip */}
              <button
                type="button"
                onClick={() => updateFilters({ customFilter: null })}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                  !currentCustomFilter
                    ? 'bg-black text-white border-black font-semibold shadow-2xs'
                    : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300 hover:text-black'
                }`}
              >
                All Objects
              </button>

              {/* Group items (Collections or Specific Products or Tags) */}
              {group.items.map((item) => {
                const isSelected = currentCustomFilter === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      updateFilters({ customFilter: isSelected ? null : item.id })
                    }
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-emerald-900 text-white border-emerald-900 font-semibold shadow-2xs'
                        : 'bg-white text-gray-700 border-gray-200 hover:border-gray-400 hover:bg-gray-50'
                    }`}
                  >
                    {item.type === 'collection' && <Layers className="w-3 h-3 text-emerald-400" />}
                    {item.label}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {/* 2. STANDARD FILTER TOOLBAR */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-white border border-gray-200/80 rounded-2xl shadow-xs">
        {/* Left Side: Filter summary & quick toggles */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Mobile trigger */}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="sm:hidden inline-flex items-center gap-1.5 px-3.5 py-2 bg-gray-900 text-white rounded-xl text-xs font-medium"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
          </button>

          {/* Desktop Filter Pills */}
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 mr-1 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5" /> Filters:
            </span>

            {/* In Stock Toggle */}
            {filterConfig.enableAvailability !== false && (
              <button
                type="button"
                onClick={() => updateFilters({ inStock: currentInStock ? null : 'true' })}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                  currentInStock
                    ? 'bg-black text-white border-black'
                    : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${currentInStock ? 'bg-emerald-400' : 'bg-gray-400'}`} />
                In Stock Only
              </button>
            )}

            {/* Quick Price Presets */}
            {filterConfig.enablePrice !== false && (
              <div className="flex items-center gap-1 bg-gray-50 p-1 rounded-full border border-gray-200/80 text-xs">
                <button
                  type="button"
                  onClick={() => handlePricePreset('0', '100')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    currentMinPrice === '0' && currentMaxPrice === '100'
                      ? 'bg-white shadow-xs text-black font-semibold'
                      : 'text-gray-500 hover:text-black'
                  }`}
                >
                  Under $100
                </button>
                <button
                  type="button"
                  onClick={() => handlePricePreset('100', '250')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    currentMinPrice === '100' && currentMaxPrice === '250'
                      ? 'bg-white shadow-xs text-black font-semibold'
                      : 'text-gray-500 hover:text-black'
                  }`}
                >
                  $100 – $250
                </button>
                <button
                  type="button"
                  onClick={() => handlePricePreset('250', '500')}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    currentMinPrice === '250' && currentMaxPrice === '500'
                      ? 'bg-white shadow-xs text-black font-semibold'
                      : 'text-gray-500 hover:text-black'
                  }`}
                >
                  $250 – $500
                </button>
                <button
                  type="button"
                  onClick={() => handlePricePreset('500', null)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                    currentMinPrice === '500' && !currentMaxPrice
                      ? 'bg-white shadow-xs text-black font-semibold'
                      : 'text-gray-500 hover:text-black'
                  }`}
                >
                  $500+
                </button>
              </div>
            )}

            {/* Vendor Dropdown */}
            {filterConfig.enableVendor !== false && availableVendors.length > 0 && (
              <select
                value={currentVendor}
                onChange={(e) => updateFilters({ vendor: e.target.value || null })}
                className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-full text-xs font-medium text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-1 focus:ring-black"
              >
                <option value="">{filterConfig.vendorLabel || 'All Brands / Vendors'}</option>
                {availableVendors.map((vendor) => (
                  <option key={vendor} value={vendor}>
                    {vendor}
                  </option>
                ))}
              </select>
            )}

            {/* Tag / Material Dropdown */}
            {filterConfig.enableTags !== false && availableTags.length > 0 && (
              <select
                value={currentTag}
                onChange={(e) => updateFilters({ tag: e.target.value || null })}
                className="px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-full text-xs font-medium text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-1 focus:ring-black"
              >
                <option value="">{filterConfig.tagLabel || 'All Materials & Tags'}</option>
                {availableTags.map((tag) => (
                  <option key={tag} value={tag}>
                    {tag}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Right Side: Total Count & Sort By */}
        <div className="flex items-center gap-3 ml-auto">
          <span className="text-xs text-gray-500 hidden md:inline">
            <span className="font-semibold text-gray-900">{totalCount}</span> {totalCount === 1 ? 'object' : 'objects'}
          </span>

          {filterConfig.enableSort !== false && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="sort-select" className="text-xs font-medium text-gray-500 hidden sm:inline">
                Sort:
              </label>
              <div className="relative">
                <select
                  id="sort-select"
                  value={currentSort}
                  onChange={(e) => updateFilters({ sort: e.target.value })}
                  className="appearance-none pl-3 pr-8 py-1.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-gray-900 hover:bg-gray-100 focus:outline-none focus:ring-1 focus:ring-black cursor-pointer"
                >
                  <option value="featured">Featured</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="price-desc">Price: High to Low</option>
                  <option value="date-desc">Newest Arrivals</option>
                  <option value="alpha-asc">Alphabetical (A–Z)</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Custom Price Range Row & Active Filter Badges */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        {/* Custom Price Input form */}
        {filterConfig.enablePrice !== false && (
          <form onSubmit={handleApplyPrice} className="hidden sm:flex items-center gap-2">
            <span className="text-gray-400">Custom Price ($):</span>
            <input
              type="number"
              min={0}
              placeholder="Min"
              value={minPriceInput}
              onChange={(e) => setMinPriceInput(e.target.value)}
              className="w-20 px-2.5 py-1 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-black"
            />
            <span className="text-gray-400">–</span>
            <input
              type="number"
              min={0}
              placeholder="Max"
              value={maxPriceInput}
              onChange={(e) => setMaxPriceInput(e.target.value)}
              className="w-20 px-2.5 py-1 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-black"
            />
            <button
              type="submit"
              className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium rounded-lg transition-colors"
            >
              Apply
            </button>
          </form>
        )}

        {/* Active Filter Pills Bar */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <span className="text-gray-400 text-[11px]">Applied filters:</span>

            {/* Custom Filter Active Badge */}
            {currentCustomFilter && activeCustomFilterItem && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 text-[11px] font-semibold border border-emerald-300">
                <Sparkles className="w-3 h-3 text-emerald-700" />
                {activeCustomFilterItem.label}
                <button
                  type="button"
                  onClick={() => updateFilters({ customFilter: null })}
                  className="hover:text-black ml-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {currentInStock && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-800 text-[11px] font-medium">
                In Stock Only
                <button
                  type="button"
                  onClick={() => updateFilters({ inStock: null })}
                  className="hover:text-black"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {(currentMinPrice || currentMaxPrice) && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-800 text-[11px] font-medium">
                Price: ${currentMinPrice || '0'} – ${currentMaxPrice || '∞'}
                <button
                  type="button"
                  onClick={() => handlePricePreset(null, null)}
                  className="hover:text-black"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {currentVendor && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-800 text-[11px] font-medium">
                Brand: {currentVendor}
                <button
                  type="button"
                  onClick={() => updateFilters({ vendor: null })}
                  className="hover:text-black"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            {currentTag && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-800 text-[11px] font-medium">
                Tag: {currentTag}
                <button
                  type="button"
                  onClick={() => updateFilters({ tag: null })}
                  className="hover:text-black"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}

            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs text-red-600 hover:text-red-700 font-medium underline ml-1"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Mobile Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex sm:hidden">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
            onClick={() => setMobileFiltersOpen(false)}
          />

          <div className="relative ml-auto w-full max-w-xs bg-white h-full shadow-2xl p-6 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-gray-100">
                <h3 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4" /> Filter Products
                </h3>
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="p-1.5 text-gray-400 hover:text-gray-900"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Custom Filter Groups on Mobile */}
              {hasCustomFilterGroups && (
                <div className="space-y-3 pb-4 border-b border-gray-100">
                  {filterConfig.customFilterGroups.map((group) => (
                    <div key={group.id} className="space-y-2">
                      <span className="text-xs font-bold text-gray-700 uppercase tracking-wider block">
                        {group.name}
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            updateFilters({ customFilter: null });
                            setMobileFiltersOpen(false);
                          }}
                          className={`px-3 py-1 rounded-full text-xs ${
                            !currentCustomFilter ? 'bg-black text-white font-semibold' : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          All
                        </button>
                        {group.items.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              updateFilters({
                                customFilter: currentCustomFilter === item.id ? null : item.id,
                              });
                              setMobileFiltersOpen(false);
                            }}
                            className={`px-3 py-1 rounded-full text-xs ${
                              currentCustomFilter === item.id
                                ? 'bg-emerald-900 text-white font-semibold'
                                : 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* In Stock */}
              {filterConfig.enableAvailability !== false && (
                <div>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={currentInStock}
                      onChange={(e) => updateFilters({ inStock: e.target.checked ? 'true' : null })}
                      className="w-4 h-4 rounded border-gray-300 text-black focus:ring-black"
                    />
                    <span className="text-sm font-medium text-gray-900">In Stock Objects Only</span>
                  </label>
                </div>
              )}

              {/* Price Ranges */}
              {filterConfig.enablePrice !== false && (
                <div className="space-y-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Price Range
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handlePricePreset('0', '100')}
                      className={`p-2 rounded-lg border text-xs font-medium text-center ${
                        currentMinPrice === '0' && currentMaxPrice === '100'
                          ? 'bg-black text-white border-black'
                          : 'border-gray-200'
                      }`}
                    >
                      Under $100
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePricePreset('100', '250')}
                      className={`p-2 rounded-lg border text-xs font-medium text-center ${
                        currentMinPrice === '100' && currentMaxPrice === '250'
                          ? 'bg-black text-white border-black'
                          : 'border-gray-200'
                      }`}
                    >
                      $100 – $250
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePricePreset('250', '500')}
                      className={`p-2 rounded-lg border text-xs font-medium text-center ${
                        currentMinPrice === '250' && currentMaxPrice === '500'
                          ? 'bg-black text-white border-black'
                          : 'border-gray-200'
                      }`}
                    >
                      $250 – $500
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePricePreset('500', null)}
                      className={`p-2 rounded-lg border text-xs font-medium text-center ${
                        currentMinPrice === '500' && !currentMaxPrice
                          ? 'bg-black text-white border-black'
                          : 'border-gray-200'
                      }`}
                    >
                      $500+
                    </button>
                  </div>
                </div>
              )}

              {/* Brands */}
              {filterConfig.enableVendor !== false && availableVendors.length > 0 && (
                <div className="space-y-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                    {filterConfig.vendorLabel || 'Brands & Designers'}
                  </span>
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => updateFilters({ vendor: null })}
                      className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium ${
                        !currentVendor ? 'bg-gray-100 text-black font-semibold' : 'text-gray-600'
                      }`}
                    >
                      All Brands
                    </button>
                    {availableVendors.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => updateFilters({ vendor: v })}
                        className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium ${
                          currentVendor === v ? 'bg-gray-100 text-black font-semibold' : 'text-gray-600'
                        }`}
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-6 border-t border-gray-100 space-y-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="w-full py-3 bg-gray-900 text-white rounded-xl text-xs font-semibold uppercase tracking-wider"
              >
                Show Results ({totalCount})
              </button>
              {activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearAllFilters();
                    setMobileFiltersOpen(false);
                  }}
                  className="w-full py-2 text-center text-xs text-gray-500 hover:text-black font-medium"
                >
                  Clear all filters
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
