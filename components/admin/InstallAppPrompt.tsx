'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Download, ArrowLeft, Loader2, Package } from 'lucide-react';
import { useAdminHref } from '@/components/admin/AdminRouteContext';

interface InstallAppPromptProps {
  slug: string;
  name: string;
  description: string;
}

export default function InstallAppPrompt({
  slug,
  name,
  description,
}: InstallAppPromptProps) {
  const router = useRouter();
  const buildAdminHref = useAdminHref();
  const [installing, setInstalling] = useState(false);
  const [error, setError] = useState('');

  const handleInstall = async () => {
    setInstalling(true);
    setError('');
    try {
      const res = await fetch('/api/admin/apps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to install app');
      }
      router.refresh();
    } catch (err: any) {
      setError(err?.message || 'Failed to install app');
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto mt-12 bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs p-6 text-center space-y-4">
      <div className="w-12 h-12 rounded-2xl bg-[#f6f6f7] border border-[#e1e3e5] flex items-center justify-center mx-auto text-[#1a1a1a]">
        <Package className="w-6 h-6" />
      </div>

      <div className="space-y-1.5">
        <h1 className="text-base font-semibold text-[#1a1a1a]">
          {name} is not installed
        </h1>
        <p className="text-xs text-[#6d7175] leading-relaxed">{description}</p>
      </div>

      {error && (
        <div className="bg-[#fff4f4] border border-[#ffd8d8] text-[#d72c0d] px-3 py-2 rounded-xl text-xs">
          {error}
        </div>
      )}

      <div className="flex items-center justify-center gap-2.5 pt-2">
        <Link
          href={buildAdminHref('/admin/apps')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#c9cccf] bg-white hover:bg-[#f6f6f7] text-xs font-medium text-[#1a1a1a] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          App Library
        </Link>

        <button
          type="button"
          onClick={handleInstall}
          disabled={installing}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
        >
          {installing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Download className="w-3.5 h-3.5" />
          )}
          <span>{installing ? 'Installing...' : `Install ${name}`}</span>
        </button>
      </div>
    </div>
  );
}
