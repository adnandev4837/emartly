'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { CheckCircle2, ArrowRight, ShieldCheck, AlertCircle, UserCheck } from 'lucide-react';
import { AdminButton, AdminFormField, AdminInput } from '@/components/admin/ui';

function AcceptInviteContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenParam = searchParams.get('token') || '';

  const [token, setToken] = useState(tokenParam);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'IDLE' | 'SUCCESS' | 'ERROR'>('IDLE');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/admin/staff/accept-invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Failed to accept invitation');
      }

      setStatus('SUCCESS');
    } catch (err: any) {
      setStatus('ERROR');
      setErrorMessage(err.message || 'Invitation acceptance failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F7] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-[#1A1A1A] rounded-xl flex items-center justify-center text-white mx-auto shadow-md">
            <UserCheck className="w-6 h-6 text-emerald-400" />
          </div>
          <h1 className="text-2xl font-bold text-[#202223] tracking-tight">Staff Invitation</h1>
          <p className="text-xs text-[#6d7175]">Create your password to activate your staff account.</p>
        </div>

        <div className="bg-white p-7 rounded-2xl shadow-sm border border-[#e1e3e5] space-y-5">
          {status === 'SUCCESS' ? (
            <div className="text-center space-y-4 py-2">
              <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-200">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-[#202223]">Account Successfully Activated!</h2>
                <p className="text-xs text-[#6d7175]">
                  Your staff account has been verified and your password is set. You can now log in.
                </p>
              </div>
              <AdminButton
                variant="primary"
                className="w-full justify-center"
                onClick={() => router.push('/admin/login')}
                iconRight={<ArrowRight className="w-4 h-4" />}
              >
                Log In to Admin Panel
              </AdminButton>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex gap-2 items-start">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {!tokenParam && (
                <AdminFormField label="Invitation Token" required>
                  <AdminInput
                    type="text"
                    required
                    placeholder="Paste your invitation token..."
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                  />
                </AdminFormField>
              )}

              <AdminFormField label="Create Password" required helpText="Must be at least 8 characters">
                <AdminInput
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </AdminFormField>

              <AdminFormField label="Confirm Password" required>
                <AdminInput
                  type="password"
                  required
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </AdminFormField>

              <AdminButton
                type="submit"
                variant="primary"
                loading={loading}
                className="w-full justify-center"
                iconRight={<ArrowRight className="w-3.5 h-3.5" />}
              >
                Activate Account & Join Staff
              </AdminButton>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#F6F6F7] flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <AcceptInviteContent />
    </Suspense>
  );
}
