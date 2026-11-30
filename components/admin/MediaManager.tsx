'use client';

import React, { useState, useRef } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Upload,
  Trash2,
  Copy,
  Check,
  Search,
  Image as ImageIcon,
  AlertCircle,
  X,
  Loader2,
  FileUp,
  Link as LinkIcon,
} from 'lucide-react';

interface MediaItem {
  id: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize?: number;
  mimeType?: string;
}

interface MediaManagerProps {
  initialMedia: MediaItem[];
}

export default function MediaManager({ initialMedia }: MediaManagerProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [media, setMedia] = useState<MediaItem[]>(initialMedia);
  const [search, setSearch] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Tab: 'upload' vs 'url'
  const [addMode, setAddMode] = useState<'upload' | 'url'>('upload');
  const [newUrl, setNewUrl] = useState('');
  const [newTitle, setNewTitle] = useState('');

  const filtered = media.filter((m) =>
    m.fileName.toLowerCase().includes(search.toLowerCase())
  );

  const handleCopyUrl = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const uploadFiles = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    setErrorMessage(null);

    const allowedTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/svg+xml',
      'image/gif',
      'video/mp4',
      'video/webm',
    ];

    const fileArray = Array.from(files);
    const validFiles: File[] = [];

    for (const file of fileArray) {
      if (file.size > 20 * 1024 * 1024) {
        setErrorMessage(`"${file.name}" exceeds the maximum 20MB file size limit.`);
        setIsUploading(false);
        return;
      }
      if (file.type && !allowedTypes.includes(file.type)) {
        setErrorMessage(`"${file.name}" has an unsupported format. Please upload JPG, PNG, WEBP, SVG, GIF, or MP4.`);
        setIsUploading(false);
        return;
      }
      validFiles.push(file);
    }

    try {
      const newUploadedItems: MediaItem[] = [];

      for (let i = 0; i < validFiles.length; i++) {
        const file = validFiles[i];
        setUploadProgress(`Uploading ${i + 1} of ${validFiles.length}: ${file.name}`);

        const formData = new FormData();
        formData.append('file', file);

        const res = await fetch('/api/admin/media', {
          method: 'POST',
          body: formData,
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || `Failed to upload "${file.name}"`);
        }

        const data = await res.json();
        if (data.success && data.media) {
          newUploadedItems.unshift(data.media);
        }
      }

      setMedia((prev) => [...newUploadedItems, ...prev]);
      router.refresh();
    } catch (err: any) {
      setErrorMessage(err.message || 'An error occurred during file upload.');
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleAddUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl) return;
    setIsUploading(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/admin/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileUrl: newUrl,
          fileName: newTitle || 'External Image',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setMedia((prev) => [data.media, ...prev]);
        setNewUrl('');
        setNewTitle('');
        router.refresh();
      } else {
        throw new Error(data.error || 'Failed to add asset URL');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to add image from URL');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this media file?')) return;
    try {
      await fetch(`/api/admin/media?id=${id}`, { method: 'DELETE' });
      setMedia((prev) => prev.filter((m) => m.id !== id));
      router.refresh();
    } catch (e) {
      alert('Failed to delete media');
    }
  };

  return (
    <div className="space-y-6">
      {/* Error Banner */}
      {errorMessage && (
        <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start justify-between gap-3 text-xs text-rose-800 animate-fadeIn">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-rose-500 hover:text-rose-800 p-0.5 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml,image/gif,video/mp4,video/webm"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            uploadFiles(e.target.files);
          }
        }}
      />

      {/* Upload & Add Media Asset Card */}
      <div className="bg-white p-5 rounded-xl border border-gray-200/80 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-900">
            Add Media Files
          </h3>
          <div className="flex items-center gap-1 bg-gray-100 p-0.5 rounded-lg text-xs font-medium">
            <button
              type="button"
              onClick={() => setAddMode('upload')}
              className={`px-3 py-1 rounded-md transition-colors flex items-center gap-1.5 ${
                addMode === 'upload'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <FileUp className="w-3.5 h-3.5" /> Upload from Computer
            </button>
            <button
              type="button"
              onClick={() => setAddMode('url')}
              className={`px-3 py-1 rounded-md transition-colors flex items-center gap-1.5 ${
                addMode === 'url'
                  ? 'bg-white text-gray-900 shadow-xs'
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <LinkIcon className="w-3.5 h-3.5" /> Add from URL
            </button>
          </div>
        </div>

        {addMode === 'upload' ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                uploadFiles(e.dataTransfer.files);
              }
            }}
            onClick={() => {
              if (!isUploading) fileInputRef.current?.click();
            }}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-emerald-500 bg-emerald-50/50 scale-[0.99]'
                : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50/60'
            }`}
          >
            {isUploading ? (
              <div className="flex flex-col items-center justify-center space-y-2 py-3">
                <Loader2 className="w-8 h-8 text-emerald-600 animate-spin" />
                <p className="text-xs font-semibold text-gray-900">
                  {uploadProgress || 'Uploading files...'}
                </p>
                <p className="text-[11px] text-gray-400">Saving media to server storage</p>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center space-y-2">
                <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mb-1">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-xs font-semibold text-gray-900">
                  Click to select images or drag and drop files here
                </p>
                <p className="text-[11px] text-gray-500">
                  Supports JPG, PNG, WEBP, SVG, GIF, and MP4 up to 20MB per file
                </p>
                <button
                  type="button"
                  className="mt-2 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold shadow-xs transition-all cursor-pointer"
                >
                  Select from Computer
                </button>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleAddUrl} className="flex flex-col sm:flex-row gap-3 pt-1">
            <input
              type="text"
              required
              placeholder="Image URL (e.g. https://images.unsplash.com/...)"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              className="flex-1 px-3.5 py-2 border border-gray-200 rounded-lg text-xs font-mono"
            />
            <input
              type="text"
              placeholder="Asset title (optional)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full sm:w-60 px-3.5 py-2 border border-gray-200 rounded-lg text-xs"
            />
            <button
              type="submit"
              disabled={isUploading || !newUrl.trim()}
              className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-all disabled:opacity-50 cursor-pointer"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Adding...
                </>
              ) : (
                'Add Asset'
              )}
            </button>
          </form>
        )}
      </div>

      {/* Grid of Media Assets */}
      <div className="bg-white rounded-xl border border-gray-200/80 shadow-sm p-5 space-y-4">
        <div className="flex justify-between items-center pb-3 border-b border-gray-100">
          <div className="relative w-72">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search assets..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs"
            />
          </div>
          <span className="text-xs text-gray-400">{filtered.length} files</span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center text-gray-400 text-xs">No media files found.</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="group relative bg-gray-50 rounded-xl overflow-hidden border border-gray-200 flex flex-col justify-between"
              >
                <div className="relative aspect-video sm:aspect-square bg-gray-100 flex items-center justify-center overflow-hidden">
                  {item.fileType === 'video' ? (
                    <video src={item.fileUrl} className="w-full h-full object-cover" muted />
                  ) : (
                    <img
                      src={item.fileUrl}
                      alt={item.fileName}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  )}
                </div>

                <div className="p-3 bg-white space-y-2">
                  <p className="text-xs font-medium text-gray-900 truncate" title={item.fileName}>
                    {item.fileName}
                  </p>

                  <div className="flex items-center justify-between pt-1 border-t border-gray-100 text-[11px]">
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(item.fileUrl, item.id)}
                      className="text-gray-500 hover:text-black font-semibold"
                    >
                      {copiedId === item.id ? 'Copied!' : 'Copy Link'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="text-gray-400 hover:text-red-500 p-1"
                      title="Delete asset"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
