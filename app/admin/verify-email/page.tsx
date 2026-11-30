'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, ArrowRight, ArrowLeft, ShieldCheck, AlertCircle } from 'lucide-react';
import { AdminButton, AdminFormField, AdminInput } from '@/components/admin/ui';

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const tokenParam = searchParams.get('token') || '';
  const emailParam = searchParams.get('email') || '';

  const [token, setToken] = useState(tokenParam);
  const [email, setEmail] = useState(emailParam);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'IDLE' | 'SUCCESS' | 'ERROR'>('IDLE');
  const [errorMessage, setErrorMessage] = useState('');

  const verifyToken = async (tokenToVerify: string, emailToVerify?: string) => {
    if (!tokenToVerify) return;
    setLoading(true);
    setErrorMessage('');

    try {
      const res = await fetch('/api/admin/setup/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: tokenToVerify, email: emailToVerify }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Verification failed');
      }

      setStatus('SUCCESS');
    } catch (err: any) {
      setStatus('ERROR');
      setErrorMessage(err.message || 'Failed to verify email.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tokenParam) {
      verifyToken(tokenParam, emailParam);
    }
  }, [tokenParam, emailParam]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    verifyToken(token, email);
  };

  return (
    <div className="min-h-screen bg-[#F6F6F7] flex flex-col justify-center items-center px-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-[#1A1A1A] rounded-xl flex items-center justify-center text-white mx-auto shadow-md">
            <ShieldCheck className="w-6 h-6 text-blue-500" />
          </div>
          <h1 className="text-2xl font-bold text-[#202223] tracking-tight">Email Verification</h1>
          <p className="text-xs text-[#6d7175]">Confirm your email address to activate your Store Owner access.</p>
        </div>

        <div className="bg-white p-7 rounded-2xl shadow-sm border border-[#e1e3e5] space-y-5">
          {status === 'SUCCESS' ? (
            <div className="text-center space-y-4 py-2">
              <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto border border-blue-200">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-[#202223]">Email Successfully Verified!</h2>
                <p className="text-xs text-[#6d7175]">
                  Your Store Owner account has been activated. You can now log in to the admin panel.
                </p>
              </div>
              <AdminButton
                variant="primary"
                className="w-full justify-center"
                onClick={() => router.push('/admin/login')}
              >
                Log In to Admin Panel
              </AdminButton>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {status === 'ERROR' && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex gap-2 items-start">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <AdminFormField label="Verification Token" required>
                <AdminInput
                  type="text"
                  required
                  placeholder="Paste your verification token here..."
                  value={token}
                  onChange={(e) => setToken(e.target.value)}
                />
              </AdminFormField>

              <AdminButton
                type="submit"
                variant="primary"
                loading={loading}
                className="w-full justify-center"
              >
                Verify & Activate Account
              </AdminButton>

              <div className="pt-1 flex items-center justify-center text-xs text-gray-500">
                <Link
                  href="/admin/login"
                  className="font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Login</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F6F7] flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <VerifyEmailContent />
    </Suspense>
  );
}
