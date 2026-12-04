import { NextResponse } from 'next/server';
import { orderService } from '@/services/orderService';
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

    if (!body.email || !body.shippingAddress || !body.paymentMethod) {
      return NextResponse.json(
        { error: 'Email, shipping address, and payment method are required.' },
        { status: 400 }
      );
    }

    const order = await orderService.createOrderFromCart(storeId, {
      cartToken: token,
      email: body.email,
      phone: body.phone,
      shippingAddress: body.shippingAddress,
      billingAddress: body.billingAddress || body.shippingAddress,
      shippingMethod: body.shippingMethod,
      paymentMethod: body.paymentMethod,
      notes: body.notes,
      customerId: customer?.storeId === storeId ? customer.id : undefined,
    });

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        totalPrice: order.totalPrice,
        currency: order.currency,
      },
    });
  } catch (error: any) {
    console.error('Checkout error:', error);
    return NextResponse.json({ error: error.message || 'Checkout failed' }, { status: 400 });
  }
}
