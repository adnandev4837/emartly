import prisma from '@/lib/database/prisma';
import {
  CalculatedAppliedDiscount,
  LineItemInput,
  PricingBreakdown,
  PricingContext,
} from '@/types/discount';
import { AutomaticDiscountService } from './AutomaticDiscountService';
import { DiscountValidationService } from './DiscountValidationService';
import { DiscountCombinationService } from './DiscountCombinationService';
import { DiscountWithRules } from './DiscountEligibilityService';
import { DiscountUsageService } from './DiscountUsageService';

export const CheckoutPricingService = {
  /**
   * Helper: Enrich raw cart items with collections, categories, and tags from database.
   */
  async enrichLineItems(rawItems: any[], storeId?: string): Promise<LineItemInput[]> {
    if (!rawItems || rawItems.length === 0) return [];

    const productIds = Array.from(new Set(rawItems.map((i) => i.productId || i.variant?.productId).filter(Boolean)));

    const products = await prisma.product.findMany({
      where: {
        id: { in: productIds as string[] },
        ...(storeId ? { storeId } : {}),
      },
      include: {
        collectionProducts: {
          select: { collectionId: true },
        },
      },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    return rawItems.map((item) => {
      const prodId = item.productId || item.variant?.productId;
      const product = prodId ? productMap.get(prodId) : null;
      const tags = product?.tags ? product.tags.split(',').map((t) => t.trim()) : [];
      const collectionIds = product?.collectionProducts?.map((cp) => cp.collectionId) || [];

      const price = Number(item.price !== undefined ? item.price : item.variant?.price || 0);
      const quantity = Number(item.quantity || 1);
      const lineTotal = Number((price * quantity).toFixed(2));

      return {
        id: item.id,
        variantId: item.variantId || item.variant?.id,
        productId: prodId,
        title: item.title || item.variant?.product?.title || 'Product',
        variantTitle: item.variantTitle || item.variant?.title,
        price,
        compareAtPrice: item.compareAtPrice ?? item.variant?.compareAtPrice,
        quantity,
        lineTotal,
        collectionIds,
        productTags: tags,
        image: item.image || item.variant?.image || product?.featuredImage,
        sku: item.sku || item.variant?.sku,
        taxable: item.variant?.taxable ?? product?.taxable ?? true,
      };
    });
  },

  /**
   * Calculate complete authoritative pricing breakdown.
   */
  async calculatePricing(storeId: string, context: PricingContext): Promise<PricingBreakdown> {
    const subtotal = Number(
      context.items.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)
    );

    const safeContext = {
      ...context,
      storeId,
      subtotal,
    };

    // 1. Evaluate candidate automatic discounts
    const automaticCandidates = await AutomaticDiscountService.evaluateAutomaticDiscounts(
      storeId,
      safeContext
    );

    // 2. Evaluate discount code if entered
    let codeCandidate: {
      discount: DiscountWithRules;
      calculated: CalculatedAppliedDiscount;
    } | null = null;

    if (safeContext.discountCode && safeContext.discountCode.trim()) {
      const validation = await DiscountValidationService.validateCode(
        storeId,
        safeContext.discountCode,
        safeContext
      );
      if (validation.valid && validation.discount && validation.calculated) {
        codeCandidate = {
          discount: validation.discount,
          calculated: validation.calculated,
        };
      }
    }

    // 3. Combine automatic candidates + code candidate
    const allCandidates = [...automaticCandidates];
    if (codeCandidate) {
      allCandidates.push(codeCandidate);
    }

    // Resolve best combination
    const finalSet = DiscountCombinationService.resolveBestCombination(allCandidates);
    const appliedDiscounts = finalSet.map((s) => s.calculated);

    // 4. Categorize applied discount amounts
    let productDiscountAmount = 0;
    let orderDiscountAmount = 0;
    let paymentDiscountAmount = 0;
    let shippingMethodOrderDiscountAmount = 0;
    let shippingDiscountAmount = 0;

    const lineItemDiscounts: Record<string, {
      discountAmount: number;
      discountedUnitPrice: number;
      finalLineTotal: number;
    }> = {};

    for (const d of appliedDiscounts) {
      if (d.category === 'PRODUCT') {
        productDiscountAmount += d.discountAmount;
        // Merge line item allocations
        if (d.calculationSnapshot?.lineAllocations) {
          for (const [vId, alloc] of Object.entries(d.calculationSnapshot.lineAllocations)) {
            const item = safeContext.items.find((i) => i.variantId === vId);
            const prevAlloc = lineItemDiscounts[vId]?.discountAmount || 0;
            const newAlloc = prevAlloc + Number(alloc);
            const lineTotal = item?.lineTotal || 0;
            const finalLineTotal = Math.max(0, lineTotal - newAlloc);
            const qty = item?.quantity || 1;
            const discountedUnitPrice = Number((finalLineTotal / qty).toFixed(2));

            lineItemDiscounts[vId] = {
              discountAmount: newAlloc,
              discountedUnitPrice,
              finalLineTotal,
            };
          }
        }
      } else if (d.category === 'SHIPPING') {
        shippingDiscountAmount += d.discountAmount;
      } else if (d.category === 'ORDER') {
        if (d.isPaymentMethodDiscount) {
          paymentDiscountAmount += d.discountAmount;
        } else if (d.isShippingMethodOrderDiscount) {
          shippingMethodOrderDiscountAmount += d.discountAmount;
        } else {
          orderDiscountAmount += d.discountAmount;
        }
      }
    }

    // Cap total discounts to not exceed subtotal
    const totalOrderLevelDiscountAmount = Number(
      (orderDiscountAmount + paymentDiscountAmount + shippingMethodOrderDiscountAmount).toFixed(2)
    );
    let totalDiscountAmount = Number(
      (productDiscountAmount + totalOrderLevelDiscountAmount).toFixed(2)
    );
    if (totalDiscountAmount > subtotal) {
      totalDiscountAmount = subtotal;
    }

    // 5. Shipping fee calculations
    const storeSettings = await prisma.storeSettings.findUnique({ where: { storeId } });
    const originalShippingFee = safeContext.shippingMethod
      ? Number(
          safeContext.shippingMethod.originalPrice !== undefined
            ? safeContext.shippingMethod.originalPrice
            : safeContext.shippingMethod.price
        )
      : 0;

    const isMethodFree = Boolean(
      safeContext.shippingMethod?.type === 'FREE_SHIPPING' ||
      safeContext.shippingMethod?.isFree === true ||
      (safeContext.shippingMethod && Number(safeContext.shippingMethod.price) === 0)
    );

    if (isMethodFree && originalShippingFee > 0) {
      shippingDiscountAmount = originalShippingFee;
    } else {
      shippingDiscountAmount = Number(
        Math.min(originalShippingFee, shippingDiscountAmount).toFixed(2)
      );
    }

    const finalShippingFee = Number(
      Math.max(0, originalShippingFee - shippingDiscountAmount).toFixed(2)
    );

    // 6. Payment method fee
    const paymentExtraFee = safeContext.paymentMethod?.extraFee
      ? Number(safeContext.paymentMethod.extraFee)
      : 0;

    // 7. Taxes (only applied when an active TaxRegion matches at checkout)
    let taxRate = 0;
    const activeTaxRegions = await prisma.taxRegion.findMany({
      where: { storeId, isActive: true },
    });

    if (activeTaxRegions.length > 0) {
      const addrCountryCode = (safeContext.shippingAddress?.countryCode || '').trim().toUpperCase();
      const addrCountryName = (safeContext.shippingAddress?.countryName || '').trim().toLowerCase();
      const addrState = (safeContext.shippingAddress?.state || '').trim().toUpperCase();

      const matchesCountry = (r: { countryCode: string; countryName: string }) => {
        const rc = r.countryCode.trim().toUpperCase();
        const rn = r.countryName.trim().toLowerCase();
        return (
          (addrCountryCode && (rc === addrCountryCode || rn === addrCountryCode.toLowerCase())) ||
          (addrCountryName && (rn === addrCountryName || rc.toLowerCase() === addrCountryName))
        );
      };

      const exactRegionMatch =
        addrState
          ? activeTaxRegions.find(
              (r) =>
                matchesCountry(r) &&
                r.regionCode &&
                r.regionCode.trim().toUpperCase() === addrState
            )
          : undefined;

      const countryMatch = activeTaxRegions.find(
        (r) => matchesCountry(r) && !r.regionCode
      );

      const wildcardMatch = activeTaxRegions.find((r) => r.countryCode.trim() === '*');

      const resolvedRegion = exactRegionMatch || countryMatch || wildcardMatch;
      if (resolvedRegion) {
        taxRate = resolvedRegion.taxRate;
      }
    }

    const afterDiscountSubtotal = Math.max(0, subtotal - totalDiscountAmount);
    const rawTaxableSubtotal = safeContext.items.reduce((sum, item) => {
      if (item.taxable === false) return sum;
      const itemTotal = lineItemDiscounts[item.variantId]?.finalLineTotal ?? item.lineTotal;
      return sum + itemTotal;
    }, 0);
    const taxableShare = subtotal > 0 ? rawTaxableSubtotal / subtotal : 0;
    const taxableSubtotal = Math.max(
      0,
      rawTaxableSubtotal - totalOrderLevelDiscountAmount * taxableShare
    );
    const taxAmount = Number((taxableSubtotal * taxRate).toFixed(2));

    // 8. Total Price
    const totalPrice = Number(
      (afterDiscountSubtotal + finalShippingFee + paymentExtraFee + taxAmount).toFixed(2)
    );

    return {
      subtotal,
      productDiscountAmount: Number(productDiscountAmount.toFixed(2)),
      orderDiscountAmount: Number(orderDiscountAmount.toFixed(2)),
      paymentDiscountAmount: Number(paymentDiscountAmount.toFixed(2)),
      shippingMethodOrderDiscountAmount: Number(shippingMethodOrderDiscountAmount.toFixed(2)),
      totalOrderLevelDiscountAmount,
      totalDiscountAmount,
      originalShippingFee,
      shippingDiscountAmount,
      finalShippingFee,
      paymentExtraFee,
      taxAmount,
      totalPrice,
      currency: safeContext.currency || storeSettings?.currency || 'USD',
      appliedDiscounts,
      lineItemDiscounts,
    };
  },

  /**
   * Persist applied discounts and usages inside order creation transaction.
   */
  async persistOrderDiscounts(
    orderId: string,
    pricingBreakdown: PricingBreakdown,
    customerInfo: { customerId?: string | null; customerEmail?: string | null },
    txClient: any
  ) {
    for (const applied of pricingBreakdown.appliedDiscounts) {
      // 1. Create immutable snapshot record
      await txClient.appliedDiscount.create({
        data: {
          orderId,
          discountId: applied.discountId || null,
          title: applied.title,
          category: applied.category,
          code: applied.code || null,
          discountAmount: applied.discountAmount,
          calculationSnapshot: JSON.stringify(applied.calculationSnapshot),
        },
      });

      // 2. If backed by a discount record, record usage and increment atomic counter
      if (applied.discountId) {
        await DiscountUsageService.recordUsage(
          {
            discountId: applied.discountId,
            orderId,
            customerId: customerInfo.customerId,
            customerEmail: customerInfo.customerEmail,
            discountAmount: applied.discountAmount,
          },
          txClient
        );
      }
    }
  },
};
