'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import PlanCard from '@/components/billing/PlanCard';
import type { PlanCardData } from '@/lib/billingHelpers';

export default function MarketingPlansGrid({ plans }: { plans: PlanCardData[] }) {
  const router = useRouter();

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {plans.map((plan) => (
        <PlanCard
          key={plan.id}
          plan={plan}
          ctaLabel={
            plan.billingType === 'FREE'
              ? 'Start Free Plan'
              : `Start ${plan.trialDays > 0 ? `${plan.trialDays}-Day Trial` : 'Now'}`
          }
          onSelect={(selected) => {
            router.push(`/signup?plan=${encodeURIComponent(selected.slug)}`);
          }}
        />
      ))}
    </div>
  );
}
