'use client';

import React from 'react';

export interface PaymentProviderOption {
  id: string;
  label: string;
  shortName: string;
}

export const PAYMENT_PROVIDERS: PaymentProviderOption[] = [
  { id: 'visa', label: 'Visa', shortName: 'VISA' },
  { id: 'mastercard', label: 'Mastercard', shortName: 'MC' },
  { id: 'amex', label: 'American Express', shortName: 'AMEX' },
  { id: 'apple-pay', label: 'Apple Pay', shortName: 'ApplePay' },
  { id: 'google-pay', label: 'Google Pay', shortName: 'GPay' },
  { id: 'paypal', label: 'PayPal', shortName: 'PayPal' },
  { id: 'klarna', label: 'Klarna', shortName: 'Klarna' },
  { id: 'shop-pay', label: 'Shop Pay', shortName: 'ShopPay' },
  { id: 'discover', label: 'Discover', shortName: 'Discover' },
  { id: 'unionpay', label: 'UnionPay', shortName: 'UnionPay' },
  { id: 'cod', label: 'Cash on Delivery', shortName: 'COD' },
  { id: 'crypto', label: 'Bitcoin / Crypto', shortName: 'Crypto' },
];

export interface CustomPaymentBadge {
  id: string;
  name: string;
  imageUrl?: string;
}

interface PaymentBadgeProps {
  providerId: string;
  label?: string;
  customImage?: string;
  badgeStyle?: 'color' | 'mono' | 'outline' | 'minimal';
  className?: string;
}

