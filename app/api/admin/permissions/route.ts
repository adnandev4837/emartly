import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/auth/session';
import { ADMIN_MODULES, getAllStandardPermissions } from '@/lib/auth/permissions';
import prisma from '@/lib/database/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const allDbPerms = await prisma.permission.findMany({
      orderBy: [{ category: 'asc' }, { code: 'asc' }],
    });

    return NextResponse.json({
      success: true,
      modules: ADMIN_MODULES,
      permissions: allDbPerms.length > 0 ? allDbPerms : getAllStandardPermissions(),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch permissions' }, { status: 500 });
  }
}
