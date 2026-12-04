import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { requireStoreAuth } from '@/lib/auth/apiAuth';
import { staffAuthService } from '@/services/staffAuthService';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { storeId, errorResponse } = await requireStoreAuth('staff:view');
    if (errorResponse) return errorResponse;

    const staffUsers = await prisma.user.findMany({
      where: { storeMembers: { some: { storeId } } },
      include: {
        role: {
          select: { id: true, name: true, description: true, isSystem: true },
        },
        storeMembers: {
          where: { storeId },
          select: { role: true },
          take: 1,
        },
      },
      orderBy: [{ createdAt: 'asc' }],
    });

    const safeUsers = staffUsers.map((u) => {
      const memberRole = u.storeMembers?.[0]?.role || 'STAFF';
      const isStoreOwner = Boolean(
        memberRole === 'OWNER' || u.role.name === 'Owner' || u.role.name === 'Super Admin'
      );
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        roleId: u.roleId,
        memberRole,
        avatar: u.avatar,
        isActive: u.isActive,
        isStoreOwner,
        emailVerified: u.emailVerified,
        invitationStatus: u.invitationStatus,
        lastLoginAt: u.lastLoginAt,
        createdAt: u.createdAt,
      };
    });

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
    const { admin, storeId, errorResponse } = await requireStoreAuth('staff:create');
    if (errorResponse) return errorResponse;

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
      storeId,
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
