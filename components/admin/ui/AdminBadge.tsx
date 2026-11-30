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
      bg: 'bg-[#cbf4c9] text-[#0e6245] border-[#a4e7a0]',
      dot: 'bg-[#0e6245]',
    },
    attention: {
      bg: 'bg-[#ffea8a] text-[#5c4400] border-[#ffd43f]',
      dot: 'bg-[#5c4400]',
    },
    critical: {
      bg: 'bg-[#fed3d1] text-[#8e1f0b] border-[#fca39e]',
      dot: 'bg-[#8e1f0b]',
    },
    info: {
      bg: 'bg-[#cbe5fe] text-[#0c4a8a] border-[#a1cdfd]',
      dot: 'bg-[#0c4a8a]',
    },
    subdued: {
      bg: 'bg-[#e4e5e7] text-[#4a4d50] border-[#c9cccf]',
      dot: 'bg-[#4a4d50]',
    },
    neutral: {
      bg: 'bg-neutral-100 text-neutral-800 border-neutral-200',
      dot: 'bg-neutral-500',
    },
  };

  const sizeClasses = {
    sm: 'text-[10px] px-2 py-0.5 font-medium leading-tight',
    md: 'text-xs px-2.5 py-0.5 font-semibold leading-normal',
  }[size];

  const currentTone = toneClasses[tone] || toneClasses.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border ${currentTone.bg} ${sizeClasses} select-none ${className}`}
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
