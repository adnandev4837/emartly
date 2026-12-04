import prisma from '@/lib/database/prisma';
import { Prisma } from '@prisma/client';
import {
  calculateTrialEndsAt,
  getDefaultTrialDays,
  normalizeStoreSlug,
  StoreMemberRole,
  validateStoreSlug,
} from '@/lib/stores/storeHelpers';
import { calculateFreePlanEndsAt } from '@/lib/billingHelpers';
import { billingService } from '@/lib/billing';

export class StoreError extends Error {
  statusCode: number;
  code: string;

  constructor(message: string, statusCode: number = 400, code: string = 'STORE_ERROR') {
    super(message);
    this.name = 'StoreError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export interface CreateStoreForUserInput {
  userId: string;
  name: string;
  slug?: string;
  role?: StoreMemberRole;
  trialDays?: number;
}

export interface UserStoreMembership {
  storeId: string;
  storeSlug: string;
  storeName: string;
  memberRole: string;
  planTier: string;
  subscriptionStatus: string;
  trialEndsAt: Date | null;
  isSuspended: boolean;
}

function isUniqueConstraintError(err: unknown, field: string): boolean {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== 'P2002') {
    return false;
  }
  const target = err.meta?.target;
  if (Array.isArray(target)) {
    return target.includes(field);
  }
  if (typeof target === 'string') {
    return target.includes(field);
  }
  return false;
}

