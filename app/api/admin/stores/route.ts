import { NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, getAdminSession } from '@/lib/auth/session';
import { signToken } from '@/lib/auth/jwt';
import { storeService, StoreError } from '@/services/storeService';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const membership = await storeService.getUserStoreMembership(admin.id);

    return NextResponse.json({
      success: true,
      store: membership,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to load store membership' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const storeName = body.name ?? body.storeName;
    const storeSlug = body.slug ?? body.storeSlug;

    if (!storeName || !String(storeName).trim()) {
      return NextResponse.json(
        { error: 'Store Name is required.', code: 'STORE_NAME_REQUIRED' },
        { status: 400 }
      );
    }

    const { store, membership } = await storeService.createStoreForUser({
      userId: admin.id,
      name: String(storeName),
      slug: storeSlug ? String(storeSlug) : undefined,
      role: 'OWNER',
    });

    const token = await signToken({
      userId: admin.id,
      email: admin.email,
      role: admin.role,
      isSuperAdmin: admin.isSuperAdmin,
      storeId: store.id,
      storeSlug: store.slug,
      memberRole: membership.role,
      type: 'admin',
    });

    const response = NextResponse.json(
      {
        success: true,
        store,
        membership,
      },
      { status: 201 }
    );

    response.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error: any) {
    if (error instanceof StoreError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.statusCode }
      );
    }
    return NextResponse.json(
      { error: error.message || 'Failed to create store' },
      { status: 400 }
    );
  }
}
