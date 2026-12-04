import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import bcrypt from 'bcryptjs';
import { signToken } from '@/lib/auth/jwt';
import { CUSTOMER_COOKIE_NAME } from '@/lib/auth/session';
import { resolveStorefrontStoreId } from '@/lib/stores/storeContext';

export async function POST(request: Request) {
  try {
    const { firstName, lastName, email, password, phone, storeId: bodyStoreId, storeSlug } = await request.json();

    if (!firstName || !lastName || !email || !password) {
      return NextResponse.json(
        { error: 'First name, last name, email, and password are required' },
        { status: 400 }
      );
    }

    const storeId = await resolveStorefrontStoreId({
      storeId: bodyStoreId,
      storeSlug,
    });

    const cleanEmail = email.toLowerCase().trim();
    const existing = await prisma.customer.findUnique({
      where: {
        storeId_email: {
          storeId,
          email: cleanEmail,
        },
      },
    });

    if (existing && existing.passwordHash) {
      return NextResponse.json({ error: 'An account with this email already exists' }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    let customer;
    if (existing && !existing.passwordHash) {
      // Upgrade guest customer to registered account
      customer = await prisma.customer.update({
        where: { id: existing.id },
        data: {
          firstName,
          lastName,
          passwordHash,
          phone: phone || existing.phone,
        },
      });
    } else {
      customer = await prisma.customer.create({
        data: {
          storeId,
          firstName,
          lastName,
          email: cleanEmail,
          passwordHash,
          phone,
        },
      });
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
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Registration failed' }, { status: 500 });
  }
}
