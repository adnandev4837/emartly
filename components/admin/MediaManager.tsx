'use client';

import React, { useState, useRef, useMemo, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Upload,
  Trash2,
  Copy,
  Check,
  Search,
  Image as ImageIcon,
  Folder,
  FolderPlus,
  FolderInput,
  X,
  Loader2,
  Link as LinkIcon,
  LayoutGrid,
  List as ListIcon,
  Film,
  Pencil,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AdminPageHeader,
  AdminModal,
  AdminConfirmDialog,
  AdminInput,
  AdminFormField,
  useAdminToast,
} from '@/components/admin/ui';

export interface MediaFolderItem {
  id: string;
  name: string;
  _count?: { media: number };
}

export interface MediaItem {
  id: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize?: number;
  mimeType?: string;
  folderId?: string | null;
  folder?: { id: string; name: string } | null;
  createdAt?: string;
}

interface MediaManagerProps {
  initialMedia: MediaItem[];
  initialFolders: MediaFolderItem[];
}

function formatBytes(bytes?: number) {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MediaManager({
  initialMedia,
  initialFolders,
}: MediaManagerProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const filterRef = useRef<HTMLDivElement>(null);
  const { showToast } = useAdminToast();

  const [media, setMedia] = useState<MediaItem[]>(initialMedia);
  const [folders, setFolders] = useState<MediaFolderItem[]>(initialFolders);
  const [activeFolderId, setActiveFolderId] = useState<string>('ALL'); // 'ALL' | 'UNFILED' | folder.id
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'image' | 'video'>('all');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [filterOpen, setFilterOpen] = useState(false);

  // Upload & URL modal state
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [urlModalOpen, setUrlModalOpen] = useState(false);
  const [newUrl, setNewUrl] = useState('');
  const [newTitle, setNewTitle] = useState('');

  // Folder modals (Create / Rename / Delete)
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [editingFolder, setEditingFolder] = useState<MediaFolderItem | null>(null);
  const [editFolderName, setEditFolderName] = useState('');
  const [renamingFolder, setRenamingFolder] = useState(false);
  const [deleteFolderTarget, setDeleteFolderTarget] = useState<MediaFolderItem | null>(null);
  const [deletingFolder, setDeletingFolder] = useState(false);

  // Selection, Move & Delete
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [moveModalOpen, setMoveModalOpen] = useState(false);
  const [moveTargetFolderId, setMoveTargetFolderId] = useState<string>('');
  const [movingMedia, setMovingMedia] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteMediaTarget, setDeleteMediaTarget] = useState<MediaItem | null>(null);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deletingMedia, setDeletingMedia] = useState(false);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    };
    if (filterOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [filterOpen]);

  const activeFilterCount =
    (activeFolderId !== 'ALL' ? 1 : 0) +
    (typeFilter !== 'all' ? 1 : 0) +
    (viewMode !== 'list' ? 1 : 0);

  const folderCounts = useMemo(() => {
    const map: Record<string, number> = { ALL: media.length, UNFILED: 0 };
    for (const f of folders) map[f.id] = 0;
    for (const m of media) {
      if (!m.folderId) {
        map.UNFILED += 1;
      } else {
        map[m.folderId] = (map[m.folderId] || 0) + 1;
      }
    }
    return map;
  }, [media, folders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return media.filter((m) => {
      if (activeFolderId === 'UNFILED' && m.folderId) return false;
      if (activeFolderId !== 'ALL' && activeFolderId !== 'UNFILED' && m.folderId !== activeFolderId) {
        return false;
      }
      if (typeFilter !== 'all' && m.fileType !== typeFilter) return false;
      if (q && !m.fileName.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [media, activeFolderId, typeFilter, search]);

  const activeFolderObj =
    activeFolderId !== 'ALL' && activeFolderId !== 'UNFILED'
      ? folders.find((f) => f.id === activeFolderId) || null
      : null;

  const handleCopyUrl = (url: string, id: string) => {
    const fullUrl =
      typeof window !== 'undefined' && url.startsWith('/')
        ? `${window.location.origin}${url}`
        : url;
    navigator.clipboard.writeText(fullUrl);
    setCopiedId(id);
    showToast('Link copied', 'success');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const uploadFiles = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);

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
    for (const file of fileArray) {
      if (file.size > 20 * 1024 * 1024) {
        showToast(`"${file.name}" exceeds 20MB limit`, 'error');
        setIsUploading(false);
        return;
      }
      if (file.type && !allowedTypes.includes(file.type)) {
        showToast(`Unsupported format: ${file.name}`, 'error');
        setIsUploading(false);
        return;
      }
    }

    try {
      const uploaded: MediaItem[] = [];
      const targetFolderId = activeFolderObj ? activeFolderObj.id : '';

      for (let i = 0; i < fileArray.length; i++) {
        const file = fileArray[i];
        setUploadProgress(`Uploading ${i + 1} of ${fileArray.length}`);
        const formData = new FormData();
        formData.append('file', file);
        if (targetFolderId) {
          formData.append('folderId', targetFolderId);
        }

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
          uploaded.unshift(data.media);
        }
      }

      setMedia((prev) => [...uploaded, ...prev]);
      showToast(
        uploaded.length === 1 ? 'File uploaded' : `${uploaded.length} files uploaded`,
        'success'
      );
      router.refresh();
    } catch (err: any) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setIsUploading(false);
      setUploadProgress(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl.trim()) return;
    setIsUploading(true);
    try {
      const res = await fetch('/api/admin/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileUrl: newUrl.trim(),
          fileName: newTitle.trim() || 'External Image',
          folderId: activeFolderObj ? activeFolderObj.id : null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to add file URL');
      }
      setMedia((prev) => [data.media, ...prev]);
      setNewUrl('');
      setNewTitle('');
      setUrlModalOpen(false);
      showToast('File added from URL', 'success');
      router.refresh();
    } catch (err: any) {
      showToast(err.message || 'Failed to add URL', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setCreatingFolder(true);
    try {
      const res = await fetch('/api/admin/media/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newFolderName.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to create folder');
      }
      setFolders((prev) =>
        [...prev, data.folder].sort((a, b) => a.name.localeCompare(b.name))
      );
      setActiveFolderId(data.folder.id);
      setNewFolderName('');
      setNewFolderOpen(false);
      showToast(`Folder "${data.folder.name}" created`, 'success');
      router.refresh();
    } catch (err: any) {
      showToast(err.message || 'Failed to create folder', 'error');
    } finally {
      setCreatingFolder(false);
    }
  };

  const handleRenameFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingFolder || !editFolderName.trim()) return;
    setRenamingFolder(true);
    try {
      const res = await fetch('/api/admin/media/folders', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: editingFolder.id, name: editFolderName.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to rename folder');
      setFolders((prev) =>
        prev
          .map((f) => (f.id === editingFolder.id ? data.folder : f))
          .sort((a, b) => a.name.localeCompare(b.name))
      );
      setMedia((prev) =>
        prev.map((m) =>
          m.folderId === editingFolder.id
            ? { ...m, folder: { id: data.folder.id, name: data.folder.name } }
            : m
        )
      );
      setEditingFolder(null);
      showToast('Folder renamed', 'success');
    } catch (err: any) {
      showToast(err.message || 'Rename failed', 'error');
    } finally {
      setRenamingFolder(false);
    }
  };

  const handleDeleteFolder = async () => {
    if (!deleteFolderTarget) return;
    setDeletingFolder(true);
    try {
      const res = await fetch(`/api/admin/media/folders?id=${deleteFolderTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete folder');
      setFolders((prev) => prev.filter((f) => f.id !== deleteFolderTarget.id));
      setMedia((prev) =>
        prev.map((m) =>
          m.folderId === deleteFolderTarget.id ? { ...m, folderId: null, folder: null } : m
        )
      );
      if (activeFolderId === deleteFolderTarget.id) setActiveFolderId('ALL');
      setDeleteFolderTarget(null);
      showToast('Folder deleted', 'delete');
      router.refresh();
    } catch (err: any) {
      showToast(err.message || 'Delete failed', 'error');
    } finally {
      setDeletingFolder(false);
    }
  };

  const handleMoveToFolder = async (ids: string[], folderId: string | null) => {
    if (ids.length === 0) return;
    setMovingMedia(true);
    try {
      const res = await fetch('/api/admin/media', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, folderId }),
      });
      if (!res.ok) throw new Error('Failed to move files');
      const targetFolder = folderId ? folders.find((f) => f.id === folderId) || null : null;
      setMedia((prev) =>
        prev.map((m) =>
          ids.includes(m.id)
            ? {
                ...m,
                folderId,
                folder: targetFolder ? { id: targetFolder.id, name: targetFolder.name } : null,
              }
            : m
        )
      );
      setSelectedIds([]);
      setMoveModalOpen(false);
      setMoveTargetFolderId('');
      showToast(
        targetFolder ? `Moved to "${targetFolder.name}"` : 'Moved to Unfiled',
        'success'
      );
      router.refresh();
    } catch (err: any) {
      showToast(err.message || 'Move failed', 'error');
    } finally {
      setMovingMedia(false);
    }
  };

  const handleDeleteMedia = async () => {
    if (!deleteMediaTarget) return;
    setDeletingMedia(true);
    try {
      const res = await fetch(`/api/admin/media?id=${deleteMediaTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete file');
      setMedia((prev) => prev.filter((m) => m.id !== deleteMediaTarget.id));
      setSelectedIds((prev) => prev.filter((id) => id !== deleteMediaTarget.id));
      setDeleteMediaTarget(null);
      showToast('File deleted', 'delete');
      router.refresh();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete file', 'error');
    } finally {
      setDeletingMedia(false);
    }
  };

  const handleBulkDeleteMedia = async () => {
    if (selectedIds.length === 0) return;
    setDeletingMedia(true);
    try {
      await Promise.all(
        selectedIds.map((id) => fetch(`/api/admin/media?id=${id}`, { method: 'DELETE' }))
      );
      const count = selectedIds.length;
      setMedia((prev) => prev.filter((m) => !selectedIds.includes(m.id)));
      setSelectedIds([]);
      setBulkDeleteOpen(false);
      showToast(`${count} file${count === 1 ? '' : 's'} deleted`, 'delete');
      router.refresh();
    } catch (err: any) {
      showToast(err.message || 'Failed to delete files', 'error');
    } finally {
      setDeletingMedia(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((m) => selectedIds.includes(m.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((m) => m.id));
    }
  };

  return (
    <div className="space-y-5">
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

      <AdminPageHeader
        title="Media"
        subtitle="Manage images, videos, and folders across your store."
      />

      {/* Main Card matching Products page design */}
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
        className={`bg-white rounded-2xl border shadow-2xs transition-colors ${
          isDragging ? 'border-[#1a1a1a] ring-2 ring-[#1a1a1a]/10' : 'border-[#e1e3e5]'
        }`}
      >
        {/* Card Toolbar: Bulk Actions OR Search + Action Buttons + Borderless Filter */}
        <div className="px-5 py-3.5 border-b border-[#f1f2f4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {selectedIds.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2.5 w-full justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-[#202223] mr-1">
                  {selectedIds.length} selected
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setMoveTargetFolderId(activeFolderObj?.id || '__UNFILED__');
                    setMoveModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#c9cccf] hover:bg-[#f6f6f7] text-[#202223] rounded-xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                >
                  <FolderInput className="w-3.5 h-3.5" />
                  <span>Move to folder</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBulkDeleteOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#ffd8d8] hover:bg-[#fff4f4] text-[#d72c0d] rounded-xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="px-3 py-1.5 bg-white border border-[#c9cccf] hover:bg-[#f6f6f7] text-[#202223] rounded-xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
              >
                Clear
              </button>
            </div>
          ) : (
            <>
              <div className="flex-1 min-w-0">
                <div className="relative max-w-md">
                  <Search className="w-4 h-4 text-[#8c9196] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    placeholder={
                      activeFolderObj
                        ? `Search in ${activeFolderObj.name}...`
                        : 'Search media files...'
                    }
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-[#f9fafb] border border-[#e1e3e5] focus:bg-white focus:border-[#1a1a1a] rounded-xl text-xs text-[#202223] placeholder:text-[#8c9196] focus:outline-none transition-colors"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8c9196] hover:text-[#202223] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {uploadProgress && (
                  <span className="text-[11px] font-medium text-[#6d7175] mr-1">
                    {uploadProgress}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => setNewFolderOpen(true)}
                  className="inline-flex items-center px-3 py-2 bg-white border border-[#c9cccf] hover:bg-[#f6f6f7] text-[#202223] rounded-xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                >
                  <span>New folder</span>
                </button>

                <button
                  type="button"
                  onClick={() => setUrlModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-[#c9cccf] hover:bg-[#f6f6f7] text-[#202223] rounded-xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                >
                  <span>Add from URL</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {isUploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>{isUploading ? 'Uploading...' : 'Upload files'}</span>
                </button>

                {/* Borderless Filter & View Popover (same as Products) */}
                <div className="relative" ref={filterRef}>
                  <button
                    type="button"
                    onClick={() => setFilterOpen((prev) => !prev)}
                    className={`relative p-2 rounded-xl transition-colors cursor-pointer ${
                      filterOpen || activeFilterCount > 0
                        ? 'bg-[#f1f2f4] text-[#202223]'
                        : 'text-[#6d7175] hover:bg-[#f6f6f7] hover:text-[#202223]'
                    }`}
                    title="Filter & view options"
                    aria-label="Filter and view options"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                    {activeFilterCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#1a1a1a] text-white text-[10px] font-bold flex items-center justify-center">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>

                  {filterOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl border border-[#e1e3e5] shadow-xl p-4 z-40 space-y-4">
                      {/* Folder Filter & Management */}
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-semibold text-[#6d7175] uppercase tracking-wider">
                          Folder
                        </label>
                        <div className="space-y-1 max-h-44 overflow-y-auto pr-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveFolderId('ALL');
                              setSelectedIds([]);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                              activeFolderId === 'ALL'
                                ? 'bg-[#1a1a1a] text-white'
                                : 'text-[#202223] hover:bg-[#f6f6f7]'
                            }`}
                          >
                            <span>All media</span>
                            <span className="text-[10px] opacity-75">{folderCounts.ALL}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setActiveFolderId('UNFILED');
                              setSelectedIds([]);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                              activeFolderId === 'UNFILED'
                                ? 'bg-[#1a1a1a] text-white'
                                : 'text-[#202223] hover:bg-[#f6f6f7]'
                            }`}
                          >
                            <span>Unfiled</span>
                            <span className="text-[10px] opacity-75">{folderCounts.UNFILED}</span>
                          </button>

                          {folders.map((folder) => {
                            const isActive = activeFolderId === folder.id;
                            return (
                              <div
                                key={folder.id}
                                className={`flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                                  isActive
                                    ? 'bg-[#1a1a1a] text-white'
                                    : 'text-[#202223] hover:bg-[#f6f6f7]'
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveFolderId(folder.id);
                                    setSelectedIds([]);
                                  }}
                                  className="flex items-center gap-1.5 flex-1 min-w-0 text-left cursor-pointer"
                                >
                                  <Folder className="w-3.5 h-3.5 shrink-0 opacity-80" />
                                  <span className="truncate">{folder.name}</span>
                                  <span className="text-[10px] opacity-75 ml-auto pl-1">
                                    {folderCounts[folder.id] || 0}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingFolder(folder);
                                    setEditFolderName(folder.name);
                                    setFilterOpen(false);
                                  }}
                                  title="Rename folder"
                                  className={`p-0.5 rounded cursor-pointer ${
                                    isActive
                                      ? 'hover:bg-white/20 text-white/80'
                                      : 'hover:bg-[#e4e5e7] text-[#6d7175]'
                                  }`}
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setDeleteFolderTarget(folder);
                                    setFilterOpen(false);
                                  }}
                                  title="Delete folder"
                                  className={`p-0.5 rounded cursor-pointer ${
                                    isActive
                                      ? 'hover:bg-white/20 text-white/80'
                                      : 'hover:bg-rose-50 text-[#6d7175] hover:text-rose-600'
                                  }`}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-[#f1f2f4]">
                        <label className="block text-[11px] font-semibold text-[#6d7175] uppercase tracking-wider">
                          File type
                        </label>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(['all', 'image', 'video'] as const).map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setTypeFilter(t)}
                              className={`px-2 py-1.5 rounded-lg text-xs font-medium capitalize border transition-colors cursor-pointer ${
                                typeFilter === t
                                  ? 'bg-[#1a1a1a] text-white border-[#1a1a1a]'
                                  : 'bg-white text-[#202223] border-[#e1e3e5] hover:bg-[#f6f6f7]'
                              }`}
                            >
                              {t === 'all' ? 'All' : `${t}s`}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-[#f1f2f4]">
                        <label className="block text-[11px] font-semibold text-[#6d7175] uppercase tracking-wider">
                          Layout
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewMode('list')}
                            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                              viewMode === 'list'
                                ? 'bg-[#1a1a1a] text-white border-[#1a1a1a]'
                                : 'bg-white text-[#202223] border-[#e1e3e5] hover:bg-[#f6f6f7]'
                            }`}
                          >
                            <ListIcon className="w-3.5 h-3.5" />
                            <span>List</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setViewMode('grid')}
                            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                              viewMode === 'grid'
                                ? 'bg-[#1a1a1a] text-white border-[#1a1a1a]'
                                : 'bg-white text-[#202223] border-[#e1e3e5] hover:bg-[#f6f6f7]'
                            }`}
                          >
                            <LayoutGrid className="w-3.5 h-3.5" />
                            <span>Grid</span>
                          </button>
                        </div>
                      </div>

                      {activeFilterCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setActiveFolderId('ALL');
                            setTypeFilter('all');
                            setViewMode('list');
                          }}
                          className="w-full pt-2 border-t border-[#f1f2f4] text-xs font-semibold text-[#202223] hover:underline text-center cursor-pointer"
                        >
                          Reset all
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Empty State */}
        {filtered.length === 0 ? (
          <div
            onClick={() => fileInputRef.current?.click()}
            className="py-16 px-6 text-center cursor-pointer hover:bg-[#fafbfb] transition-colors rounded-b-2xl"
          >
            <ImageIcon className="w-9 h-9 text-[#8c9196] mx-auto mb-2.5" />
            <p className="text-sm font-semibold text-[#202223]">
              {activeFolderObj ? `No files in "${activeFolderObj.name}"` : 'No media files found'}
            </p>
            <p className="text-xs text-[#6d7175] mt-1 mb-4">
              Drag and drop files here or click Upload files to add media
              {activeFolderObj ? ` directly into ${activeFolderObj.name}` : ''}.
            </p>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              className="px-3.5 py-1.5 rounded-xl bg-[#f1f2f4] hover:bg-[#e4e5e7] text-xs font-semibold text-[#202223] cursor-pointer"
            >
              Upload files
            </button>
          </div>
        ) : viewMode === 'list' ? (
          /* List Table View */
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#f1f2f4] text-[11px] font-semibold text-[#6d7175] bg-[#fafbfb]">
                  <th className="py-2.5 pl-5 pr-2 w-8">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all media"
                      className="w-4 h-4 rounded border-gray-300 accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-3">File</th>
                  <th className="py-2.5 px-3">Folder</th>
                  <th className="py-2.5 px-3">Format</th>
                  <th className="py-2.5 px-3">Size</th>
                  <th className="py-2.5 pr-5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f2f4] text-xs">
                {filtered.map((item) => {
                  const isSelected = selectedIds.includes(item.id);
                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-[#f6f6f7] transition-colors ${
                        isSelected ? 'bg-[#f4f6f8]' : ''
                      }`}
                    >
                      <td className="py-2.5 pl-5 pr-2">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(item.id)}
                          aria-label={`Select ${item.fileName}`}
                          className="w-4 h-4 rounded border-gray-300 accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-lg border border-[#e1e3e5] bg-[#f9fafb] overflow-hidden relative shrink-0 flex items-center justify-center">
                            {item.fileType === 'video' ? (
                              <Film className="w-4 h-4 text-[#6d7175]" />
                            ) : (
                              <Image
                                src={item.fileUrl}
                                alt={item.fileName}
                                fill
                                sizes="40px"
                                className="object-cover"
                              />
                            )}
                          </div>
                          <span className="font-medium text-[#202223] truncate max-w-[260px]">
                            {item.fileName}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          value={item.folderId || ''}
                          onChange={(e) =>
                            handleMoveToFolder([item.id], e.target.value || null)
                          }
                          aria-label={`Folder for ${item.fileName}`}
                          className="bg-transparent border border-transparent hover:border-[#d2d5d8] focus:border-[#1a1a1a] rounded-lg px-2 py-1 text-xs text-[#4a4a4a] focus:outline-none cursor-pointer"
                        >
                          <option value="">Unfiled</option>
                          {folders.map((f) => (
                            <option key={f.id} value={f.id}>
                              {f.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-3 text-[#6d7175] uppercase text-[11px]">
                        {item.mimeType?.split('/')[1] || item.fileType}
                      </td>
                      <td className="py-2.5 px-3 text-[#6d7175] tabular-nums">
                        {formatBytes(item.fileSize)}
                      </td>
                      <td className="py-2.5 pr-5 pl-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(item.fileUrl, item.id)}
                            title="Copy file link"
                            className="p-1.5 rounded-lg text-[#6d7175] hover:text-[#202223] hover:bg-[#e4e5e7]/60 transition-colors cursor-pointer"
                          >
                            {copiedId === item.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteMediaTarget(item)}
                            title="Delete file"
                            className="p-1.5 rounded-lg text-[#6d7175] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          /* Grid View */
          <div className="p-5 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {filtered.map((item) => {
              const isSelected = selectedIds.includes(item.id);
              return (
                <div
                  key={item.id}
                  className={`group rounded-xl border bg-white overflow-hidden transition-all ${
                    isSelected
                      ? 'border-[#1a1a1a] ring-2 ring-[#1a1a1a]/10'
                      : 'border-[#e1e3e5] hover:border-[#c9cccf]'
                  }`}
                >
                  <div className="aspect-square bg-[#f9fafb] relative overflow-hidden flex items-center justify-center">
                    {item.fileType === 'video' ? (
                      <Film className="w-8 h-8 text-[#8c9196]" />
                    ) : (
                      <Image
                        src={item.fileUrl}
                        alt={item.fileName}
                        fill
                        sizes="(max-width: 768px) 50vw, 20vw"
                        className="object-cover"
                      />
                    )}
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(item.id)}
                      className={`absolute top-2 left-2 w-4 h-4 rounded accent-[#1a1a1a] cursor-pointer transition-opacity ${
                        isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    />
                    <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyUrl(item.fileUrl, item.id)}
                        className="p-1.5 rounded-lg bg-white text-[#202223] hover:bg-neutral-100 cursor-pointer"
                        title="Copy link"
                      >
                        {copiedId === item.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteMediaTarget(item)}
                        className="p-1.5 rounded-lg bg-white text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="p-2.5 space-y-1">
                    <p className="text-xs font-medium text-[#202223] truncate">{item.fileName}</p>
                    <div className="flex items-center justify-between gap-1 text-[11px] text-[#6d7175]">
                      <span className="inline-flex items-center gap-1 truncate">
                        <FolderInput className="w-3 h-3 shrink-0" />
                        <span className="truncate">{item.folder?.name || 'Unfiled'}</span>
                      </span>
                      <span className="shrink-0">{formatBytes(item.fileSize)}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create Folder Modal */}
      <AdminModal
        isOpen={newFolderOpen}
        onClose={() => {
          setNewFolderOpen(false);
          setNewFolderName('');
        }}
        title="New folder"
        subtitle="Organize your store media into folders."
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setNewFolderOpen(false);
                setNewFolderName('');
              }}
              className="px-3.5 py-2 rounded-xl border border-[#c9cccf] bg-white hover:bg-[#f6f6f7] text-xs font-semibold text-[#202223] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="create-folder-form"
              disabled={creatingFolder || !newFolderName.trim()}
              className="px-4 py-2 rounded-xl bg-[#1a1a1a] hover:opacity-90 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {creatingFolder ? 'Creating...' : 'Create folder'}
            </button>
          </div>
        }
      >
        <form id="create-folder-form" onSubmit={handleCreateFolder} className="space-y-3">
          <AdminFormField label="Folder name" required>
            <AdminInput
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="e.g. Hero Banners, Summer Collection"
              autoFocus
              required
            />
          </AdminFormField>
        </form>
      </AdminModal>

      {/* Rename Folder Modal */}
      <AdminModal
        isOpen={Boolean(editingFolder)}
        onClose={() => setEditingFolder(null)}
        title="Rename folder"
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingFolder(null)}
              className="px-3.5 py-2 rounded-xl border border-[#c9cccf] bg-white hover:bg-[#f6f6f7] text-xs font-semibold text-[#202223] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="rename-folder-form"
              disabled={renamingFolder || !editFolderName.trim()}
              className="px-4 py-2 rounded-xl bg-[#1a1a1a] hover:opacity-90 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {renamingFolder ? 'Saving...' : 'Save'}
            </button>
          </div>
        }
      >
        <form id="rename-folder-form" onSubmit={handleRenameFolder} className="space-y-3">
          <AdminFormField label="Folder name" required>
            <AdminInput
              value={editFolderName}
              onChange={(e) => setEditFolderName(e.target.value)}
              autoFocus
              required
            />
          </AdminFormField>
        </form>
      </AdminModal>

      {/* Add from URL Modal */}
      <AdminModal
        isOpen={urlModalOpen}
        onClose={() => setUrlModalOpen(false)}
        title="Add file from URL"
        subtitle={
          activeFolderObj
            ? `This file will be saved inside "${activeFolderObj.name}".`
            : 'Paste an external image or video URL.'
        }
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setUrlModalOpen(false)}
              className="px-3.5 py-2 rounded-xl border border-[#c9cccf] bg-white hover:bg-[#f6f6f7] text-xs font-semibold text-[#202223] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="add-url-form"
              disabled={isUploading || !newUrl.trim()}
              className="px-4 py-2 rounded-xl bg-[#1a1a1a] hover:opacity-90 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {isUploading ? 'Adding...' : 'Add file'}
            </button>
          </div>
        }
      >
        <form id="add-url-form" onSubmit={handleAddUrl} className="space-y-3">
          <AdminFormField label="File URL" required>
            <AdminInput
              type="url"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              placeholder="https://example.com/image.jpg"
              autoFocus
              required
            />
          </AdminFormField>
          <AdminFormField label="File name" optional>
            <AdminInput
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. product-banner.jpg"
            />
          </AdminFormField>
        </form>
      </AdminModal>

      {/* Move to Folder Modal */}
      <AdminModal
        isOpen={moveModalOpen}
        onClose={() => setMoveModalOpen(false)}
        title={`Move ${selectedIds.length} file${selectedIds.length === 1 ? '' : 's'}`}
        subtitle="Choose a destination folder."
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setMoveModalOpen(false)}
              className="px-3.5 py-2 rounded-xl border border-[#c9cccf] bg-white hover:bg-[#f6f6f7] text-xs font-semibold text-[#202223] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={movingMedia}
              onClick={() =>
                handleMoveToFolder(
                  selectedIds,
                  moveTargetFolderId === '__UNFILED__' || !moveTargetFolderId
                    ? null
                    : moveTargetFolderId
                )
              }
              className="px-4 py-2 rounded-xl bg-[#1a1a1a] hover:opacity-90 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {movingMedia ? 'Moving...' : 'Move'}
            </button>
          </div>
        }
      >
        <div className="space-y-1.5 max-h-60 overflow-y-auto">
          <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-[#e1e3e5] hover:bg-[#f6f6f7] cursor-pointer text-xs font-medium text-[#202223]">
            <input
              type="radio"
              name="moveFolder"
              checked={moveTargetFolderId === '__UNFILED__' || !moveTargetFolderId}
              onChange={() => setMoveTargetFolderId('__UNFILED__')}
              className="accent-[#1a1a1a]"
            />
            <span>Unfiled (Root)</span>
          </label>
          {folders.map((f) => (
            <label
              key={f.id}
              className="flex items-center gap-2.5 p-2.5 rounded-xl border border-[#e1e3e5] hover:bg-[#f6f6f7] cursor-pointer text-xs font-medium text-[#202223]"
            >
              <input
                type="radio"
                name="moveFolder"
                checked={moveTargetFolderId === f.id}
                onChange={() => setMoveTargetFolderId(f.id)}
                className="accent-[#1a1a1a]"
              />
              <Folder className="w-3.5 h-3.5 text-[#6d7175]" />
              <span>{f.name}</span>
            </label>
          ))}
        </div>
      </AdminModal>

      {/* Delete File Confirmation */}
      <AdminConfirmDialog
        isOpen={Boolean(deleteMediaTarget)}
        title="Delete file"
        message={`Are you sure you want to delete "${deleteMediaTarget?.fileName}"? Any products or pages using this URL may lose the image.`}
        confirmText="Delete"
        loading={deletingMedia}
        onConfirm={handleDeleteMedia}
        onClose={() => setDeleteMediaTarget(null)}
      />

      {/* Bulk Delete Files Confirmation */}
      <AdminConfirmDialog
        isOpen={bulkDeleteOpen}
        title={`Delete ${selectedIds.length} file${selectedIds.length === 1 ? '' : 's'}`}
        message="Are you sure you want to permanently delete the selected files?"
        confirmText="Delete"
        loading={deletingMedia}
        onConfirm={handleBulkDeleteMedia}
        onClose={() => setBulkDeleteOpen(false)}
      />

      {/* Delete Folder Confirmation */}
      <AdminConfirmDialog
        isOpen={Boolean(deleteFolderTarget)}
        title="Delete folder"
        message={`Delete folder "${deleteFolderTarget?.name}"? Files inside it will not be deleted and will move to Unfiled.`}
        confirmText="Delete folder"
        loading={deletingFolder}
        onConfirm={handleDeleteFolder}
        onClose={() => setDeleteFolderTarget(null)}
      />
    </div>
  );
}
