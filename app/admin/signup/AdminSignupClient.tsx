'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, ArrowLeft, CheckCircle2, Mail, Eye, EyeOff } from 'lucide-react';
import { AdminButton, AdminFormField, AdminInput } from '@/components/admin/ui';
import { normalizeStoreSlug, validateStoreSlug } from '@/lib/stores/storeHelpers';

export default function SuperAdminSetupPage() {
  const router = useRouter();

  // Form states
  const [storeName, setStoreName] = useState('');
  const [storeSlug, setStoreSlug] = useState('');
  const [slugEdited, setSlugEdited] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{
    storeName?: string;
    storeSlug?: string;
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    general?: string;
  }>({});
  const [successInfo, setSuccessInfo] = useState<{
    message: string;
    actionUrl?: string;
    token?: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: typeof fieldErrors = {};

    if (!storeName.trim()) {
      newErrors.storeName = 'Store Name is required.';
    }

    const slugValidation = validateStoreSlug(storeSlug || storeName);
    if (!slugValidation.valid) {
      newErrors.storeSlug = slugValidation.error || 'Invalid store slug.';
    }

    if (!name.trim()) {
      newErrors.name = 'Full Name is required.';
    }

    if (!email.trim()) {
      newErrors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      newErrors.password = 'Password is required.';
    } else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters long.';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Confirm Password is required.';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    setFieldErrors({});
    setLoading(true);

    try {
      const res = await fetch('/api/admin/setup/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeName: storeName.trim(),
          storeSlug: slugValidation.slug,
          name,
          email,
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      // Once registered, open the tenant store admin dashboard directly
      const targetUrl =
        data.redirectTo ||
        (data.store?.slug ? `/admin/${data.store.slug}` : '/admin');
      router.push(targetUrl);
      router.refresh();
    } catch (err: any) {
      setLoading(false);
      const msg = err.message || 'Setup failed';
      const lower = msg.toLowerCase();
      if (lower.includes('slug') || lower.includes('reserved')) {
        setFieldErrors({ storeSlug: msg });
      } else if (lower.includes('email')) {
        setFieldErrors({ email: msg });
      } else if (lower.includes('store name')) {
        setFieldErrors({ storeName: msg });
      } else if (lower.includes('password')) {
        setFieldErrors({ password: msg });
      } else if (lower.includes('name')) {
        setFieldErrors({ name: msg });
      } else {
        setFieldErrors({ general: msg });
      }
    }
  };

  // Verification step displayed
  if (successInfo) {
    return (
      <div className="min-h-screen bg-[#F6F6F7] flex flex-col justify-center items-center px-4">
        <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-sm border border-[#e1e3e5] space-y-6 text-center">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto border border-blue-200">
            <Mail className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-bold text-[#202223]">Verify Store Owner Email</h1>
            <p className="text-xs text-[#6d7175]">
              We have dispatched a verification email to <strong className="text-[#202223]">{email}</strong>.
              Your Store Owner account will become active immediately upon verification.
            </p>
          </div>

          {/* Development Quick-Link Banner */}
          {successInfo.actionUrl && (
            <div className="p-4 bg-blue-50/80 border border-blue-200 rounded-xl text-left space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-blue-800">
                <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Verification Link Generated</span>
              </div>
              <p className="text-[11px] text-blue-700">
                Click below to complete verification and activate your Store Owner account.
              </p>
              <a
                href={`/admin/verify-email?token=${encodeURIComponent(successInfo.token || '')}&email=${encodeURIComponent(email)}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
              >
                <span>Verify Email Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          <div className="pt-2 space-y-2">
            <AdminButton
              variant="secondary"
              className="w-full justify-center text-xs"
              onClick={() => router.push(`/admin/verify-email?email=${encodeURIComponent(email)}`)}
            >
              Enter Token Manually
            </AdminButton>

            <button
              type="button"
              onClick={() => {
                setSuccessInfo(null);
                setEmail('');
                setPassword('');
                setConfirmPassword('');
              }}
              className="inline-flex items-center justify-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 w-full py-1.5 font-medium transition-colors cursor-pointer"
            >
              <span>+ Register another account</span>
            </button>

            <Link
              href="/admin/login"
              className="inline-flex items-center justify-center gap-1.5 text-xs text-gray-500 hover:text-gray-900 w-full py-1.5 font-medium transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Login</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F6F7] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-md space-y-4">
        <div className="bg-white p-7 rounded-2xl shadow-sm border border-[#e1e3e5] space-y-5">
          <div className="space-y-1 pb-1">
            <h1 className="text-xl font-bold text-[#202223] tracking-tight">Sign up</h1>
            <p className="text-xs text-[#6d7175]">
              Sign up to manage your Emartly store
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <AdminFormField
              label="Store Name"
              required
              helpText={!fieldErrors.storeName ? "The public brand or company name of your store" : undefined}
              error={fieldErrors.storeName}
            >
              <AdminInput
                type="text"
                placeholder="e.g. Emartly"
                maxLength={30}
                value={storeName}
                error={Boolean(fieldErrors.storeName)}
                onChange={(e) => {
                  const nextName = e.target.value.slice(0, 30);
                  setStoreName(nextName);
                  if (!slugEdited) {
                    setStoreSlug(normalizeStoreSlug(nextName));
                  }
                  if (fieldErrors.storeName) setFieldErrors((prev) => ({ ...prev, storeName: undefined }));
                }}
              />
            </AdminFormField>

            <AdminFormField
              label="Store URL Slug"
              required
              helpText={!fieldErrors.storeSlug ? "Lowercase letters, numbers, and hyphens only" : undefined}
              error={fieldErrors.storeSlug}
            >
              <AdminInput
                type="text"
                placeholder="e.g. my-store"
                maxLength={63}
                value={storeSlug}
                error={Boolean(fieldErrors.storeSlug)}
                onChange={(e) => {
                  setSlugEdited(true);
                  setStoreSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
                  if (fieldErrors.storeSlug) setFieldErrors((prev) => ({ ...prev, storeSlug: undefined }));
                }}
              />
            </AdminFormField>

            <AdminFormField label="Full Name" required error={fieldErrors.name}>
              <AdminInput
                type="text"
                placeholder="e.g. Alex Morgan"
                value={name}
                error={Boolean(fieldErrors.name)}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }));
                }}
              />
            </AdminFormField>

            <AdminFormField label="Email Address" required error={fieldErrors.email}>
              <AdminInput
                type="email"
                placeholder="owner@yourstore.com"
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
              required
              helpText={!fieldErrors.password ? "Must be at least 8 characters" : undefined}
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

            <AdminFormField label="Confirm Password" required error={fieldErrors.confirmPassword}>
              <AdminInput
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="••••••••"
                value={confirmPassword}
                error={Boolean(fieldErrors.confirmPassword)}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword) setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                }}
                suffixIcon={
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="text-neutral-400 hover:text-neutral-700 focus:outline-none cursor-pointer"
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
              />
            </AdminFormField>

            {fieldErrors.general && (
              <p className="text-xs text-rose-700 font-medium p-2.5 bg-rose-50 border border-rose-200 rounded-lg">
                {fieldErrors.general}
              </p>
            )}

            <AdminButton
              type="submit"
              variant="primary"
              loading={loading}
              className="w-full justify-center"
            >
              Sign up
            </AdminButton>
          </form>

          {/* Back to Login link */}
          <div className="pt-1 flex items-center justify-between text-xs text-gray-500">
            <span>Already have an account?</span>
            <Link
              href="/login"
              className="font-semibold text-[var(--brand-secondary,#008060)] hover:opacity-80 flex items-center gap-1"
            >
              <span>Back to Login</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
