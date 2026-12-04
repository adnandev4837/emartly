import prisma from '@/lib/database/prisma';
import { CalculatedAppliedDiscount, PricingContext } from '@/types/discount';
import { DiscountEligibilityService, DiscountWithRules } from './DiscountEligibilityService';
import { DiscountCalculationService } from './DiscountCalculationService';

export interface CodeValidationResult {
  valid: boolean;
  message?: string;
  discount?: DiscountWithRules;
  calculated?: CalculatedAppliedDiscount;
}

export const DiscountValidationService = {
  /**
   * Validate a promotional discount code against the pricing context.
   */
  async validateCode(storeId: string, code: string, context: PricingContext): Promise<CodeValidationResult> {
    const cleanCode = code.trim().toUpperCase();

    const discount = (await prisma.discount.findUnique({
      where: {
        storeId_code: {
          storeId,
          code: cleanCode,
        },
      },
      include: {
        conditions: true,
        targets: true,
      },
    })) as DiscountWithRules | null;

    if (!discount) {
      return {
        valid: false,
        message: `Discount code "${cleanCode}" does not exist.`,
      };
    }

    if (!discount.isActive || discount.status === 'DISABLED') {
      return {
        valid: false,
        message: 'This discount code is currently inactive.',
      };
    }

    // Check eligibility rules (dates, limits, customer eligibility, min requirements)
    const eligibility = await DiscountEligibilityService.checkEligibility(discount, context);
    if (!eligibility.eligible) {
      return {
        valid: false,
        message: eligibility.reason || 'You do not meet the requirements for this discount code.',
        discount,
      };
    }

    // Calculate savings
    const calculated = DiscountCalculationService.calculateDiscount(discount, context);
    if (!calculated || calculated.discountAmount <= 0) {
      return {
        valid: false,
        message: 'No eligible items or conditions found in your cart for this discount.',
        discount,
      };
    }

    return {
      valid: true,
      discount,
      calculated,
    };
  },
};
