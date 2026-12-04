import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { orderService } from '@/services/orderService';
import OrdersTableClient from '@/components/admin/OrdersTableClient';

export const revalidate = 0;

interface AdminOrdersPageProps {
  searchParams: Promise<{
    status?: string;
    financialStatus?: string;
    fulfillmentStatus?: string;
    search?: string;
  }>;
}

export default async function AdminOrdersPage(props: AdminOrdersPageProps) {
  const searchParams = await props.searchParams;
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');

  const orders = await orderService.getAll({
    status: searchParams.status,
    financialStatus: searchParams.financialStatus,
    fulfillmentStatus: searchParams.fulfillmentStatus,
    search: searchParams.search,
  });

  return <OrdersTableClient initialOrders={orders} />;
}
