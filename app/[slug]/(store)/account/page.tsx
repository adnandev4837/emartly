import React from 'react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { getCustomerSession } from '@/lib/auth/session';
import prisma from '@/lib/database/prisma';
import { formatPrice, formatDate } from '@/lib/utilities';
import { Package, User, MapPin, LogOut } from 'lucide-react';

export const revalidate = 0;

export default async function CustomerAccountPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const session = await getCustomerSession();
  if (!session) {
    redirect(`/${slug}/account/login`);
  }

  const customer = await prisma.customer.findFirst({
    where: {
      id: session.id,
      ...(session.storeId ? { storeId: session.storeId } : {}),
    },
    include: {
      orders: {
        orderBy: { createdAt: 'desc' },
        include: { items: true },
      },
      addresses: true,
    },
  });

  if (!customer) {
    redirect(`/${slug}/account/login`);
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Account Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center pb-8 border-b border-gray-100 gap-4 mb-10">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-gray-400">
            Client Portal
          </span>
          <h1 className="text-3xl font-serif font-light text-gray-900">
            Welcome back, {customer.firstName}
          </h1>
          <p className="text-xs text-gray-500 mt-1">{customer.email}</p>
        </div>

        <form action="/api/auth/customer/logout" method="POST">
          <button
            type="submit"
            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left Column: Order History */}
        <div className="lg:col-span-8 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Package className="w-5 h-5 text-gray-700" />
              Order History ({customer.orders.length})
            </h2>
          </div>

          {customer.orders.length === 0 ? (
            <div className="p-8 text-center bg-gray-50 rounded-2xl border border-gray-100">
              <p className="text-sm text-gray-500 mb-4">You have not placed any orders yet.</p>
              <Link
                href={`/${slug}/collections/all`}
                className="px-6 py-2.5 bg-gray-900 text-white rounded-lg text-xs font-semibold uppercase tracking-wider hover:bg-black transition-colors"
              >
                Discover Collection
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {customer.orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-white p-6 rounded-2xl border border-gray-200/80 shadow-sm space-y-4"
                >
                  <div className="flex flex-col sm:flex-row justify-between sm:items-center pb-4 border-b border-gray-100 gap-2">
                    <div>
                      <span className="text-sm font-bold text-gray-900">{order.orderNumber}</span>
                      <p className="text-xs text-gray-400">{formatDate(order.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
                        {order.financialStatus}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                        {order.fulfillmentStatus}
                      </span>
                    </div>
                  </div>

                  {/* Line Items */}
                  <div className="divide-y divide-gray-50">
                    {order.items.map((item) => (
                      <div key={item.id} className="py-2.5 flex justify-between items-center text-sm">
                        <div>
                          <p className="font-medium text-gray-900">{item.title}</p>
                          {item.variantTitle && (
                            <p className="text-xs text-gray-400">
                              {item.variantTitle} × {item.quantity}
                            </p>
                          )}
                        </div>
                        <span className="font-semibold text-gray-900">{formatPrice(item.total)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-gray-100 flex justify-between items-center text-sm font-bold text-gray-900">
                    <span>Total Paid</span>
                    <span>{formatPrice(order.totalPrice)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Account & Address Details */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-900 flex items-center gap-2">
              <User className="w-4 h-4" /> Client Profile
            </h3>
            <div className="text-xs text-gray-600 space-y-2">
              <p>
                <strong>Name:</strong> {customer.firstName} {customer.lastName}
              </p>
              <p>
                <strong>Email:</strong> {customer.email}
              </p>
              <p>
                <strong>Phone:</strong> {customer.phone || 'Not provided'}
              </p>
              <p>
                <strong>Lifetime Orders:</strong> {customer.ordersCount}
              </p>
              <p>
                <strong>Lifetime Value:</strong> {formatPrice(customer.totalSpent)}
              </p>
              {customer.tags && (
                <div className="pt-2">
                  <span className="bg-gray-900 text-white text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider">
                    {customer.tags}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100 space-y-4">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-gray-900 flex items-center gap-2">
              <MapPin className="w-4 h-4" /> Primary Address
            </h3>
            {customer.addresses.length > 0 ? (
              <div className="text-xs text-gray-600 space-y-1">
                <p className="font-medium text-gray-900">
                  {customer.addresses[0].firstName} {customer.addresses[0].lastName}
                </p>
                {customer.addresses[0].company && <p>{customer.addresses[0].company}</p>}
                <p>{customer.addresses[0].address1}</p>
                {customer.addresses[0].address2 && <p>{customer.addresses[0].address2}</p>}
                <p>
                  {customer.addresses[0].city}, {customer.addresses[0].state}{' '}
                  {customer.addresses[0].postalCode}
                </p>
                <p>{customer.addresses[0].country}</p>
              </div>
            ) : (
              <p className="text-xs text-gray-400">No saved address yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
