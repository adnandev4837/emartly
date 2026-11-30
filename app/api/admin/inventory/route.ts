import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { getAdminSession } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { variantId, change, newQuantity, reason = 'manual_adjustment' } = await request.json();

    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
    });
    if (!variant) return NextResponse.json({ error: 'Variant not found' }, { status: 404 });

    const targetQty = newQuantity !== undefined ? Number(newQuantity) : variant.inventoryQuantity + Number(change);
    const actualChange = targetQty - variant.inventoryQuantity;

    const [updatedVariant] = await prisma.$transaction([
      prisma.productVariant.update({
        where: { id: variantId },
        data: { inventoryQuantity: targetQty },
      }),
      prisma.inventoryMovement.create({
        data: {
          variantId,
          change: actualChange,
          previousQuantity: variant.inventoryQuantity,
          newQuantity: targetQty,
          reason,
          reference: `Admin: ${admin.name}`,
          createdBy: admin.name,
        },
      }),
    ]);

    return NextResponse.json({ success: true, variant: updatedVariant });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to update inventory' }, { status: 500 });
  }
}
