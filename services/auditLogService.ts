import prisma from '@/lib/database/prisma';

export interface AuditLogEntry {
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
      const detailsStr =
        typeof entry.details === 'object' && entry.details !== null
          ? JSON.stringify(entry.details)
          : (entry.details as string | undefined);

      return await prisma.auditLog.create({
        data: {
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

  async getRecentLogs(limit = 50) {
    return prisma.auditLog.findMany({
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
