import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { CheckoutPricingService } from '@/services/CheckoutPricingService';
import { shippingService } from '@/services/shippingService';
import { getCustomerSession } from '@/lib/auth/session';
import { cookies } from 'next/headers';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';
import { getStoreAccessForStoreId } from '@/lib/stores/storeAccess';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const CART_COOKIE_NAME = 'ecomm_cart_token';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const cookieStore = await cookies();
    const token = cookieStore.get(CART_COOKIE_NAME)?.value || body.cartToken;

    if (!token) {
      return NextResponse.json({ error: 'Cart token is missing.' }, { status: 400 });
    }

    const customer = await getCustomerSession();
    const storeId = await resolveStorefrontStoreId({
      storeId: customer?.storeId || body.storeId,
      storeSlug: body.storeSlug,
    });

    const { access } = await getStoreAccessForStoreId(storeId);
    if (!access.allowed) {
      return NextResponse.json({ error: access.message, code: access.reason }, { status: 403 });
    }

    // 1. Fetch raw cart scoped to store
    const cart = await prisma.cart.findFirst({
      where: { token, storeId },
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

    if (!cart || !cart.items || cart.items.length === 0) {
      return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
    }

    // 2. Enrich items
    const enrichedItems = await CheckoutPricingService.enrichLineItems(cart.items, storeId);
    const subtotal = enrichedItems.reduce((sum, item) => sum + item.lineTotal, 0);

    const countryCode = (body.countryCode || body.shippingAddress?.countryCode || 'PK').toUpperCase();

    // 3. Resolve shipping methods dynamically for selected country & subtotal
    let shippingMethodContext: any = undefined;
    const eligibleMethods = await shippingService.getEligibleShippingMethods(storeId, {
      countryCode,
      subtotal,
    });

    if (body.shippingMethodId) {
      const match = eligibleMethods.find((m: any) => m.id === body.shippingMethodId);
      if (match) {
        shippingMethodContext = {
          id: match.id,
          name: match.name,
          type: match.type,
          price: Number(match.price),
          originalPrice: Number(match.originalPrice !== undefined ? match.originalPrice : match.price),
          isFree: match.isFree,
          minOrderValue: match.minOrderValue,
          deliveryEstimate: match.deliveryEstimate || undefined,
        };
      }
    } else if (body.shippingMethod) {
      const match = eligibleMethods.find((m: any) => m.id === body.shippingMethod.id);
      if (match) {
        shippingMethodContext = {
          id: match.id,
          name: match.name,
          type: match.type,
          price: Number(match.price),
          originalPrice: Number(match.originalPrice !== undefined ? match.originalPrice : match.price),
          isFree: match.isFree,
          minOrderValue: match.minOrderValue,
          deliveryEstimate: match.deliveryEstimate || undefined,
        };
      }
    }

    // Auto-fallback to first eligible method if client selection hasn't synced yet but eligible options exist
    if (!shippingMethodContext && eligibleMethods.length > 0) {
      const first = eligibleMethods[0];
      shippingMethodContext = {
        id: first.id,
        name: first.name,
        type: first.type,
        price: Number(first.price),
        originalPrice: Number(first.originalPrice !== undefined ? first.originalPrice : first.price),
        isFree: first.isFree,
        minOrderValue: first.minOrderValue,
        deliveryEstimate: first.deliveryEstimate || undefined,
      };
    }

    // 4. Resolve payment method
    let paymentMethodContext: any = undefined;
    if (body.paymentMethodId) {
      const pm = await prisma.paymentMethodConfig.findFirst({
        where: { id: body.paymentMethodId, storeId },
      });
      if (pm) {
        paymentMethodContext = {
          id: pm.id,
          name: pm.name,
          type: pm.type,
          provider: pm.provider,
          extraFee: Number(pm.extraFee || 0),
        };
      }
    } else if (body.paymentMethod) {
      paymentMethodContext = {
        id: body.paymentMethod.id,
        name: body.paymentMethod.name,
        type: body.paymentMethod.type,
        provider: body.paymentMethod.provider,
        extraFee: Number(body.paymentMethod.extraFee || 0),
      };
    }

    const activeDiscountCode = body.discountCode !== undefined ? body.discountCode : cart.discountCode;

    // 5. Construct pricing context
    const pricing = await CheckoutPricingService.calculatePricing(storeId, {
      storeId,
      items: enrichedItems,
      subtotal,
      currency: 'USD',
      customer: {
        id: customer?.id || cart.customerId || undefined,
        email: body.email || customer?.email || undefined,
        tags: customer ? [] : [], // If customer model tags needed
        ordersCount: customer ? 1 : 0,
        isGuest: !customer,
      },
      shippingAddress: {
        countryCode,
        countryName: body.countryName || body.shippingAddress?.countryName,
        city: body.city || body.shippingAddress?.city,
        state: body.state || body.shippingAddress?.state,
        postalCode: body.postalCode || body.shippingAddress?.postalCode,
      },
      shippingMethod: shippingMethodContext,
      paymentMethod: paymentMethodContext,
      discountCode: activeDiscountCode,
    });

    return NextResponse.json({
      success: true,
      pricing,
      resolvedShippingMethodId: shippingMethodContext?.id || null,
      shippingAvailable: eligibleMethods.length > 0,
      eligibleShippingMethods: eligibleMethods,
    });
  } catch (error: any) {
    console.error('Pricing calculation error:', error);
    return NextResponse.json({ error: error.message || 'Failed to calculate pricing' }, { status: 400 });
  }
}
