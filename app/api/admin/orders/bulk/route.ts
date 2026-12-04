import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { getAdminSession } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const { action, ids } = body as { action: string; ids: string[] };

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json({ error: 'No order IDs provided' }, { status: 400 });
    }

    switch (action) {
      case 'SET_CONFIRMED':
        await prisma.order.updateMany({
          where: { id: { in: ids } },
          data: { status: 'CONFIRMED' },
        });
        break;
      case 'SET_PROCESSING':
        await prisma.order.updateMany({
          where: { id: { in: ids } },
          data: { status: 'PROCESSING' },
        });
        break;
      case 'SET_COMPLETED':
        await prisma.order.updateMany({
          where: { id: { in: ids } },
          data: { status: 'COMPLETED' },
        });
        break;
      case 'SET_CANCELLED':
        await prisma.order.updateMany({
          where: { id: { in: ids } },
          data: { status: 'CANCELLED' },
        });
        break;
      case 'MARK_PAID':
        await prisma.order.updateMany({
          where: { id: { in: ids } },
          data: { financialStatus: 'PAID' },
        });
        break;
      case 'MARK_FULFILLED':
        await prisma.order.updateMany({
          where: { id: { in: ids } },
          data: { fulfillmentStatus: 'FULFILLED' },
        });
        break;
      case 'MARK_READ':
        await prisma.order.updateMany({
          where: { id: { in: ids } },
          data: { isRead: true },
        });
        break;
      case 'MARK_UNREAD':
        await prisma.order.updateMany({
          where: { id: { in: ids } },
          data: { isRead: false },
        });
        break;
      case 'DELETE':
        await prisma.order.deleteMany({
          where: { id: { in: ids } },
        });
        break;
      default:
        return NextResponse.json({ error: `Unsupported action: ${action}` }, { status: 400 });
    }

    return NextResponse.json({ success: true, count: ids.length });
  } catch (error: any) {
    console.error('Error executing bulk order action:', error);
    return NextResponse.json(
      { error: error.message || 'Bulk order action failed' },
      { status: 500 }
    );
  }
}
