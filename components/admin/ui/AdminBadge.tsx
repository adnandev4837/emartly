import React from 'react';

export type BadgeTone = 'success' | 'attention' | 'critical' | 'info' | 'subdued' | 'neutral';

export interface AdminBadgeProps {
  children: React.ReactNode;
  tone?: BadgeTone;
  size?: 'sm' | 'md';
  dot?: boolean;
  className?: string;
}

export function AdminBadge({
  children,
  tone = 'neutral',
  size = 'md',
  dot = false,
  className = '',
}: AdminBadgeProps) {
  const toneClasses: Record<BadgeTone, { bg: string; dot: string }> = {
    success: {
      bg: 'bg-emerald-50/90 text-emerald-700 border-emerald-200/70',
      dot: 'bg-emerald-500',
    },
    attention: {
      bg: 'bg-amber-50 text-amber-700 border-amber-200/70',
      dot: 'bg-amber-500',
    },
    critical: {
      bg: 'bg-red-50 text-red-700 border-red-200/70',
      dot: 'bg-red-500',
    },
    info: {
      bg: 'bg-blue-50 text-blue-700 border-blue-200/70',
      dot: 'bg-blue-500',
    },
    subdued: {
      bg: 'bg-[#f4f5f6] text-[#5c5f62] border-[#e5e7eb]',
      dot: 'bg-[#8c9196]',
    },
    neutral: {
      bg: 'bg-[#f4f5f6] text-[#5c5f62] border-[#e5e7eb]',
      dot: 'bg-[#8c9196]',
    },
  };

  const sizeClasses = {
    sm: 'text-[11px] px-2.5 py-0.5 font-medium leading-4',
    md: 'text-xs px-2.5 py-0.5 font-medium leading-5',
  }[size];

  const currentTone = toneClasses[tone] || toneClasses.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${currentTone.bg} ${sizeClasses} select-none whitespace-nowrap ${className}`}
    >
      {dot && <span className={`w-1.5 h-1.5 rounded-full ${currentTone.dot} shrink-0`} />}
      {children}
    </span>
  );
}

/**
 * Universal helper that maps eCommerce domain status strings to appropriate Polaris Badge tones.
 */
export function getStatusTone(status: string): BadgeTone {
  const s = (status || '').toUpperCase();
  if (['ACTIVE', 'PAID', 'FULFILLED', 'ENABLED', 'COMPLETED', 'DELIVERED', 'CONFIRMED', 'PUBLISHED', 'HEALTHY'].includes(s)) {
    return 'success';
  }
  if (['PENDING', 'DRAFT', 'UNFULFILLED', 'PROCESSING', 'SHIPPED', 'AUTHORIZED', 'SCHEDULED', 'IN_REVIEW'].includes(s)) {
    return 'attention';
  }
  if (['CANCELLED', 'REFUNDED', 'FAILED', 'DISABLED', 'EXPIRED', 'OUT_OF_STOCK', 'CRITICAL', 'LOW_STOCK'].includes(s)) {
    return 'critical';
  }
  if (['AUTOMATIC', 'CODE', 'VIP', 'WHOLESALE', 'STOREWIDE'].includes(s)) {
    return 'info';
  }
  return 'subdued';
}

export default AdminBadge;
