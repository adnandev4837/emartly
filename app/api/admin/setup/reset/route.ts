import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { auditLogService } from '@/services/auditLogService';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    // Clear user records to reset initial setup in development
    await prisma.user.deleteMany({});

    await auditLogService.log({
      action: 'OWNER_RESET',
      entityType: 'User',
      details: { message: 'Owner records reset for setup flow' },
    });

    return NextResponse.json({
      success: true,
      message: 'All user accounts reset. Initial Store Owner registration is now open.',
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to reset setup' },
      { status: 500 }
    );
  }
}
