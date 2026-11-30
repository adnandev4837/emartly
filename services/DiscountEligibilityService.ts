import prisma from '@/lib/database/prisma';
import { PricingContext } from '@/types/discount';

export interface DiscountWithRules {
  id: string;
  title: string;
  description?: string | null;
  category: string;
  method: string;
  status: string;
  code?: string | null;
  valueType: string;
  value: number;
  maximumDiscountAmount?: number | null;
  minimumPurchaseAmount?: number | null;
  minimumQuantity?: number | null;
  minimumRequirementType: string;
  minimumRequirementValue: number;
  appliesTo: string;
  targetIdsJson?: string | null;
  startsAt: Date;
  endsAt?: Date | null;
  usageLimit?: number | null;
  usageCount: number;
  oncePerCustomer: boolean;
  perCustomerLimit?: number | null;
  customerEligibility: string;
  combinesWithProductDiscounts: boolean;
  combinesWithOrderDiscounts: boolean;
  combinesWithShippingDiscounts: boolean;
  configurationJson?: string | null;
  isActive: boolean;
  type?: string;
  conditions: Array<{
    id?: string;
    conditionType: string;
    operator: string;
    value: string;
  }>;
  targets: Array<{
    id?: string;
    targetType: string;
    targetId: string;
  }>;
}

export interface EligibilityResult {
  eligible: boolean;
  reason?: string;
}

