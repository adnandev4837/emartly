import { NextResponse } from 'next/server';
import { staffAuthService } from '@/services/staffAuthService';
import prisma from '@/lib/database/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const status = await staffAuthService.getSuperAdminStatus();
    const settings = await prisma.storeSettings.findFirst({
      select: { storeName: true },
    });

    return NextResponse.json({
      success: true,
      isSetupRequired: !status.exists || !status.isVerified,
      exists: status.exists,
      isVerified: status.isVerified,
      email: status.email,
      storeName: settings?.storeName || '',
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to check setup status' },
      { status: 500 }
    );
  }
}
