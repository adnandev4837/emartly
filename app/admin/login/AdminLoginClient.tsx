'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Lock, ArrowRight, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { AdminButton, AdminFormField, AdminInput } from '@/components/admin/ui';

export default function AdminLoginPage({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
    general?: string;
  }>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: typeof fieldErrors = {};

    if (!email.trim()) {
      newErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      newErrors.password = 'Password is required.';
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const res = await fetch('/api/auth/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }
      let nextPath: string;
      if (redirectTo && redirectTo.startsWith('/') && !redirectTo.startsWith('//')) {
        nextPath =
          redirectTo === '/admin' && data.user?.storeSlug
            ? `/admin/${data.user.storeSlug}`
            : redirectTo;
      } else if (data.user?.isSuperAdmin && !data.user?.storeSlug) {
        nextPath = '/platform';
      } else if (data.user?.storeSlug) {
        nextPath = `/admin/${data.user.storeSlug}`;
      } else {
        nextPath = '/admin';
      }
      router.push(nextPath);
      router.refresh();
    } catch (err: any) {
      setLoading(false);
      const msg = err.message || 'Login failed';
      const lower = msg.toLowerCase();
      if (lower.includes('invalid') || lower.includes('password') || lower.includes('credential')) {
        setFieldErrors({
          email: 'Invalid email or password',
          password: 'Check your password and try again',
        });
      } else if (lower.includes('email') || lower.includes('deactivated') || lower.includes('verified')) {
        setFieldErrors({ email: msg });
      } else {
        setFieldErrors({ general: msg });
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F7] flex flex-col justify-center items-center px-4">
      <div className="w-full max-w-sm space-y-4">
        <div className="bg-white p-6 sm:p-7 rounded-2xl shadow-sm border border-[#e1e3e5] space-y-5">
          <div className="space-y-1 pb-1">
            <h1 className="text-xl font-bold text-[#202223] tracking-tight">Log in</h1>
            <p className="text-xs text-[#6d7175]">Log in to manage your Emartilify store</p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <AdminFormField
              label="Staff / Admin Email"
              required
              error={fieldErrors.email}
            >
              <AdminInput
                type="email"
                placeholder="name@store.com"
                value={email}
                error={Boolean(fieldErrors.email)}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }}
              />
            </AdminFormField>

            <AdminFormField
              label="Password"
              action={
                <Link
                  href="/admin/forgot-password"
                  className="text-[11px] text-[var(--brand-secondary,#008060)] hover:opacity-80 font-medium"
                >
                  Forgot password?
                </Link>
              }
              error={fieldErrors.password}
            >
              <AdminInput
                type={showPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={password}
                error={Boolean(fieldErrors.password)}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }}
                suffixIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="text-neutral-400 hover:text-neutral-700 focus:outline-none cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />
            </AdminFormField>

            {fieldErrors.general && (
              <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700 flex gap-2 items-start font-medium">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>{fieldErrors.general}</span>
              </div>
            )}

            <AdminButton
              type="submit"
              variant="primary"
              loading={loading}
              className="w-full justify-center"
            >
              Log in
            </AdminButton>
          </form>

          {/* Quick link to Store Owner Setup */}
          <div className="pt-1 flex gap-1 text-xs text-gray-500">
            <span>Don't have an account?</span>
            <Link
              href="/signup"
              className="font-semibold text-[var(--brand-secondary,#008060)] hover:opacity-80 flex items-center gap-1"
            >
              <span>Get started</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