export const DiscountEligibilityService = {
  /**
   * Check status, date scheduling, usage limit, customer eligibility,
   * minimum purchase requirements, and payment/shipping conditions.
   */
  async checkEligibility(
    discount: DiscountWithRules,
    context: PricingContext
  ): Promise<EligibilityResult> {
    const now = new Date();

    // 1. Check Active Status
    if (!discount.isActive || discount.status === 'DISABLED') {
      return { eligible: false, reason: 'This discount is currently disabled or inactive.' };
    }

    // 2. Check Dates / Scheduling
    if (discount.startsAt && new Date(discount.startsAt) > now) {
      return { eligible: false, reason: 'This promotion has not started yet.' };
    }
    if (discount.endsAt && new Date(discount.endsAt) < now) {
      return { eligible: false, reason: 'This discount has expired.' };
    }

    // 3. Check Overall Usage Limit
    if (discount.usageLimit && discount.usageCount >= discount.usageLimit) {
      return { eligible: false, reason: 'This discount has reached its total usage limit.' };
    }

    // 4. Check Customer Per-User Limit
    const limitPerCustomer = discount.oncePerCustomer
      ? 1
      : discount.perCustomerLimit && discount.perCustomerLimit > 0
      ? discount.perCustomerLimit
      : null;

    if (limitPerCustomer) {
      const customerId = context.customer?.id;
      const customerEmail = context.customer?.email || context.shippingAddress?.firstName; // email fallback
      const searchEmail = context.customer?.email;

      if (customerId || searchEmail) {
        const whereClause: any = { discountId: discount.id };
        if (customerId && searchEmail) {
          whereClause.OR = [{ customerId }, { customerEmail: searchEmail }];
        } else if (customerId) {
          whereClause.customerId = customerId;
        } else if (searchEmail) {
          whereClause.customerEmail = searchEmail;
        }

        const priorUsages = await prisma.discountUsage.count({ where: whereClause });
        if (priorUsages >= limitPerCustomer) {
          return {
            eligible: false,
            reason: 'You have already reached the maximum usage limit for this promotion.',
          };
        }
      }
    }

    // 5. Customer Eligibility Type
    const custEligibility = discount.customerEligibility || 'ALL';
    if (custEligibility === 'LOGGED_IN' && (!context.customer?.id || context.customer.isGuest)) {
      return { eligible: false, reason: 'This discount is only available to registered customers.' };
    }
    if (custEligibility === 'GUEST' && context.customer?.id && !context.customer.isGuest) {
      return { eligible: false, reason: 'This discount is only available to guest checkouts.' };
    }

    if (custEligibility === 'NEW_CUSTOMERS') {
      let ordersCount = context.customer?.ordersCount ?? 0;
      if (context.customer?.email && ordersCount === 0) {
        // Query DB to verify no prior completed orders with this email
        const count = await prisma.order.count({
          where: {
            OR: [
              { guestEmail: context.customer.email },
              context.customer.id ? { customerId: context.customer.id } : {},
            ],
          },
        });
        ordersCount = count;
      }
      if (ordersCount > 0) {
        return { eligible: false, reason: 'This discount is valid only for first-time customers.' };
      }
    }

    if (custEligibility === 'RETURNING_CUSTOMERS') {
      let ordersCount = context.customer?.ordersCount ?? 0;
      if (context.customer?.email && ordersCount === 0) {
        const count = await prisma.order.count({
          where: {
            OR: [
              { guestEmail: context.customer.email },
              context.customer.id ? { customerId: context.customer.id } : {},
            ],
          },
        });
        ordersCount = count;
      }
      if (ordersCount === 0) {
        return { eligible: false, reason: 'This discount is valid only for returning customers.' };
      }
    }

    // Customer Tags condition
    const tagConditions = discount.conditions.filter((c) => c.conditionType === 'CUSTOMER_TAG');
    if (tagConditions.length > 0) {
      const customerTags = (context.customer?.tags || []).map((t) => t.trim().toLowerCase());
      const hasMatchingTag = tagConditions.some((c) => {
        let requiredTags: string[] = [];
        try {
          requiredTags = Array.isArray(JSON.parse(c.value))
            ? JSON.parse(c.value).map((t: string) => t.trim().toLowerCase())
            : [c.value.trim().toLowerCase()];
        } catch {
          requiredTags = c.value.split(',').map((t) => t.trim().toLowerCase());
        }
        return requiredTags.some((rt) => customerTags.includes(rt));
      });
      if (!hasMatchingTag) {
        return { eligible: false, reason: 'Your customer account does not qualify for this offer.' };
      }
    }

    // Specific Customer IDs / Emails condition
    const customerIdConditions = discount.conditions.filter((c) => c.conditionType === 'CUSTOMER_ID');
    if (customerIdConditions.length > 0) {
      const allowedIds = customerIdConditions.flatMap((c) => {
        try {
          return JSON.parse(c.value);
        } catch {
          return [c.value];
        }
      });
      if (!context.customer?.id || !allowedIds.includes(context.customer.id)) {
        return { eligible: false, reason: 'This discount is not available for your customer account.' };
      }
    }

    // Country Restriction
    const countryConditions = discount.conditions.filter((c) => c.conditionType === 'COUNTRY');
    if (countryConditions.length > 0) {
      const selectedCountry = (context.shippingAddress?.countryCode || '').toUpperCase();
      const allowedCountries = countryConditions.flatMap((c) => {
        try {
          return JSON.parse(c.value).map((code: string) => code.toUpperCase());
        } catch {
          return c.value.split(',').map((code) => code.trim().toUpperCase());
        }
      });
      if (selectedCountry && !allowedCountries.includes('*') && !allowedCountries.includes(selectedCountry)) {
        return { eligible: false, reason: 'This discount is not valid for your shipping destination.' };
      }
    }

    // 6. Minimum Purchase Requirements
    const minAmount = discount.minimumPurchaseAmount || discount.minimumRequirementValue || 0;
    const reqType = discount.minimumRequirementType;

    if ((reqType === 'AMOUNT' || minAmount > 0) && context.subtotal < minAmount) {
      return {
        eligible: false,
        reason: `Minimum purchase of $${minAmount.toFixed(2)} required (current subtotal: $${context.subtotal.toFixed(2)}).`,
      };
    }

    const totalQuantity = context.items.reduce((sum, item) => sum + item.quantity, 0);
    const minQty = discount.minimumQuantity || (reqType === 'QUANTITY' ? discount.minimumRequirementValue : 0);
    if (reqType === 'QUANTITY' && minQty > 0 && totalQuantity < minQty) {
      return {
        eligible: false,
        reason: `Minimum quantity of ${minQty} items required (current: ${totalQuantity}).`,
      };
    }

    // 7. Payment Method Condition (for Payment-Method-Based Order Discounts)
    const paymentMethodConditions = discount.conditions.filter(
      (c) => c.conditionType === 'PAYMENT_METHOD'
    );
    if (paymentMethodConditions.length > 0) {
      if (!context.paymentMethod) {
        return { eligible: false, reason: 'Select a payment method to see if this discount applies.' };
      }

      const activeProvider = (context.paymentMethod.provider || '').toUpperCase();
      const activeId = context.paymentMethod.id || '';

      const matchesPayment = paymentMethodConditions.some((c) => {
        let allowedValues: string[] = [];
        try {
          const parsed = JSON.parse(c.value);
          if (Array.isArray(parsed)) {
            allowedValues = parsed.map((p) => String(p).toUpperCase());
          } else if (parsed.paymentMethodIds && Array.isArray(parsed.paymentMethodIds)) {
            allowedValues = parsed.paymentMethodIds.map((p: any) => String(p).toUpperCase());
          } else {
            allowedValues = [String(c.value).toUpperCase()];
          }
        } catch {
          allowedValues = c.value.split(',').map((v) => v.trim().toUpperCase());
        }

        return allowedValues.includes(activeProvider) || allowedValues.includes(activeId.toUpperCase());
      });

      if (!matchesPayment) {
        return {
          eligible: false,
          reason: `Only applies when paying with ${paymentMethodConditions.map((c) => c.value).join(', ')}.`,
        };
      }
    }

    // 8. Shipping Method Condition (for Shipping-Method-Based Order Discounts)
    const shippingMethodConditions = discount.conditions.filter(
      (c) => c.conditionType === 'SHIPPING_METHOD'
    );
    if (shippingMethodConditions.length > 0) {
      if (!context.shippingMethod) {
        return { eligible: false, reason: 'Select a shipping method to see if this discount applies.' };
      }

      const activeShippingId = context.shippingMethod.id || '';
      const activeShippingName = (context.shippingMethod.name || '').toLowerCase();

      const matchesShipping = shippingMethodConditions.some((c) => {
        let allowedValues: string[] = [];
        try {
          const parsed = JSON.parse(c.value);
          if (Array.isArray(parsed)) {
            allowedValues = parsed.map((p) => String(p).toLowerCase());
          } else if (parsed.shippingMethodIds && Array.isArray(parsed.shippingMethodIds)) {
            allowedValues = parsed.shippingMethodIds.map((p: any) => String(p).toLowerCase());
          } else {
            allowedValues = [String(c.value).toLowerCase()];
          }
        } catch {
          allowedValues = c.value.split(',').map((v) => v.trim().toLowerCase());
        }

        return (
          allowedValues.includes(activeShippingId.toLowerCase()) ||
          allowedValues.some((val) => activeShippingName.includes(val))
        );
      });

      if (!matchesShipping) {
        return {
          eligible: false,
          reason: 'This discount requires selecting an eligible shipping method.',
        };
      }
    }

    return { eligible: true };
  },
};
