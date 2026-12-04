import { NextResponse } from 'next/server';
import { cartService } from '@/services/cartService';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';
import { getStoreAccessForStoreId } from '@/lib/stores/storeAccess';

const CART_COOKIE_NAME = 'ecomm_cart_token';

async function getOrGenerateCartToken(): Promise<{ token: string; isNew: boolean }> {
  const cookieStore = await cookies();
  const existing = cookieStore.get(CART_COOKIE_NAME)?.value;
  if (existing) {
    return { token: existing, isNew: false };
  }
  return { token: `cart_${crypto.randomBytes(16).toString('hex')}`, isNew: true };
}

export async function GET() {
  try {
    const storeId = await resolveStorefrontStoreId();
    const { access } = await getStoreAccessForStoreId(storeId);
    if (!access.allowed) {
      return NextResponse.json({ error: access.message, code: access.reason }, { status: 403 });
    }
    const { token, isNew } = await getOrGenerateCartToken();
    const cart = await cartService.getOrCreateCart(storeId, token);

    const res = NextResponse.json(cart);
    if (isNew) {
      res.cookies.set({
        name: CART_COOKIE_NAME,
        value: token,
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 30, // 30 days
      });
    }
    return res;
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to load cart' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { variantId, quantity = 1 } = await request.json();
    if (!variantId) {
      return NextResponse.json({ error: 'variantId is required' }, { status: 400 });
    }

    const storeId = await resolveStorefrontStoreId();
    const { access } = await getStoreAccessForStoreId(storeId);
    if (!access.allowed) {
      return NextResponse.json({ error: access.message, code: access.reason }, { status: 403 });
    }
    const { token, isNew } = await getOrGenerateCartToken();
    const cart = await cartService.addToCart(storeId, token, variantId, quantity);

    const res = NextResponse.json(cart);
    if (isNew) {
      res.cookies.set({
        name: CART_COOKIE_NAME,
        value: token,
        path: '/',
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 30,
      });
    }
    return res;
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to add item' }, { status: 400 });
  }
}

export async function PUT(request: Request) {
  try {
    const { variantId, quantity } = await request.json();
    if (!variantId || quantity === undefined) {
      return NextResponse.json({ error: 'variantId and quantity are required' }, { status: 400 });
    }

    const storeId = await resolveStorefrontStoreId();
    const { token } = await getOrGenerateCartToken();
    const cart = await cartService.updateQuantity(storeId, token, variantId, Number(quantity));

    return NextResponse.json(cart);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update item' }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const variantId = searchParams.get('variantId');
    if (!variantId) {
      return NextResponse.json({ error: 'variantId is required' }, { status: 400 });
    }

    const storeId = await resolveStorefrontStoreId();
    const { token } = await getOrGenerateCartToken();
    const cart = await cartService.removeItem(storeId, token, variantId);

    return NextResponse.json(cart);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to remove item' }, { status: 400 });
  }
}
