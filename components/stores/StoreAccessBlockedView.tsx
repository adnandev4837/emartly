'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShieldAlert,
  Clock,
  Ban,
  CreditCard,
  LogOut,
  ShieldCheck,
  Store,
} from 'lucide-react';
import type { StoreAccessResult } from '@/lib/stores/storeAccess';

interface StoreAccessBlockedViewProps {
  mode: 'admin' | 'storefront';
  access: StoreAccessResult;
  storeName?: string | null;
  storeSlug?: string | null;
  planTier?: string | null;
  trialEndsAt?: Date | string | null;
  isSuperAdmin?: boolean;
  suspensionReason?: string | null;
  embedded?: boolean;
}

export default function StoreAccessBlockedView({
  mode,
  access,
  storeName,
  storeSlug,
  planTier,
  trialEndsAt,
  isSuperAdmin = false,
  suspensionReason = null,
  embedded = false,
}: StoreAccessBlockedViewProps) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/admin/logout', { method: 'POST' });
      router.push('/login');
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const isSuspended = access.reason === 'SUSPENDED';
  const isTrialOrExpired =
    access.reason === 'TRIAL_EXPIRED' || access.reason === 'EXPIRED';
  const isBilling = access.reason === 'CANCELED' || access.reason === 'PAST_DUE';

  const Icon = isSuspended
    ? Ban
    : isTrialOrExpired
      ? Clock
      : isBilling
        ? CreditCard
        : ShieldAlert;

  const badgeStyles = isSuspended
    ? 'bg-rose-50 text-rose-700 border-rose-200'
    : 'bg-amber-50 text-amber-800 border-amber-200';

  const formattedTrialDate = trialEndsAt
    ? new Date(trialEndsAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null;

  return (
    <div
      className={`${
        embedded ? 'py-10' : 'min-h-screen bg-[#F6F6F7] py-12'
      } flex items-center justify-center px-4`}
    >
      <div className="w-full max-w-lg bg-white border border-[#e1e3e5] rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center border ${
                isSuspended
                  ? 'bg-rose-50 border-rose-200 text-rose-600'
                  : 'bg-amber-50 border-amber-200 text-amber-600'
              }`}
            >
              <Icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-medium text-[#6d7175] flex items-center gap-1.5">
                <Store className="w-3.5 h-3.5" />
                <span>{storeName || 'Store'}</span>
                {storeSlug && <span className="text-neutral-400">/{storeSlug}</span>}
              </p>
              <h1 className="text-lg font-bold text-[#202223] tracking-tight mt-0.5">
                {mode === 'storefront' && isSuspended
                  ? 'This store is temporarily unavailable'
                  : access.title}
              </h1>
            </div>
          </div>

          <span
            className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold border ${badgeStyles}`}
          >
            {access.effectiveStatus}
          </span>
        </div>

        <p className="text-sm text-[#4a4d50] leading-relaxed">
          {mode === 'storefront'
            ? isSuspended
              ? 'This storefront is currently offline due to an administrative suspension. Please check back later or contact the store owner.'
              : 'This storefront is currently unavailable because its store plan or free trial is inactive.'
            : access.message}
        </p>

        {mode === 'admin' && (
          <div className="bg-[#fbfbfb] border border-[#e1e3e5] rounded-xl p-4 grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-[#6d7175] block">Plan Tier</span>
              <span className="font-semibold text-[#202223]">{planTier || 'TRIAL'}</span>
            </div>
            <div>
              <span className="text-[#6d7175] block">Access Status</span>
              <span className="font-semibold text-[#202223]">{access.effectiveStatus}</span>
            </div>
            {formattedTrialDate && (
              <div className="col-span-2 pt-2 border-t border-[#e1e3e5]">
                <span className="text-[#6d7175] block">Trial Expiration Date</span>
                <span className="font-semibold text-[#202223]">{formattedTrialDate}</span>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#e1e3e5]">
          {mode === 'admin' ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {storeSlug && (
                  <Link
                    href={`/admin/${storeSlug}/settings?tab=billing`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    {suspensionReason === 'FREE_PLAN_EXPIRED'
                      ? 'Purchase a Paid Plan'
                      : suspensionReason === 'OVERDUE_INVOICE' ||
                          access.reason === 'PAST_DUE'
                        ? 'Resolve Billing & Invoices'
                        : 'Open Billing Section'}
                  </Link>
                )}
                {isSuperAdmin && (
                  <Link
                    href="/platform"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#202223] text-white hover:bg-neutral-800 transition-colors"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    Open Platform Admin
                  </Link>
                )}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-[#e1e3e5] text-[#202223] hover:bg-neutral-50 transition-colors cursor-pointer disabled:opacity-50"
              >
                <LogOut className="w-3.5 h-3.5" />
                {loggingOut ? 'Logging out...' : 'Log out'}
              </button>
            </>
          ) : (
            <div className="flex items-center justify-between w-full text-xs text-[#6d7175]">
              <span>Are you the store owner?</span>
              <Link
                href="/login"
                className="font-semibold text-[#202223] hover:underline"
              >
                Merchant login &rarr;
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
