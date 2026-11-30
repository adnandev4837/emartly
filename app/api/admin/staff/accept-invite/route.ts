import { NextResponse } from 'next/server';
import { staffAuthService } from '@/services/staffAuthService';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { token, password } = await request.json();

    if (!token || !password) {
      return NextResponse.json(
        { error: 'Invitation token and password are required' },
        { status: 400 }
      );
    }

    const result = await staffAuthService.acceptInvitation(token, password);

    return NextResponse.json({
      success: true,
      message: 'Invitation accepted and account activated. You may now log in.',
      user: result,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to accept invitation' },
      { status: 400 }
    );
  }
}
