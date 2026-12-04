'use client';

import React, { useEffect, useState, use } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import confetti from 'canvas-confetti';
import { formatPrice } from '@/lib/utilities';
import { useStorefrontHref } from '@/components/storefront/StorefrontRouteContext';
import {
  CheckCircle2,
  Package,
  ArrowRight,
  Truck,
  Mail,
  MapPin,
  CreditCard,
  Building,
  DollarSign,
  Printer,
  ShoppingBag,
  Clock,
  AlertCircle,
  FileText,
} from 'lucide-react';

export default function OrderConfirmationPage(
  props: {
    params: Promise<{ slug: string; orderNumber: string }>;
  }
) {
  const params = use(props.params);
  const buildHref = useStorefrontHref();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const decodedOrderNumber = decodeURIComponent(params.orderNumber);

  useEffect(() => {
    // Launch celebratory confetti
    try {
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.6 },
      });
    } catch (e) {}

    async function fetchOrder() {
      try {
        const res = await fetch(
          `/api/orders/lookup?orderNumber=${encodeURIComponent(decodedOrderNumber)}`
        );
        if (!res.ok) throw new Error('Order not found');
        const data = await res.json();
        setOrder(data);
      } catch (e: any) {
        setError(e.message || 'Unable to retrieve order details.');
      } finally {
        setLoading(false);
      }
    }
    fetchOrder();
  }, [decodedOrderNumber]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-gray-50">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-gray-200 border-t-gray-900 rounded-full animate-spin mx-auto" />
          <p className="text-xs text-gray-500 font-medium">Retrieving your order details...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-gray-50 px-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-gray-200 shadow-sm p-8 text-center space-y-4">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-lg font-bold text-gray-900">Order Not Found</h2>
          <p className="text-xs text-gray-500">
            We couldn&apos;t locate an order with number &quot;{decodedOrderNumber}&quot;.
          </p>
          <Link
            href={buildHref('/')}
            className="inline-block px-6 py-2.5 bg-gray-900 text-white rounded-lg text-xs font-semibold uppercase tracking-wider"
          >
            Return to Store
          </Link>
        </div>
      </div>
    );
  }

  // Parse nested JSON address and shipping method safely
  let shippingAddress: any = null;
  let billingAddress: any = null;
  let shippingMethod: any = null;
  let paymentDetails: any = null;

  try {
    if (order.shippingAddress) shippingAddress = JSON.parse(order.shippingAddress);
  } catch (e) {}

  try {
    if (order.billingAddress) billingAddress = JSON.parse(order.billingAddress);
  } catch (e) {}

  try {
    if (order.shippingMethod) shippingMethod = JSON.parse(order.shippingMethod);
  } catch (e) {}

  const latestPayment = order.payments && order.payments.length > 0 ? order.payments[0] : null;
  try {
    if (latestPayment?.paymentDetails) {
      paymentDetails = JSON.parse(latestPayment.paymentDetails);
    }
  } catch (e) {}

  const provider = latestPayment?.provider?.toUpperCase() || 'CARD';
  const customerName = shippingAddress?.firstName
    ? `${shippingAddress.firstName} ${shippingAddress.lastName || ''}`.trim()
    : 'Valued Customer';

  return (
    <div className="min-h-screen bg-[#FBFBFB] py-10 px-4 sm:px-6 lg:px-8 text-[#111111]">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Top Header & Confirmation Banner */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-gray-100">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <span className="text-[11px] font-bold tracking-wider uppercase text-emerald-700">
                  Confirmation #{order.orderNumber}
                </span>
                <h1 className="text-xl sm:text-2xl font-bold font-serif text-gray-900">
                  Thank you, {customerName}!
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-center">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                  order.financialStatus === 'PAID'
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    order.financialStatus === 'PAID' ? 'bg-emerald-600' : 'bg-amber-600'
                  }`}
                />
                {order.financialStatus === 'PAID' ? 'Payment Verified' : 'Payment Pending'}
              </span>

              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
                {order.fulfillmentStatus === 'FULFILLED' ? 'Dispatched' : 'Processing in Studio'}
              </span>
            </div>
          </div>

          <p className="text-xs text-gray-600">
            A confirmation receipt and shipment tracking link will be sent to{' '}
            <strong className="text-gray-900">{order.guestEmail}</strong>.
          </p>
        </div>

        {/* Bank Wire Instructions Card (If Bank Transfer) */}
        {provider === 'BANK_TRANSFER' && (
          <div className="bg-amber-50/70 border border-amber-300 rounded-2xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
              <Building className="w-5 h-5 text-amber-700" />
              <span>Direct Bank Wire Transfer Required</span>
            </div>
            <p className="text-xs text-amber-800">
              Please send the total order balance of{' '}
              <strong>{formatPrice(order.totalPrice, order.currency)}</strong> to the following bank
              account within 24 hours citing your Order Reference{' '}
              <strong>{order.orderNumber}</strong>:
            </p>
            <div className="p-4 bg-white rounded-xl border border-amber-200 font-mono text-xs text-gray-800 whitespace-pre-wrap shadow-sm">
              {paymentDetails?.instructions ||
                'Bank: JPMorgan Chase\nAccount Name: Aura Luxe LLC\nAccount #: 9876543210\nRouting: 021000021\nIBAN: CHASEUS33XXX\n\nPlease quote order reference on transfer.'}
            </div>
            <p className="text-[11px] text-amber-700 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              <span>Your items have been reserved and will ship immediately upon receipt of funds.</span>
            </p>
          </div>
        )}

        {/* Cash on Delivery Notice Card (If COD) */}
        {provider === 'COD' && (
          <div className="bg-emerald-50/80 border border-emerald-300 rounded-2xl p-6 space-y-2">
            <div className="flex items-center gap-2 text-emerald-900 font-bold text-sm">
              <DollarSign className="w-5 h-5 text-emerald-700" />
              <span>Cash on Delivery (COD) Confirmed</span>
            </div>
            <p className="text-xs text-emerald-800">
              Please have the exact cash amount of{' '}
              <strong className="text-emerald-950 font-black">
                {formatPrice(order.totalPrice, order.currency)}
              </strong>{' '}
              ready upon package delivery at your doorstep. Our authorized courier will collect
              payment before releasing the parcel.
            </p>
            {paymentDetails?.instructions && (
              <p className="text-[11px] text-emerald-700 font-mono bg-white p-2.5 rounded-lg border border-emerald-200">
                {paymentDetails.instructions}
              </p>
            )}
          </div>
        )}

        {/* Customer & Shipping Information Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Shipping Address */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-3 text-xs">
            <div className="flex items-center gap-2 font-bold text-gray-900 pb-2 border-b border-gray-100">
              <MapPin className="w-4 h-4 text-emerald-600" />
              <span>Shipping Destination</span>
            </div>
            {shippingAddress ? (
              <div className="text-gray-600 space-y-0.5 leading-relaxed">
                <p className="font-semibold text-gray-900">
                  {shippingAddress.firstName} {shippingAddress.lastName}
                </p>
                {shippingAddress.company && <p>{shippingAddress.company}</p>}
                <p>{shippingAddress.address1}</p>
                {shippingAddress.address2 && <p>{shippingAddress.address2}</p>}
                <p>
                  {shippingAddress.city}, {shippingAddress.state} {shippingAddress.postalCode}
                </p>
                <p>{shippingAddress.country}</p>
                {shippingAddress.phone && (
                  <p className="pt-1 text-gray-500 font-mono">{shippingAddress.phone}</p>
                )}
              </div>
            ) : (
              <p className="text-gray-400">Standard delivery address on file.</p>
            )}
          </div>

          {/* Delivery & Payment Details */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 space-y-4 text-xs">
            <div className="flex items-center gap-2 font-bold text-gray-900 pb-2 border-b border-gray-100">
              <Truck className="w-4 h-4 text-emerald-600" />
              <span>Shipping & Payment Method</span>
            </div>

            <div className="space-y-3">
              <div>
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide block">
                  Delivery Method
                </span>
                <p className="font-semibold text-gray-800">
                  {shippingMethod?.title || 'Standard Ground Delivery'}
                </p>
                {shippingMethod?.deliveryEstimate && (
                  <p className="text-[11px] text-gray-500">{shippingMethod.deliveryEstimate}</p>
                )}
              </div>

              <div>
                <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide block">
                  Payment Method
                </span>
                <p className="font-semibold text-gray-800">
                  {paymentDetails?.name || provider}
                  {paymentDetails?.last4 && (
                    <span className="font-mono text-gray-500 ml-1.5">
                      •••• {paymentDetails.last4}
                    </span>
                  )}
                </p>
              </div>

              {order.notes && (
                <div>
                  <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wide block">
                    Order Notes
                  </span>
                  <p className="text-gray-600 italic bg-gray-50 p-2 rounded border border-gray-100">
                    &quot;{order.notes}&quot;
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Order Items & Financial Summary */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sm:p-8 space-y-6">
          <h2 className="text-base font-bold text-gray-900 pb-3 border-b border-gray-100 flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-emerald-600" />
            <span>Items Ordered ({order.items?.length || 0})</span>
          </h2>

          <div className="divide-y divide-gray-100">
            {order.items?.map((item: any) => (
              <div key={item.id} className="py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="relative w-14 h-16 bg-gray-50 rounded-xl overflow-hidden border border-gray-200 flex-shrink-0">
                    {item.image && (
                      <Image
                        src={item.image}
                        alt={item.title}
                        fill
                        className="object-cover"
                        sizes="56px"
                      />
                    )}
                    <span className="absolute -top-1 -right-1 bg-gray-800 text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                      {item.quantity}
                    </span>
                  </div>
                  <div className="text-xs">
                    <p className="font-bold text-gray-900">{item.title}</p>
                    {item.variantTitle && item.variantTitle !== 'Default Title' && (
                      <p className="text-[11px] text-gray-500">{item.variantTitle}</p>
                    )}
                    <p className="text-[11px] text-gray-400">
                      Qty: {item.quantity} × {formatPrice(item.price, order.currency)}
                    </p>
                  </div>
                </div>

                <span className="text-xs font-bold text-gray-900">
                  {formatPrice(item.total, order.currency)}
                </span>
              </div>
            ))}
          </div>

          {/* Pricing Totals Breakdown */}
          <div className="pt-4 border-t border-gray-100 space-y-2 text-xs text-gray-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span className="font-semibold text-gray-900">
                {formatPrice(order.subtotalPrice, order.currency)}
              </span>
            </div>

            {order.appliedDiscounts && order.appliedDiscounts.length > 0 ? (
              order.appliedDiscounts.map((ad: any) => (
                <div key={ad.id} className="flex justify-between text-emerald-700 font-semibold">
                  <span>
                    Discount: {ad.title} {ad.code ? `(${ad.code})` : ''}
                  </span>
                  <span>-{formatPrice(ad.discountAmount, order.currency)}</span>
                </div>
              ))
            ) : order.discountAmount > 0 ? (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Discount ({order.discountCode || 'Promo'})</span>
                <span>-{formatPrice(order.discountAmount, order.currency)}</span>
              </div>
            ) : null}

            <div className="flex justify-between">
              <span>Shipping Fee</span>
              <span>
                {order.shippingFee === 0 ? (
                  <span className="text-emerald-700 font-bold uppercase text-[11px]">Free</span>
                ) : (
                  formatPrice(order.shippingFee, order.currency)
                )}
              </span>
            </div>

            {paymentDetails?.extraFee > 0 && (
              <div className="flex justify-between text-amber-800 font-medium">
                <span>Payment Handling Fee</span>
                <span>+{formatPrice(paymentDetails.extraFee, order.currency)}</span>
              </div>
            )}

            <div className="flex justify-between">
              <span>Taxes</span>
              <span>{formatPrice(order.taxAmount, order.currency)}</span>
            </div>

            <div className="pt-3 border-t border-gray-200 flex justify-between items-baseline">
              <span className="text-sm font-bold text-gray-900">Total Amount</span>
              <span className="text-xl font-black text-gray-900">
                {formatPrice(order.totalPrice, order.currency)}
              </span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4">
          <Link
            href={buildHref('/collections/all')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-gray-900 hover:bg-black text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow transition-colors"
          >
            Continue Shopping
            <ArrowRight className="w-4 h-4" />
          </Link>

          <button
            type="button"
            onClick={() => window.print()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-white hover:bg-gray-50 text-gray-700 border border-gray-300 text-xs font-semibold rounded-xl shadow-sm transition-colors"
          >
            <Printer className="w-4 h-4 text-gray-500" />
            Print Order Receipt
          </button>
        </div>
      </div>
    </div>
  );
}
