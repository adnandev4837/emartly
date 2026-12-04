import React from 'react';
import Link from 'next/link';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export default function PlatformForbiddenView({ email }: { email?: string }) {
  return (
    <div className="min-h-screen bg-[#F6F6F7] flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white border border-[#e1e3e5] rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600 shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-600">
              403 Forbidden
            </p>
            <h1 className="text-lg font-bold text-[#202223]">Platform Admin Access Required</h1>
          </div>
        </div>

        <p className="text-sm text-[#4a4d50] leading-relaxed">
          {email ? (
            <>
              Signed in as <span className="font-semibold text-[#202223]">{email}</span>, which
              does not have{' '}
              <code className="px-1 py-0.5 bg-neutral-100 rounded text-xs">isSuperAdmin</code>{' '}
              privileges required to access the Platform Admin panel.
            </>
          ) : (
            'Your account does not have platform super-admin permissions.'
          )}
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#e1e3e5]">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#202223] text-white hover:bg-neutral-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Store Admin</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center px-3.5 py-2 rounded-lg text-xs font-medium border border-[#e1e3e5] text-[#202223] hover:bg-neutral-50 transition-colors"
          >
            Emartilify Home
          </Link>
        </div>
      </div>
    </div>
  );
}