export const storeService = {
  /**
   * Fetches the active store membership for a user (one store per user in Step 1).
   */
  async getUserStoreMembership(userId: string): Promise<UserStoreMembership | null> {
    const membership = await prisma.storeMember.findFirst({
      where: { userId },
      include: {
        store: {
          select: {
            id: true,
            slug: true,
            name: true,
            planTier: true,
            subscriptionStatus: true,
            trialEndsAt: true,
            isSuspended: true,
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    if (!membership || !membership.store) {
      return null;
    }

    return {
      storeId: membership.store.id,
      storeSlug: membership.store.slug,
      storeName: membership.store.name,
      memberRole: membership.role,
      planTier: membership.store.planTier,
      subscriptionStatus: membership.store.subscriptionStatus,
      trialEndsAt: membership.store.trialEndsAt,
      isSuspended: membership.store.isSuspended,
    };
  },

  /**
   * Resolves and validates a store slug (either explicit slug or derived from store name),
   * ensuring it is non-empty, valid, non-reserved, and not already taken.
   */
  async assertAvailableSlug(
    rawSlugOrName: string,
    tx: Prisma.TransactionClient | typeof prisma = prisma
  ): Promise<string> {
    const validation = validateStoreSlug(rawSlugOrName);
    if (!validation.valid) {
      throw new StoreError(
        validation.error || 'Invalid store slug.',
        400,
        validation.slug ? 'SLUG_INVALID_OR_RESERVED' : 'INVALID_SLUG'
      );
    }

    const existingStore = await tx.store.findUnique({
      where: { slug: validation.slug },
      select: { id: true },
    });

    if (existingStore) {
      throw new StoreError(
        `Store URL slug "${validation.slug}" is already taken. Please choose another.`,
        409,
        'SLUG_TAKEN'
      );
    }

    return validation.slug;
  },

  /**
   * Creates a new Store and links the user via StoreMember, enforcing the one-store-per-user rule.
   */
  async createStoreForUser(input: CreateStoreForUserInput) {
    const trimmedName = input.name?.trim();
    if (!trimmedName) {
      throw new StoreError('Store Name is required.', 400, 'STORE_NAME_REQUIRED');
    }

    const rawSlugSource = input.slug?.trim() ? input.slug : trimmedName;
    const validation = validateStoreSlug(rawSlugSource);
    if (!validation.valid) {
      throw new StoreError(validation.error || 'Invalid store slug.', 400, 'INVALID_SLUG');
    }

    const trialDays = input.trialDays ?? getDefaultTrialDays();
    const trialEndsAt = calculateTrialEndsAt(trialDays);
    const memberRole: StoreMemberRole = input.role ?? 'OWNER';

    try {
      return await prisma.$transaction(async (tx) => {
        const user = await tx.user.findUnique({
          where: { id: input.userId },
          select: { id: true },
        });
        if (!user) {
          throw new StoreError('User not found.', 404, 'USER_NOT_FOUND');
        }

        const existingMembership = await tx.storeMember.findFirst({
          where: { userId: input.userId },
          include: { store: { select: { id: true, name: true, slug: true } } },
        });

        if (existingMembership) {
          throw new StoreError(
            `You already belong to store "${existingMembership.store.name}" (${existingMembership.store.slug}). Each account is currently limited to one store.`,
            409,
            'USER_ALREADY_HAS_STORE'
          );
        }

        const existingStore = await tx.store.findUnique({
          where: { slug: validation.slug },
          select: { id: true },
        });

        if (existingStore) {
          throw new StoreError(
            `Store URL slug "${validation.slug}" is already taken. Please choose another.`,
            409,
            'SLUG_TAKEN'
          );
        }

        const defaultPlan = await billingService.getDefaultSignupPlan(tx);
        const isDefaultFree = defaultPlan?.billingType === 'FREE';
        const initialTrialEndsAt = defaultPlan
          ? isDefaultFree
            ? calculateFreePlanEndsAt(
                defaultPlan.freeDurationValue,
                defaultPlan.freeDurationUnit
              )
            : calculateTrialEndsAt(defaultPlan.trialDays || trialDays)
          : trialEndsAt;

        const store = await tx.store.create({
          data: {
            name: trimmedName,
            slug: validation.slug,
            planId: defaultPlan?.id || null,
            planTier: isDefaultFree ? 'FREE' : 'TRIAL',
            subscriptionStatus: 'TRIALING',
            trialEndsAt: initialTrialEndsAt,
            hasUsedFreePlan: isDefaultFree,
            isSuspended: false,
          },
        });

        const membership = await tx.storeMember.create({
          data: {
            userId: input.userId,
            storeId: store.id,
            role: memberRole,
          },
        });

        return { store, membership };
      });
    } catch (err) {
      if (err instanceof StoreError) {
        throw err;
      }
      if (isUniqueConstraintError(err, 'userId')) {
        throw new StoreError(
          'This account already belongs to a store. Each account is currently limited to one store.',
          409,
          'USER_ALREADY_HAS_STORE'
        );
      }
      if (isUniqueConstraintError(err, 'slug')) {
        throw new StoreError(
          `Store URL slug "${validation.slug}" is already taken. Please choose another.`,
          409,
          'SLUG_TAKEN'
        );
      }
      throw err;
    }
  },

  /**
   * Links an existing user to an existing store via StoreMember, enforcing one-store-per-user.
   */
  async addMemberToStore(
    input: { userId: string; storeId: string; role?: StoreMemberRole },
    tx: Prisma.TransactionClient | typeof prisma = prisma
  ) {
    const existingMembership = await tx.storeMember.findFirst({
      where: { userId: input.userId },
      include: { store: { select: { name: true, slug: true } } },
    });

    if (existingMembership) {
      throw new StoreError(
        `User already belongs to store "${existingMembership.store.name}" (${existingMembership.store.slug}). Each account is currently limited to one store.`,
        409,
        'USER_ALREADY_HAS_STORE'
      );
    }

    return tx.storeMember.create({
      data: {
        userId: input.userId,
        storeId: input.storeId,
        role: input.role ?? 'STAFF',
      },
    });
  },

  /**
   * Generates a guaranteed unique, non-reserved slug from a base store name (for backfills/seeds).
   */
  async generateAvailableSlug(
    baseName: string,
    tx: Prisma.TransactionClient | typeof prisma = prisma
  ): Promise<string> {
    let base = normalizeStoreSlug(baseName);
    if (!base || base.length < 2) {
      base = 'my-store';
    }

    let candidate = base.slice(0, 63);
    let validation = validateStoreSlug(candidate);
    if (!validation.valid) {
      candidate = `${base.slice(0, 56)}-store`;
    }

    let suffix = 0;
    while (true) {
      const checkSlug = suffix === 0 ? candidate : `${candidate.slice(0, 55)}-${suffix}`;
      const v = validateStoreSlug(checkSlug);
      if (v.valid) {
        const exists = await tx.store.findUnique({
          where: { slug: v.slug },
          select: { id: true },
        });
        if (!exists) return v.slug;
      }
      suffix += 1;
    }
  },
};
