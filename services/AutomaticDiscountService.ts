import prisma from '@/lib/database/prisma';
import { CalculatedAppliedDiscount, PricingContext } from '@/types/discount';
import { DiscountEligibilityService, DiscountWithRules } from './DiscountEligibilityService';
import { DiscountCalculationService } from './DiscountCalculationService';
import { DiscountCombinationService } from './DiscountCombinationService';

export const AutomaticDiscountService = {
  /**
   * Find and compute all eligible automatic discounts for the current pricing context.
   */
  async evaluateAutomaticDiscounts(
    storeId: string,
    context: PricingContext
  ): Promise<Array<{ discount: DiscountWithRules; calculated: CalculatedAppliedDiscount }>> {
    const now = new Date();

    const activeAutomaticDiscounts = await prisma.discount.findMany({
      where: {
        storeId,
        method: 'AUTOMATIC',
        isActive: true,
        status: 'ACTIVE',
        startsAt: { lte: now },
        OR: [{ endsAt: null }, { endsAt: { gte: now } }],
      },
      include: {
        conditions: true,
        targets: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const candidates: Array<{
      discount: DiscountWithRules;
      calculated: CalculatedAppliedDiscount;
    }> = [];

    for (const discount of activeAutomaticDiscounts as DiscountWithRules[]) {
      const eligibility = await DiscountEligibilityService.checkEligibility(discount, context);
      if (eligibility.eligible) {
        const calculated = DiscountCalculationService.calculateDiscount(discount, context);
        if (calculated && calculated.discountAmount > 0) {
          candidates.push({ discount, calculated });
        }
      }
    }

    // Resolve any incompatible discounts among the automatic discounts
    const resolved = DiscountCombinationService.resolveBestCombination(candidates);
    return resolved;
  },
};
