import { NextResponse } from 'next/server';
import prisma from '@/lib/database/prisma';
import { getAdminSession } from '@/lib/auth/session';

export async function POST(request: Request) {
  try {
    const admin = await getAdminSession();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const {
      variantId,
      locationId,
      change,
      newQuantity,
      reason = 'manual_adjustment',
    } = await request.json();

    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { inventoryLevels: true },
    });
    if (!variant) return NextResponse.json({ error: 'Variant not found' }, { status: 404 });

    let resolvedLocationId: string | null = locationId || null;
    if (!resolvedLocationId) {
      const defLoc =
        (await prisma.location.findFirst({ where: { isDefault: true, isActive: true } })) ||
        (await prisma.location.findFirst({ where: { isActive: true } }));
      resolvedLocationId = defLoc?.id || null;
    }

    if (resolvedLocationId) {
      const existingLevel = variant.inventoryLevels.find(
        (lv) => lv.locationId === resolvedLocationId
      );
      const prevLevelQty = existingLevel?.available ?? 0;
      const nextLevelQty = Math.max(
        0,
        newQuantity !== undefined ? Number(newQuantity) : prevLevelQty + Number(change || 0)
      );

      await prisma.inventoryLevel.upsert({
        where: {
          variantId_locationId: {
            variantId,
            locationId: resolvedLocationId,
          },
        },
        create: {
          variantId,
          locationId: resolvedLocationId,
          available: nextLevelQty,
        },
        update: {
          available: nextLevelQty,
        },
      });

      const allLevels = await prisma.inventoryLevel.findMany({
        where: { variantId },
      });
      const totalQty = allLevels.reduce((sum, lv) => sum + lv.available, 0);
      const actualChange = totalQty - variant.inventoryQuantity;

      const [updatedVariant] = await prisma.$transaction([
        prisma.productVariant.update({
          where: { id: variantId },
          data: { inventoryQuantity: totalQty },
          include: { inventoryLevels: true },
        }),
        prisma.inventoryMovement.create({
          data: {
            variantId,
            change: actualChange,
            previousQuantity: variant.inventoryQuantity,
            newQuantity: totalQty,
            reason,
            reference: `Admin: ${admin.name}`,
            createdBy: admin.name,
          },
        }),
      ]);

      return NextResponse.json({ success: true, variant: updatedVariant });
    }

    const targetQty = Math.max(
      0,
      newQuantity !== undefined ? Number(newQuantity) : variant.inventoryQuantity + Number(change)
    );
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
