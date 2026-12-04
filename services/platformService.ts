import prisma from '@/lib/database/prisma';
import {
  STORE_PLAN_TIERS,
  STORE_SUBSCRIPTION_STATUSES,
  StorePlanTier,
  StoreSubscriptionStatus,
} from '@/lib/stores/storeHelpers';
import {
  evaluateStoreAccess,
  getStoreAccessForStoreId,
} from '@/lib/stores/storeAccess';
import {
  calculateFreePlanEndsAt,
  inferPlanTierFromSlugOrName,
  serializePlan,
} from '@/lib/billingHelpers';
import { syncExpiredFreePlanStores } from '@/lib/billing';
import { auditLogService } from '@/services/auditLogService';

export interface PlatformMetrics {
  totalStores: number;
  activeStores: number;
  trialingStores: number;
  suspendedStores: number;
  expiredOrCanceledStores: number;
  pastDueStores: number;
  totalUsers: number;
  superAdminCount: number;
  totalProducts: number;
  totalOrders: number;
  totalCustomers: number;
  grossPlatformRevenue: number;
}

export interface PlatformStoreRow {
  id: string;
  name: string;
  slug: string;
  planTier: string;
  subscriptionStatus: string;
  effectiveStatus: string;
  trialEndsAt: Date | null;
  trialDaysRemaining: number | null;
  isTrialExpired: boolean;
  isSuspended: boolean;
  suspensionReason: string | null;
  createdAt: Date;
  updatedAt: Date;
  owner: {
    id: string;
    name: string;
    email: string;
    isSuperAdmin: boolean;
  } | null;
  counts: {
    products: number;
    orders: number;
    customers: number;
    members: number;
  };
}

export interface ListPlatformStoresFilter {
  search?: string;
  status?: string;
  planTier?: string;
  suspended?: string;
}

