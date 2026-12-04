'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  FilterX,
  History,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  AdminBadge,
  AdminButton,
  AdminCard,
  AdminModal,
  AdminPageHeader,
} from '@/components/admin/ui';
import { useAdminToast } from '@/components/admin/ui/AdminToast';
import type {
  AuditLogFilterOptions,
  PlatformAuditLogItem,
  PlatformAuditLogsResult,
} from '@/lib/platformAuditLogs';

interface PlatformAuditLogsClientProps {
  initialResult: PlatformAuditLogsResult;
  filterOptions: AuditLogFilterOptions;
}

interface AuditFiltersState {
  search: string;
  storeId: string;
  action: string;
  entityType: string;
  dateFrom: string;
  dateTo: string;
  page: number;
  pageSize: number;
}

const DEFAULT_FILTERS: AuditFiltersState = {
  search: '',
  storeId: 'ALL',
  action: 'ALL',
  entityType: 'ALL',
  dateFrom: '',
  dateTo: '',
  page: 1,
  pageSize: 25,
};

function getActionTone(
  action: string
): 'success' | 'critical' | 'attention' | 'info' | 'neutral' {
  const upper = action.toUpperCase();
  if (
    upper.includes('SUSPEND') ||
    upper.includes('REJECT') ||
    upper.includes('DELETE') ||
    upper.includes('FAIL') ||
    upper.includes('VOID') ||
    upper.includes('EXPIRE')
  ) {
    return 'critical';
  }
  if (
    upper.includes('APPROVE') ||
    upper.includes('UNSUSPEND') ||
    upper.includes('ACTIVATE') ||
    upper.includes('PAID') ||
    upper.includes('CREATE')
  ) {
    return 'success';
  }
  if (upper.includes('PAST_DUE') || upper.includes('OVERDUE') || upper.includes('UPDATE')) {
    return 'attention';
  }
  if (upper.includes('LOGIN') || upper.includes('VIEW')) {
    return 'info';
  }
  return 'neutral';
}

function formatJsonDetails(details: string | null): string {
  if (!details) return '';
  try {
    return JSON.stringify(JSON.parse(details), null, 2);
  } catch {
    return details;
  }
}

function getVisiblePageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }

  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);

  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export default function PlatformAuditLogsClient({
  initialResult,
  filterOptions,
}: PlatformAuditLogsClientProps) {
  const { showToast } = useAdminToast();
  const [result, setResult] = useState<PlatformAuditLogsResult>(initialResult);
  const [filters, setFilters] = useState<AuditFiltersState>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedLog, setSelectedLog] = useState<PlatformAuditLogItem | null>(null);
  const hasMountedRef = useRef(false);

  const fetchLogs = useCallback(
    async (nextFilters: AuditFiltersState) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (nextFilters.search.trim()) params.set('search', nextFilters.search.trim());
        if (nextFilters.storeId !== 'ALL') params.set('storeId', nextFilters.storeId);
        if (nextFilters.action !== 'ALL') params.set('action', nextFilters.action);
        if (nextFilters.entityType !== 'ALL') params.set('entityType', nextFilters.entityType);
        if (nextFilters.dateFrom) params.set('dateFrom', nextFilters.dateFrom);
        if (nextFilters.dateTo) params.set('dateTo', nextFilters.dateTo);
        params.set('page', String(nextFilters.page));
        params.set('pageSize', String(nextFilters.pageSize));

        const res = await fetch(`/api/platform/audit-logs?${params.toString()}`, {
          cache: 'no-store',
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Failed to load audit logs');
        }

        setResult({
          logs: data.logs || [],
          totalCount: data.totalCount ?? 0,
          page: data.page ?? nextFilters.page,
          pageSize: data.pageSize ?? nextFilters.pageSize,
          totalPages: data.totalPages ?? 1,
        });
      } catch (err: any) {
        showToast(err.message || 'Failed to fetch audit logs', 'error');
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  // Debounce search text changes
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    const timer = setTimeout(() => {
      setFilters((prev) => {
        if (prev.search === searchInput) return prev;
        const next = { ...prev, search: searchInput, page: 1 };
        void fetchLogs(next);
        return next;
      });
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, fetchLogs]);

  const updateFilter = <K extends keyof AuditFiltersState>(
    key: K,
    value: AuditFiltersState[K],
    resetPage = true
  ) => {
    const next: AuditFiltersState = {
      ...filters,
      [key]: value,
      page: resetPage ? 1 : filters.page,
    };
    setFilters(next);
    void fetchLogs(next);
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setFilters(DEFAULT_FILTERS);
    void fetchLogs(DEFAULT_FILTERS);
  };

  const hasActiveFilters = useMemo(() => {
    return (
      searchInput.trim() !== '' ||
      filters.storeId !== 'ALL' ||
      filters.action !== 'ALL' ||
      filters.entityType !== 'ALL' ||
      filters.dateFrom !== '' ||
      filters.dateTo !== ''
    );
  }, [searchInput, filters]);

  const pageNumbers = useMemo(
    () => getVisiblePageNumbers(result.page, result.totalPages),
    [result.page, result.totalPages]
  );

  const rangeStart = result.totalCount === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const rangeEnd = Math.min(result.totalCount, result.page * result.pageSize);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Audit Logs"
        subtitle="Inspect governance actions, billing events, staff activity, and tenant mutations across the platform."
        badge={
          <AdminBadge tone="neutral" size="sm">
            <History className="w-3 h-3" />
            {result.totalCount.toLocaleString()} event{result.totalCount === 1 ? '' : 's'}
          </AdminBadge>
        }
        primaryAction={
          <AdminButton
            type="button"
            variant="secondary"
            size="sm"
            loading={loading}
            onClick={() => fetchLogs(filters)}
            icon={<RefreshCw className="w-3.5 h-3.5" />}
          >
            Refresh
          </AdminButton>
        }
      />

      {/* Filters Card */}
      <AdminCard padding="sm">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Search */}
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-[#6d7175] mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8A8A8A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Action, actor, email, store, entity ID, or details..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#e1e3e5] rounded-lg text-[#202223] placeholder:text-[#8A8A8A] focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>
          </div>

          {/* Store Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-[#6d7175] mb-1">
              Store
            </label>
            <select
              value={filters.storeId}
              onChange={(e) => updateFilter('storeId', e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#e1e3e5] rounded-lg text-[#202223]"
            >
              <option value="ALL">All Stores</option>
              {filterOptions.stores.map((store) => (
                <option key={store.id} value={store.id}>
                  {store.name} (/{store.slug})
                </option>
              ))}
            </select>
          </div>

          {/* Action Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-[#6d7175] mb-1">
              Action
            </label>
            <select
              value={filters.action}
              onChange={(e) => updateFilter('action', e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#e1e3e5] rounded-lg text-[#202223]"
            >
              <option value="ALL">All Actions</option>
              {filterOptions.actions.map((act) => (
                <option key={act} value={act}>
                  {act}
                </option>
              ))}
            </select>
          </div>

          {/* Entity Type Filter */}
          <div>
            <label className="block text-[11px] font-semibold text-[#6d7175] mb-1">
              Entity Type
            </label>
            <select
              value={filters.entityType}
              onChange={(e) => updateFilter('entityType', e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#e1e3e5] rounded-lg text-[#202223]"
            >
              <option value="ALL">All Entities</option>
              {filterOptions.entityTypes.map((entity) => (
                <option key={entity} value={entity}>
                  {entity}
                </option>
              ))}
            </select>
          </div>

          {/* Page Size */}
          <div>
            <label className="block text-[11px] font-semibold text-[#6d7175] mb-1">
              Per Page
            </label>
            <select
              value={filters.pageSize}
              onChange={(e) => updateFilter('pageSize', Number(e.target.value))}
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#e1e3e5] rounded-lg text-[#202223]"
            >
              {[10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size} rows
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date Range + Clear Filters */}
        <div className="mt-3 pt-3 border-t border-[#e1e3e5] flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#6d7175] mb-1">
                From Date
              </label>
              <input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => updateFilter('dateFrom', e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-[#e1e3e5] rounded-lg text-[#202223]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#6d7175] mb-1">
                To Date
              </label>
              <input
                type="date"
                value={filters.dateTo}
                onChange={(e) => updateFilter('dateTo', e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white border border-[#e1e3e5] rounded-lg text-[#202223]"
              />
            </div>
          </div>

          {hasActiveFilters && (
            <AdminButton
              type="button"
              variant="tertiary"
              size="sm"
              onClick={handleResetFilters}
              icon={<FilterX className="w-3.5 h-3.5" />}
            >
              Clear filters
            </AdminButton>
          )}
        </div>
      </AdminCard>

      {/* Audit Logs Table */}
      <AdminCard padding="none">
        {result.logs.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <History className="w-7 h-7 text-[#8A8A8A] mx-auto" />
            <p className="text-sm font-semibold text-[#202223]">
              {loading ? 'Loading audit logs...' : 'No audit logs match these filters'}
            </p>
            <p className="text-xs text-[#6d7175]">
              Try adjusting your search query, date range, store, or action filters.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e1e3e5] bg-[#fbfbfb] text-[11px] font-semibold uppercase tracking-wider text-[#6d7175]">
                  <th className="py-2.5 px-4">Timestamp</th>
                  <th className="py-2.5 px-4">Store</th>
                  <th className="py-2.5 px-4">Actor</th>
                  <th className="py-2.5 px-4">Action</th>
                  <th className="py-2.5 px-4">Entity</th>
                  <th className="py-2.5 px-4">Details</th>
                  <th className="py-2.5 px-4 text-right">Inspect</th>
                </tr>
              </thead>
              <tbody
                className={`divide-y divide-[#e1e3e5] text-xs transition-opacity ${
                  loading ? 'opacity-60' : 'opacity-100'
                }`}
              >
                {result.logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#fafafa] transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap text-[#4a4d50] tabular-nums">
                      <div className="font-medium text-[#202223]">
                        {new Date(log.createdAt).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </div>
                      <div className="text-[11px] text-[#8A8A8A]">
                        {new Date(log.createdAt).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <Link
                        href={`/platform/stores/${log.store.id}`}
                        className="font-semibold text-[#202223] hover:underline block"
                      >
                        {log.store.name}
                      </Link>
                      <span className="text-[11px] font-mono text-[#6d7175]">
                        /{log.store.slug}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-medium text-[#202223] flex items-center gap-1.5">
                        <span>{log.userName || log.user?.name || 'System'}</span>
                        {log.user?.isSuperAdmin && (
                          <AdminBadge tone="info" size="sm">
                            Super
                          </AdminBadge>
                        )}
                      </div>
                      {log.user?.email && (
                        <div className="text-[11px] text-[#6d7175]">{log.user.email}</div>
                      )}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <AdminBadge tone={getActionTone(log.action)} size="sm">
                        <span className="font-mono">{log.action}</span>
                      </AdminBadge>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-medium text-[#202223]">{log.entityType}</div>
                      {log.entityId && (
                        <div
                          className="text-[11px] font-mono text-[#6d7175] max-w-[140px] truncate"
                          title={log.entityId}
                        >
                          {log.entityId}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-4 max-w-[260px]">
                      {log.details ? (
                        <code className="block truncate text-[11px] font-mono text-[#4a4d50] bg-[#f6f6f7] px-2 py-1 rounded">
                          {log.details}
                        </code>
                      ) : (
                        <span className="text-[#8A8A8A]">—</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <AdminButton
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedLog(log)}
                        icon={<Eye className="w-3.5 h-3.5" />}
                      >
                        View
                      </AdminButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-[#e1e3e5] bg-[#fbfbfb] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#6d7175]">
          <div>
            Showing <span className="font-semibold text-[#202223]">{rangeStart}</span>
            &ndash;
            <span className="font-semibold text-[#202223]">{rangeEnd}</span> of{' '}
            <span className="font-semibold text-[#202223]">
              {result.totalCount.toLocaleString()}
            </span>{' '}
            log{result.totalCount === 1 ? '' : 's'} (Page {result.page} of {result.totalPages})
          </div>

          <div className="flex items-center gap-1 flex-wrap">
            <AdminButton
              type="button"
              variant="secondary"
              size="sm"
              disabled={loading || result.page <= 1}
              onClick={() => updateFilter('page', 1, false)}
              icon={<ChevronsLeft className="w-3.5 h-3.5" />}
            >
              First
            </AdminButton>
            <AdminButton
              type="button"
              variant="secondary"
              size="sm"
              disabled={loading || result.page <= 1}
              onClick={() => updateFilter('page', result.page - 1, false)}
              icon={<ChevronLeft className="w-3.5 h-3.5" />}
            >
              Prev
            </AdminButton>

            {pageNumbers.map((item, idx) =>
              item === 'ellipsis' ? (
                <span key={`ellipsis-${idx}`} className="px-2 text-[#8A8A8A]">
                  &hellip;
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  disabled={loading}
                  onClick={() => updateFilter('page', item, false)}
                  className={`min-w-[30px] h-7 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    item === result.page
                      ? 'bg-neutral-900 text-white'
                      : 'bg-white border border-[#e1e3e5] text-[#202223] hover:bg-neutral-100'
                  }`}
                >
                  {item}
                </button>
              )
            )}

            <AdminButton
              type="button"
              variant="secondary"
              size="sm"
              disabled={loading || result.page >= result.totalPages}
              onClick={() => updateFilter('page', result.page + 1, false)}
              icon={<ChevronRight className="w-3.5 h-3.5" />}
            >
              Next
            </AdminButton>
            <AdminButton
              type="button"
              variant="secondary"
              size="sm"
              disabled={loading || result.page >= result.totalPages}
              onClick={() => updateFilter('page', result.totalPages, false)}
              icon={<ChevronsRight className="w-3.5 h-3.5" />}
            >
              Last
            </AdminButton>
          </div>
        </div>
      </AdminCard>

      {/* Log Detail Modal */}
      <AdminModal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        title={selectedLog ? selectedLog.action : 'Audit Log Entry'}
        subtitle={
          selectedLog
            ? `${new Date(selectedLog.createdAt).toLocaleString('en-US', {
                dateStyle: 'medium',
                timeStyle: 'medium',
              })}`
            : undefined
        }
        size="lg"
        footer={
          <AdminButton type="button" variant="secondary" onClick={() => setSelectedLog(null)}>
            Close
          </AdminButton>
        }
      >
        {selectedLog && (
          <div className="space-y-4">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#fbfbfb] border border-[#e1e3e5] rounded-xl p-3.5 text-xs">
              <div>
                <dt className="text-[11px] font-semibold text-[#6d7175]">Store</dt>
                <dd className="mt-0.5 font-medium text-[#202223]">
                  <Link
                    href={`/platform/stores/${selectedLog.store.id}`}
                    className="hover:underline"
                    onClick={() => setSelectedLog(null)}
                  >
                    {selectedLog.store.name} (/{selectedLog.store.slug})
                  </Link>
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold text-[#6d7175]">Actor</dt>
                <dd className="mt-0.5 font-medium text-[#202223]">
                  {selectedLog.userName || selectedLog.user?.name || 'System'}
                  {selectedLog.user?.email ? ` (${selectedLog.user.email})` : ''}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold text-[#6d7175]">Entity Type</dt>
                <dd className="mt-0.5 font-mono text-[#202223]">{selectedLog.entityType}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold text-[#6d7175]">Entity ID</dt>
                <dd className="mt-0.5 font-mono text-[#202223] break-all">
                  {selectedLog.entityId || '—'}
                </dd>
              </div>
            </dl>

            <div>
              <h4 className="text-xs font-semibold text-[#202223] mb-1.5">Event Details</h4>
              {selectedLog.details ? (
                <pre className="text-xs font-mono bg-neutral-950 text-neutral-100 rounded-xl p-3.5 overflow-x-auto max-h-80">
                  {formatJsonDetails(selectedLog.details)}
                </pre>
              ) : (
                <p className="text-xs text-[#6d7175] italic">
                  No additional JSON payload was recorded for this action.
                </p>
              )}
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  );
}
