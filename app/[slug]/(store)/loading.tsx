import React from 'react';
import { Loader2 } from 'lucide-react';

export default function StorefrontLoading() {
  return (
    <div className="flex items-center justify-center min-h-[55vh]">
      <Loader2
        className="w-7 h-7 animate-spin"
        style={{ color: 'var(--brand-secondary, #008060)' }}
      />
    </div>
  );
}
