import prisma from '@/lib/database/prisma';
import { cartService } from './cartService';
import { discountService } from './discountService';
import { CheckoutPricingService } from './CheckoutPricingService';

export interface CreateOrderInput {
  cartToken: string;
  email: string;
  phone?: string;
  shippingAddress: {
    firstName: string;
    lastName: string;
    company?: string;
    address1: string;
    address2?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
    phone?: string;
  };
  billingAddress?: any;
  shippingMethod?: {
    id?: string;
    title: string;
    rate: number;
    deliveryEstimate?: string;
  };
  paymentMethod: {
    id?: string;
    provider: 'STRIPE' | 'PAYPAL' | 'COD' | 'BANK_TRANSFER' | 'MOCK_CARD' | 'CUSTOM' | string;
    name?: string;
    cardNumberLast4?: string;
    cardBrand?: string;
    extraFee?: number;
    instructions?: string;
  };
  notes?: string;
  customerId?: string;
}

export const orderService = {
  async getAll(
    storeId: string,
    params?: {
      status?: string;
      financialStatus?: string;
      fulfillmentStatus?: string;
      search?: string;
    }
  ) {
    const where: any = { storeId };
    if (params?.status && params.status !== 'ALL') where.status = params.status;
    if (params?.financialStatus && params.financialStatus !== 'ALL')
      where.financialStatus = params.financialStatus;
    if (params?.fulfillmentStatus && params.fulfillmentStatus !== 'ALL')
      where.fulfillmentStatus = params.fulfillmentStatus;

    if (params?.search) {
      where.OR = [
        { orderNumber: { contains: params.search } },
        { guestEmail: { contains: params.search } },
      ];
    }

    return prisma.order.findMany({
      where,
      include: {
        items: true,
        customer: true,
        payments: true,
        shipments: true,
        appliedDiscounts: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  async getById(storeId: string, id: string) {
    return prisma.order.findFirst({
      where: { id, storeId },
      include: {
        items: true,
        customer: true,
        payments: true,
        refunds: true,
        shipments: true,
        appliedDiscounts: true,
      },
    });
  },

  async getByOrderNumber(storeId: string, orderNumber: string) {
    return prisma.order.findUnique({
      where: {
        storeId_orderNumber: {
          storeId,
          orderNumber,
        },
      },
      include: {
        items: true,
        customer: true,
        payments: true,
        shipments: true,
        appliedDiscounts: true,
      },
    });
  },

  async createOrderFromCart(storeId: string, input: CreateOrderInput) {
    // 1. Fetch and calculate authoritative server-side cart
    const cart = await cartService.getOrCreateCart(storeId, input.cartToken, input.customerId);

    if (!cart.items || cart.items.length === 0) {
      throw new Error('Your cart is empty.');
    }

    // 2. Validate inventory for all items (must belong to this store)
    for (const item of (cart.items as any[])) {
      const variant = await prisma.productVariant.findUnique({
        where: { id: item.variantId },
        include: { product: { select: { storeId: true } } },
      });
      if (!variant || variant.product.storeId !== storeId) {
        throw new Error(`Product variant for "${item.title}" no longer exists.`);
      }
      if (variant.trackInventory && !variant.continueSellingOutOfStock) {
        if (variant.inventoryQuantity < item.quantity) {
          throw new Error(
            `Insufficient inventory for "${item.title} (${item.variantTitle})". Only ${variant.inventoryQuantity} left.`
          );
        }
      }
    }

    // 3. Generate unique per-store order number
    const count = await prisma.order.count({ where: { storeId } });
    let nextNumber = 1001 + count;
    let orderNumber = `#${nextNumber}`;
    while (
      await prisma.order.findUnique({
        where: { storeId_orderNumber: { storeId, orderNumber } },
        select: { id: true },
      })
    ) {
      nextNumber += 1;
      orderNumber = `#${nextNumber}`;
    }

    // 4. Fetch customer profile if logged in (must belong to this store)
    const customer = input.customerId
      ? await prisma.customer.findFirst({ where: { id: input.customerId, storeId } })
      : null;

    // 5. Authoritative Pricing & Discount Engine Evaluation
    const enrichedItems = await CheckoutPricingService.enrichLineItems(cart.items, storeId);
    const pricingContext = {
      storeId,
      items: enrichedItems,
      subtotal: cart.subtotal,
      currency: cart.currency,
      customer: {
        id: customer?.id || input.customerId,
        email: input.email,
        firstName: input.shippingAddress.firstName,
        lastName: input.shippingAddress.lastName,
        tags: customer?.tags ? customer.tags.split(',').map((t) => t.trim()) : [],
        ordersCount: customer?.ordersCount ?? 0,
        isGuest: !input.customerId,
      },
      shippingAddress: {
        ...input.shippingAddress,
        countryCode: input.shippingAddress.country,
        countryName: input.shippingAddress.country,
      },
      shippingMethod: input.shippingMethod
        ? {
            id: input.shippingMethod.id,
            name: input.shippingMethod.title,
            price: Number(input.shippingMethod.rate),
            originalPrice: Number(input.shippingMethod.rate),
            isFree: Number(input.shippingMethod.rate) === 0,
          }
        : undefined,
      paymentMethod: {
        id: input.paymentMethod.id,
        name: input.paymentMethod.name,
        provider: input.paymentMethod.provider,
        extraFee: Number(input.paymentMethod.extraFee || 0),
      },
      discountCode: cart.discountCode,
    };

    const pricing = await CheckoutPricingService.calculatePricing(storeId, pricingContext);

    // Determine initial financial status
    const providerUpper = (input.paymentMethod.provider || '').toUpperCase();
    const isManualOrPending =
      providerUpper === 'COD' ||
      providerUpper === 'BANK_TRANSFER' ||
      providerUpper === 'MANUAL' ||
      providerUpper === 'CUSTOM';

    const financialStatus = isManualOrPending ? 'PENDING' : 'PAID';
    const paymentStatus = isManualOrPending ? 'PENDING' : 'SUCCESS';

    // 6. Run transactional order creation
    const createdOrder = await prisma.$transaction(async (tx) => {
      // Create the order record
      const order = await tx.order.create({
        data: {
          storeId,
          orderNumber,
          customerId: customer?.id || null,
          guestEmail: input.email,
          guestPhone: input.phone || null,
          status: 'CONFIRMED',
          financialStatus,
          fulfillmentStatus: 'UNFULFILLED',
          subtotalPrice: pricing.subtotal,
          discountAmount: pricing.totalDiscountAmount,
          discountCode: cart.discountCode,
          shippingFee: pricing.finalShippingFee,
          taxAmount: pricing.taxAmount,
          totalPrice: pricing.totalPrice,
          currency: cart.currency,
          shippingAddress: JSON.stringify(input.shippingAddress),
          billingAddress: JSON.stringify(input.billingAddress || input.shippingAddress),
          shippingMethod: JSON.stringify(
            input.shippingMethod || {
              title: pricing.finalShippingFee === 0 ? 'Complimentary Express' : 'Standard Shipping',
              rate: pricing.finalShippingFee,
            }
          ),
          notes: input.notes,
          items: {
            create: (cart.items as any[]).map((item: any) => ({
              productId: item.productId,
              variantId: item.variantId,
              title: item.title,
              variantTitle: item.variantTitle,
              sku: item.sku,
              price: item.price,
              compareAtPrice: item.compareAtPrice,
              quantity: item.quantity,
              total: item.lineTotal,
              image: item.image,
            })),
          },
          payments: {
            create: [
              {
                amount: pricing.totalPrice,
                currency: cart.currency,
                provider: input.paymentMethod.provider,
                status: paymentStatus,
                transactionId: `txn_${Date.now().toString().slice(-8)}`,
                paymentDetails: JSON.stringify({
                  name: input.paymentMethod.name || input.paymentMethod.provider,
                  brand: input.paymentMethod.cardBrand || 'Card',
                  last4: input.paymentMethod.cardNumberLast4 || '4242',
                  instructions: input.paymentMethod.instructions || null,
                  extraFee: pricing.paymentExtraFee,
                }),
              },
            ],
          },
        },
        include: {
          items: true,
          payments: true,
        },
      });

      // Decrement inventory and record stock movements
      for (const item of (cart.items as any[])) {
        const variant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
        });

        if (variant && variant.trackInventory) {
          const newQty = Math.max(0, variant.inventoryQuantity - item.quantity);
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { inventoryQuantity: newQty },
          });

          await tx.inventoryMovement.create({
            data: {
              variantId: item.variantId,
              change: -item.quantity,
              previousQuantity: variant.inventoryQuantity,
              newQuantity: newQty,
              reason: 'order_placed',
              reference: orderNumber,
            },
          });
        }
      }

      // 7. Persist AppliedDiscounts snapshots and update DiscountUsage atomically
      await CheckoutPricingService.persistOrderDiscounts(
        order.id,
        pricing,
        {
          customerId: input.customerId || null,
          customerEmail: input.email || null,
        },
        tx
      );

      // Update customer lifetime metrics
      if (customer?.id) {
        await tx.customer.update({
          where: { id: customer.id },
          data: {
            totalSpent: { increment: cart.totalPrice },
            ordersCount: { increment: 1 },
          },
        });
      }

      // Clear the cart items
      await tx.cartItem.deleteMany({
        where: { cartId: cart.id },
      });
      await tx.cart.update({
        where: { id: cart.id },
        data: { discountCode: null, note: null },
      });

      // Audit Log
      await tx.auditLog.create({
        data: {
          storeId,
          action: 'ORDER_PLACED',
          entityType: 'Order',
          entityId: order.id,
          details: JSON.stringify({
            orderNumber,
            total: cart.totalPrice,
            email: input.email,
          }),
        },
      });

      return order;
    }, {
      maxWait: 20000,
      timeout: 60000,
    });

    const fullOrder = await prisma.order.findUnique({
      where: { id: createdOrder.id },
      include: {
        items: true,
        payments: true,
        appliedDiscounts: true,
        customer: true,
      },
    });

    return fullOrder || createdOrder;
  },

  async updateOrderStatus(storeId: string, orderId: string, status: string) {
    const existing = await prisma.order.findFirst({ where: { id: orderId, storeId }, select: { id: true } });
    if (!existing) throw new Error('Order not found');

    return prisma.order.update({
      where: { id: orderId },
      data: { status },
    });
  },

  async updateFinancialStatus(storeId: string, orderId: string, financialStatus: string) {
    const existing = await prisma.order.findFirst({ where: { id: orderId, storeId }, select: { id: true } });
    if (!existing) throw new Error('Order not found');

    return prisma.order.update({
      where: { id: orderId },
      data: { financialStatus },
    });
  },

  async fulfillOrder(
    storeId: string,
    orderId: string,
    shipmentData: {
      trackingCompany?: string;
      trackingNumber?: string;
      trackingUrl?: string;
    }
  ) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.order.findFirst({ where: { id: orderId, storeId }, select: { id: true } });
      if (!existing) throw new Error('Order not found');

      const shipment = await tx.shipment.create({
        data: {
          orderId,
          trackingCompany: shipmentData.trackingCompany || 'USPS',
          trackingNumber: shipmentData.trackingNumber || `TRACK-${Date.now().toString().slice(-6)}`,
          trackingUrl: shipmentData.trackingUrl || 'https://tools.usps.com',
          status: 'SHIPPED',
        },
      });

      const order = await tx.order.update({
        where: { id: orderId },
        data: {
          fulfillmentStatus: 'FULFILLED',
          status: 'COMPLETED',
        },
      });

      return { shipment, order };
    });
  },

  async processRefund(
    storeId: string,
    orderId: string,
    refundData: {
      amount: number;
      reason: string;
    }
  ) {
    return prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, storeId },
      });
      if (!order) throw new Error('Order not found');

      const refund = await tx.refund.create({
        data: {
          orderId,
          amount: Number(refundData.amount),
          reason: refundData.reason,
        },
      });

      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          financialStatus: refundData.amount >= order.totalPrice ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
          status: refundData.amount >= order.totalPrice ? 'CANCELLED' : order.status,
        },
      });

      return { refund, order: updatedOrder };
    });
  },

  async updateInternalNotes(storeId: string, orderId: string, internalNotes: string) {
    const existing = await prisma.order.findFirst({ where: { id: orderId, storeId }, select: { id: true } });
    if (!existing) throw new Error('Order not found');

    return prisma.order.update({
      where: { id: orderId },
      data: { internalNotes },
    });
  },
};
