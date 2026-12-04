'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Palette,
  ExternalLink,
  Plus,
  MoreHorizontal,
  Copy,
  Pencil,
  Trash2,
  CheckCircle2,
  Sparkles,
  Layers,
  X,
  Check,
  Paintbrush,
  Download,
  Upload,
  FileJson,
} from 'lucide-react';
import {
  AdminPageHeader,
  AdminEmptyState,
  AdminPortal,
  AdminConfirmDialog,
  AdminDropdown,
} from '@/components/admin/ui';
import type { ThemePresetDefinition } from '@/services/themeService';
import { useAdminHref, useAdminStoreSlug } from '@/components/admin/AdminRouteContext';

export interface ThemeLibraryItem {
  id: string;
  name: string;
  isCurrent: boolean;
  isDraft: boolean;
  createdAt: string;
  updatedAt: string;
  templatesCount: number;
  versionsCount: number;
  settings: {
    primaryColor: string;
    secondaryColor: string;
    backgroundColor: string;
    textColor: string;
    accentColor: string;
    headingFont: string;
    bodyFont: string;
    borderRadius: string;
  };
}

interface OnlineStoreThemesClientProps {
  initialThemes: ThemeLibraryItem[];
  presets: ThemePresetDefinition[];
}

function formatUpdatedDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function normalizeThemeItem(raw: any): ThemeLibraryItem {
  return {
    id: raw.id,
    name: raw.name,
    isCurrent: Boolean(raw.isCurrent),
    isDraft: Boolean(raw.isDraft),
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
    templatesCount: raw._count?.templates ?? raw.templatesCount ?? 9,
    versionsCount: raw._count?.versions ?? raw.versionsCount ?? 0,
    settings: {
      primaryColor: raw.settings?.primaryColor || '#0F172A',
      secondaryColor: raw.settings?.secondaryColor || '#475569',
      backgroundColor: raw.settings?.backgroundColor || '#FFFFFF',
      textColor: raw.settings?.textColor || '#0F172A',
      accentColor: raw.settings?.accentColor || '#10B981',
      headingFont: raw.settings?.headingFont || 'Inter',
      bodyFont: raw.settings?.bodyFont || 'Inter',
      borderRadius: raw.settings?.borderRadius || '0.5rem',
    },
  };
}

