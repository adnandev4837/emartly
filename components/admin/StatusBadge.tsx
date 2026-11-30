import React from 'react';
import { AdminBadge, BadgeTone } from '@/components/admin/ui/AdminBadge';

interface StatusBadgeProps {
  status: string;
  type?: 'order' | 'financial' | 'fulfillment' | 'product';
  size?: 'sm' | 'md';
  dot?: boolean;
}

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

export default function StatusBadge({ status, size = 'sm', dot = true }: StatusBadgeProps) {
  if (!status) return null;
  const tone = getStatusTone(status);

  // Friendly human format (e.g. UNFULFILLED -> Unfulfilled)
  const formattedText =
    status.charAt(0).toUpperCase() + status.slice(1).toLowerCase().replace(/_/g, ' ');

  return (
    <AdminBadge tone={tone} size={size} dot={dot}>
      {formattedText}
    </AdminBadge>
  );
}
