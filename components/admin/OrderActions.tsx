'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Truck, RotateCcw, Save, Check } from 'lucide-react';
import { formatPrice } from '@/lib/utilities';
import { AdminPortal } from './ui/AdminPortal';

interface OrderActionsProps {
  orderId: string;
  currentStatus: string;
  financialStatus: string;
  fulfillmentStatus: string;
  totalPrice: number;
  initialNotes?: string | null;
}

export default function OrderActions({
  orderId,
  currentStatus,
  financialStatus,
  fulfillmentStatus,
  totalPrice,
  initialNotes,
}: OrderActionsProps) {
  const router = useRouter();
  const [status, setStatus] = useState(currentStatus);
  const [internalNotes, setInternalNotes] = useState(initialNotes || '');
  const [isFulfilling, setIsFulfilling] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [carrier, setCarrier] = useState('USPS');

  const [isRefunding, setIsRefunding] = useState(false);
  const [refundAmount, setRefundAmount] = useState(totalPrice);
  const [refundReason, setRefundReason] = useState('Customer returned item');

  const [loading, setLoading] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleUpdateStatus = async (newStatus: string) => {
    setLoading(true);
    try {
      await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      setStatus(newStatus);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNotes = async () => {
    setLoading(true);
    try {
      await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ internalNotes }),
      });
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2000);
    } finally {
      setLoading(false);
    }
  };

  const handleFulfill = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'FULFILL',
          trackingCompany: carrier,
          trackingNumber: trackingNumber || `TRK-${Date.now().toString().slice(-6)}`,
          trackingUrl: 'https://tools.usps.com',
        }),
      });
      setIsFulfilling(false);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const handleRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'REFUND',
          amount: Number(refundAmount),
          reason: refundReason,
        }),
      });
      setIsRefunding(false);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Quick Action Buttons */}
      <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-900 pb-2 border-b border-gray-100">
          Fulfillment & Status Actions
        </h3>

        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Order Status</label>
          <select
            value={status}
            onChange={(e) => handleUpdateStatus(e.target.value)}
            disabled={loading}
            className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-xs font-medium text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
          >
            <option value="PENDING">PENDING</option>
            <option value="CONFIRMED">CONFIRMED</option>
            <option value="PROCESSING">PROCESSING</option>
            <option value="COMPLETED">COMPLETED</option>
            <option value="CANCELLED">CANCELLED</option>
          </select>
        </div>

        {fulfillmentStatus !== 'FULFILLED' && (
          <button
            type="button"
            onClick={() => setIsFulfilling(true)}
            className="w-full py-2.5 px-3 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold transition-all shadow-sm cursor-pointer"
          >
            Fulfill Items & Ship
          </button>
        )}

        {financialStatus === 'PAID' && (
          <button
            type="button"
            onClick={() => setIsRefunding(true)}
            className="w-full py-2.5 px-3 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
          >
            Process Refund
          </button>
        )}
      </div>

      {/* Internal Notes */}
      <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-sm space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-900">
          Internal Staff Notes
        </h3>
        <textarea
          rows={3}
          value={internalNotes}
          onChange={(e) => setInternalNotes(e.target.value)}
          placeholder="Add private note about this order..."
          className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-emerald-600"
        />
        <button
          type="button"
          onClick={handleSaveNotes}
          disabled={loading}
          className="w-full py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white text-xs font-semibold rounded-lg transition-all cursor-pointer"
        >
          {savedSuccess ? 'Saved!' : 'Save Note'}
        </button>
      </div>

      {/* Fulfill Modal */}
      {isFulfilling && (
        <AdminPortal>
          <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleFulfill}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
            >
              <h3 className="text-base font-bold text-gray-900">Fulfill & Dispatch Order</h3>
              <p className="text-xs text-gray-500">Enter carrier tracking info to mark this order as fulfilled.</p>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Carrier</label>
                <select
                  value={carrier}
                  onChange={(e) => setCarrier(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                >
                  <option value="USPS">USPS</option>
                  <option value="UPS">UPS</option>
                  <option value="FedEx">FedEx</option>
                  <option value="DHL">DHL Express</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Tracking Number</label>
                <input
                  type="text"
                  placeholder="e.g. 9400 1000 0000 0000 0000 00"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsFulfilling(false)}
                  className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer"
                >
                  Confirm Dispatch
                </button>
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
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
            >
              <h3 className="text-base font-bold text-gray-900">Process Order Refund</h3>
              <p className="text-xs text-gray-500">
                Total Order Value: <strong>{formatPrice(totalPrice)}</strong>
              </p>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Refund Amount ($)</label>
                <input
                  type="number"
                  step="0.01"
                  max={totalPrice}
                  required
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Reason for Refund</label>
                <input
                  type="text"
                  required
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsRefunding(false)}
                  className="flex-1 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-semibold"
                >
                  Process Refund
                </button>
              </div>
            </form>
          </div>
        </AdminPortal>
      )}
    </div>
  );
}
