'use client';

import React, { useState } from 'react';
import { Search, ChevronDown, ArrowUpDown, MoreHorizontal, X } from 'lucide-react';
import { AdminCard } from './AdminCard';
import { AdminEmptyState } from './AdminEmptyState';
import { AdminDropdown, DropdownItem } from './AdminDropdown';
import { AdminButton } from './AdminButton';

export interface Column<T> {
  key: string;
  header: React.ReactNode;
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  render?: (item: T, index: number) => React.ReactNode;
  className?: string;
}

export interface TabFilter {
  id: string;
  label: string;
  count?: number;
}

export interface BulkAction<T> {
  label: string;
  action: (selectedItems: T[]) => void | Promise<void>;
  destructive?: boolean;
  icon?: React.ReactNode;
}

export interface AdminDataTableProps<T> {
  items: T[];
  columns: Column<T>[];
  keyExtractor: (item: T) => string;
  title?: string;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  tabs?: TabFilter[];
  activeTab?: string;
  onTabChange?: (tabId: string) => void;
  filters?: React.ReactNode;
  bulkActions?: BulkAction<T>[];
  rowActions?: (item: T) => DropdownItem[];
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: React.ReactNode;
  isLoading?: boolean;
  pagination?: {
    currentPage: number;
    totalPages: number;
    totalCount: number;
    onPageChange: (page: number) => void;
  };
  className?: string;
}

