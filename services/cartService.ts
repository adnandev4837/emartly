import prisma from '@/lib/database/prisma';
import { CheckoutPricingService } from './CheckoutPricingService';
import { DiscountValidationService } from './DiscountValidationService';

export const cartService = {
  async getOrCreateCart(token: string, customerId?: string) {
    let cart = await prisma.cart.findUnique({
      where: { token },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: true,
              },
            },
          },
        },
      },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: {
          token,
          customerId: customerId || null,
        },
        include: {
          items: {
            include: {
              variant: {
                include: {
                  product: true,
                },
              },
            },
          },
        },
      });
    }

    return this.calculateCartTotals(cart);
  },

  async addToCart(token: string, variantId: string, quantity: number = 1, customerId?: string) {
    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { product: true },
    });

    if (!variant) throw new Error('Product variant not found');
    if (variant.trackInventory && !variant.continueSellingOutOfStock) {
      if (variant.inventoryQuantity < quantity) {
        throw new Error(`Only ${variant.inventoryQuantity} items available in stock.`);
      }
    }

    let cart = await prisma.cart.findUnique({ where: { token } });
    if (!cart) {
      cart = await prisma.cart.create({
        data: { token, customerId: customerId || null },
      });
    }

    const existingItem = await prisma.cartItem.findUnique({
      where: {
        cartId_variantId: {
          cartId: cart.id,
          variantId,
        },
      },
    });

    if (existingItem) {
      const newQty = existingItem.quantity + quantity;
      if (variant.trackInventory && !variant.continueSellingOutOfStock && variant.inventoryQuantity < newQty) {
        throw new Error(`Cannot add more. Only ${variant.inventoryQuantity} items in stock.`);
      }

      await prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: newQty },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId,
          quantity,
          priceSnapshot: variant.price,
        },
      });
    }

    return this.getOrCreateCart(token);
  },

  async updateQuantity(token: string, variantId: string, quantity: number) {
    const cart = await prisma.cart.findUnique({ where: { token } });
    if (!cart) throw new Error('Cart not found');

    if (quantity <= 0) {
      return this.removeItem(token, variantId);
    }

    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
    });
    if (!variant) throw new Error('Variant not found');

    if (variant.trackInventory && !variant.continueSellingOutOfStock && variant.inventoryQuantity < quantity) {
      throw new Error(`Only ${variant.inventoryQuantity} units available.`);
    }

    await prisma.cartItem.update({
      where: {
        cartId_variantId: {
          cartId: cart.id,
          variantId,
        },
      },
      data: { quantity },
    });

    return this.getOrCreateCart(token);
  },

  async removeItem(token: string, variantId: string) {
    const cart = await prisma.cart.findUnique({ where: { token } });
    if (!cart) return null;

    await prisma.cartItem.deleteMany({
      where: {
        cartId: cart.id,
        variantId,
      },
    });

    return this.getOrCreateCart(token);
  },

  async applyDiscount(token: string, code: string) {
    const cart = await prisma.cart.findUnique({
      where: { token },
      include: {
        items: {
          include: {
            variant: {
              include: { product: true },
            },
          },
        },
      },
    });
    if (!cart) throw new Error('Cart not found');

    const customer = cart.customerId
      ? await prisma.customer.findUnique({ where: { id: cart.customerId } })
      : null;

    const enrichedItems = await CheckoutPricingService.enrichLineItems(cart.items);
    const subtotal = enrichedItems.reduce((sum, item) => sum + item.lineTotal, 0);

    const validation = await DiscountValidationService.validateCode(code, {
      items: enrichedItems,
      subtotal,
      currency: 'USD',
      customer: {
        id: customer?.id || undefined,
        email: customer?.email || undefined,
        tags: customer?.tags ? customer.tags.split(',').map((t) => t.trim()) : [],
        ordersCount: customer?.ordersCount ?? 0,
        isGuest: !customer,
      },
      discountCode: code,
    });

    if (!validation.valid) {
      throw new Error(validation.message || 'Invalid discount code');
    }

    await prisma.cart.update({
      where: { id: cart.id },
      data: { discountCode: code.toUpperCase() },
    });

    return this.getOrCreateCart(token);
  },

  async removeDiscount(token: string) {
    await prisma.cart.update({
      where: { token },
      data: { discountCode: null },
    });
    return this.getOrCreateCart(token);
  },

  async calculateCartTotals(cart: any) {
    const items = cart.items.map((item: any) => ({
      id: item.id,
      variantId: item.variantId,
      productId: item.variant.productId,
      title: item.variant.product.title,
      variantTitle: item.variant.title,
      sku: item.variant.sku,
      price: item.variant.price,
      compareAtPrice: item.variant.compareAtPrice,
      image: item.variant.image || item.variant.product.featuredImage,
      quantity: item.quantity,
      lineTotal: item.variant.price * item.quantity,
      availableStock: item.variant.inventoryQuantity,
      options: item.variant.optionsJson ? JSON.parse(item.variant.optionsJson) : {},
    }));

    const itemCount = items.reduce((sum: number, item: any) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum: number, item: any) => sum + item.lineTotal, 0);

    const customer = cart.customerId
      ? await prisma.customer.findUnique({ where: { id: cart.customerId } })
      : null;

    const enrichedItems = await CheckoutPricingService.enrichLineItems(cart.items);

    const storeSettings = await prisma.storeSettings.findFirst();
    const defaultShippingFee = storeSettings?.defaultShippingFee || 10;
    const currency = storeSettings?.currency || 'USD';
    const currencySymbol = storeSettings?.currencySymbol || '$';

    const pricing = await CheckoutPricingService.calculatePricing({
      items: enrichedItems,
      subtotal,
      currency,
      customer: {
        id: customer?.id || undefined,
        email: customer?.email || undefined,
        tags: customer?.tags ? customer.tags.split(',').map((t) => t.trim()) : [],
        ordersCount: customer?.ordersCount ?? 0,
        isGuest: !customer,
      },
      shippingMethod: {
        name: 'Standard Ground',
        price: defaultShippingFee,
      },
      discountCode: cart.discountCode,
    });

    const freeShippingThreshold = storeSettings?.freeShippingThreshold || 100;
    const qualifiesForFreeShipping = pricing.shippingDiscountAmount >= defaultShippingFee || subtotal >= freeShippingThreshold;
    const freeShippingRemaining = Math.max(0, freeShippingThreshold - subtotal);
    const freeShippingProgress = Math.min(100, Math.round((subtotal / freeShippingThreshold) * 100));

    // Detailed applied discounts list
    const appliedDiscounts = pricing.appliedDiscounts;
    const primaryDiscount = appliedDiscounts.length > 0 ? appliedDiscounts[0] : null;

    return {
      id: cart.id,
      token: cart.token,
      items,
      itemCount,
      subtotal: pricing.subtotal,
      discountCode: cart.discountCode,
      discountAmount: pricing.totalDiscountAmount,
      productDiscountAmount: pricing.productDiscountAmount,
      orderDiscountAmount: pricing.orderDiscountAmount,
      paymentDiscountAmount: pricing.paymentDiscountAmount,
      shippingDiscountAmount: pricing.shippingDiscountAmount,
      discountDetails: primaryDiscount
        ? {
            id: primaryDiscount.discountId,
            title: primaryDiscount.title,
            category: primaryDiscount.category,
            method: primaryDiscount.method,
            discountAmount: primaryDiscount.discountAmount,
          }
        : null,
      appliedDiscounts,
      lineItemDiscounts: pricing.lineItemDiscounts,
      shippingFee: pricing.finalShippingFee,
      qualifiesForFreeShipping,
      freeShippingThreshold,
      freeShippingRemaining,
      freeShippingProgress,
      taxAmount: pricing.taxAmount,
      totalPrice: pricing.totalPrice,
      currency,
      currencySymbol,
    };
  },
};
