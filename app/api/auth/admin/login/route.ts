import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import bcrypt from 'bcryptjs';
import { signToken } from '@/lib/auth/jwt';
import { ADMIN_COOKIE_NAME } from '@/lib/auth/session';
import { auditLogService } from '@/services/auditLogService';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { role: true },
    });

    if (!user) {
      await auditLogService.log({
        action: 'LOGIN_FAILED',
        entityType: 'User',
        details: { email: normalizedEmail, reason: 'User not found' },
      });
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    const isOwner = Boolean(
      user.isSuperAdmin ||
      user.role?.name === 'Owner' ||
      user.role?.name === 'Super Admin'
    );

    if (!user.isActive) {
      if (isOwner) {
        // Store Owner accounts should always remain active
        await prisma.user.update({
          where: { id: user.id },
          data: { isActive: true, emailVerified: true },
        });
      } else {
        await auditLogService.log({
          userId: user.id,
          userName: user.name,
          action: 'LOGIN_BLOCKED',
          entityType: 'User',
          entityId: user.id,
          details: { email: normalizedEmail, reason: 'Account deactivated' },
        });
        return NextResponse.json(
          { error: 'Your staff account has been deactivated. Please contact the Store Owner.' },
          { status: 403 }
        );
      }
    }

    // Require email verification for staff accounts (Owner accounts are verified on setup)
    if (!user.emailVerified && !isOwner) {
      return NextResponse.json(
        { error: 'Your email address has not been verified yet. Please check your verification or invitation link.' },
        { status: 403 }
      );
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      await auditLogService.log({
        userId: user.id,
        userName: user.name,
        action: 'LOGIN_FAILED',
        entityType: 'User',
        entityId: user.id,
        details: { email: normalizedEmail, reason: 'Incorrect password' },
      });
      return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
    }

    // Update lastLoginAt
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    // Audit login success
    await auditLogService.log({
      userId: user.id,
      userName: user.name,
      action: 'LOGIN_SUCCESS',
      entityType: 'User',
      entityId: user.id,
      details: { role: user.role.name, isSuperAdmin: user.isSuperAdmin },
    });

    const token = await signToken({
      userId: user.id,
      email: user.email,
      role: user.role.name,
      isSuperAdmin: Boolean(user.isSuperAdmin || user.role.name === 'Owner' || user.role.name === 'Super Admin'),
      type: 'admin',
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.name,
        isSuperAdmin: Boolean(user.isSuperAdmin || user.role.name === 'Owner' || user.role.name === 'Super Admin'),
      },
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
    return NextResponse.json({ error: error.message || 'Login failed' }, { status: 500 });
  }
}
