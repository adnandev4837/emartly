import React from 'react';
import { Loader2 } from 'lucide-react';

export default function AdminLoading() {
  return (
    <div className="flex-1 w-full min-h-[calc(100vh-140px)] flex items-center justify-center">
      <Loader2
        className="w-8 h-8 animate-spin"
        style={{ color: 'var(--brand-secondary, #0284c7)' }}
      />
    </div>
  );
}
