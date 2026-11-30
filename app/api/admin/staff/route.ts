import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { getAdminSession } from '@/lib/auth/session';
import { checkUserHasPermission } from '@/lib/auth/permissions';
import { staffAuthService } from '@/services/staffAuthService';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!checkUserHasPermission(admin, 'staff:view')) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 });
    }

    const staffUsers = await prisma.user.findMany({
      include: {
        role: {
          select: { id: true, name: true, description: true, isSystem: true },
        },
      },
      orderBy: [
        { isSuperAdmin: 'desc' },
        { createdAt: 'desc' },
      ],
    });

    const safeUsers = staffUsers.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      roleId: u.roleId,
      avatar: u.avatar,
      isActive: u.isActive,
      isSuperAdmin: Boolean(u.isSuperAdmin || u.role.name === 'Owner' || u.role.name === 'Super Admin'),
      emailVerified: u.emailVerified,
      invitationStatus: u.invitationStatus,
      lastLoginAt: u.lastLoginAt,
      createdAt: u.createdAt,
    }));

    return NextResponse.json({ success: true, staff: safeUsers });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch staff members' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (!checkUserHasPermission(admin, 'staff:create')) {
      return NextResponse.json({ error: 'Forbidden: Insufficient permissions' }, { status: 403 });
    }

    const body = await request.json();
    const { name, email, roleId } = body;

    if (!name || !email || !roleId) {
      return NextResponse.json(
        { error: 'Name, email, and role are required.' },
        { status: 400 }
      );
    }

    const result = await staffAuthService.inviteStaff({
      name,
      email,
      roleId,
      inviterId: admin.id,
      inviterName: admin.name,
    });

    return NextResponse.json({
      success: true,
      message: `Invitation sent to ${email}`,
      user: result.user,
      invitationToken: result.invitationToken,
      actionUrl: result.actionUrl,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to invite staff member' },
      { status: 400 }
    );
  }
}
