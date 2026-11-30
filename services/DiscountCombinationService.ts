import { CalculatedAppliedDiscount } from '@/types/discount';
import { DiscountWithRules } from './DiscountEligibilityService';

export const DiscountCombinationService = {
  /**
   * Determine if two discounts can be combined according to their combination rules.
   */
  canCombine(d1: DiscountWithRules, d2: DiscountWithRules): boolean {
    if (d1.id === d2.id) return false;

    // Helper: does D allow combining with category C?
    const allowsCategory = (d: DiscountWithRules, cat: string) => {
      if (cat === 'PRODUCT') return Boolean(d.combinesWithProductDiscounts);
      if (cat === 'ORDER') return Boolean(d.combinesWithOrderDiscounts);
      if (cat === 'SHIPPING') return Boolean(d.combinesWithShippingDiscounts);
      return false;
    };

    // Both must agree to combine with the other's category
    const d1AllowsD2 = allowsCategory(d1, d2.category);
    const d2AllowsD1 = allowsCategory(d2, d1.category);

    return d1AllowsD2 && d2AllowsD1;
  },

  /**
   * Check if an entire set of discounts are mutually compatible.
   */
  isCompatibleSet(discounts: DiscountWithRules[]): boolean {
    for (let i = 0; i < discounts.length; i++) {
      for (let j = i + 1; j < discounts.length; j++) {
        if (!this.canCombine(discounts[i], discounts[j])) {
          return false;
        }
      }
    }
    return true;
  },

  /**
   * Given a list of candidate discounts with their calculated amounts,
   * find the subset of mutually compatible discounts that maximizes total savings.
   */
  resolveBestCombination(
    candidates: Array<{
      discount: DiscountWithRules;
      calculated: CalculatedAppliedDiscount;
    }>
  ): Array<{
    discount: DiscountWithRules;
    calculated: CalculatedAppliedDiscount;
  }> {
    if (candidates.length <= 1) {
      return candidates;
    }

    // If all candidates are already mutually compatible, return all of them
    if (this.isCompatibleSet(candidates.map((c) => c.discount))) {
      return candidates;
    }

    // Generate valid combinations (powerset filtering) and pick the one with highest savings
    const n = candidates.length;
    let bestSet: typeof candidates = [];
    let bestSavings = -1;

    // Power set iteration (for typical checkout candidate sets, n <= 10)
    const totalCombinations = 1 << n;
    for (let mask = 1; mask < totalCombinations; mask++) {
      const subset: typeof candidates = [];
      let totalAmount = 0;

      for (let i = 0; i < n; i++) {
        if ((mask & (1 << i)) !== 0) {
          subset.push(candidates[i]);
          totalAmount += candidates[i].calculated.discountAmount;
        }
      }

      if (this.isCompatibleSet(subset.map((s) => s.discount))) {
        if (totalAmount > bestSavings) {
          bestSavings = totalAmount;
          bestSet = subset;
        }
      }
    }

    return bestSet;
  },
};