export default function PaymentBadge({
  providerId,
  label,
  customImage,
  badgeStyle = 'mono',
  className = '',
}: PaymentBadgeProps) {
  if (customImage) {
    return (
      <div
        className={`inline-flex items-center justify-center h-6 px-1.5 rounded bg-white/5 border border-white/10 overflow-hidden ${className}`}
        title={label || 'Payment Method'}
      >
        <img
          src={customImage}
          alt={label || 'Payment Method'}
          className="h-4 max-w-[48px] object-contain"
        />
      </div>
    );
  }

  const pId = (providerId || '').toLowerCase().trim();

  // Color vs Mono styling
  const isColor = badgeStyle === 'color';
  const baseBoxClass =
    badgeStyle === 'outline'
      ? 'border border-white/20 bg-transparent text-gray-300'
      : badgeStyle === 'minimal'
      ? 'bg-transparent text-gray-400 hover:text-white'
      : isColor
      ? 'bg-white text-gray-900 border border-transparent shadow-xs'
      : 'bg-[#18181B] text-gray-300 border border-white/10 hover:border-white/20';

  // SVG Renderers for known providers
  if (pId === 'visa') {
    return (
      <div
        className={`inline-flex items-center justify-center h-6 px-2 rounded font-black tracking-wider text-[11px] font-sans ${baseBoxClass} ${className}`}
        title="Visa"
      >
        {isColor ? (
          <span className="text-[#1434CB] font-black italic tracking-widest text-[13px]">
            VISA
          </span>
        ) : (
          <span className="font-black italic tracking-widest text-[12px] text-white">
            VISA
          </span>
        )}
      </div>
    );
  }

  if (pId === 'mastercard') {
    return (
      <div
        className={`inline-flex items-center justify-center gap-0.5 h-6 px-2 rounded text-[10px] ${baseBoxClass} ${className}`}
        title="Mastercard"
      >
        <div className="flex -space-x-1.5 items-center">
          <div
            className={`w-3.5 h-3.5 rounded-full ${
              isColor ? 'bg-[#EB001B]' : 'bg-gray-400 opacity-90'
            }`}
          />
          <div
            className={`w-3.5 h-3.5 rounded-full ${
              isColor ? 'bg-[#F79E1B]' : 'bg-gray-300 opacity-70'
            }`}
          />
        </div>
        <span className="font-semibold text-[9px] tracking-tight ml-1 font-sans">
          mastercard
        </span>
      </div>
    );
  }

  if (pId === 'amex') {
    return (
      <div
        className={`inline-flex items-center justify-center h-6 px-2 rounded text-[10px] font-bold tracking-tight uppercase ${
          isColor ? 'bg-[#006FCF] text-white' : baseBoxClass
        } ${className}`}
        title="American Express"
      >
        <span>AMEX</span>
      </div>
    );
  }

  if (pId === 'apple-pay') {
    return (
      <div
        className={`inline-flex items-center justify-center gap-1 h-6 px-2 rounded text-[10px] font-medium ${baseBoxClass} ${className}`}
        title="Apple Pay"
      >
        <svg className="w-3 h-3 fill-current" viewBox="0 0 170 170">
          <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.69-3.04-7.59-7.7-11.7-13.98-6.19-9.5-10.96-20.44-14.32-32.8-3.36-12.37-5.04-24.3-5.04-35.8 0-14.38 3.58-26.4 10.74-36.08 7.16-9.67 16.27-14.61 27.33-14.81 4.9 0 10.43 1.34 16.6 4.02 6.17 2.68 10.12 4.07 11.87 4.17 1.4.11 5.37-1.28 11.91-4.17 6.54-2.89 12.18-4.18 16.92-3.86 12.56.86 22.44 5.38 29.64 13.56-10.99 6.64-16.33 15.82-16.03 27.53.3 9.4 3.96 17.15 10.98 23.25 7.02 6.1 15.35 9.53 24.99 10.28-2.11 6.64-4.8 13.2-8.08 19.68zM119.22 33.08c0-7.39 2.67-14.51 8.01-21.36 5.34-6.85 12.02-11.02 20.04-12.51.53 4.28.16 8.78-1.12 13.51-1.28 4.73-3.79 9.32-7.53 13.77-4.38 5.14-9.35 8.79-14.92 10.95-1.93-1.6-4.48-2.73-7.66-3.39-.77-.32-1.23-.74-1.39-1.26-.16-.53-.24-1.07-.24-1.61z" />
        </svg>
        <span>Pay</span>
      </div>
    );
  }

  if (pId === 'google-pay') {
    return (
      <div
        className={`inline-flex items-center justify-center gap-1 h-6 px-2 rounded text-[10px] font-medium ${baseBoxClass} ${className}`}
        title="Google Pay"
      >
        <span className={isColor ? 'text-[#4285F4] font-bold' : 'font-bold'}>G</span>
        <span>Pay</span>
      </div>
    );
  }

  if (pId === 'paypal') {
    return (
      <div
        className={`inline-flex items-center justify-center h-6 px-2 rounded text-[10px] font-bold italic ${baseBoxClass} ${className}`}
        title="PayPal"
      >
        {isColor ? (
          <span className="text-[#003087]">
            Pay<span className="text-[#0079C1]">Pal</span>
          </span>
        ) : (
          <span>PayPal</span>
        )}
      </div>
    );
  }

  if (pId === 'klarna') {
    return (
      <div
        className={`inline-flex items-center justify-center h-6 px-2 rounded text-[10px] font-bold ${
          isColor ? 'bg-[#FFB3C7] text-black' : baseBoxClass
        } ${className}`}
        title="Klarna"
      >
        <span>Klarna.</span>
      </div>
    );
  }

  if (pId === 'shop-pay') {
    return (
      <div
        className={`inline-flex items-center justify-center h-6 px-2 rounded text-[10px] font-bold ${
          isColor ? 'bg-[#5A31F4] text-white' : baseBoxClass
        } ${className}`}
        title="Shop Pay"
      >
        <span>Shop Pay</span>
      </div>
    );
  }

  if (pId === 'discover') {
    return (
      <div
        className={`inline-flex items-center justify-center h-6 px-2 rounded text-[9px] font-bold tracking-tight uppercase ${baseBoxClass} ${className}`}
        title="Discover"
      >
        <span>DISC</span>
        <span className={isColor ? 'text-[#FF6000]' : 'text-gray-300'}>O</span>
        <span>VER</span>
      </div>
    );
  }

  if (pId === 'unionpay') {
    return (
      <div
        className={`inline-flex items-center justify-center h-6 px-2 rounded text-[9px] font-bold ${baseBoxClass} ${className}`}
        title="UnionPay"
      >
        <span>UnionPay</span>
      </div>
    );
  }

  if (pId === 'cod') {
    return (
      <div
        className={`inline-flex items-center justify-center h-6 px-2 rounded text-[9px] font-bold tracking-wide ${baseBoxClass} ${className}`}
        title="Cash on Delivery"
      >
        <span>COD</span>
      </div>
    );
  }

  if (pId === 'crypto') {
    return (
      <div
        className={`inline-flex items-center justify-center gap-1 h-6 px-2 rounded text-[9px] font-bold ${baseBoxClass} ${className}`}
        title="Bitcoin / Crypto"
      >
        <span className={isColor ? 'text-[#F7931A]' : ''}>₿</span>
        <span>Crypto</span>
      </div>
    );
  }

  // Fallback for custom or unknown name
  const found = PAYMENT_PROVIDERS.find((p) => p.id === pId);
  return (
    <div
      className={`inline-flex items-center justify-center h-6 px-2 rounded text-[9px] font-medium tracking-tight ${baseBoxClass} ${className}`}
      title={label || providerId}
    >
      <span>{label || found?.shortName || providerId}</span>
    </div>
  );
}
