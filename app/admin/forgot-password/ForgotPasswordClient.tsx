'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, ArrowRight, ArrowLeft, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { AdminButton, AdminFormField, AdminInput } from '@/components/admin/ui';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successInfo, setSuccessInfo] = useState<{
    message: string;
    actionUrl?: string;
    token?: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/admin/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to dispatch reset request');
      }

      setSuccessInfo({
        message: data.message,
        actionUrl: data.actionUrl,
        token: data.token,
      });
    } catch (err: any) {
      setError(err.message || 'Failed to request reset');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F7] flex flex-col justify-center items-center px-4">
      <div className="w-full max-w-sm space-y-4">
        <div className="bg-white p-6 sm:p-7 rounded-2xl shadow-sm border border-[#e1e3e5] space-y-5">
          {!successInfo && (
            <div className="space-y-1 pb-1">
              <h1 className="text-xl font-bold text-[#202223] tracking-tight">Forgot Password</h1>
              <p className="text-xs text-[#6d7175]">
                Enter your admin or staff email to receive a reset link
              </p>
            </div>
          )}

          {successInfo ? (
            <div className="space-y-4 text-center">
              <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-200">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-bold text-[#202223]">Check Your Email</h2>
                <p className="text-xs text-[#6d7175]">
                  A password reset link has been dispatched to <strong>{email}</strong>.
                </p>
              </div>

              {/* Dev mode helper */}
              {successInfo.actionUrl && (
                <div className="p-3 bg-emerald-50/80 border border-emerald-200 rounded-xl text-left text-xs space-y-2">
                  <p className="font-semibold text-emerald-900">Reset Link (Development Mode):</p>
                  <a
                    href={`/admin/reset-password?token=${encodeURIComponent(successInfo.token || '')}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-medium cursor-pointer transition-all"
                  >
                    <span>Reset Password Now</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              )}

              <AdminButton
                variant="secondary"
                className="w-full justify-center text-xs"
                onClick={() => router.push('/admin/login')}
                icon={<ArrowLeft className="w-3.5 h-3.5" />}
              >
                Back to Login
              </AdminButton>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <AdminFormField label="Staff / Admin Email" required>
                <AdminInput
                  type="email"
                  required
                  placeholder="admin@yourstore.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </AdminFormField>

              {error && (
                <p className="text-xs text-rose-700 font-medium p-2.5 bg-rose-50 border border-rose-200 rounded-lg">
                  {error}
                </p>
              )}

              <AdminButton
                type="submit"
                variant="primary"
                loading={loading}
                className="w-full justify-center"
              >
                Send Reset Link
              </AdminButton>

              <button
                type="button"
                onClick={() => router.push('/admin/login')}
                className="w-full text-center text-xs text-[#6d7175] hover:text-[#202223] flex items-center justify-center gap-1.5 pt-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return to Login</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
