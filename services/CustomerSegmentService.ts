import prisma from '@/lib/database/prisma';
import { CustomerSegmentRule, CustomerSegmentCondition } from '@/types/customer';

export const CustomerSegmentService = {
  /**
   * Safely build Prisma where clause from structured segment conditions (no raw SQL).
   */
  buildPrismaWhereClause(rule: CustomerSegmentRule): any {
    const { conjunction = 'AND', conditions = [] } = rule;
    if (conditions.length === 0) return {};

    const clauses: any[] = [];

    for (const cond of conditions) {
      const clause = this.buildConditionClause(cond);
      if (clause) clauses.push(clause);
    }

    if (clauses.length === 0) return {};

    if (conjunction === 'OR') {
      return { OR: clauses };
    }
    return { AND: clauses };
  },

  /**
   * Build single condition clause.
   */
  buildConditionClause(cond: CustomerSegmentCondition): any {
    const { field, operator, value } = cond;

    switch (field) {
      case 'orders_count': {
        const num = Number(value);
        if (isNaN(num)) return null;
        if (operator === 'equals') return { ordersCount: num };
        if (operator === 'greater_than') return { ordersCount: { gt: num } };
        if (operator === 'greater_than_or_equal') return { ordersCount: { gte: num } };
        if (operator === 'less_than') return { ordersCount: { lt: num } };
        if (operator === 'less_than_or_equal') return { ordersCount: { lte: num } };
        return null;
      }

      case 'total_spent': {
        const amount = Number(value);
        if (isNaN(amount)) return null;
        if (operator === 'equals') return { totalSpent: amount };
        if (operator === 'greater_than') return { totalSpent: { gt: amount } };
        if (operator === 'greater_than_or_equal') return { totalSpent: { gte: amount } };
        if (operator === 'less_than') return { totalSpent: { lt: amount } };
        if (operator === 'less_than_or_equal') return { totalSpent: { lte: amount } };
        return null;
      }

      case 'last_order_days': {
        const days = Number(value);
        if (isNaN(days) || days <= 0) return null;
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - days);

        if (operator === 'in_last_days') {
          return { lastOrderDate: { gte: cutoffDate } };
        }
        if (operator === 'not_in_last_days') {
          return {
            OR: [
              { lastOrderDate: { lt: cutoffDate } },
              { lastOrderDate: null },
            ],
          };
        }
        return null;
      }

      case 'email_consent': {
        if (operator === 'equals') return { emailMarketingConsent: String(value) };
        if (operator === 'not_equals') return { emailMarketingConsent: { not: String(value) } };
        return null;
      }

      case 'country': {
        const countryVal = String(value || '').trim();
        if (!countryVal) return null;
        if (operator === 'equals') {
          return { addresses: { some: { country: { equals: countryVal, mode: 'insensitive' } } } };
        }
        if (operator === 'contains') {
          return { addresses: { some: { country: { contains: countryVal, mode: 'insensitive' } } } };
        }
        return null;
      }

      case 'tag': {
        const tagVal = String(value || '').trim();
        if (!tagVal) return null;
        if (operator === 'contains' || operator === 'equals') {
          return { tags: { contains: tagVal, mode: 'insensitive' } };
        }
        if (operator === 'not_contains') {
          return {
            OR: [
              { tags: null },
              { NOT: { tags: { contains: tagVal, mode: 'insensitive' } } },
            ],
          };
        }
        return null;
      }

      case 'product_purchased': {
        const productIdOrTitle = String(value || '').trim();
        if (!productIdOrTitle) return null;
        return {
          orders: {
            some: {
              status: { not: 'CANCELLED' },
              items: {
                some: {
                  OR: [
                    { productId: productIdOrTitle },
                    { title: { contains: productIdOrTitle, mode: 'insensitive' } },
                  ],
                },
              },
            },
          },
        };
      }

      case 'tax_exempt': {
        const isExempt = Boolean(value === true || value === 'true');
        return { taxExempt: isExempt };
      }

      default:
        return null;
    }
  },

  /**
   * Evaluate a segment rule and return matching customers with pagination.
   */
  async evaluateSegment(
    storeId: string,
    rule: CustomerSegmentRule,
    options?: { page?: number; limit?: number }
  ) {
    const page = Math.max(1, options?.page || 1);
    const limit = Math.max(1, Math.min(250, options?.limit || 50));
    const skip = (page - 1) * limit;

    const ruleWhere = this.buildPrismaWhereClause(rule);
    const where = Object.keys(ruleWhere).length > 0 ? { AND: [{ storeId }, ruleWhere] } : { storeId };

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        include: {
          addresses: {
            where: { isDefaultShipping: true },
            take: 1,
          },
          orders: {
            select: { id: true, orderNumber: true, createdAt: true, totalPrice: true },
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.customer.count({ where }),
    ]);

    return {
      customers,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  },

  /**
   * Create new segment.
   */
  async createSegment(
    storeId: string,
    name: string,
    description: string = '',
    rule: CustomerSegmentRule
  ) {
    if (!name || !name.trim()) throw new Error('Segment name is required.');

    return prisma.customerSegment.create({
      data: {
        storeId,
        name: name.trim(),
        description: description?.trim() || null,
        conditionsJson: JSON.stringify(rule),
      },
    });
  },

  /**
   * Update existing segment.
   */
  async updateSegment(
    storeId: string,
    id: string,
    name: string,
    description: string = '',
    rule: CustomerSegmentRule
  ) {
    const existing = await prisma.customerSegment.findFirst({ where: { id, storeId } });
    if (!existing) throw new Error('Segment not found.');

    return prisma.customerSegment.update({
      where: { id },
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        conditionsJson: JSON.stringify(rule),
      },
    });
  },

  /**
   * Delete segment.
   */
  async deleteSegment(storeId: string, id: string) {
    const existing = await prisma.customerSegment.findFirst({ where: { id, storeId }, select: { id: true } });
    if (!existing) throw new Error('Segment not found.');

    await prisma.customerSegment.delete({ where: { id } });
    return { success: true };
  },

  /**
   * Get all segments with matching customer counts.
   */
  async getSegments(storeId: string) {
    const segments = await prisma.customerSegment.findMany({
      where: { storeId },
      orderBy: { createdAt: 'desc' },
    });

    const enriched = await Promise.all(
      segments.map(async (seg) => {
        let rule: CustomerSegmentRule = { conjunction: 'AND', conditions: [] };
        try {
          rule = JSON.parse(seg.conditionsJson);
        } catch {}

        const ruleWhere = this.buildPrismaWhereClause(rule);
        const where = Object.keys(ruleWhere).length > 0 ? { AND: [{ storeId }, ruleWhere] } : { storeId };
        const count = await prisma.customer.count({ where });

        return {
          ...seg,
          rule,
          matchingCount: count,
        };
      })
    );

    return enriched;
  },

  /**
   * Get single segment with live preview.
   */
  async getSegmentById(storeId: string, id: string) {
    const segment = await prisma.customerSegment.findFirst({ where: { id, storeId } });
    if (!segment) return null;

    let rule: CustomerSegmentRule = { conjunction: 'AND', conditions: [] };
    try {
      rule = JSON.parse(segment.conditionsJson);
    } catch {}

    const result = await this.evaluateSegment(storeId, rule, { limit: 10 });

    return {
      ...segment,
      rule,
      preview: result.customers,
      matchingCount: result.total,
    };
  },
};
export default CustomerSegmentService;
