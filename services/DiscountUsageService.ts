import { PrismaClient } from '@prisma/client';
import prisma from '@/lib/database/prisma';

export interface RecordUsageParams {
  discountId: string;
  orderId?: string | null;
  customerId?: string | null;
  customerEmail?: string | null;
  discountAmount: number;
}

export const DiscountUsageService = {
  /**
   * Atomically verify usage limits and record usage within a database transaction.
   * Can accept either an active transaction client (tx) or runs within its own transaction.
   * Uses PostgreSQL row-level locking (FOR UPDATE) to guarantee atomic concurrency protection.
   */
  async recordUsage(
    params: RecordUsageParams,
    txClient?: any
  ): Promise<any> {
    if (!txClient) {
      return prisma.$transaction(async (tx) => {
        return DiscountUsageService.recordUsage(params, tx);
      });
    }

    const db = txClient;

    // 1. Fetch current discount with row-level lock (FOR UPDATE) for atomic concurrency protection
    const rows: any[] = await db.$queryRawUnsafe(
      `SELECT "id", "code", "usageLimit", "usageCount", "oncePerCustomer", "perCustomerLimit", "isActive"
       FROM "Discount" WHERE "id" = $1 FOR UPDATE`,
      params.discountId
    );

    const discount = rows && rows.length > 0 ? rows[0] : null;

    if (!discount) {
      throw new Error(`Discount with ID "${params.discountId}" not found.`);
    }

    if (!discount.isActive) {
      throw new Error(`Discount "${discount.code || discount.id}" is inactive.`);
    }

    // 2. Concurrency check: Ensure usageLimit hasn't been breached
    if (discount.usageLimit !== null && discount.usageCount >= discount.usageLimit) {
      throw new Error(
        `Discount limit exceeded. The promotion "${discount.code || discount.id}" has reached its maximum redemptions.`
      );
    }

    // 3. Customer Per-User limit check
    const perUserLimit = discount.oncePerCustomer
      ? 1
      : discount.perCustomerLimit && discount.perCustomerLimit > 0
      ? discount.perCustomerLimit
      : null;

    if (perUserLimit && (params.customerId || params.customerEmail)) {
      const whereClause: any = { discountId: discount.id };
      if (params.customerId && params.customerEmail) {
        whereClause.OR = [
          { customerId: params.customerId },
          { customerEmail: params.customerEmail },
        ];
      } else if (params.customerId) {
        whereClause.customerId = params.customerId;
      } else if (params.customerEmail) {
        whereClause.customerEmail = params.customerEmail;
      }

      const existingUsages = await db.discountUsage.count({ where: whereClause });
      if (existingUsages >= perUserLimit) {
        throw new Error(
          `Customer usage limit reached. Promotion "${discount.code || discount.id}" can only be used ${perUserLimit} time(s).`
        );
      }
    }

    // 4. Atomically increment counter
    await db.discount.update({
      where: { id: discount.id },
      data: {
        usageCount: { increment: 1 },
      },
    });

    // 5. Create immutable usage record
    const usage = await db.discountUsage.create({
      data: {
        discountId: discount.id,
        orderId: params.orderId || null,
        customerId: params.customerId || null,
        customerEmail: params.customerEmail || null,
        discountAmount: params.discountAmount,
      },
    });

    return usage;
  },

  /**
   * Get usage history for admin analytics
   */
  async getDiscountUsageHistory(discountId: string) {
    return prisma.discountUsage.findMany({
      where: { discountId },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            totalPrice: true,
            createdAt: true,
            status: true,
            financialStatus: true,
          },
        },
        customer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  },
};
