import { NextResponse } from 'next/server';
import { staffAuthService } from '@/services/staffAuthService';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { token, email } = await request.json();

    if (!token) {
      return NextResponse.json(
        { error: 'Verification token is required.' },
        { status: 400 }
      );
    }

    const result = await staffAuthService.verifyEmail(token, email);

    return NextResponse.json({
      success: true,
      message: 'Email verified successfully! You may now log in to the Admin Panel.',
      user: result,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Verification failed.' },
      { status: 400 }
    );
  }
}
