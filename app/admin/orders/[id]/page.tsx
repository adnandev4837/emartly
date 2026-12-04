import React from 'react';
import { notFound, redirect } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { getAdminSession } from '@/lib/auth/session';
import { resolveAdminStoreId } from '@/lib/stores/storeContext';
import { orderService } from '@/services/orderService';
import { formatPrice, formatDate } from '@/lib/utilities';
import StatusBadge from '@/components/admin/StatusBadge';
import OrderActions from '@/components/admin/OrderActions';
import {
  AdminPageHeader,
  AdminCard,
  AdminButton,
  AdminBadge,
} from '@/components/admin/ui';
import {
  ArrowLeft,
  User,
  MapPin,
  CreditCard,
  ShoppingBag,
  Percent,
  CheckCircle2,
  Clock,
} from 'lucide-react';

export const revalidate = 0;

export default async function AdminOrderDetailPage(
  props: {
    params: Promise<{ id: string }>;
  }
) {
  const params = await props.params;
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');
  const storeId = await resolveAdminStoreId(admin);

  const order = await orderService.getById(storeId, params.id);
  if (!order) notFound();

  let shippingAddress: any = {};
  try {
    shippingAddress = JSON.parse(order.shippingAddress);
  } catch (e) {}

  return (
    <div className="space-y-6">
      {/* Header */}
      <AdminPageHeader
        backHref="/admin/orders"
        backLabel="Orders"
        title={order.orderNumber}
        badge={
          <div className="flex items-center gap-2">
            <StatusBadge status={order.financialStatus} type="financial" />
            <StatusBadge status={order.fulfillmentStatus} type="fulfillment" />
            <StatusBadge status={order.status} type="order" />
          </div>
        }
        subtitle={
          <span>
            Placed on {formatDate(order.createdAt)} at{' '}
            {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </span>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Items & Financial Details */}
        <div className="lg:col-span-8 space-y-6">
          {/* Order Items Card */}
          <AdminCard
            title={
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#6d7175]" />
                <span>Line Items ({order.items.length})</span>
              </div>
            }
            padding="none"
          >
            <div className="divide-y divide-[#e1e3e5]">
              {order.items.map((item) => (
                <div key={item.id} className="p-4 flex gap-4 items-center">
                  <div className="w-14 h-16 bg-[#f6f6f7] rounded-lg overflow-hidden shrink-0 relative border border-[#e1e3e5]">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        className="object-cover"
                        sizes="56px"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#8c9196]">
                        <ShoppingBag className="w-5 h-5" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#202223] truncate">{item.title}</p>
                    {item.variantTitle && (
                      <p className="text-xs text-[#6d7175] mt-0.5">{item.variantTitle}</p>
                    )}
                    {item.sku && (
                      <p className="text-[10px] text-[#6d7175] font-mono mt-0.5">SKU: {item.sku}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-[#6d7175]">
                      {formatPrice(item.price)} × {item.quantity}
                    </p>
                    <p className="text-sm font-bold text-[#202223] mt-0.5">
                      {formatPrice(item.total)}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Financial Summary */}
            <div className="p-5 bg-[#fafafa] border-t border-[#e1e3e5] space-y-2.5 text-xs text-[#202223]">
              <div className="flex justify-between">
                <span className="text-[#6d7175]">Subtotal</span>
                <span className="font-medium">{formatPrice(order.subtotalPrice)}</span>
              </div>

              {/* Itemized Applied Discounts */}
              {order.appliedDiscounts && order.appliedDiscounts.length > 0 ? (
                order.appliedDiscounts.map((ad: any) => (
                  <div key={ad.id} className="flex justify-between text-emerald-700 font-semibold">
                    <span className="flex items-center gap-1.5">
                      <Percent className="w-3.5 h-3.5 text-emerald-600" />
                      Discount: {ad.title} {ad.code ? `(${ad.code})` : ''}
                    </span>
                    <span>-{formatPrice(ad.discountAmount)}</span>
                  </div>
                ))
              ) : order.discountAmount > 0 ? (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span className="flex items-center gap-1.5">
                    <Percent className="w-3.5 h-3.5 text-emerald-600" />
                    Discount ({order.discountCode || 'PROMOTION'})
                  </span>
                  <span>-{formatPrice(order.discountAmount)}</span>
                </div>
              ) : null}

              <div className="flex justify-between">
                <span className="text-[#6d7175]">Shipping</span>
                <span className="font-medium">
                  {order.shippingFee === 0 ? 'Free Shipping' : formatPrice(order.shippingFee)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-[#6d7175]">Taxes</span>
                <span className="font-medium">{formatPrice(order.taxAmount)}</span>
              </div>

              <div className="pt-2.5 border-t border-[#e1e3e5] flex justify-between font-bold text-[#202223] text-sm">
                <span>Total Paid</span>
                <span>{formatPrice(order.totalPrice)}</span>
              </div>
            </div>
          </AdminCard>

          {/* Payment & Refund Records */}
          <AdminCard
            title={
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#6d7175]" />
                <span>Transactions & Payments</span>
              </div>
            }
          >
            <div className="divide-y divide-[#e1e3e5] text-xs">
              {order.payments.map((p) => (
                <div key={p.id} className="py-2.5 flex justify-between items-center first:pt-0">
                  <div>
                    <span className="font-semibold text-[#202223]">{p.provider} Gateway</span>
                    <p className="text-[11px] text-[#6d7175] font-mono mt-0.5">
                      Txn ID: {p.transactionId}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-[#202223]">{formatPrice(p.amount)}</span>
                    <p className="text-[10px] text-emerald-700 font-semibold uppercase">{p.status}</p>
                  </div>
                </div>
              ))}

              {order.refunds.map((r) => (
                <div key={r.id} className="py-2.5 flex justify-between items-center text-red-600">
                  <div>
                    <span className="font-semibold">Refund Processed</span>
                    <p className="text-[11px] text-red-500 mt-0.5">Reason: {r.reason}</p>
                  </div>
                  <span className="font-bold">-{formatPrice(r.amount)}</span>
                </div>
              ))}
            </div>
          </AdminCard>
        </div>

        {/* Right Column: Customer info & Actions */}
        <div className="lg:col-span-4 space-y-6">
          {/* Customer Card */}
          <AdminCard
            title={
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-[#6d7175]" />
                <span>Customer</span>
              </div>
            }
          >
            <div className="text-xs text-[#202223] space-y-2">
              <div>
                <p className="font-semibold text-sm">
                  {shippingAddress.firstName} {shippingAddress.lastName}
                </p>
                <p className="text-[#6d7175] mt-0.5">
                  {order.guestEmail || order.customer?.email || 'No email provided'}
                </p>
                {shippingAddress.phone && (
                  <p className="text-[#6d7175] mt-0.5">{shippingAddress.phone}</p>
                )}
              </div>

              <div className="pt-3 border-t border-[#e1e3e5] space-y-1 text-xs">
                <p className="font-semibold text-[#202223] flex items-center gap-1.5 mb-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#6d7175]" /> Shipping Destination
                </p>
                <p className="text-[#202223]">
                  {shippingAddress.address1} {shippingAddress.address2}
                </p>
                <p className="text-[#6d7175]">
                  {shippingAddress.city}, {shippingAddress.state} {shippingAddress.postalCode}
                </p>
                <p className="text-[#6d7175]">{shippingAddress.country}</p>
              </div>
            </div>
          </AdminCard>

          {/* Interactive Order Actions */}
          <OrderActions
            orderId={order.id}
            currentStatus={order.status}
            financialStatus={order.financialStatus}
            fulfillmentStatus={order.fulfillmentStatus}
            totalPrice={order.totalPrice}
            initialNotes={order.internalNotes}
          />
        </div>
      </div>
    </div>
  );
}
