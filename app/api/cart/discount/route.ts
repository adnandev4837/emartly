import { NextResponse } from 'next/server';
import { cartService } from '@/services/cartService';
import { cookies } from 'next/headers';

const CART_COOKIE_NAME = 'ecomm_cart_token';

export async function POST(request: Request) {
  try {
    const { code } = await request.json();
    if (!code) {
      return NextResponse.json({ error: 'Promo code is required' }, { status: 400 });
    }

    const cookieStore = await cookies();
    const token = cookieStore.get(CART_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.json({ error: 'No active cart found' }, { status: 400 });
    }

    const cart = await cartService.applyDiscount(token, code);
    return NextResponse.json(cart);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to apply promo code' }, { status: 400 });
  }
}

export async function DELETE() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(CART_COOKIE_NAME)?.value;
    if (!token) {
      return NextResponse.json({ error: 'No active cart found' }, { status: 400 });
    }

    const cart = await cartService.removeDiscount(token);
    return NextResponse.json(cart);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to remove discount' }, { status: 400 });
  }
}
