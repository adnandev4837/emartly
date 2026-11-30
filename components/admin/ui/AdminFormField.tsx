'use client';

import React from 'react';
import { Info } from 'lucide-react';

export interface AdminFormFieldProps {
  label?: React.ReactNode;
  action?: React.ReactNode;
  helpText?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  optional?: boolean;
  children: React.ReactNode;
  className?: string;
  id?: string;
}

export function AdminFormField({
  label,
  action,
  helpText,
  error,
  required,
  optional,
  children,
  className = '',
  id,
}: AdminFormFieldProps) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {(label || action) && (
        <div className="flex items-center justify-between">
          {label && (
            <label htmlFor={id} className="block text-xs font-semibold text-[#202223]">
              {label}
              {required && <span className="text-red-500 ml-1">*</span>}
            </label>
          )}
          {action ? action : optional ? <span className="text-[11px] text-[#6d7175]">Optional</span> : null}
        </div>
      )}

      {children}

      {error ? (
        <p className="text-[11px] font-medium text-red-600 !mt-1 flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
          <span>{error}</span>
        </p>
      ) : helpText ? (
        <p className="text-[11px] text-[#6d7175] mt-1">{helpText}</p>
      ) : null}
    </div>
  );
}

/**
 * Standard Shopify Polaris Input Field
 */
export const AdminInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & {
    error?: boolean;
    prefixIcon?: React.ReactNode;
    suffixIcon?: React.ReactNode;
  }
>(({ className = '', error, prefixIcon, suffixIcon, ...props }, ref) => {
  return (
    <div className="relative flex items-center w-full">
      {prefixIcon && (
        <span className="absolute left-3 text-neutral-400 pointer-events-none flex items-center">
          {prefixIcon}
        </span>
      )}
      <input
        ref={ref}
        className={`w-full bg-white text-xs sm:text-sm text-[#202223] placeholder:text-[#8c9196] border rounded-lg py-2 px-3 transition-colors focus:outline-none disabled:bg-[#f6f6f7] disabled:text-[#8c9196] disabled:cursor-not-allowed ${
          prefixIcon ? 'pl-9' : ''
        } ${suffixIcon ? 'pr-9' : ''} ${
          error
            ? 'border-red-500 bg-red-50/10 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
            : 'border-[#c9cccf] hover:border-[#a0a4a8] focus:ring-2 focus:ring-neutral-900 focus:border-neutral-900'
        } ${className}`}
        {...props}
      />
      {suffixIcon && (
        <span className="absolute right-3 text-neutral-400 flex items-center">{suffixIcon}</span>
      )}
    </div>
  );
});
AdminInput.displayName = 'AdminInput';

/**
 * Standard Shopify Polaris Select Field
 */
export const AdminSelect = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & { error?: boolean }
>(({ className = '', error, children, ...props }, ref) => {
  return (
    <select
      ref={ref}
      className={`w-full bg-white text-xs sm:text-sm text-[#202223] border rounded-lg py-2 px-3 transition-colors focus:outline-none disabled:bg-[#f6f6f7] disabled:text-[#8c9196] cursor-pointer ${
        error
          ? 'border-red-500 bg-red-50/10 focus:ring-2 focus:ring-red-500/20 focus:border-red-500'
          : 'border-[#c9cccf] hover:border-[#a0a4a8] focus:ring-2 focus:ring-neutral-900 focus:border-neutral-900'
      } ${className}`}
      {...props}
    >
      {children}
    </select>
  );
});
AdminSelect.displayName = 'AdminSelect';

/**
 * Standard Shopify Polaris Textarea
 */
export const AdminTextarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: boolean }
>(({ className = '', error, rows = 3, ...props }, ref) => {
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={`w-full bg-white text-xs sm:text-sm text-[#202223] placeholder:text-[#8c9196] border rounded-lg py-2 px-3 transition-colors focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:border-neutral-900 disabled:bg-[#f6f6f7] disabled:text-[#8c9196] ${
        error ? 'border-red-500 focus:ring-red-500' : 'border-[#c9cccf] hover:border-[#a0a4a8]'
      } ${className}`}
      {...props}
    />
  );
});
AdminTextarea.displayName = 'AdminTextarea';

/**
 * Standard Shopify Polaris Toggle Switch
 */
export function AdminToggle({
  checked,
  onChange,
  disabled = false,
  label,
  description,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: React.ReactNode;
  description?: React.ReactNode;
}) {
  return (
    <label className="flex items-start gap-3 cursor-pointer select-none">
      <div className="relative inline-flex items-center mt-0.5">
        <input
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="sr-only peer"
        />
        <div className="w-10 h-5 bg-[#c9cccf] peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-[var(--brand-primary,#1a1a1a)] rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[var(--brand-secondary,#008060)] peer-disabled:opacity-50" />
      </div>
      {(label || description) && (
        <div className="min-w-0">
          {label && <p className="text-xs font-semibold text-[#202223]">{label}</p>}
          {description && <p className="text-[11px] text-[#6d7175] mt-0.5">{description}</p>}
        </div>
      )}
    </label>
  );
}

export default AdminFormField;
