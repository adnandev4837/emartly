import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import prisma from '@/lib/database/prisma';
import { orderService } from '@/services/orderService';
import OrderDetailClient from '@/components/admin/OrderDetailClient';

export const revalidate = 0;

export default async function AdminOrderDetailPage(
  props: {
    params: Promise<{ id: string }>;
  }
) {
  const params = await props.params;
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');

  const order = await orderService.getById(params.id);
  if (!order) notFound();

  if (!order.isRead) {
    await prisma.order.update({
      where: { id: order.id },
      data: { isRead: true },
    });
  }

  return <OrderDetailClient order={{ ...order, isRead: true }} />;
}