export default function OnlineStoreThemesClient({
  initialThemes,
  presets,
}: OnlineStoreThemesClientProps) {
  const storeSlug = useAdminStoreSlug();
  const buildAdminHref = useAdminHref();
  const router = useRouter();
  const [themes, setThemes] = useState<ThemeLibraryItem[]>(initialThemes);

  // Add Theme Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [selectedPresetKey, setSelectedPresetKey] = useState(presets[0]?.key || 'dawn');
  const [newThemeName, setNewThemeName] = useState('');
  const [creating, setCreating] = useState(false);
  const [actionError, setActionError] = useState('');

  // Import Theme Modal
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importFileName, setImportFileName] = useState('');
  const [importThemeData, setImportThemeData] = useState<any>(null);
  const [importThemeName, setImportThemeName] = useState('');
  const [importing, setImporting] = useState(false);

  // Rename Modal
  const [renameTarget, setRenameTarget] = useState<ThemeLibraryItem | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [renaming, setRenaming] = useState(false);

  // Publish Confirm Dialog
  const [publishTarget, setPublishTarget] = useState<ThemeLibraryItem | null>(null);
  const [publishing, setPublishing] = useState(false);

  // Delete Confirm Dialog
  const [deleteTarget, setDeleteTarget] = useState<ThemeLibraryItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  const currentTheme = themes.find((t) => t.isCurrent) || themes[0];
  const libraryThemes = themes.filter((t) => t.id !== currentTheme?.id);

  const openAddModal = () => {
    const defaultPreset = presets[0];
    setSelectedPresetKey(defaultPreset?.key || 'dawn');
    setNewThemeName(defaultPreset ? `${defaultPreset.name} Draft` : 'New Storefront Theme');
    setActionError('');
    setAddModalOpen(true);
  };

  const handleSelectPreset = (preset: ThemePresetDefinition) => {
    setSelectedPresetKey(preset.key);
    setNewThemeName(`${preset.name} Theme`);
  };

  const handleCreateTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    setActionError('');
    try {
      const res = await fetch('/api/admin/themes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newThemeName.trim() || undefined,
          presetKey: selectedPresetKey,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to add theme');
      const created = normalizeThemeItem(data.theme);
      setThemes((prev) => [created, ...prev]);
      setAddModalOpen(false);
      router.refresh();
    } catch (err: any) {
      setActionError(err.message || 'Failed to add theme');
    } finally {
      setCreating(false);
    }
  };

  const handleDuplicateTheme = async (theme: ThemeLibraryItem) => {
    if (duplicatingId) return;
    setDuplicatingId(theme.id);
    try {
      const res = await fetch('/api/admin/themes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          duplicateFromId: theme.id,
          name: `Copy of ${theme.name}`,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to duplicate theme');
      const created = normalizeThemeItem(data.theme);
      setThemes((prev) => [created, ...prev]);
      router.refresh();
    } finally {
      setDuplicatingId(null);
    }
  };

  const [exportingId, setExportingId] = useState<string | null>(null);

  const handleExportTheme = async (theme: ThemeLibraryItem) => {
    if (exportingId) return;
    setExportingId(theme.id);
    try {
      const res = await fetch(`/api/admin/themes/${theme.id}/export`, {
        credentials: 'include',
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to export theme');
      }
      const jsonText = await res.text();
      const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      const slug =
        theme.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || 'theme';

      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${slug}-theme.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    } catch (err: any) {
      alert(err.message || 'Failed to export theme');
    } finally {
      setExportingId(null);
    }
  };

  const openImportModal = () => {
    setImportFileName('');
    setImportThemeData(null);
    setImportThemeName('');
    setActionError('');
    setImportModalOpen(true);
  };

  const handleImportFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setActionError('');
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || (!parsed.settings && !Array.isArray(parsed.templates))) {
        throw new Error('Invalid theme JSON file');
      }
      setImportFileName(file.name);
      setImportThemeData(parsed);
      setImportThemeName(parsed.name || file.name.replace(/\.json$/i, ''));
    } catch (err: any) {
      setImportFileName('');
      setImportThemeData(null);
      setActionError(err.message || 'Could not parse JSON file');
    }
  };

  const handleImportTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importThemeData || importing) return;
    setImporting(true);
    setActionError('');
    try {
      const res = await fetch('/api/admin/themes/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          themeData: importThemeData,
          name: importThemeName.trim() || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to import theme');
      const created = normalizeThemeItem(data.theme);
      setThemes((prev) => [created, ...prev]);
      setImportModalOpen(false);
      router.refresh();
    } catch (err: any) {
      setActionError(err.message || 'Failed to import theme');
    } finally {
      setImporting(false);
    }
  };

  const openRenameModal = (theme: ThemeLibraryItem) => {
    setRenameTarget(theme);
    setRenameValue(theme.name);
    setActionError('');
  };

  const handleRenameTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || !renameValue.trim() || renaming) return;
    setRenaming(true);
    setActionError('');
    try {
      const res = await fetch(`/api/admin/themes/${renameTarget.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: renameValue.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to rename theme');
      setThemes((prev) =>
        prev.map((t) =>
          t.id === renameTarget.id ? { ...t, name: renameValue.trim() } : t
        )
      );
      setRenameTarget(null);
      router.refresh();
    } catch (err: any) {
      setActionError(err.message || 'Failed to rename theme');
    } finally {
      setRenaming(false);
    }
  };

  const handleConfirmPublish = async () => {
    if (!publishTarget || publishing) return;
    setPublishing(true);
    try {
      const res = await fetch(`/api/admin/themes/${publishTarget.id}/publish`, {
        method: 'POST',
      });
      if (!res.ok) throw new Error('Failed to publish theme');
      setThemes((prev) =>
        prev.map((t) => ({
          ...t,
          isCurrent: t.id === publishTarget.id,
          isDraft: t.id !== publishTarget.id,
          versionsCount: t.id === publishTarget.id ? t.versionsCount + 1 : t.versionsCount,
        }))
      );
      setPublishTarget(null);
      router.refresh();
    } finally {
      setPublishing(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/themes/${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete theme');
      setThemes((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      setDeleteTarget(null);
      router.refresh();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Themes"
        subtitle="Manage your storefront themes, switch live designs, and customize page templates."
      />

      {/* Current Live Theme Card */}
      {currentTheme && (
        <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs">
          <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            {/* Stylized Live Storefront Preview Mockup */}
            <div className="lg:col-span-5">
              <div
                className="rounded-xl border border-[#e1e3e5] overflow-hidden shadow-xs"
                style={{ backgroundColor: currentTheme.settings.backgroundColor }}
              >
                {/* Browser Top Chrome */}
                <div className="h-6 bg-[#f6f6f7] border-b border-[#e1e3e5] px-3 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#e1e3e5]" />
                    <span className="w-2 h-2 rounded-full bg-[#e1e3e5]" />
                    <span className="w-2 h-2 rounded-full bg-[#e1e3e5]" />
                  </div>
                  <span className="text-[9px] font-mono text-[#8c9196]">storefront</span>
                </div>

                {/* Mini Announcement Bar */}
                <div
                  className="h-4 flex items-center justify-center text-[8px] font-medium tracking-wide"
                  style={{
                    backgroundColor: currentTheme.settings.primaryColor,
                    color: '#FFFFFF',
                  }}
                >
                  FREE SHIPPING OVER $100
                </div>

                {/* Mini Storefront Body */}
                <div className="p-4 space-y-3">
                  {/* Mini Header */}
                  <div className="flex items-center justify-between">
                    <div
                      className="h-2.5 w-16 rounded-full"
                      style={{ backgroundColor: currentTheme.settings.textColor }}
                    />
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-7 rounded-full bg-neutral-200" />
                      <div className="h-1.5 w-7 rounded-full bg-neutral-200" />
                      <div className="h-1.5 w-7 rounded-full bg-neutral-200" />
                    </div>
                  </div>

                  {/* Mini Hero Block */}
                  <div
                    className="rounded-lg p-4 flex flex-col justify-between min-h-[82px]"
                    style={{
                      backgroundColor: currentTheme.settings.primaryColor,
                      borderRadius: currentTheme.settings.borderRadius,
                    }}
                  >
                    <div className="space-y-1.5">
                      <div className="h-2.5 w-2/3 rounded bg-white/90" />
                      <div className="h-1.5 w-1/2 rounded bg-white/60" />
                    </div>
                    <div
                      className="h-4 w-16 rounded mt-3"
                      style={{ backgroundColor: currentTheme.settings.accentColor }}
                    />
                  </div>

                  {/* Mini Product Cards */}
                  <div className="grid grid-cols-3 gap-2">
                    {[0, 1, 2].map((i) => (
                      <div key={i} className="space-y-1">
                        <div
                          className="h-10 bg-neutral-100 border border-neutral-200/70"
                          style={{ borderRadius: currentTheme.settings.borderRadius }}
                        />
                        <div className="h-1.5 w-4/5 rounded bg-neutral-200" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Theme Info & Primary Actions */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50/90 text-emerald-700 border border-emerald-200/70">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
                    <span>Current theme</span>
                  </span>
                  <span className="text-[11px] text-[#6d7175]">
                    Last saved {formatUpdatedDate(currentTheme.updatedAt)}
                  </span>
                </div>

                <h2 className="text-lg font-bold text-[#202223] mt-2.5 tracking-tight">
                  {currentTheme.name}
                </h2>

                <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[#6d7175]">
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#8c9196]" />
                    <span>{currentTheme.templatesCount} page templates</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-[#8c9196]" />
                    <span>
                      {currentTheme.settings.headingFont} / {currentTheme.settings.bodyFont}
                    </span>
                  </span>
                </div>

                {/* Color Palette Swatches */}
                <div className="mt-4 flex items-center gap-2">
                  <span className="text-[11px] font-medium text-[#6d7175] mr-1">Palette:</span>
                  {[
                    currentTheme.settings.primaryColor,
                    currentTheme.settings.accentColor,
                    currentTheme.settings.secondaryColor,
                    currentTheme.settings.backgroundColor,
                  ].map((color, idx) => (
                    <span
                      key={idx}
                      title={color}
                      className="w-5 h-5 rounded-full border border-[#d2d5d8] shadow-2xs"
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#f1f2f4]">
                <Link
                  href={buildAdminHref(`/admin/online-store/customize?themeId=${currentTheme.id}`)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all"
                >
                  <Paintbrush className="w-3.5 h-3.5" />
                  <span>Customize</span>
                </Link>

                <Link
                  href={storeSlug ? `/${storeSlug}` : '/'}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-xl hover:bg-[#f6f6f7] transition-colors shadow-2xs"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>View store</span>
                </Link>

                <button
                  type="button"
                  onClick={() => handleExportTheme(currentTheme)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-xl hover:bg-[#f6f6f7] transition-colors shadow-2xs cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export</span>
                </button>

                <AdminDropdown
                  align="left"
                  width="w-44"
                  trigger={
                    <button
                      type="button"
                      className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white border border-[#c9cccf] hover:bg-[#f6f6f7] text-[#202223] shadow-2xs transition-colors cursor-pointer"
                      aria-label="Current theme actions"
                    >
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  }
                  items={[
                    {
                      label:
                        duplicatingId === currentTheme.id ? 'Duplicating...' : 'Duplicate theme',
                      icon: <Copy className="w-3.5 h-3.5" />,
                      disabled: duplicatingId === currentTheme.id,
                      onClick: () => handleDuplicateTheme(currentTheme),
                    },
                    {
                      label: 'Rename',
                      icon: <Pencil className="w-3.5 h-3.5" />,
                      onClick: () => openRenameModal(currentTheme),
                    },
                  ]}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Theme Library Card */}
      <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs">
        <div className="px-5 py-4 border-b border-[#f1f2f4] rounded-t-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#202223]">Theme library</h2>
            <p className="text-xs text-[#6d7175] mt-0.5">
              Add new themes, customize drafts, and publish when ready to go live.
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openImportModal}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white hover:bg-[#f6f6f7] text-[#202223] border border-[#c9cccf] rounded-xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import theme</span>
            </button>

            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add theme</span>
            </button>
          </div>
        </div>

        {libraryThemes.length === 0 ? (
          <AdminEmptyState
            title="No draft themes in your library"
            description="Add a new theme from our curated presets, import an exported theme JSON, or duplicate your current theme."
            icon={<Sparkles className="w-6 h-6 text-[#8c9196]" />}
            primaryAction={
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add theme</span>
              </button>
            }
            secondaryAction={
              <button
                type="button"
                onClick={openImportModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-[#f6f6f7] text-[#202223] border border-[#c9cccf] rounded-xl text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Import theme</span>
              </button>
            }
          />
        ) : (
          <div className="divide-y divide-[#f1f2f4]">
            {libraryThemes.map((theme) => (
              <div
                key={theme.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#fafafa] transition-colors"
              >
                {/* Left: Mini Palette Preview & Info */}
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className="w-14 h-10 rounded-lg border border-[#e1e3e5] p-1.5 flex flex-col justify-between shrink-0 shadow-2xs"
                    style={{ backgroundColor: theme.settings.backgroundColor }}
                  >
                    <div
                      className="h-2 w-full rounded-xs"
                      style={{ backgroundColor: theme.settings.primaryColor }}
                    />
                    <div className="flex items-center gap-1">
                      <span
                        className="h-2 w-5 rounded-xs"
                        style={{ backgroundColor: theme.settings.accentColor }}
                      />
                      <span className="h-2 flex-1 rounded-xs bg-neutral-200" />
                    </div>
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-[14px] font-semibold text-[#202223] truncate">
                        {theme.name}
                      </p>
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-[#f4f5f6] text-[#5c5f62] border border-[#e5e7eb]">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#9ca3af] shrink-0" />
                        <span>Draft</span>
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6d7175] mt-0.5">
                      {theme.settings.headingFont} · Updated {formatUpdatedDate(theme.updatedAt)}
                    </p>
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPublishTarget(theme)}
                    className="inline-flex items-center gap-1.5 px-3.5 h-8 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-lg hover:bg-[#f6f6f7] transition-colors shadow-2xs cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Publish</span>
                  </button>

                  <Link
                    href={buildAdminHref(`/admin/online-store/customize?themeId=${theme.id}`)}
                    className="inline-flex items-center gap-1.5 px-3.5 h-8 text-xs font-semibold text-white bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 rounded-lg transition-all shadow-2xs"
                  >
                    <span>Customize</span>
                  </Link>

                  <AdminDropdown
                    align="right"
                    width="w-44"
                    trigger={
                      <button
                        type="button"
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#c9cccf] hover:bg-[#f6f6f7] text-[#202223] shadow-2xs transition-colors cursor-pointer"
                        aria-label={`Actions for ${theme.name}`}
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                    }
                    items={[
                      {
                        label: duplicatingId === theme.id ? 'Duplicating...' : 'Duplicate',
                        icon: <Copy className="w-3.5 h-3.5" />,
                        disabled: duplicatingId === theme.id,
                        onClick: () => handleDuplicateTheme(theme),
                      },
                      {
                        label: 'Export JSON',
                        icon: <Download className="w-3.5 h-3.5" />,
                        onClick: () => handleExportTheme(theme),
                      },
                      {
                        label: 'Rename',
                        icon: <Pencil className="w-3.5 h-3.5" />,
                        onClick: () => openRenameModal(theme),
                      },
                      { label: '', divider: true },
                      {
                        label: 'Delete theme',
                        icon: <Trash2 className="w-3.5 h-3.5 text-red-500" />,
                        destructive: true,
                        onClick: () => setDeleteTarget(theme),
                      },
                    ]}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Theme Modal */}
      {addModalOpen && (
        <AdminPortal>
          <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleCreateTheme}
              className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-[#e1e3e5] flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            >
              <div className="px-6 py-4 border-b border-[#e1e3e5] flex items-center justify-between shrink-0">
                <div>
                  <h3 className="text-sm font-semibold text-[#202223]">Add new theme</h3>
                  <p className="text-[11px] text-[#6d7175] mt-0.5">
                    Choose a starter preset to add to your theme library.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="p-1.5 text-[#8c9196] hover:text-[#202223] rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-5">
                {actionError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                    {actionError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                    Theme name
                  </label>
                  <input
                    type="text"
                    value={newThemeName}
                    onChange={(e) => setNewThemeName(e.target.value)}
                    placeholder="e.g. Summer Campaign 2026"
                    className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary,#1a1a1a)]/15 focus:border-[var(--brand-primary,#1a1a1a)]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#202223] mb-2">
                    Select a starting preset
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {presets.map((preset) => {
                      const active = selectedPresetKey === preset.key;
                      return (
                        <button
                          key={preset.key}
                          type="button"
                          onClick={() => handleSelectPreset(preset)}
                          className={`text-left p-3.5 rounded-xl border transition-all cursor-pointer ${
                            active
                              ? 'border-[var(--brand-primary,#1a1a1a)] bg-[#f6f6f7] ring-1 ring-[var(--brand-primary,#1a1a1a)]'
                              : 'border-[#e1e3e5] bg-white hover:border-[#c9cccf]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#202223]">
                              {preset.name}
                            </span>
                            {active && (
                              <span className="w-4 h-4 rounded-full bg-[var(--brand-primary,#1a1a1a)] text-white flex items-center justify-center">
                                <Check className="w-2.5 h-2.5" />
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-[#6d7175] mt-1 line-clamp-2">
                            {preset.tagline}
                          </p>
                          <div className="mt-2.5 flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              {[preset.primaryColor, preset.accentColor, preset.backgroundColor].map(
                                (c, i) => (
                                  <span
                                    key={i}
                                    className="w-4 h-4 rounded-full border border-[#d2d5d8]"
                                    style={{ backgroundColor: c }}
                                  />
                                )
                              )}
                            </div>
                            <span className="text-[10px] font-medium text-[#6d7175]">
                              {preset.headingFont}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="px-6 py-3.5 border-t border-[#e1e3e5] flex items-center justify-end gap-2 bg-white shrink-0">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 border border-[#c9cccf] rounded-xl text-xs font-semibold text-[#202223] bg-white hover:bg-[#f6f6f7] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  {creating ? 'Adding theme...' : 'Add to library'}
                </button>
              </div>
            </form>
          </div>
        </AdminPortal>
      )}

      {/* Rename Theme Modal */}
      {renameTarget && (
        <AdminPortal>
          <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleRenameTheme}
              className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-[#e1e3e5] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            >
              <div className="px-6 py-4 border-b border-[#e1e3e5] flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#202223]">Rename theme</h3>
                <button
                  type="button"
                  onClick={() => setRenameTarget(null)}
                  className="p-1.5 text-[#8c9196] hover:text-[#202223] rounded-lg hover:bg-neutral-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-3">
                {actionError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                    {actionError}
                  </div>
                )}
                <label className="block text-xs font-semibold text-[#202223]">
                  Theme name
                </label>
                <input
                  type="text"
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary,#1a1a1a)]/15 focus:border-[var(--brand-primary,#1a1a1a)]"
                  autoFocus
                  required
                />
              </div>

              <div className="px-6 py-3.5 border-t border-[#e1e3e5] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setRenameTarget(null)}
                  className="px-4 py-2 border border-[#c9cccf] rounded-xl text-xs font-semibold text-[#202223] bg-white hover:bg-[#f6f6f7] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={renaming}
                  className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {renaming ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </AdminPortal>
      )}

      {/* Publish Theme Confirmation */}
      <AdminConfirmDialog
        isOpen={!!publishTarget}
        title="Publish Theme"
        message={`Publish "${publishTarget?.name}" to your live storefront? Your current live theme will move to your theme library as a draft.`}
        confirmText="Publish Theme"
        loadingText="Publishing..."
        tone="primary"
        loading={publishing}
        onConfirm={handleConfirmPublish}
        onClose={() => setPublishTarget(null)}
      />

      {/* Delete Theme Confirmation */}
      <AdminConfirmDialog
        isOpen={!!deleteTarget}
        title="Delete Theme"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? All templates and sections in this draft theme will be permanently removed.`}
        confirmText="Delete Theme"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      {/* Import Theme Modal */}
      {importModalOpen && (
        <AdminPortal>
          <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleImportTheme}
              className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-[#e1e3e5] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            >
              <div className="px-6 py-4 border-b border-[#e1e3e5] flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[#202223]">Import theme</h3>
                  <p className="text-[11px] text-[#6d7175] mt-0.5">
                    Upload an exported theme JSON file to add it to your library.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="p-1.5 text-[#8c9196] hover:text-[#202223] rounded-lg hover:bg-neutral-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-4">
                {actionError && (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                    {actionError}
                  </div>
                )}

                <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#c9cccf] hover:border-[var(--brand-primary,#1a1a1a)] rounded-xl p-6 text-center cursor-pointer bg-[#fafbfb] hover:bg-[#f6f6f7] transition-colors">
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportFileChange}
                    className="sr-only"
                  />
                  {importFileName ? (
                    <>
                      <FileJson className="w-7 h-7 text-emerald-600 mb-2" />
                      <span className="text-xs font-semibold text-[#202223]">
                        {importFileName}
                      </span>
                      <span className="text-[11px] text-[#6d7175] mt-0.5">
                        {Array.isArray(importThemeData?.templates)
                          ? `${importThemeData.templates.length} templates included`
                          : 'Settings bundle ready'}
                        {' · '}Click to choose another file
                      </span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-7 h-7 text-[#8c9196] mb-2" />
                      <span className="text-xs font-semibold text-[#202223]">
                        Choose a theme `.json` file
                      </span>
                      <span className="text-[11px] text-[#6d7175] mt-0.5">
                        Exported from Online Store → Themes
                      </span>
                    </>
                  )}
                </label>

                {importThemeData && (
                  <div>
                    <label className="block text-xs font-semibold text-[#202223] mb-1.5">
                      Theme name
                    </label>
                    <input
                      type="text"
                      value={importThemeName}
                      onChange={(e) => setImportThemeName(e.target.value)}
                      placeholder="Imported Theme"
                      className="w-full px-3.5 py-2 border border-[#c9cccf] rounded-xl text-xs text-[#202223] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary,#1a1a1a)]/15 focus:border-[var(--brand-primary,#1a1a1a)]"
                      required
                    />
                  </div>
                )}
              </div>

              <div className="px-6 py-3.5 border-t border-[#e1e3e5] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setImportModalOpen(false)}
                  className="px-4 py-2 border border-[#c9cccf] rounded-xl text-xs font-semibold text-[#202223] bg-white hover:bg-[#f6f6f7] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!importThemeData || importing}
                  className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {importing ? 'Importing...' : 'Import to library'}
                </button>
              </div>
            </form>
          </div>
        </AdminPortal>
      )}
    </div>
  );
}
