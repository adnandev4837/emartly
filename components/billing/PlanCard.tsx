'use client';

import React from 'react';
import { Check, Clock, Sparkles, Percent, CreditCard, Gift } from 'lucide-react';
import {
  formatFreeDurationLabel,
  formatPlanPriceSummary,
  PlanCardData,
} from '@/lib/billingHelpers';

interface PlanCardProps {
  plan: PlanCardData;
  isCurrent?: boolean;
  disabled?: boolean;
  loading?: boolean;
  ctaLabel?: string;
  onSelect?: (plan: PlanCardData) => void;
  previewMode?: boolean;
  footerSlot?: React.ReactNode;
}

export default function PlanCard({
  plan,
  isCurrent = false,
  disabled = false,
  loading = false,
  ctaLabel,
  onSelect,
  previewMode = false,
  footerSlot,
}: PlanCardProps) {
  const { headline, subline } = formatPlanPriceSummary(plan);
  const isPayAsYouGo = plan.billingType === 'PAY_AS_YOU_GO';
  const isFree = plan.billingType === 'FREE';
  const freeDurationLabel = formatFreeDurationLabel(
    plan.freeDurationValue,
    plan.freeDurationUnit
  );

  return (
    <div
      className={`relative flex flex-col rounded-2xl border bg-white p-5 sm:p-6 transition-all ${
        plan.isFeatured
          ? 'border-[#202223] shadow-md ring-1 ring-[#202223]/10'
          : isCurrent
            ? 'border-emerald-600 shadow-sm ring-1 ring-emerald-500/20'
            : 'border-[#e1e3e5] shadow-xs'
      }`}
    >
      {/* Top Badge Row */}
      <div className="flex items-center justify-between gap-2 mb-3 min-h-[22px]">
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700 border border-neutral-200">
          {isFree ? (
            <>
              <Gift className="w-3 h-3 text-purple-600" />
              <span>Free Plan</span>
            </>
          ) : isPayAsYouGo ? (
            <>
              <Percent className="w-3 h-3 text-emerald-600" />
              <span>Pay-As-You-Go</span>
            </>
          ) : (
            <>
              <CreditCard className="w-3 h-3 text-sky-600" />
              <span>Fixed Monthly</span>
            </>
          )}
        </span>

        <div className="flex items-center gap-1.5">
          {plan.badgeText && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#202223] text-white">
              {plan.isFeatured && <Sparkles className="w-3 h-3 text-emerald-400" />}
              <span>{plan.badgeText}</span>
            </span>
          )}
          {!plan.isActive && (
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
              Hidden
            </span>
          )}
        </div>
      </div>

      {/* Title & Description */}
      <h3 className="text-lg font-bold text-[#202223] tracking-tight">
        {plan.name || 'Untitled Plan'}
      </h3>
      <p className="text-xs text-[#6d7175] mt-1 min-h-[32px]">
        {plan.description || 'Configurable SaaS plan for storefront merchants.'}
      </p>

      {/* Price Display */}
      <div className="mt-4 pt-4 border-t border-[#f1f1f1]">
        <div className="flex items-baseline gap-1.5">
          <span className="text-3xl font-extrabold text-[#202223] tracking-tight tabular-nums">
            {headline}
          </span>
          <span className="text-xs text-[#6d7175]">
            {isFree
              ? `/ ${freeDurationLabel}`
              : isPayAsYouGo
                ? 'per order volume'
                : '/ month'}
          </span>
        </div>
        <p className="text-[11px] text-[#6d7175] mt-1">{subline}</p>
      </div>

      {/* Grace Period & Trial Highlights */}
      <div className="mt-4 flex flex-wrap gap-1.5 text-[11px]">
        {isFree ? (
          <>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 font-medium">
              <Clock className="w-3 h-3" />
              <span>{freeDurationLabel} free validity</span>
            </span>
            {plan.isDefault && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-medium">
                Default onboarding plan
              </span>
            )}
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-medium">
              <Clock className="w-3 h-3" />
              <span>{plan.gracePeriodDays}-day invoice grace period</span>
            </span>
            {plan.trialDays > 0 && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 font-medium">
                {plan.trialDays}-day free trial
              </span>
            )}
          </>
        )}
      </div>

      {/* Features */}
      <ul className="mt-5 space-y-2 flex-1">
        {plan.features.length > 0 ? (
          plan.features.map((feat, idx) => (
            <li key={idx} className="flex items-start gap-2 text-xs text-[#202223]">
              <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{feat}</span>
            </li>
          ))
        ) : (
          <li className="text-xs text-[#8A8A8A] italic">
            Add highlights to display plan benefits here.
          </li>
        )}
      </ul>

      {/* Action Button */}
      <div className="mt-6 pt-4 border-t border-[#f1f1f1]">
        {footerSlot ? (
          footerSlot
        ) : previewMode ? (
          <div className="w-full py-2 px-4 rounded-xl text-center text-xs font-semibold bg-[#202223] text-white opacity-90">
            {ctaLabel || `Choose ${plan.name || 'Plan'}`}
          </div>
        ) : (
          <button
            type="button"
            disabled={disabled || loading || isCurrent}
            onClick={() => onSelect?.(plan)}
            className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold transition-all cursor-pointer disabled:cursor-not-allowed ${
              isCurrent
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : plan.isFeatured
                  ? 'bg-[#202223] text-white hover:bg-neutral-800'
                  : 'bg-white text-[#202223] border border-[#c9cccf] hover:bg-neutral-50'
            } ${loading ? 'opacity-60' : ''}`}
          >
            {loading
              ? 'Updating plan...'
              : isCurrent
                ? 'Current Active Plan'
                : ctaLabel || `Select ${plan.name}`}
          </button>
        )}
      </div>
    </div>
  );
}