export function AdminDataTable<T>({
  items,
  columns,
  keyExtractor,
  searchPlaceholder = 'Search...',
  searchValue,
  onSearchChange,
  tabs,
  activeTab,
  onTabChange,
  filters,
  bulkActions,
  rowActions,
  emptyTitle = 'No records found',
  emptyDescription = 'There are no items matching your criteria.',
  emptyAction,
  isLoading = false,
  pagination,
  className = '',
}: AdminDataTableProps<T>) {
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [internalSearch, setInternalSearch] = useState(searchValue || '');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearchChange) {
      onSearchChange(internalSearch);
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      const allKeys = new Set(items.map(keyExtractor));
      setSelectedKeys(allKeys);
    } else {
      setSelectedKeys(new Set());
    }
  };

  const handleSelectItem = (key: string) => {
    const next = new Set(selectedKeys);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    setSelectedKeys(next);
  };

  const selectedItems = items.filter((item) => selectedKeys.has(keyExtractor(item)));
  const allSelected = items.length > 0 && selectedKeys.size === items.length;
  const someSelected = selectedKeys.size > 0 && selectedKeys.size < items.length;

  return (
    <AdminCard padding="none" className={className}>
      {/* Tabs Row (Shopify style: All, Active, Draft...) */}
      {tabs && tabs.length > 0 && (
        <div className="border-b border-[#e1e3e5] px-4 pt-1 flex items-center gap-1 overflow-x-auto scrollbar-none">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange && onTabChange(tab.id)}
                className={`flex items-center gap-1.5 py-2.5 px-3 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                  isActive
                    ? 'border-neutral-900 text-[#202223]'
                    : 'border-transparent text-[#6d7175] hover:text-[#202223] hover:border-neutral-300'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      isActive
                        ? 'bg-neutral-900 text-white font-bold'
                        : 'bg-neutral-100 text-[#6d7175]'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="p-3 sm:p-4 border-b border-[#e1e3e5] flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={internalSearch}
            onChange={(e) => {
              setInternalSearch(e.target.value);
              if (onSearchChange) onSearchChange(e.target.value);
            }}
            placeholder={searchPlaceholder}
            className="w-full pl-9 pr-8 py-1.5 bg-[#f6f6f7] hover:bg-[#edeef0] focus:bg-white border border-transparent focus:border-neutral-300 rounded-lg text-xs text-[#202223] focus:outline-none transition-colors"
          />
          {internalSearch && (
            <button
              type="button"
              onClick={() => {
                setInternalSearch('');
                if (onSearchChange) onSearchChange('');
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </form>

        {/* Custom Filters Slot */}
        {filters && <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">{filters}</div>}
      </div>

      {/* Bulk Actions Banner (appears when rows are checked) */}
      {selectedKeys.size > 0 && bulkActions && bulkActions.length > 0 && (
        <div className="bg-neutral-900 text-white px-4 py-2.5 flex items-center justify-between text-xs animate-in fade-in">
          <div className="flex items-center gap-3">
            <span className="font-semibold">{selectedKeys.size} item(s) selected</span>
            <button
              type="button"
              onClick={() => setSelectedKeys(new Set())}
              className="text-neutral-400 hover:text-white underline text-[11px]"
            >
              Deselect all
            </button>
          </div>

          <div className="flex items-center gap-2">
            {bulkActions.map((ba, idx) => (
              <AdminButton
                key={idx}
                size="sm"
                variant={ba.destructive ? 'destructive' : 'secondary'}
                onClick={() => ba.action(selectedItems)}
                icon={ba.icon}
              >
                {ba.label}
              </AdminButton>
            ))}
          </div>
        </div>
      )}

      {/* Table Content */}
      {isLoading ? (
        <div className="py-16 text-center text-xs text-neutral-500">Loading data...</div>
      ) : items.length === 0 ? (
        <AdminEmptyState
          title={emptyTitle}
          description={emptyDescription}
          primaryAction={emptyAction}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[#fcfcfc] text-[#6d7175] font-semibold border-b border-[#e1e3e5]">
              <tr>
                {bulkActions && bulkActions.length > 0 && (
                  <th className="w-10 py-3 px-4">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      ref={(input) => {
                        if (input) input.indeterminate = someSelected;
                      }}
                      onChange={handleSelectAll}
                      className="rounded border-[#c9cccf] text-neutral-900 focus:ring-neutral-900 cursor-pointer"
                    />
                  </th>
                )}
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`py-3 px-4 text-[11px] font-semibold uppercase tracking-wider ${
                      col.align === 'right'
                        ? 'text-right'
                        : col.align === 'center'
                        ? 'text-center'
                        : 'text-left'
                    } ${col.className || ''}`}
                  >
                    {col.header}
                  </th>
                ))}
                {rowActions && <th className="w-10 py-3 px-4 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e1e3e5]">
              {items.map((item, index) => {
                const key = keyExtractor(item);
                const isSelected = selectedKeys.has(key);

                return (
                  <tr
                    key={key}
                    className={`hover:bg-[#f6f6f7]/80 transition-colors ${
                      isSelected ? 'bg-neutral-50/80' : ''
                    }`}
                  >
                    {bulkActions && bulkActions.length > 0 && (
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectItem(key)}
                          className="rounded border-[#c9cccf] text-neutral-900 focus:ring-neutral-900 cursor-pointer"
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`py-3 px-4 ${
                          col.align === 'right'
                            ? 'text-right'
                            : col.align === 'center'
                            ? 'text-center'
                            : 'text-left'
                        } ${col.className || ''}`}
                      >
                        {col.render ? col.render(item, index) : (item as any)[col.key]}
                      </td>
                    ))}
                    {rowActions && (
                      <td className="py-3 px-4 text-right">
                        <AdminDropdown
                          trigger={
                            <button
                              type="button"
                              className="p-1 text-neutral-400 hover:text-neutral-700 rounded hover:bg-neutral-200/60"
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </button>
                          }
                          align="right"
                          items={rowActions(item)}
                        />
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Footer */}
      {pagination && pagination.totalPages > 1 && (
        <div className="p-3 sm:p-4 border-t border-[#e1e3e5] bg-[#fafafa] flex items-center justify-between text-xs text-[#6d7175]">
          <span>
            Page {pagination.currentPage} of {pagination.totalPages} ({pagination.totalCount} items)
          </span>
          <div className="flex items-center gap-2">
            <AdminButton
              size="sm"
              variant="secondary"
              disabled={pagination.currentPage <= 1}
              onClick={() => pagination.onPageChange(pagination.currentPage - 1)}
            >
              Previous
            </AdminButton>
            <AdminButton
              size="sm"
              variant="secondary"
              disabled={pagination.currentPage >= pagination.totalPages}
              onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
            >
              Next
            </AdminButton>
          </div>
        </div>
      )}
    </AdminCard>
  );
}

export default AdminDataTable;
