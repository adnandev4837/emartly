import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import bcrypt from 'bcryptjs';
import { signToken } from '@/lib/auth/jwt';
import { CUSTOMER_COOKIE_NAME } from '@/lib/auth/session';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';

export async function POST(request: Request) {
  try {
    const { email, password, storeId: bodyStoreId, storeSlug } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const storeId = await resolveStorefrontStoreId({
      storeId: bodyStoreId,
      storeSlug,
    });

    const customer = await prisma.customer.findUnique({
      where: {
        storeId_email: {
          storeId,
          email: email.toLowerCase().trim(),
        },
      },
    });

    if (!customer || !customer.passwordHash) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const isMatch = await bcrypt.compare(password, customer.passwordHash);
    if (!isMatch) {
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const token = await signToken({
      userId: customer.id,
      email: customer.email,
      storeId: customer.storeId,
      type: 'customer',
    });

    const response = NextResponse.json({
      success: true,
      customer: {
        id: customer.id,
        firstName: customer.firstName,
        lastName: customer.lastName,
        email: customer.email,
      },
    });

    response.cookies.set({
      name: CUSTOMER_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 30, // 30 days
    });

    return response;
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Login failed' }, { status: 500 });
  }
}
