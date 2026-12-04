import prisma from '@/lib/database/prisma';
import { resolveOptionalStoreId } from '@/lib/stores/storeContext';

export interface AuditLogEntry {
  storeId?: string | null;
  userId?: string | null;
  userName?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, any> | string | null;
}

export const auditLogService = {
  async log(entry: AuditLogEntry) {
    try {
      let resolvedStoreId = entry.storeId || null;

      if (!resolvedStoreId && entry.userId) {
        const membership = await prisma.storeMember.findFirst({
          where: { userId: entry.userId },
          select: { storeId: true },
        });
        resolvedStoreId = membership?.storeId ?? null;
      }

      if (!resolvedStoreId) {
        resolvedStoreId = await resolveOptionalStoreId();
      }

      if (!resolvedStoreId) {
        return null;
      }

      const detailsStr =
        typeof entry.details === 'object' && entry.details !== null
          ? JSON.stringify(entry.details)
          : (entry.details as string | undefined);

      return await prisma.auditLog.create({
        data: {
          storeId: resolvedStoreId,
          userId: entry.userId || null,
          userName: entry.userName || null,
          action: entry.action,
          entityType: entry.entityType,
          entityId: entry.entityId || null,
          details: detailsStr || null,
        },
      });
    } catch (err) {
      console.error('Failed to create audit log entry:', err);
      return null;
    }
  },

  async getRecentLogs(storeId: string, limit = 50) {
    return prisma.auditLog.findMany({
      where: { storeId },
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: { id: true, name: true, email: true, role: { select: { name: true } } },
        },
      },
    });
  },
};
