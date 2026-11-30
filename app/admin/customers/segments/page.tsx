import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import CustomerSegmentService from '@/services/CustomerSegmentService';
import CustomerSegmentsClient from '@/components/admin/CustomerSegmentsClient';

export const revalidate = 0;

export default async function CustomerSegmentsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');

  const segments = await CustomerSegmentService.getSegments();

  return <CustomerSegmentsClient initialSegments={segments} />;
}
