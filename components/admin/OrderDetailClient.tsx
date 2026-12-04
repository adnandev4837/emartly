'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import StatusBadge from '@/components/admin/StatusBadge';
import {
  AdminPageHeader,
  AdminCard,
  AdminButton,
  AdminSelect,
  AdminDropdown,
  AdminPortal,
} from '@/components/admin/ui';
import { formatPrice, formatDate } from '@/lib/utilities';
import {
  Package,
  Truck,
  ShoppingBag,
  Percent,
  MapPin,
  ChevronDown,
  ExternalLink,
  Save,
  Check,
  Loader2,
  X,
} from 'lucide-react';

interface OrderDetailClientProps {
  order: any;
}

export default function OrderDetailClient({ order }: OrderDetailClientProps) {
  const router = useRouter();

  const [status, setStatus] = useState<string>(order.status);
  const [financialStatus, setFinancialStatus] = useState<string>(order.financialStatus);
  const [fulfillmentStatus, setFulfillmentStatus] = useState<string>(order.fulfillmentStatus);

  const [internalNotes, setInternalNotes] = useState<string>(order.internalNotes || '');
  const [savingNotes, setSavingNotes] = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);

  const [isFulfilling, setIsFulfilling] = useState(false);
  const [carrier, setCarrier] = useState('USPS');
  const [trackingNumber, setTrackingNumber] = useState('');

  const [isRefunding, setIsRefunding] = useState(false);
  const [refundAmount, setRefundAmount] = useState<string>(String(order.totalPrice ?? 0));
  const [refundReason, setRefundReason] = useState('Customer returned item');

  const [loading, setLoading] = useState(false);

  const shippingAddress = useMemo(() => {
    try {
      return order.shippingAddress ? JSON.parse(order.shippingAddress) : {};
    } catch {
      return {};
    }
  }, [order.shippingAddress]);

  const billingAddress = useMemo(() => {
    try {
      return order.billingAddress ? JSON.parse(order.billingAddress) : null;
    } catch {
      return null;
    }
  }, [order.billingAddress]);

  const shippingMethod = useMemo(() => {
    try {
      return order.shippingMethod ? JSON.parse(order.shippingMethod) : null;
    } catch {
      return null;
    }
  }, [order.shippingMethod]);

  const totalItemsCount = useMemo(
    () => (order.items || []).reduce((sum: number, it: any) => sum + (it.quantity || 1), 0),
    [order.items]
  );

  const totalRefunded = useMemo(
    () => (order.refunds || []).reduce((sum: number, r: any) => sum + (Number(r.amount) || 0), 0),
    [order.refunds]
  );

  const timelineEvents = useMemo(() => {
    const events: Array<{
      id: string;
      title: string;
      subtitle?: string;
      date: Date;
      tone: 'neutral' | 'success' | 'critical';
    }> = [];

    events.push({
      id: 'created',
      title: `Order ${order.orderNumber} placed`,
      subtitle: `${totalItemsCount} ${totalItemsCount === 1 ? 'item' : 'items'} • ${formatPrice(order.totalPrice)}`,
      date: new Date(order.createdAt),
      tone: 'neutral',
    });

    (order.payments || []).forEach((p: any) => {
      events.push({
        id: `pay-${p.id}`,
        title: `Payment of ${formatPrice(p.amount)} via ${p.provider}`,
        subtitle: `Transaction ${p.transactionId} (${p.status})`,
        date: new Date(p.createdAt || order.createdAt),
        tone: p.status === 'PAID' || p.status === 'CAPTURED' ? 'success' : 'neutral',
      });
    });

    (order.shipments || []).forEach((s: any) => {
      events.push({
        id: `ship-${s.id}`,
        title: `Fulfilled via ${s.trackingCompany || 'Carrier'}`,
        subtitle: s.trackingNumber ? `Tracking: ${s.trackingNumber}` : undefined,
        date: new Date(s.shippedAt || order.updatedAt),
        tone: 'success',
      });
    });

    (order.refunds || []).forEach((r: any) => {
      events.push({
        id: `ref-${r.id}`,
        title: `Refunded ${formatPrice(r.amount)}`,
        subtitle: r.reason ? `Reason: ${r.reason}` : undefined,
        date: new Date(r.createdAt || order.updatedAt),
        tone: 'critical',
      });
    });

    return events.sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [order, totalItemsCount]);

  const handleUpdateOrderField = async (
    patch: { status?: string; financialStatus?: string; fulfillmentStatus?: string }
  ) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (res.ok) {
        if (patch.status) setStatus(patch.status);
        if (patch.financialStatus) setFinancialStatus(patch.financialStatus);
        if (patch.fulfillmentStatus) setFulfillmentStatus(patch.fulfillmentStatus);
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNotes = async () => {
    setSavingNotes(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ internalNotes }),
      });
      if (res.ok) {
        setNotesSaved(true);
        setTimeout(() => setNotesSaved(false), 2000);
        router.refresh();
      }
    } finally {
      setSavingNotes(false);
    }
  };

  const handleFulfill = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'FULFILL',
          trackingCompany: carrier,
          trackingNumber: trackingNumber.trim() || `TRK-${Date.now().toString().slice(-6)}`,
          trackingUrl: 'https://tools.usps.com',
        }),
      });
      if (res.ok) {
        setFulfillmentStatus('FULFILLED');
        setIsFulfilling(false);
        setTrackingNumber('');
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(refundAmount);
    if (Number.isNaN(amt) || amt <= 0) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'REFUND',
          amount: amt,
          reason: refundReason.trim() || 'Customer returned item',
        }),
      });
      if (res.ok) {
        setIsRefunding(false);
        router.refresh();
      }
    } finally {
      setLoading(false);
    }
  };

  const customerFullName = order.customer
    ? `${order.customer.firstName} ${order.customer.lastName}`.trim()
    : `${shippingAddress.firstName || ''} ${shippingAddress.lastName || ''}`.trim() || 'Guest';

  const isFulfilled = fulfillmentStatus === 'FULFILLED' || fulfillmentStatus === 'DELIVERED';
  const isPaid = financialStatus === 'PAID';

  return (
    <div className="space-y-6">
      {/* Header matching Add/Edit Product style */}
      <AdminPageHeader
        title={order.orderNumber}
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={financialStatus} type="financial" />
            <StatusBadge status={fulfillmentStatus} type="fulfillment" />
            <StatusBadge status={status} type="order" />
          </div>
        }
        subtitle={
          <span>
            {formatDate(order.createdAt)} at{' '}
            {new Date(order.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}
            {order.payments?.[0]?.provider ? ` • ${order.payments[0].provider}` : ''}
          </span>
        }
        primaryAction={
          !isFulfilled ? (
            <AdminButton
              variant="primary"
              size="sm"
              onClick={() => setIsFulfilling(true)}
            >
              Fulfill items
            </AdminButton>
          ) : undefined
        }
        secondaryActions={
          <div className="flex items-center gap-2">
            {isPaid && (
              <button
                type="button"
                onClick={() => {
                  setRefundAmount(String(order.totalPrice ?? 0));
                  setIsRefunding(true);
                }}
                className="inline-flex items-center px-3 py-1.5 bg-[#e3e3e3]/80 hover:bg-[#d4d4d8] text-[#202223] rounded-lg text-xs font-medium transition-colors cursor-pointer"
              >
                Refund
              </button>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center px-3 py-1.5 bg-[#e3e3e3]/80 hover:bg-[#d4d4d8] text-[#202223] rounded-lg text-xs font-medium transition-colors cursor-pointer"
            >
              Print
            </button>
            <AdminDropdown
              align="right"
              width="w-48"
              trigger={(isOpen) => (
                <button
                  type="button"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#e3e3e3]/80 hover:bg-[#d4d4d8] text-[#202223] rounded-lg text-xs font-medium transition-colors cursor-pointer"
                >
                  <span>More actions</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#4a4a4a] transition-transform duration-150 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
              )}
              items={[
                {
                  label: 'Mark as Confirmed',
                  onClick: () => handleUpdateOrderField({ status: 'CONFIRMED' }),
                },
                {
                  label: 'Mark as Processing',
                  onClick: () => handleUpdateOrderField({ status: 'PROCESSING' }),
                },
                {
                  label: 'Mark as Completed',
                  onClick: () => handleUpdateOrderField({ status: 'COMPLETED' }),
                },
                { label: '', divider: true },
                {
                  label: 'Cancel order',
                  destructive: true,
                  onClick: () => handleUpdateOrderField({ status: 'CANCELLED' }),
                },
              ]}
            />
          </div>
        }
      />

      {/* 8 / 4 Grid matching ProductForm */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Column: 1. Items -> 2. Shipping -> 3. Payments -> 4. Timeline */}
        <div className="lg:col-span-8 space-y-5">
          {/* 1. Items Card */}
          <AdminCard
            title={`Items (${totalItemsCount})`}
            padding="none"
          >
            <div className="divide-y divide-[#e1e3e5]">
              {(order.items || []).map((item: any) => (
                <div key={item.id} className="px-5 py-3.5 flex items-center gap-3.5">
                  <div className="w-12 h-12 bg-[#f6f6f7] rounded-lg overflow-hidden shrink-0 relative border border-[#e1e3e5]">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        className="object-cover"
                        sizes="48px"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#8c9196]">
                        <ShoppingBag className="w-4 h-4" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    {item.productId ? (
                      <Link
                        href={`/admin/products/${item.productId}`}
                        className="text-[13px] font-semibold text-[#202223] hover:underline truncate block"
                      >
                        {item.title}
                      </Link>
                    ) : (
                      <p className="text-[13px] font-semibold text-[#202223] truncate">
                        {item.title}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                      {item.variantTitle && item.variantTitle !== 'Default Title' && (
                        <span className="px-2 py-0.5 rounded bg-[#f1f2f4] text-[11px] font-medium text-[#4b5563]">
                          {item.variantTitle}
                        </span>
                      )}
                      {item.sku && (
                        <span className="text-[11px] text-[#6d7175] font-mono">
                          SKU: {item.sku}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 text-right">
                    <span className="text-xs text-[#6d7175] tabular-nums">
                      {formatPrice(item.price)} × {item.quantity}
                    </span>
                    <span className="text-[13px] font-semibold text-[#202223] w-20 tabular-nums">
                      {formatPrice(item.total)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </AdminCard>

          {/* 2. Shipping Card */}
          <AdminCard
            title="Shipping"
            actions={<StatusBadge status={fulfillmentStatus} type="fulfillment" />}
            padding="none"
          >
            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="font-semibold text-[#202223] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#6d7175]" />
                    <span>Shipping address</span>
                  </p>
                  <p className="text-[#202223]">
                    {shippingAddress.firstName} {shippingAddress.lastName}
                  </p>
                  {shippingAddress.address1 && (
                    <p className="text-[#6d7175]">
                      {shippingAddress.address1} {shippingAddress.address2}
                    </p>
                  )}
                  {(shippingAddress.city || shippingAddress.state || shippingAddress.postalCode) && (
                    <p className="text-[#6d7175]">
                      {shippingAddress.city}
                      {shippingAddress.city && shippingAddress.state ? ', ' : ''}
                      {shippingAddress.state} {shippingAddress.postalCode}
                    </p>
                  )}
                  {shippingAddress.country && (
                    <p className="text-[#6d7175]">{shippingAddress.country}</p>
                  )}
                </div>

                <div className="space-y-1">
                  <p className="font-semibold text-[#202223] flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-[#6d7175]" />
                    <span>Shipping method</span>
                  </p>
                  <p className="text-[#202223]">
                    {shippingMethod?.title || 'Standard shipping'}
                  </p>
                  <p className="text-[#6d7175]">
                    {order.shippingFee === 0 ? 'Free' : formatPrice(order.shippingFee)}
                  </p>
                </div>
              </div>

              {order.shipments && order.shipments.length > 0 && (
                <div className="pt-3 border-t border-[#e1e3e5] space-y-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6d7175]">
                    Tracking
                  </p>
                  {order.shipments.map((s: any) => (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[#fafafa] border border-[#e1e3e5]"
                    >
                      <div className="flex items-center gap-2 text-[#202223]">
                        <Truck className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="font-semibold">{s.trackingCompany || 'Carrier'}</span>
                        {s.trackingNumber && (
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-white border border-[#e1e3e5]">
                            {s.trackingNumber}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-[#6d7175]">
                        Shipped {formatDate(s.shippedAt)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {!isFulfilled && (
              <div className="px-5 py-3 bg-[#fafafa] border-t border-[#e1e3e5] flex justify-end">
                <AdminButton
                  variant="primary"
                  size="sm"
                  onClick={() => setIsFulfilling(true)}
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>Fulfill items</span>
                </AdminButton>
              </div>
            )}
          </AdminCard>

          {/* 3. Payments Card */}
          <AdminCard
            title="Payments"
            actions={<StatusBadge status={financialStatus} type="financial" />}
            padding="none"
          >
            <div className="p-5 space-y-2.5 text-xs text-[#202223]">
              <div className="flex justify-between">
                <span className="text-[#6d7175]">
                  Subtotal ({totalItemsCount} {totalItemsCount === 1 ? 'item' : 'items'})
                </span>
                <span className="font-medium tabular-nums">
                  {formatPrice(order.subtotalPrice)}
                </span>
              </div>

              {order.appliedDiscounts && order.appliedDiscounts.length > 0 ? (
                order.appliedDiscounts.map((ad: any) => (
                  <div
                    key={ad.id}
                    className="flex justify-between text-emerald-700 font-medium"
                  >
                    <span className="flex items-center gap-1.5">
                      <Percent className="w-3.5 h-3.5 text-emerald-600" />
                      <span>
                        Discount: {ad.title} {ad.code ? `(${ad.code})` : ''}
                      </span>
                    </span>
                    <span className="tabular-nums">-{formatPrice(ad.discountAmount)}</span>
                  </div>
                ))
              ) : order.discountAmount > 0 ? (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span className="flex items-center gap-1.5">
                    <Percent className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Discount ({order.discountCode || 'PROMOTION'})</span>
                  </span>
                  <span className="tabular-nums">-{formatPrice(order.discountAmount)}</span>
                </div>
              ) : null}

              <div className="flex justify-between">
                <span className="text-[#6d7175]">
                  Shipping{shippingMethod?.title ? ` (${shippingMethod.title})` : ''}
                </span>
                <span className="font-medium tabular-nums">
                  {order.shippingFee === 0 ? 'Free' : formatPrice(order.shippingFee)}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-[#6d7175]">Estimated tax</span>
                <span className="font-medium tabular-nums">{formatPrice(order.taxAmount)}</span>
              </div>

              <div className="pt-2.5 border-t border-[#e1e3e5] flex justify-between font-bold text-[13px] text-[#202223]">
                <span>Total</span>
                <span className="tabular-nums">{formatPrice(order.totalPrice)}</span>
              </div>

              <div className="pt-2.5 border-t border-[#f1f2f4] flex justify-between text-[#6d7175]">
                <span>Paid by customer</span>
                <span className="font-medium text-[#202223] tabular-nums">
                  {isPaid || totalRefunded > 0 ? formatPrice(order.totalPrice) : formatPrice(0)}
                </span>
              </div>

              {totalRefunded > 0 && (
                <>
                  <div className="flex justify-between text-red-600 font-medium">
                    <span>Refunded</span>
                    <span className="tabular-nums">-{formatPrice(totalRefunded)}</span>
                  </div>
                  <div className="flex justify-between font-semibold text-[#202223] pt-1 border-t border-[#f1f2f4]">
                    <span>Net payment</span>
                    <span className="tabular-nums">
                      {formatPrice(Math.max(0, (order.totalPrice || 0) - totalRefunded))}
                    </span>
                  </div>
                </>
              )}
            </div>

            {((order.payments && order.payments.length > 0) ||
              (order.refunds && order.refunds.length > 0)) && (
              <div className="px-5 py-3.5 bg-[#fafafa] border-t border-[#e1e3e5] space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6d7175]">
                  Transactions
                </p>
                <div className="divide-y divide-[#eceef0] text-xs">
                  {(order.payments || []).map((p: any) => (
                    <div key={p.id} className="py-2 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-[#202223]">{p.provider}</span>
                        <span className="text-[#6d7175] font-mono text-[11px] ml-2">
                          {p.transactionId}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
                          {p.status}
                        </span>
                        <span className="font-semibold text-[#202223] tabular-nums">
                          {formatPrice(p.amount)}
                        </span>
                      </div>
                    </div>
                  ))}
                  {(order.refunds || []).map((r: any) => (
                    <div
                      key={r.id}
                      className="py-2 flex items-center justify-between gap-2 text-red-600"
                    >
                      <div>
                        <span className="font-semibold">Refund</span>
                        {r.reason && (
                          <span className="text-red-500 text-[11px] ml-2">({r.reason})</span>
                        )}
                      </div>
                      <span className="font-semibold tabular-nums">-{formatPrice(r.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </AdminCard>

          {/* 4. Timeline Card */}
          <AdminCard title="Timeline">
            <div className="relative pl-5 space-y-4 before:content-[''] before:absolute before:left-[7px] before:top-1.5 before:bottom-1.5 before:w-px before:bg-[#e1e3e5]">
              {timelineEvents.map((ev) => (
                <div key={ev.id} className="relative flex items-start justify-between gap-4">
                  <span
                    className={`absolute -left-5 top-1 w-3.5 h-3.5 rounded-full border-2 border-white ${
                      ev.tone === 'success'
                        ? 'bg-emerald-500'
                        : ev.tone === 'critical'
                          ? 'bg-red-500'
                          : 'bg-[#1a1a1a]'
                    }`}
                  />
                  <div>
                    <p className="text-xs font-medium text-[#202223]">{ev.title}</p>
                    {ev.subtitle && (
                      <p className="text-[11px] text-[#6d7175] mt-0.5">{ev.subtitle}</p>
                    )}
                  </div>
                  <span className="text-[11px] text-[#8c9196] whitespace-nowrap shrink-0">
                    {formatDate(ev.date)}
                  </span>
                </div>
              ))}
            </div>
          </AdminCard>
        </div>

        {/* Right Sidebar: 1. Status (All statuses) -> 2. Customer -> 3. Notes */}
        <div className="lg:col-span-4 space-y-5">
          {/* Status Card (inline pill dropdowns) */}
          <AdminCard title="Status" padding="none">
            <div className="divide-y divide-[#f1f2f4]">
              {[
                {
                  label: 'Order',
                  value: status,
                  type: 'order' as const,
                  options: [
                    { value: 'PENDING', label: 'Pending' },
                    { value: 'CONFIRMED', label: 'Confirmed' },
                    { value: 'PROCESSING', label: 'Processing' },
                    { value: 'COMPLETED', label: 'Completed' },
                    { value: 'CANCELLED', label: 'Cancelled' },
                  ],
                  onSelect: (val: string) => handleUpdateOrderField({ status: val }),
                },
                {
                  label: 'Payment',
                  value: financialStatus,
                  type: 'financial' as const,
                  options: [
                    { value: 'PENDING', label: 'Pending' },
                    { value: 'AUTHORIZED', label: 'Authorized' },
                    { value: 'PAID', label: 'Paid' },
                    { value: 'PARTIALLY_REFUNDED', label: 'Partially refunded' },
                    { value: 'REFUNDED', label: 'Refunded' },
                    { value: 'VOIDED', label: 'Voided' },
                  ],
                  onSelect: (val: string) => handleUpdateOrderField({ financialStatus: val }),
                },
                {
                  label: 'Fulfillment',
                  value: fulfillmentStatus,
                  type: 'fulfillment' as const,
                  options: [
                    { value: 'UNFULFILLED', label: 'Unfulfilled' },
                    { value: 'PARTIALLY_FULFILLED', label: 'Partially fulfilled' },
                    { value: 'FULFILLED', label: 'Fulfilled' },
                    { value: 'SHIPPED', label: 'Shipped' },
                    { value: 'DELIVERED', label: 'Delivered' },
                    { value: 'CANCELLED', label: 'Cancelled' },
                  ],
                  onSelect: (val: string) => handleUpdateOrderField({ fulfillmentStatus: val }),
                },
              ].map((row) => (
                <div
                  key={row.label}
                  className="px-5 py-3 flex items-center justify-between gap-3"
                >
                  <span className="text-xs font-medium text-[#6d7175]">{row.label}</span>
                  <AdminDropdown
                    align="right"
                    width="w-44"
                    trigger={(isOpen) => (
                      <button
                        type="button"
                        disabled={loading}
                        className="inline-flex items-center gap-1 rounded-full hover:opacity-85 transition-opacity cursor-pointer disabled:opacity-50"
                      >
                        <StatusBadge status={row.value} type={row.type} />
                        <ChevronDown
                          className={`w-3.5 h-3.5 text-[#6d7175] transition-transform duration-150 ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    )}
                    items={row.options.map((opt) => ({
                      label: (
                        <span
                          className={
                            row.value === opt.value
                              ? 'font-semibold text-[#111827]'
                              : 'text-[#4a4d50]'
                          }
                        >
                          {opt.label}
                        </span>
                      ),
                      icon:
                        row.value === opt.value ? (
                          <Check className="w-3.5 h-3.5 text-[#111827]" />
                        ) : (
                          <span className="w-3.5 h-3.5 inline-block" />
                        ),
                      onClick: () => {
                        if (row.value !== opt.value) row.onSelect(opt.value);
                      },
                    }))}
                  />
                </div>
              ))}
            </div>
          </AdminCard>

          {/* Customer Card */}
          <AdminCard title="Customer">
            <div className="space-y-4 text-xs">
              <div>
                {order.customerId ? (
                  <Link
                    href={`/admin/customers/${order.customerId}`}
                    className="font-semibold text-[13px] text-[#005bd3] hover:underline inline-flex items-center gap-1"
                  >
                    <span>{customerFullName}</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                ) : (
                  <p className="font-semibold text-[13px] text-[#202223]">{customerFullName}</p>
                )}
                <p className="text-[#6d7175] mt-1 break-all">
                  {order.guestEmail || order.customer?.email || 'No email provided'}
                </p>
                {(shippingAddress.phone || order.guestPhone) && (
                  <p className="text-[#6d7175] mt-0.5">
                    {shippingAddress.phone || order.guestPhone}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-[#e1e3e5] space-y-1">
                <p className="font-semibold text-[#202223] mb-1">Billing address</p>
                {billingAddress && billingAddress.address1 ? (
                  <>
                    <p className="text-[#202223]">
                      {billingAddress.firstName} {billingAddress.lastName}
                    </p>
                    <p className="text-[#6d7175]">
                      {billingAddress.address1} {billingAddress.address2}
                    </p>
                    <p className="text-[#6d7175]">
                      {billingAddress.city}, {billingAddress.state} {billingAddress.postalCode}
                    </p>
                    <p className="text-[#6d7175]">{billingAddress.country}</p>
                  </>
                ) : (
                  <p className="text-[#6d7175]">Same as shipping address</p>
                )}
              </div>
            </div>
          </AdminCard>

          {/* Notes Card */}
          <AdminCard title="Notes">
            <div className="space-y-3">
              {order.notes && (
                <div className="p-2.5 rounded-lg bg-[#f9fafb] border border-[#e1e3e5] text-xs text-[#202223]">
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#6d7175] mb-0.5">
                    Customer note
                  </span>
                  {order.notes}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-medium text-[#6d7175] mb-1">
                  Internal staff notes
                </label>
                <textarea
                  rows={3}
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  placeholder="Add a private note..."
                  className="w-full p-2.5 bg-white border border-[#c9cccf] rounded-lg text-xs text-[#202223] focus:outline-none focus:border-[#1a1a1a]"
                />
              </div>

              <AdminButton
                variant="secondary"
                size="sm"
                className="w-full"
                onClick={handleSaveNotes}
                disabled={savingNotes}
              >
                {savingNotes ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : notesSaved ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Save className="w-3.5 h-3.5 text-[#6d7175]" />
                )}
                <span>{notesSaved ? 'Saved' : 'Save note'}</span>
              </AdminButton>
            </div>
          </AdminCard>
        </div>
      </div>

      {/* Fulfill Modal */}
      {isFulfilling && (
        <AdminPortal>
          <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleFulfill}
              className="bg-white rounded-2xl border border-[#e1e3e5] max-w-md w-full shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-[#e1e3e5] flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#202223]">Fulfill items</h3>
                <button
                  type="button"
                  onClick={() => setIsFulfilling(false)}
                  className="text-[#6d7175] hover:text-[#202223] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <p className="text-xs text-[#6d7175]">
                  Enter carrier and tracking details to mark {totalItemsCount}{' '}
                  {totalItemsCount === 1 ? 'item' : 'items'} as fulfilled.
                </p>

                <div>
                  <label className="block text-xs font-medium text-[#202223] mb-1">
                    Shipping carrier
                  </label>
                  <div className="relative">
                    <select
                      value={carrier}
                      onChange={(e) => setCarrier(e.target.value)}
                      className="w-full h-9 appearance-none pl-3 pr-8 bg-white border border-[#c9cccf] rounded-lg text-xs text-[#202223] focus:outline-none focus:border-[#1a1a1a] cursor-pointer"
                    >
                      <option value="USPS">USPS</option>
                      <option value="UPS">UPS</option>
                      <option value="FedEx">FedEx</option>
                      <option value="DHL">DHL Express</option>
                      <option value="Other">Other</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#202223] mb-1">
                    Tracking number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 9400 1000 0000 0000 0000 00"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    className="w-full h-9 px-3 bg-white border border-[#c9cccf] rounded-lg text-xs text-[#202223] focus:outline-none focus:border-[#1a1a1a]"
                  />
                </div>
              </div>

              <div className="px-5 py-3.5 bg-[#f9fafb] border-t border-[#e1e3e5] flex justify-end gap-2">
                <AdminButton
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsFulfilling(false)}
                >
                  Cancel
                </AdminButton>
                <AdminButton
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={loading}
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Fulfill items</span>
                </AdminButton>
              </div>
            </form>
          </div>
        </AdminPortal>
      )}

      {/* Refund Modal */}
      {isRefunding && (
        <AdminPortal>
          <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleRefund}
              className="bg-white rounded-2xl border border-[#e1e3e5] max-w-md w-full shadow-2xl overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-[#e1e3e5] flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#202223]">Refund</h3>
                <button
                  type="button"
                  onClick={() => setIsRefunding(false)}
                  className="text-[#6d7175] hover:text-[#202223] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <p className="text-xs text-[#6d7175]">
                  Available to refund:{' '}
                  <strong className="text-[#202223]">{formatPrice(order.totalPrice)}</strong>
                </p>

                <div>
                  <label className="block text-xs font-medium text-[#202223] mb-1">
                    Refund amount
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-[#6d7175]">
                      $
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max={order.totalPrice}
                      placeholder="0.00"
                      value={refundAmount}
                      onChange={(e) => setRefundAmount(e.target.value)}
                      className="no-spinner w-full h-9 pl-7 pr-3 bg-white border border-[#c9cccf] rounded-lg text-xs text-[#202223] focus:outline-none focus:border-[#1a1a1a]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#202223] mb-1">
                    Reason for refund
                  </label>
                  <input
                    type="text"
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    placeholder="Customer returned item"
                    className="w-full h-9 px-3 bg-white border border-[#c9cccf] rounded-lg text-xs text-[#202223] focus:outline-none focus:border-[#1a1a1a]"
                  />
                </div>
              </div>

              <div className="px-5 py-3.5 bg-[#f9fafb] border-t border-[#e1e3e5] flex justify-end gap-2">
                <AdminButton
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsRefunding(false)}
                >
                  Cancel
                </AdminButton>
                <AdminButton
                  type="submit"
                  variant="primary"
                  size="sm"
                  disabled={loading || Number(refundAmount) <= 0}
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Refund {formatPrice(Number(refundAmount) || 0)}</span>
                </AdminButton>
              </div>
            </form>
          </div>
        </AdminPortal>
      )}
    </div>
  );
}
