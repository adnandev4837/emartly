import { NextResponse } from 'next/server';
import { staffAuthService } from '@/services/staffAuthService';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json({ error: 'Email is required' }, { status: 400 });
    }

    const result = await staffAuthService.requestPasswordReset(email);

    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Password reset request failed' },
      { status: 500 }
    );
  }
}