export const platformService = {
  async getPlatformMetrics(): Promise<PlatformMetrics> {
    await syncExpiredFreePlanStores();
    const [
      stores,
      totalUsers,
      superAdminCount,
      totalProducts,
      totalOrders,
      totalCustomers,
      revenueAgg,
    ] = await Promise.all([
      prisma.store.findMany({
        select: {
          id: true,
          planTier: true,
          subscriptionStatus: true,
          trialEndsAt: true,
          isSuspended: true,
        },
      }),
      prisma.user.count(),
      prisma.user.count({ where: { isSuperAdmin: true } }),
      prisma.product.count(),
      prisma.order.count(),
      prisma.customer.count(),
      prisma.order.aggregate({
        _sum: { totalPrice: true },
      }),
    ]);

    let activeStores = 0;
    let trialingStores = 0;
    let suspendedStores = 0;
    let expiredOrCanceledStores = 0;
    let pastDueStores = 0;

    const now = new Date();
    for (const store of stores) {
      const access = evaluateStoreAccess(store, now);
      if (store.isSuspended) {
        suspendedStores += 1;
      } else if (access.effectiveStatus === 'ACTIVE') {
        activeStores += 1;
      } else if (access.effectiveStatus === 'TRIALING') {
        trialingStores += 1;
      } else if (access.effectiveStatus === 'PAST_DUE') {
        pastDueStores += 1;
      } else if (
        access.effectiveStatus === 'EXPIRED' ||
        access.effectiveStatus === 'CANCELED'
      ) {
        expiredOrCanceledStores += 1;
      }
    }

    return {
      totalStores: stores.length,
      activeStores,
      trialingStores,
      suspendedStores,
      expiredOrCanceledStores,
      pastDueStores,
      totalUsers,
      superAdminCount,
      totalProducts,
      totalOrders,
      totalCustomers,
      grossPlatformRevenue: Number(revenueAgg._sum.totalPrice || 0),
    };
  },

  async listStores(filters: ListPlatformStoresFilter = {}): Promise<PlatformStoreRow[]> {
    await syncExpiredFreePlanStores();
    const stores = await prisma.store.findMany({
      include: {
        members: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                isSuperAdmin: true,
              },
            },
          },
          orderBy: [{ createdAt: 'asc' }],
        },
        _count: {
          select: {
            products: true,
            orders: true,
            customers: true,
            members: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const now = new Date();
    const rows: PlatformStoreRow[] = stores.map((store) => {
      const access = evaluateStoreAccess(store, now);
      const ownerMember =
        store.members.find((m) => m.role === 'OWNER') || store.members[0] || null;

      return {
        id: store.id,
        name: store.name,
        slug: store.slug,
        planTier: store.planTier,
        subscriptionStatus: store.subscriptionStatus,
        effectiveStatus: access.effectiveStatus,
        trialEndsAt: store.trialEndsAt,
        trialDaysRemaining: access.trialDaysRemaining,
        isTrialExpired: access.isTrialExpired,
        isSuspended: store.isSuspended,
        suspensionReason: store.suspensionReason ?? null,
        createdAt: store.createdAt,
        updatedAt: store.updatedAt,
        owner: ownerMember?.user
          ? {
              id: ownerMember.user.id,
              name: ownerMember.user.name,
              email: ownerMember.user.email,
              isSuperAdmin: ownerMember.user.isSuperAdmin,
            }
          : null,
        counts: {
          products: store._count.products,
          orders: store._count.orders,
          customers: store._count.customers,
          members: store._count.members,
        },
      };
    });

    const search = filters.search?.trim().toLowerCase() || '';
    const statusFilter = filters.status?.trim().toUpperCase() || '';
    const planFilter = filters.planTier?.trim().toUpperCase() || '';
    const suspendedFilter = filters.suspended?.trim().toLowerCase() || '';

    return rows.filter((row) => {
      if (search) {
        const matchesSearch =
          row.name.toLowerCase().includes(search) ||
          row.slug.toLowerCase().includes(search) ||
          (row.owner?.name || '').toLowerCase().includes(search) ||
          (row.owner?.email || '').toLowerCase().includes(search);
        if (!matchesSearch) return false;
      }

      if (statusFilter && statusFilter !== 'ALL') {
        if (statusFilter === 'SUSPENDED') {
          if (!row.isSuspended) return false;
        } else if (row.effectiveStatus !== statusFilter) {
          return false;
        }
      }

      if (planFilter && planFilter !== 'ALL' && row.planTier.toUpperCase() !== planFilter) {
        return false;
      }

      if (suspendedFilter === 'true' && !row.isSuspended) return false;
      if (suspendedFilter === 'false' && row.isSuspended) return false;

      return true;
    });
  },

  async getStoreDetail(storeId: string) {
    const [store, accessRes] = await Promise.all([
      prisma.store.findUnique({
        where: { id: storeId },
        include: {
          plan: true,
          invoices: {
            include: {
              plan: { select: { id: true, name: true, slug: true } },
            },
            orderBy: [{ periodEnd: 'desc' }, { createdAt: 'desc' }],
            take: 25,
          },
          storeSettings: {
            select: {
              storeName: true,
              storeEmail: true,
              storePhone: true,
              currency: true,
              currencySymbol: true,
              country: true,
            },
          },
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  isActive: true,
                  isSuperAdmin: true,
                  emailVerified: true,
                  lastLoginAt: true,
                  role: { select: { name: true } },
                },
              },
            },
            orderBy: { createdAt: 'asc' },
          },
          _count: {
            select: {
              products: true,
              orders: true,
              customers: true,
              collections: true,
              pages: true,
              themes: true,
              discounts: true,
              installedApps: true,
              media: true,
            },
          },
        },
      }),
      getStoreAccessForStoreId(storeId),
    ]);

    if (!store) return null;

    const [revenueAgg, recentAuditLogs, availablePlans] = await Promise.all([
      prisma.order.aggregate({
        where: { storeId },
        _sum: { totalPrice: true },
      }),
      prisma.auditLog.findMany({
        where: { storeId },
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
      prisma.plan.findMany({
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      }),
    ]);

    return {
      store,
      access: accessRes.access,
      grossRevenue: Number(revenueAgg._sum.totalPrice || 0),
      recentAuditLogs,
      availablePlans: availablePlans.map(serializePlan),
    };
  },

  async listUsersWithStores(search?: string) {
    const users = await prisma.user.findMany({
      include: {
        role: { select: { id: true, name: true } },
        storeMembers: {
          include: {
            store: {
              select: {
                id: true,
                name: true,
                slug: true,
                planTier: true,
                subscriptionStatus: true,
                trialEndsAt: true,
                isSuspended: true,
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: [{ isSuperAdmin: 'desc' }, { createdAt: 'desc' }],
    });

    const query = search?.trim().toLowerCase() || '';
    if (!query) return users;

    return users.filter((u) => {
      const memberStore = u.storeMembers[0]?.store;
      return (
        u.name.toLowerCase().includes(query) ||
        u.email.toLowerCase().includes(query) ||
        (memberStore?.name || '').toLowerCase().includes(query) ||
        (memberStore?.slug || '').toLowerCase().includes(query)
      );
    });
  },

  async toggleStoreSuspension(
    storeId: string,
    isSuspended: boolean,
    actor: { userId: string; userName: string },
    reason?: string
  ) {
    const existing = await prisma.store.findUnique({
      where: { id: storeId },
      select: {
        id: true,
        name: true,
        slug: true,
        isSuspended: true,
        suspensionReason: true,
      },
    });

    if (!existing) {
      throw new Error('Store not found');
    }

    if (!isSuspended && existing.suspensionReason === 'OVERDUE_INVOICE') {
      throw new Error(
        'Stores suspended due to an overdue invoice cannot be unsuspended manually here. Approve the overdue invoice under Payments to restore store access.'
      );
    }

    if (!isSuspended) {
      const overdueCount = await prisma.storeInvoice.count({
        where: { storeId, status: 'OVERDUE' },
      });
      if (overdueCount > 0) {
        throw new Error(
          'This store still has overdue invoice(s). Approve or settle overdue invoices under Payments before unsuspending.'
        );
      }
    }

    const updated = await prisma.store.update({
      where: { id: storeId },
      data: {
        isSuspended,
        suspensionReason: isSuspended ? 'PLATFORM_ADMIN' : null,
      },
    });

    await auditLogService.log({
      storeId: storeId,
      userId: actor.userId,
      userName: actor.userName,
      action: isSuspended ? 'PLATFORM_STORE_SUSPENDED' : 'PLATFORM_STORE_UNSUSPENDED',
      entityType: 'Store',
      entityId: storeId,
      details: {
        storeName: existing.name,
        storeSlug: existing.slug,
        previousSuspended: existing.isSuspended,
        newSuspended: isSuspended,
        reason: reason?.trim() || null,
      },
    });

    return updated;
  },

  async updateStoreSubscription(
    storeId: string,
    input: {
      planId?: string | null;
      planTier?: string;
      subscriptionStatus?: string;
      trialEndsAt?: string | Date | null;
      extendDays?: number;
      clearTrialEndsAt?: boolean;
    },
    actor: { userId: string; userName: string }
  ) {
    const existing = await prisma.store.findUnique({
      where: { id: storeId },
    });

    if (!existing) {
      throw new Error('Store not found');
    }

    const data: {
      planId?: string | null;
      planTier?: StorePlanTier;
      subscriptionStatus?: StoreSubscriptionStatus;
      trialEndsAt?: Date | null;
      hasUsedFreePlan?: boolean;
      isSuspended?: boolean;
      suspensionReason?: string | null;
    } = {};

    if (input.planId !== undefined) {
      if (input.planId === null || input.planId === '') {
        data.planId = null;
      } else {
        const plan = await prisma.plan.findUnique({
          where: { id: input.planId },
        });
        if (!plan) {
          throw new Error('Selected plan not found');
        }
        data.planId = plan.id;
        if (!input.planTier) {
          data.planTier = inferPlanTierFromSlugOrName(
            plan.slug,
            plan.billingType
          ) as StorePlanTier;
        }
        if (plan.billingType === 'FREE') {
          data.hasUsedFreePlan = true;
          if (input.trialEndsAt === undefined && !input.clearTrialEndsAt && typeof input.extendDays !== 'number') {
            data.trialEndsAt = calculateFreePlanEndsAt(
              plan.freeDurationValue,
              plan.freeDurationUnit
            );
          }
          if (!input.subscriptionStatus) {
            data.subscriptionStatus = 'TRIALING';
          }
          if (existing.suspensionReason === 'FREE_PLAN_EXPIRED') {
            data.isSuspended = false;
            data.suspensionReason = null;
          }
        } else if (existing.suspensionReason === 'FREE_PLAN_EXPIRED') {
          data.isSuspended = false;
          data.suspensionReason = null;
        }
      }
    }

    if (input.planTier !== undefined) {
      const normalizedTier = String(input.planTier).toUpperCase() as StorePlanTier;
      if (!STORE_PLAN_TIERS.includes(normalizedTier)) {
        throw new Error(`Invalid plan tier "${input.planTier}".`);
      }
      data.planTier = normalizedTier;
    }

    if (input.subscriptionStatus !== undefined) {
      const normalizedStatus = String(
        input.subscriptionStatus
      ).toUpperCase() as StoreSubscriptionStatus;
      if (!STORE_SUBSCRIPTION_STATUSES.includes(normalizedStatus)) {
        throw new Error(`Invalid subscription status "${input.subscriptionStatus}".`);
      }
      data.subscriptionStatus = normalizedStatus;
    }

    if (input.clearTrialEndsAt) {
      data.trialEndsAt = null;
    } else if (typeof input.extendDays === 'number' && Number.isFinite(input.extendDays)) {
      const days = Math.trunc(input.extendDays);
      if (days < 1 || days > 3650) {
        throw new Error('Trial extension days must be between 1 and 3650.');
      }
      const nowMs = Date.now();
      const baseMs =
        existing.trialEndsAt && existing.trialEndsAt.getTime() > nowMs
          ? existing.trialEndsAt.getTime()
          : nowMs;
      data.trialEndsAt = new Date(baseMs + days * 24 * 60 * 60 * 1000);
      // If a trial was expired/canceled and admin extends trial without overriding status, set to TRIALING
      if (!input.subscriptionStatus && (existing.subscriptionStatus === 'EXPIRED' || existing.subscriptionStatus === 'CANCELED')) {
        data.subscriptionStatus = 'TRIALING';
      }
    } else if (input.trialEndsAt !== undefined) {
      if (input.trialEndsAt === null || input.trialEndsAt === '') {
        data.trialEndsAt = null;
      } else {
        const parsed = new Date(input.trialEndsAt);
        if (Number.isNaN(parsed.getTime())) {
          throw new Error('Invalid trialEndsAt date.');
        }
        data.trialEndsAt = parsed;
      }
    }

    if (Object.keys(data).length === 0) {
      return existing;
    }

    const updated = await prisma.store.update({
      where: { id: storeId },
      data,
    });

    await auditLogService.log({
      storeId,
      userId: actor.userId,
      userName: actor.userName,
      action: 'PLATFORM_STORE_SUBSCRIPTION_UPDATED',
      entityType: 'Store',
      entityId: storeId,
      details: {
        previous: {
          planTier: existing.planTier,
          subscriptionStatus: existing.subscriptionStatus,
          trialEndsAt: existing.trialEndsAt?.toISOString() || null,
        },
        next: {
          planTier: updated.planTier,
          subscriptionStatus: updated.subscriptionStatus,
          trialEndsAt: updated.trialEndsAt?.toISOString() || null,
        },
        extendDays: input.extendDays ?? null,
      },
    });

    return updated;
  },
};
