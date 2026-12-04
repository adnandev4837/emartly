import React from 'react';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import prisma from '@/lib/database/prisma';
import CustomerService from '@/services/CustomerService';
import CustomerAnalyticsService from '@/services/CustomerAnalyticsService';
import CustomerTagService from '@/services/CustomerTagService';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { AdminPageHeader } from '@/components/admin/ui';
import CustomersTableClient from '@/components/admin/CustomersTableClient';

export const revalidate = 0;

interface AdminCustomersPageProps {
  searchParams: Promise<{
    search?: string;
    status?: string;
    ordersCountCategory?: 'none' | 'atLeastOne' | 'all';
    ordersMin?: string;
    ordersMax?: string;
    spentMin?: string;
    spentMax?: string;
    emailConsent?: string;
    smsConsent?: string;
    tag?: string;
    country?: string;
    taxExempt?: string;
    sortBy?: any;
    page?: string;
    limit?: string;
  }>;
}

export default async function AdminCustomersPage(props: AdminCustomersPageProps) {
  const searchParams = await props.searchParams;
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');
  const storeId = await resolveAdminStoreId(admin);

  const page = parseInt(searchParams.page || '1', 10);
  const limit = parseInt(searchParams.limit || '50', 10);

  const [result, analytics, availableTags, addressCountries] = await Promise.all([
    CustomerService.getAll(storeId, {
      search: searchParams.search,
      status: searchParams.status,
      ordersCountCategory: searchParams.ordersCountCategory,
      ordersMin: searchParams.ordersMin ? parseInt(searchParams.ordersMin, 10) : undefined,
      ordersMax: searchParams.ordersMax ? parseInt(searchParams.ordersMax, 10) : undefined,
      spentMin: searchParams.spentMin ? parseFloat(searchParams.spentMin) : undefined,
      spentMax: searchParams.spentMax ? parseFloat(searchParams.spentMax) : undefined,
      emailConsent: searchParams.emailConsent,
      smsConsent: searchParams.smsConsent,
      tag: searchParams.tag,
      country: searchParams.country,
      taxExempt: searchParams.taxExempt ? searchParams.taxExempt === 'true' : undefined,
      sortBy: searchParams.sortBy,
      page,
      limit,
    }),
    CustomerAnalyticsService.getAnalyticsSummary(storeId),
    CustomerTagService.getAllTags(storeId),
    prisma.customerAddress.findMany({
      where: { customer: { storeId } },
      select: { country: true },
      distinct: ['country'],
    }),
  ]);

  const availableCountries = Array.from(
    new Set(addressCountries.map((a) => a.country).filter(Boolean))
  ) as string[];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <AdminPageHeader
        title="Customers"
        subtitle="Manage your customer directory, addresses, and marketing preferences."
        primaryAction={
          <Link
            href="/admin/customers/new"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add customer</span>
          </Link>
        }
      />

      {/* Main Interactive Table & Analytics Overview */}
      <CustomersTableClient
        initialCustomers={result.customers}
        total={result.total}
        page={result.page}
        limit={result.limit}
        analytics={analytics}
        availableTags={availableTags}
        availableCountries={availableCountries}
      />
    </div>
  );
}
