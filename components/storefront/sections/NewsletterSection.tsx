'use client';

import React, { useState } from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

interface NewsletterProps {
  settings: {
    heading?: string;
    description?: string;
    buttonText?: string;
    disclaimer?: string;
  };
}

export default function NewsletterSection({ settings }: NewsletterProps) {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setError('');
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        setSubscribed(true);
        setEmail('');
      } else {
        const err = await res.json();
        setError(err.error || 'Failed to subscribe');
      }
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <section className="bg-gray-900 text-white py-20 px-4 sm:px-6 lg:px-8 my-16 rounded-3xl max-w-7xl mx-auto overflow-hidden relative">
      <div className="relative max-w-2xl mx-auto text-center space-y-5">
        <h2 className="text-2xl sm:text-4xl font-serif font-light leading-tight">
          {settings.heading || 'Join the AURA Inner Circle'}
        </h2>
        <p className="text-sm sm:text-base text-gray-300 font-light leading-relaxed max-w-lg mx-auto">
          {settings.description ||
            'Receive private access to archival releases, design monographs, and 15% off your inaugural order.'}
        </p>

        {subscribed ? (
          <div className="inline-flex items-center gap-2 text-emerald-400 bg-emerald-950/50 border border-emerald-800/40 px-5 py-3 rounded-full text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4" />
            Thank you for joining. Check your inbox for your 15% code.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="pt-2 max-w-md mx-auto">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                required
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1 bg-white/10 border border-white/20 rounded-full px-5 py-3 text-sm text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-white"
              />
              <button
                type="submit"
                className="px-7 py-3 bg-white text-gray-900 hover:bg-gray-100 rounded-full text-xs font-semibold uppercase tracking-wider transition-colors flex items-center justify-center gap-1.5"
              >
                {settings.buttonText || 'Subscribe'}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {error && <p className="text-xs text-red-400 mt-2">{error}</p>}
          </form>
        )}

        {settings.disclaimer && (
          <p className="text-[11px] text-gray-400">{settings.disclaimer}</p>
        )}
      </div>
    </section>
  );
}
