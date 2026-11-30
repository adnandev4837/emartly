import { NextResponse } from 'next/server';
import { staffAuthService } from '@/services/staffAuthService';
import { signToken } from '@/lib/auth/jwt';
import { ADMIN_COOKIE_NAME } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password, name, storeName } = body;

    if (!storeName || !storeName.trim()) {
      return NextResponse.json(
        { error: 'Store Name is required.' },
        { status: 400 }
      );
    }

    if (!email || !password || !name) {
      return NextResponse.json(
        { error: 'Admin Name, email, and password are required.' },
        { status: 400 }
      );
    }

    const result = await staffAuthService.registerSuperAdmin({
      email,
      password,
      name,
      storeName,
    });

    const token = await signToken({
      userId: result.user.id,
      email: result.user.email,
      role: result.user.role,
      isSuperAdmin: true,
      type: 'admin',
    });

    const response = NextResponse.json({
      success: true,
      message: result.message,
      redirectTo: '/admin',
      user: result.user,
    });

    response.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch (error: any) {
    const isLocked = error.message?.includes('permanently disabled');
    return NextResponse.json(
      { error: error.message || 'Store Owner registration failed.' },
      { status: isLocked ? 403 : 400 }
    );
  }
}
