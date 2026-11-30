import {
  CalculatedAppliedDiscount,
  DiscountCategory,
  DiscountMethod,
  LineItemInput,
  PricingContext,
} from '@/types/discount';
import { DiscountWithRules } from './DiscountEligibilityService';

export interface CalculationResult {
  discountAmount: number;
  calculationSnapshot: any;
  lineItemDiscounts?: Record<string, number>;
  isPaymentMethodDiscount?: boolean;
  isShippingMethodOrderDiscount?: boolean;
  paymentProvider?: string;
  shippingMethodName?: string;
}

export const DiscountCalculationService = {
  /**
   * Helper: Check if a line item is eligible based on discount targets and exclusions.
   */
  isItemEligible(item: LineItemInput, discount: DiscountWithRules): boolean {
    const excludedProductTargets = discount.targets.filter(
      (t) => t.targetType === 'EXCLUDED_PRODUCT'
    );
    if (excludedProductTargets.some((t) => t.targetId === item.productId)) {
      return false;
    }

    const excludedCollectionTargets = discount.targets.filter(
      (t) => t.targetType === 'EXCLUDED_COLLECTION'
    );
    if (
      item.collectionIds &&
      excludedCollectionTargets.some((t) => item.collectionIds?.includes(t.targetId))
    ) {
      return false;
    }

    const appliesTo = discount.appliesTo || 'ALL';

    if (appliesTo === 'ALL') {
      return true;
    }

    const targets = discount.targets;

    if (appliesTo === 'PRODUCTS') {
      const productTargets = targets.filter((t) => t.targetType === 'PRODUCT');
      if (productTargets.length > 0) {
        return productTargets.some((t) => t.targetId === item.productId);
      }
      // Fallback to targetIdsJson if present
      if (discount.targetIdsJson) {
        try {
          const ids: string[] = JSON.parse(discount.targetIdsJson);
          return ids.includes(item.productId);
        } catch { }
      }
      return false;
    }

    if (appliesTo === 'COLLECTIONS') {
      const collectionTargets = targets.filter((t) => t.targetType === 'COLLECTION');
      if (collectionTargets.length > 0 && item.collectionIds) {
        return collectionTargets.some((t) => item.collectionIds?.includes(t.targetId));
      }
      if (discount.targetIdsJson && item.collectionIds) {
        try {
          const ids: string[] = JSON.parse(discount.targetIdsJson);
          return ids.some((id) => item.collectionIds?.includes(id));
        } catch { }
      }
      return false;
    }

    if (appliesTo === 'CATEGORIES') {
      const categoryTargets = targets.filter((t) => t.targetType === 'CATEGORY');
      if (categoryTargets.length > 0 && item.categoryId) {
        return categoryTargets.some((t) => t.targetId === item.categoryId);
      }
      return false;
    }

    if (appliesTo === 'TAGS') {
      const tagTargets = targets.filter((t) => t.targetType === 'TAG');
      if (tagTargets.length > 0 && item.productTags) {
        const itemTags = item.productTags.map((t) => t.toLowerCase());
        return tagTargets.some((t) => itemTags.includes(t.targetId.toLowerCase()));
      }
      return false;
    }

    return true;
  },

  /**
   * Calculate Product-Level Discount
   */
  calculateProductDiscount(
    discount: DiscountWithRules,
    context: PricingContext
  ): CalculationResult {
    const eligibleItems = context.items.filter((item) => this.isItemEligible(item, discount));

    if (eligibleItems.length === 0) {
      return {
        discountAmount: 0,
        calculationSnapshot: { message: 'No eligible items in cart' },
      };
    }

    let totalDiscount = 0;
    const lineAllocations: Record<string, number> = {};

    // Check minimum eligible products quantity if specified
    if (discount.minimumRequirementType === 'ELIGIBLE_QUANTITY') {
      const eligibleQty = eligibleItems.reduce((sum, item) => sum + item.quantity, 0);
      const minEligible = discount.minimumQuantity || 0;
      if (eligibleQty < minEligible) {
        return {
          discountAmount: 0,
          calculationSnapshot: {
            message: `Requires at least ${minEligible} eligible items, currently have ${eligibleQty}`,
          },
        };
      }
    }

    const valueType = discount.valueType || discount.type;

    if (valueType === 'PERCENTAGE') {
      for (const item of eligibleItems) {
        const itemSavings = (item.lineTotal * discount.value) / 100;
        const roundedSavings = Number(itemSavings.toFixed(2));
        lineAllocations[item.variantId] = (lineAllocations[item.variantId] || 0) + roundedSavings;
        totalDiscount += roundedSavings;
      }
    } else if (valueType === 'FIXED_AMOUNT') {
      // Fixed amount off: either per item or total pool across eligible items
      let remainingDiscount = discount.value;
      for (const item of eligibleItems) {
        if (remainingDiscount <= 0) break;
        const applicable = Math.min(item.lineTotal, remainingDiscount);
        lineAllocations[item.variantId] = Number(applicable.toFixed(2));
        totalDiscount += applicable;
        remainingDiscount -= applicable;
      }
    } else if (valueType === 'FIXED_PRICE') {
      // Fixed unit price: each unit sells for $discount.value
      for (const item of eligibleItems) {
        if (item.price > discount.value) {
          const savingsPerUnit = item.price - discount.value;
          const itemSavings = Number((savingsPerUnit * item.quantity).toFixed(2));
          lineAllocations[item.variantId] = itemSavings;
          totalDiscount += itemSavings;
        }
      }
    } else if (valueType === 'BUY_X_GET_Y') {
      let bxgyConfig: any = null;
      try {
        if (discount.configurationJson) {
          bxgyConfig = JSON.parse(discount.configurationJson);
        }
      } catch { }

      const buyQty = bxgyConfig?.buyQuantity || 2;
      const getQty = bxgyConfig?.getQuantity || 1;
      const bxgyDiscountType = bxgyConfig?.discountType || 'FREE';
      const bxgyDiscountVal = bxgyConfig?.discountValue !== undefined ? bxgyConfig.discountValue : 100;
      const maxUses = bxgyConfig?.maxUsesPerOrder || 999;

      // Count buy items
      const buyItemPool = eligibleItems.filter((item) => {
        if (!bxgyConfig?.buyTargetIds || bxgyConfig.buyTargetIds.length === 0) return true;
        return bxgyConfig.buyTargetIds.includes(item.productId);
      });

      const totalBuyCount = buyItemPool.reduce((sum, item) => sum + item.quantity, 0);
      const possibleSets = Math.floor(totalBuyCount / buyQty);
      const appliedSets = Math.min(possibleSets, maxUses);

      if (appliedSets > 0) {
        let totalGetUnitsAllowed = appliedSets * getQty;

        // Find Get items (sorted lowest price first for standard retail BXGY)
        const getItemPool = [...eligibleItems]
          .filter((item) => {
            if (!bxgyConfig?.getTargetIds || bxgyConfig.getTargetIds.length === 0) return true;
            return bxgyConfig.getTargetIds.includes(item.productId);
          })
          .sort((a, b) => a.price - b.price);

        for (const item of getItemPool) {
          if (totalGetUnitsAllowed <= 0) break;
          const discountableUnits = Math.min(item.quantity, totalGetUnitsAllowed);
          let unitDiscount = 0;
          if (bxgyDiscountType === 'FREE' || bxgyDiscountVal === 100) {
            unitDiscount = item.price;
          } else if (bxgyDiscountType === 'PERCENTAGE') {
            unitDiscount = (item.price * bxgyDiscountVal) / 100;
          } else if (bxgyDiscountType === 'AMOUNT') {
            unitDiscount = Math.min(item.price, bxgyDiscountVal);
          }

          const lineSavings = Number((unitDiscount * discountableUnits).toFixed(2));
          lineAllocations[item.variantId] = (lineAllocations[item.variantId] || 0) + lineSavings;
          totalDiscount += lineSavings;
          totalGetUnitsAllowed -= discountableUnits;
        }
      }
    }

    // Apply maximum cap if specified
    if (discount.maximumDiscountAmount && discount.maximumDiscountAmount > 0) {
      totalDiscount = Math.min(totalDiscount, discount.maximumDiscountAmount);
    }

    totalDiscount = Number(Math.max(0, totalDiscount).toFixed(2));

    return {
      discountAmount: totalDiscount,
      lineItemDiscounts: lineAllocations,
      calculationSnapshot: {
        ruleTitle: discount.title,
        category: 'PRODUCT',
        method: discount.method,
        valueType,
        value: discount.value,
        amount: totalDiscount,
        explanation: `${discount.value}${valueType === 'PERCENTAGE' ? '%' : '$'} off eligible items`,
        lineAllocations,
      },
    };
  },

  /**
   * Calculate Order-Level Discount (including Payment Method and Shipping Method conditions)
   */
  calculateOrderDiscount(
    discount: DiscountWithRules,
    context: PricingContext
  ): CalculationResult {
    const isPaymentMethodCondition = discount.conditions.some(
      (c) => c.conditionType === 'PAYMENT_METHOD'
    );
    const isShippingMethodCondition = discount.conditions.some(
      (c) => c.conditionType === 'SHIPPING_METHOD'
    );

    let baseSubtotal = context.subtotal;

    // If appliesTo is targeted to collections or categories or products
    if (discount.appliesTo && discount.appliesTo !== 'ALL') {
      const eligibleItems = context.items.filter((item) => this.isItemEligible(item, discount));
      baseSubtotal = eligibleItems.reduce((sum, item) => sum + item.lineTotal, 0);
    }

    const valueType = discount.valueType || discount.type;
    let discountAmount = 0;

    if (valueType === 'PERCENTAGE') {
      discountAmount = (baseSubtotal * discount.value) / 100;
    } else {
      discountAmount = Math.min(baseSubtotal, discount.value);
    }

    // Apply cap
    if (discount.maximumDiscountAmount && discount.maximumDiscountAmount > 0) {
      discountAmount = Math.min(discountAmount, discount.maximumDiscountAmount);
    }

    discountAmount = Number(Math.max(0, discountAmount).toFixed(2));

    let explanation = `${discount.value}${valueType === 'PERCENTAGE' ? '%' : '$'} order discount`;
    if (isPaymentMethodCondition) {
      explanation += ` for paying via ${context.paymentMethod?.name || context.paymentMethod?.provider}`;
    } else if (isShippingMethodCondition) {
      explanation += ` for choosing ${context.shippingMethod?.name}`;
    }

    return {
      discountAmount,
      isPaymentMethodDiscount: isPaymentMethodCondition,
      isShippingMethodOrderDiscount: isShippingMethodCondition,
      paymentProvider: context.paymentMethod?.provider,
      shippingMethodName: context.shippingMethod?.name,
      calculationSnapshot: {
        ruleTitle: discount.title,
        category: 'ORDER',
        method: discount.method,
        valueType,
        value: discount.value,
        amount: discountAmount,
        explanation,
      },
    };
  },

  /**
   * Calculate Shipping Discount (reduces shipping fee)
   */
  calculateShippingDiscount(
    discount: DiscountWithRules,
    context: PricingContext
  ): CalculationResult {
    const shippingFee = context.shippingMethod ? context.shippingMethod.price : 0;
    if (shippingFee <= 0) {
      return {
        discountAmount: 0,
        calculationSnapshot: { message: 'Shipping is already free' },
      };
    }

    let shippingDiscountConfig: any = null;
    try {
      if (discount.configurationJson) {
        shippingDiscountConfig = JSON.parse(discount.configurationJson);
      }
    } catch { }

    const shippingType =
      shippingDiscountConfig?.shippingDiscountType ||
      (discount.valueType === 'FREE' || discount.type === 'FREE_SHIPPING'
        ? 'FREE'
        : discount.valueType);

    let discountAmount = 0;

    if (shippingType === 'FREE' || discount.valueType === 'FREE') {
      discountAmount = shippingFee;
    } else if (shippingType === 'PERCENTAGE' || discount.valueType === 'PERCENTAGE') {
      discountAmount = (shippingFee * discount.value) / 100;
    } else {
      discountAmount = Math.min(shippingFee, discount.value);
    }

    // Check maximum shipping discount cap
    const maxCap =
      shippingDiscountConfig?.maxShippingDiscount || discount.maximumDiscountAmount;
    if (maxCap && maxCap > 0) {
      discountAmount = Math.min(discountAmount, maxCap);
    }

    discountAmount = Number(Math.max(0, Math.min(shippingFee, discountAmount)).toFixed(2));

    return {
      discountAmount,
      calculationSnapshot: {
        ruleTitle: discount.title,
        category: 'SHIPPING',
        method: discount.method,
        valueType: shippingType,
        value: discount.value,
        amount: discountAmount,
        explanation:
          shippingType === 'FREE'
            ? 'Free shipping promotion'
            : `${discount.value}${shippingType === 'PERCENTAGE' ? '%' : '$'} off shipping`,
      },
    };
  },

  /**
   * Authoritative Master Calculation
   */
  calculateDiscount(
    discount: DiscountWithRules,
    context: PricingContext
  ): CalculatedAppliedDiscount | null {
    let result: CalculationResult;

    if (discount.category === 'PRODUCT') {
      result = this.calculateProductDiscount(discount, context);
    } else if (discount.category === 'SHIPPING') {
      result = this.calculateShippingDiscount(discount, context);
    } else {
      // ORDER discount
      result = this.calculateOrderDiscount(discount, context);
    }

    if (result.discountAmount <= 0) {
      return null;
    }

    return {
      discountId: discount.id,
      title: discount.title,
      category: discount.category as DiscountCategory,
      method: discount.method as DiscountMethod,
      code: discount.code,
      discountAmount: result.discountAmount,
      description: discount.description || undefined,
      isPaymentMethodDiscount: result.isPaymentMethodDiscount,
      isShippingMethodOrderDiscount: result.isShippingMethodOrderDiscount,
      paymentProvider: result.paymentProvider,
      shippingMethodName: result.shippingMethodName,
      calculationSnapshot: result.calculationSnapshot,
    };
  },
};
