import prisma from '@/lib/database/prisma';
import { Prisma } from '@prisma/client';

export interface PlatformAuditLogItem {
  id: string;
  storeId: string;
  store: {
    id: string;
    name: string;
    slug: string;
  };
  userId: string | null;
  userName: string | null;
  user: {
    id: string;
    name: string;
    email: string;
    isSuperAdmin: boolean;
  } | null;
  action: string;
  entityType: string;
  entityId: string | null;
  details: string | null;
  createdAt: string;
}

export interface PlatformAuditLogsQuery {
  search?: string;
  storeId?: string;
  action?: string;
  entityType?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}

export interface PlatformAuditLogsResult {
  logs: PlatformAuditLogItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface AuditLogFilterOptions {
  actions: string[];
  entityTypes: string[];
  stores: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
}

const ALLOWED_PAGE_SIZES = new Set([10, 25, 50, 100]);

function clampPageSize(raw?: number): number {
  if (raw && ALLOWED_PAGE_SIZES.has(raw)) {
    return raw;
  }
  return 25;
}

function parseDateBoundary(value: string | undefined, endOfDay: boolean): Date | undefined {
  if (!value || !value.trim()) return undefined;
  const trimmed = value.trim();
  const suffix = endOfDay ? 'T23:59:59.999Z' : 'T00:00:00.000Z';
  const parsed = new Date(trimmed.includes('T') ? trimmed : `${trimmed}${suffix}`);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed;
}

export function buildAuditLogWhere(
  query: PlatformAuditLogsQuery
): Prisma.AuditLogWhereInput {
  const where: Prisma.AuditLogWhereInput = {};

  if (query.storeId && query.storeId !== 'ALL') {
    where.storeId = query.storeId;
  }

  if (query.action && query.action !== 'ALL') {
    where.action = query.action;
  }

  if (query.entityType && query.entityType !== 'ALL') {
    where.entityType = query.entityType;
  }

  const fromDate = parseDateBoundary(query.dateFrom, false);
  const toDate = parseDateBoundary(query.dateTo, true);
  if (fromDate || toDate) {
    where.createdAt = {
      ...(fromDate ? { gte: fromDate } : {}),
      ...(toDate ? { lte: toDate } : {}),
    };
  }

  const search = query.search?.trim();
  if (search) {
    where.OR = [
      { action: { contains: search, mode: 'insensitive' } },
      { entityType: { contains: search, mode: 'insensitive' } },
      { entityId: { contains: search, mode: 'insensitive' } },
      { userName: { contains: search, mode: 'insensitive' } },
      { details: { contains: search, mode: 'insensitive' } },
      { store: { name: { contains: search, mode: 'insensitive' } } },
      { store: { slug: { contains: search, mode: 'insensitive' } } },
      { user: { email: { contains: search, mode: 'insensitive' } } },
    ];
  }

  return where;
}

export async function getPlatformAuditLogs(
  query: PlatformAuditLogsQuery = {}
): Promise<PlatformAuditLogsResult> {
  const pageSize = clampPageSize(query.pageSize);
  const requestedPage = Math.max(1, Math.floor(query.page || 1));
  const where = buildAuditLogWhere(query);

  const totalCount = await prisma.auditLog.count({ where });
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const page = Math.min(requestedPage, totalPages);

  const rows = await prisma.auditLog.findMany({
    where,
    include: {
      store: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          isSuperAdmin: true,
        },
      },
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  const logs: PlatformAuditLogItem[] = rows.map((row) => ({
    id: row.id,
    storeId: row.storeId,
    store: row.store,
    userId: row.userId,
    userName: row.userName,
    user: row.user,
    action: row.action,
    entityType: row.entityType,
    entityId: row.entityId,
    details: row.details,
    createdAt: row.createdAt.toISOString(),
  }));

  return {
    logs,
    totalCount,
    page,
    pageSize,
    totalPages,
  };
}

export async function getAuditLogFilterOptions(): Promise<AuditLogFilterOptions> {
  const [actionRows, entityRows, stores] = await Promise.all([
    prisma.auditLog.findMany({
      select: { action: true },
      distinct: ['action'],
      orderBy: { action: 'asc' },
    }),
    prisma.auditLog.findMany({
      select: { entityType: true },
      distinct: ['entityType'],
      orderBy: { entityType: 'asc' },
    }),
    prisma.store.findMany({
      select: { id: true, name: true, slug: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return {
    actions: actionRows.map((r) => r.action),
    entityTypes: entityRows.map((r) => r.entityType),
    stores,
  };
}
