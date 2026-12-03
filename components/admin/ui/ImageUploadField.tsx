'use client';

import React, { useState, useRef } from 'react';
import Image from 'next/image';
import {
  Upload,
  Image as ImageIcon,
  X,
  RefreshCw,
  AlertCircle,
  Trash2,
  Link as LinkIcon,
  Check,
  Info,
} from 'lucide-react';
import { AdminPortal } from './AdminPortal';

export interface ImageUploadFieldProps {
  value: string;
  onChange: (url: string) => void;
  label?: string;
  helpText?: string;
  placeholder?: string;
  accept?: string;
  maxSizeMb?: number;
  theme?: 'light' | 'dark';
  aspectRatio?: 'square' | 'video' | 'banner' | 'collection-banner' | 'auto';
  disabled?: boolean;
  className?: string;
  hideUrlToggle?: boolean;
  compact?: boolean;
  infoTooltip?: string;
  requiredDimensions?: { width: number; height: number };
}

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/svg+xml',
  'image/gif',
];

const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.svg', '.gif'];

export default function ImageUploadField({
  value,
  onChange,
  label,
  helpText,
  placeholder = 'Select image or drag & drop',
  accept = 'image/jpeg,image/png,image/webp,image/svg+xml,image/gif',
  maxSizeMb = 10,
  theme = 'light',
  aspectRatio = 'auto',
  disabled = false,
  className = '',
  hideUrlToggle = false,
  compact = false,
  infoTooltip,
  requiredDimensions,
}: ImageUploadFieldProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUrlModalOpen, setIsUrlModalOpen] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState('');
  const [tooltipPos, setTooltipPos] = useState<{ top: number; left: number } | null>(null);
  const infoTriggerRef = useRef<HTMLDivElement>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const isDark = theme === 'dark';

  // Validate file
  const validateFile = (file: File): string | null => {
    // 1. Check size
    const maxSizeBytes = maxSizeMb * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      return `File size (${(file.size / (1024 * 1024)).toFixed(1)}MB) exceeds maximum limit of ${maxSizeMb}MB.`;
    }

    // 2. Check format
    const lowerName = file.name.toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    const hasValidMime = ALLOWED_MIME_TYPES.includes(file.type);

    if (!hasValidExt && !hasValidMime) {
      return 'Invalid file format. Please upload JPG, PNG, WEBP, SVG, or GIF.';
    }

    return null;
  };

  const checkImageDimensions = (
    file: File,
    req: { width: number; height: number }
  ): Promise<string | null> =>
    new Promise((resolve) => {
      if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
        resolve(null);
        return;
      }
      const objectUrl = URL.createObjectURL(file);
      const img = new window.Image();
      img.onload = () => {
        URL.revokeObjectURL(objectUrl);
        if (img.naturalWidth !== req.width || img.naturalHeight !== req.height) {
          resolve(
            `Image must be ${req.width}×${req.height}px (selected image is ${img.naturalWidth}×${img.naturalHeight}px).`
          );
        } else {
          resolve(null);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve('Unable to read image dimensions. Please choose a valid image file.');
      };
      img.src = objectUrl;
    });

  // Upload file to server
  const uploadFile = async (file: File) => {
    setErrorMessage(null);

    const validationError = validateFile(file);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    if (requiredDimensions) {
      const dimError = await checkImageDimensions(file, requiredDimensions);
      if (dimError) {
        setErrorMessage(dimError);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        return;
      }
    }

    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch('/api/admin/media', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `Server responded with ${res.status}`);
      }

      const data = await res.json();
      const uploadedUrl = data.media?.fileUrl;

      if (!uploadedUrl) {
        throw new Error('Upload succeeded but no file URL was returned.');
      }

      onChange(uploadedUrl);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to upload image. Please try again.');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadFile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled && !isUploading) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || isUploading) return;

    const file = e.dataTransfer.files?.[0];
    if (file) {
      uploadFile(file);
    }
  };

  const handleTriggerPicker = () => {
    if (!disabled && !isUploading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
    setErrorMessage(null);
  };

  const handleSaveCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customUrlInput.trim();
    if (trimmed) {
      onChange(trimmed);
      setIsUrlModalOpen(false);
      setCustomUrlInput('');
    }
  };

  // Determine aspect ratio / compact size class
  const aspectClass = compact
    ? 'h-24 w-full'
    : aspectRatio === 'square'
    ? 'aspect-square'
    : aspectRatio === 'video'
    ? 'aspect-video'
    : aspectRatio === 'banner'
    ? 'aspect-[21/9]'
    : aspectRatio === 'collection-banner'
    ? 'aspect-[16/5]'
    : 'min-h-[110px] max-h-[180px]';

  return (
    <div className={`space-y-1.5 ${className}`}>
      {/* Label & Actions */}
      {label && (
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <label
              className={`block text-xs font-semibold ${
                isDark ? 'text-gray-200' : 'text-gray-700'
              }`}
            >
              {label}
            </label>
            {infoTooltip && (
              <div
                ref={infoTriggerRef}
                onMouseEnter={() => {
                  const rect = infoTriggerRef.current?.getBoundingClientRect();
                  if (rect) {
                    const clampedLeft = Math.max(128, Math.min(window.innerWidth - 128, rect.left + rect.width / 2));
                    setTooltipPos({ top: rect.top - 10, left: clampedLeft });
                  }
                }}
                onMouseLeave={() => setTooltipPos(null)}
                className="relative inline-flex items-center"
              >
                <Info
                  className={`w-3.5 h-3.5 cursor-help transition-colors ${
                    isDark
                      ? 'text-gray-400 hover:text-white'
                      : 'text-gray-400 hover:text-gray-700'
                  }`}
                />
                {tooltipPos && (
                  <AdminPortal>
                    <div
                      className="fixed z-[120] -translate-x-1/2 -translate-y-full w-64 p-3 rounded-xl bg-white text-[#202223] text-[11px] font-normal leading-relaxed shadow-[0_10px_30px_rgba(0,0,0,0.14)] border border-neutral-200 pointer-events-none animate-in fade-in duration-100"
                      style={{ top: tooltipPos.top, left: tooltipPos.left }}
                    >
                      {infoTooltip}
                      <div className="absolute -bottom-[7px] left-1/2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 bg-white border-r border-b border-neutral-200" />
                    </div>
                  </AdminPortal>
                )}
              </div>
            )}
          </div>
          {!hideUrlToggle && (
            <button
              type="button"
              onClick={() => {
                setCustomUrlInput(value || '');
                setIsUrlModalOpen(true);
              }}
              className={`text-[11px] flex items-center gap-1 transition-colors ${
                isDark
                  ? 'text-gray-400 hover:text-[var(--brand-secondary,#0284c7)]'
                  : 'text-gray-500 hover:text-[var(--brand-secondary,#0284c7)]'
              }`}
            >
              <LinkIcon className="w-3 h-3" />
              <span>{value ? 'Edit URL' : 'Paste URL'}</span>
            </button>
          )}
        </div>
      )}

      {/* Hidden file input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept={accept}
        disabled={disabled || isUploading}
        className="hidden"
      />

      {/* Upload Box / Preview */}
      {value ? (
        /* Image Preview State */
        <div
          className={`relative group rounded-lg overflow-hidden border transition-all ${aspectClass} ${
            isDark
              ? 'bg-[#181818] border-[#333]'
              : 'bg-gray-50 border-gray-200'
          }`}
        >
          <img
            src={value}
            alt={label || 'Uploaded preview'}
            className={
              compact
                ? 'w-full h-full object-contain object-center p-2'
                : 'w-full h-full object-cover object-center'
            }
          />

          {/* Action Overlay */}
          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 p-2 backdrop-blur-[2px]">
            <button
              type="button"
              onClick={handleTriggerPicker}
              disabled={disabled || isUploading}
              className="px-2.5 py-1.5 bg-white text-gray-900 rounded-md text-xs font-semibold hover:bg-gray-100 flex items-center gap-1.5 shadow-sm transition-transform active:scale-95"
            >
              {isUploading && (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-gray-900" />
              )}
              <span>Replace</span>
            </button>
            <button
              type="button"
              onClick={handleRemove}
              disabled={disabled || isUploading}
              className="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-md text-xs font-semibold shadow-sm transition-transform active:scale-95"
              title="Remove image"
            >
              <span>Remove</span>
            </button>
          </div>

          {/* Persistent subtle remove button in top right */}
          <button
            type="button"
            onClick={handleRemove}
            className="absolute top-1.5 right-1.5 p-1 bg-black/70 hover:bg-rose-600 text-white rounded-full transition-colors opacity-80 hover:opacity-100"
            title="Remove image"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      ) : (
        /* Empty Upload Zone */
        <div
          onClick={handleTriggerPicker}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`cursor-pointer rounded-lg border-2 border-dashed p-4 flex flex-col items-center justify-center text-center transition-all ${
            isDragging
              ? isDark
                ? 'border-[var(--brand-secondary,#0284c7)] bg-[var(--brand-secondary,#0284c7)]/15'
                : 'border-[var(--brand-secondary,#0284c7)] bg-[var(--brand-secondary,#0284c7)]/10'
              : isDark
              ? 'border-[#333] hover:border-[#555] bg-[#1E1E1E] hover:bg-[#232323]'
              : 'border-gray-300 hover:border-gray-400 bg-white hover:bg-gray-50/80'
          } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {isUploading ? (
            <div className="py-2 flex flex-col items-center gap-2">
              <RefreshCw className="w-6 h-6 animate-spin text-[var(--brand-secondary,#0284c7)]" />
              <span className={`text-xs font-semibold ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Uploading image...
              </span>
            </div>
          ) : (
            <div className="py-2 flex flex-col items-center gap-1.5">
              <div
                className={`p-2 rounded-full ${
                  isDark
                    ? 'bg-[#2A2A2A] text-[var(--brand-secondary,#0284c7)]'
                    : 'bg-[var(--brand-secondary,#0284c7)]/10 text-[var(--brand-secondary,#0284c7)]'
                }`}
              >
                <Upload className="w-4 h-4" />
              </div>
              <p
                className={`text-xs font-medium ${
                  isDark ? 'text-gray-200' : 'text-gray-800'
                }`}
              >
                <span className="text-[var(--brand-secondary,#0284c7)] underline font-semibold">
                  Click to select file
                </span>{' '}
                or drag and drop
              </p>
              <p className={`text-[10px] ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                PNG, JPG, WEBP, or SVG up to {maxSizeMb}MB
                {requiredDimensions
                  ? ` · ${requiredDimensions.width}×${requiredDimensions.height}px`
                  : ''}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Error Message */}
      {errorMessage && (
        <div className="flex items-start gap-1.5 p-2 rounded-md bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs mt-1">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
          <span className="flex-1">{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-rose-400 hover:text-rose-300 p-0.5"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Help Text */}
      {helpText && !errorMessage && (
        <p className={`text-[11px] ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
          {helpText}
        </p>
      )}

      {/* Custom URL Input Modal */}
      {isUrlModalOpen && (
        <AdminPortal>
          <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleSaveCustomUrl}
              className={`w-full max-w-md rounded-xl border p-4 shadow-2xl space-y-3 ${
                isDark ? 'bg-[#1C1C1C] border-[#333]' : 'bg-white border-gray-200'
              }`}
            >
            <div className="flex items-center justify-between pb-2 border-b border-gray-200 dark:border-[#2C2C2C]">
              <span className={`text-xs font-bold uppercase tracking-wider ${isDark ? 'text-white' : 'text-gray-900'}`}>
                Image Web Link
              </span>
              <button
                type="button"
                onClick={() => setIsUrlModalOpen(false)}
                className="text-gray-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className={`block text-xs font-medium mb-1 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                Direct Image URL (e.g. Unsplash, CDN, or absolute path)
              </label>
              <input
                type="url"
                required
                value={customUrlInput}
                onChange={(e) => setCustomUrlInput(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className={`w-full px-3 py-2 rounded-lg text-xs font-mono border focus:outline-hidden focus:border-[var(--brand-secondary,#0284c7)] ${
                  isDark
                    ? 'bg-[#242424] border-[#3A3A3A] text-white'
                    : 'bg-white border-gray-300 text-gray-900'
                }`}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsUrlModalOpen(false)}
                className={`px-4 py-2 rounded-lg text-xs font-medium ${
                  isDark ? 'bg-[#282828] text-gray-300 hover:bg-[#333]' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-[var(--brand-secondary,#0284c7)] hover:opacity-90 text-white rounded-lg text-xs font-semibold shadow-sm transition-opacity"
              >
                <span>Apply URL</span>
              </button>
            </div>
          </form>
        </div>
        </AdminPortal>
      )}
    </div>
  );
}
