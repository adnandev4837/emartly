'use client';

import React, { useState } from 'react';
import { Send, CheckCircle2 } from 'lucide-react';

export default function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Simulate instantaneous inquiry submission
    setTimeout(() => {
      setSubmitted(true);
      setLoading(false);
      setName('');
      setEmail('');
      setMessage('');
    }, 400);
  };

  if (submitted) {
    return (
      <div className="bg-emerald-50 border border-emerald-200 p-8 rounded-2xl text-center space-y-3">
        <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
        <h4 className="text-base font-bold text-emerald-900">Inquiry Received</h4>
        <p className="text-xs text-emerald-700 max-w-sm mx-auto leading-relaxed">
          Thank you for reaching out. A studio client advisor will review your message and reply
          within 12 business hours.
        </p>
        <button
          type="button"
          onClick={() => setSubmitted(false)}
          className="text-xs font-semibold text-emerald-800 underline hover:text-emerald-950 pt-2"
        >
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="bg-gray-50 p-6 rounded-2xl border border-gray-100 space-y-4">
      <h4 className="text-sm font-semibold text-gray-900">Send an Inquiry</h4>
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">Your Name *</label>
        <input
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-black"
          placeholder="Eleanor Vance"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">Email Address *</label>
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-black"
          placeholder="eleanor@example.com"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-700 mb-1">Message *</label>
        <textarea
          rows={4}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-black"
          placeholder="How may our concierge assist you?"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 bg-gray-900 hover:bg-black text-white rounded-lg text-xs font-semibold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
      >
        <Send className="w-3.5 h-3.5" /> {loading ? 'Sending...' : 'Send Message'}
      </button>
    </form>
  );
}
