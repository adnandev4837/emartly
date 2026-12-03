'use client';

import React, { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  FileText,
  ShieldCheck,
  ExternalLink,
  X,
  Bold,
  Italic,
  Underline,
  List,
  Link2,
  Code,
  Trash2,
  ChevronDown,
  Plus,
  Search,
  MoreHorizontal,
  CheckCircle2,
  Ban,
  Pencil,
} from 'lucide-react';
import {
  AdminPageHeader,
  AdminCard,
  AdminBadge,
  AdminEmptyState,
  AdminPortal,
  AdminConfirmDialog,
  AdminDropdown,
} from '@/components/admin/ui';
import { getShopifyLegalTemplates, getPageStarterTemplates } from '@/lib/legal-templates';

export interface ContentPageItem {
  id: string;
  title: string;
  handle: string;
  content: string;
  template: string;
  isPublished: boolean;
  seoTitle?: string | null;
  seoDescription?: string | null;
  updatedAt?: string;
}

interface ContentManagerClientProps {
  initialPages: ContentPageItem[];
  storeName: string;
  storeEmail: string;
  storePhone?: string;
  storeAddress?: string;
}

const LEGAL_HANDLES = [
  'privacy-policy',
  'refund-policy',
  'terms-of-service',
  'shipping-policy',
  'contact-information',
];

function slugifyHandle(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export default function ContentManagerClient({
  initialPages,
  storeName,
  storeEmail,
  storePhone = '',
  storeAddress = '',
}: ContentManagerClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'pages' | 'legal'>('pages');
  const [pages, setPages] = useState<ContentPageItem[]>(initialPages);

  // Unified Popup Modal State (supports Legal Policies + Add/Edit Custom Pages)
  const [modalMode, setModalMode] = useState<'legal' | 'create-page' | 'edit-page' | null>(null);
  const [editingItem, setEditingItem] = useState<ContentPageItem | null>(null);
  const [pageTitle, setPageTitle] = useState('');
  const [pageHandle, setPageHandle] = useState('');
  const [pageTemplate, setPageTemplate] = useState('default');
  const [pagePublished, setPagePublished] = useState(true);
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [useAutomated, setUseAutomated] = useState(false);
  const [editorHtml, setEditorHtml] = useState('');
  const [codeMode, setCodeMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const editorRef = useRef<HTMLDivElement | null>(null);

  // Delete Confirm Dialog State
  const [deleteTarget, setDeleteTarget] = useState<ContentPageItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Pages & Legal Search & Bulk Selection State
  const [searchQuery, setSearchQuery] = useState('');
  const [legalSearchQuery, setLegalSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedLegalIds, setSelectedLegalIds] = useState<string[]>([]);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkUpdating, setBulkUpdating] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const legalTemplates = getShopifyLegalTemplates(
    storeName,
    storeEmail,
    storePhone,
    storeAddress
  );
  const starterTemplates = getPageStarterTemplates(storeName, storeEmail);

  const legalPages = LEGAL_HANDLES.map((h) => pages.find((p) => p.handle === h)).filter(
    Boolean
  ) as ContentPageItem[];

  const customPages = pages.filter(
    (p) => !LEGAL_HANDLES.includes(p.handle) && p.template !== 'policy'
  );

  const setEditorNode = (node: HTMLDivElement | null) => {
    editorRef.current = node;
    const key = `${modalMode}-${editingItem?.id || 'new'}`;
    if (node && node.dataset.loadedKey !== key) {
      node.innerHTML = editorHtml;
      node.dataset.loadedKey = key;
    }
  };

  const openPolicyModal = (policy: ContentPageItem) => {
    const matchedTemplate = legalTemplates.find((t) => t.handle === policy.handle);
    const hasContent = Boolean(policy.content && policy.content.trim().length > 0);
    const isSynced = matchedTemplate
      ? !hasContent || policy.content.trim() === matchedTemplate.content.trim()
      : false;

    const initialHtml = hasContent ? policy.content : matchedTemplate?.content || '';
    setModalMode('legal');
    setEditingItem(policy);
    setPageTitle(policy.title);
    setPageHandle(policy.handle);
    setPageTemplate(policy.template);
    setPagePublished(policy.isPublished);
    setSeoTitle(policy.seoTitle || '');
    setSeoDescription(policy.seoDescription || '');
    setUseAutomated(isSynced);
    setEditorHtml(initialHtml);
    setCodeMode(false);
    setError('');
  };

  const openCreatePageModal = () => {
    setModalMode('create-page');
    setEditingItem(null);
    setPageTitle('');
    setPageHandle('');
    setPageTemplate('default');
    setPagePublished(true);
    setSeoTitle('');
    setSeoDescription('');
    setUseAutomated(false);
    setEditorHtml('');
    setCodeMode(false);
    setError('');
  };

  const openEditPageModal = (page: ContentPageItem) => {
    setModalMode('edit-page');
    setEditingItem(page);
    setPageTitle(page.title);
    setPageHandle(page.handle);
    setPageTemplate(page.template || 'default');
    setPagePublished(page.isPublished);
    setSeoTitle(page.seoTitle || '');
    setSeoDescription(page.seoDescription || '');
    setUseAutomated(false);
    setEditorHtml(page.content || '');
    setCodeMode(false);
    setError('');
  };

  const closeModal = () => {
    setModalMode(null);
    setEditingItem(null);
    setError('');
  };

  const getAutomatedTemplateForPage = () => {
    if (modalMode === 'legal' && editingItem) {
      return legalTemplates.find((t) => t.handle === editingItem.handle);
    }
    const byTemplate = starterTemplates.find((t) => t.template === pageTemplate);
    return byTemplate || starterTemplates[0];
  };

  const handleToggleAutomated = (checked: boolean) => {
    setUseAutomated(checked);
    if (checked) {
      const matched = getAutomatedTemplateForPage();
      if (matched) {
        if (modalMode === 'create-page' && !pageTitle.trim()) {
          setPageTitle(matched.title);
          setPageHandle(matched.handle);
        }
        setEditorHtml(matched.content);
        if (editorRef.current) {
          editorRef.current.innerHTML = matched.content;
        }
      }
    }
  };

  const execFormat = (command: string, value?: string) => {
    if (codeMode || useAutomated) return;
    document.execCommand(command, false, value);
    if (editorRef.current) {
      setEditorHtml(editorRef.current.innerHTML);
    }
  };

  const handleInsertLink = () => {
    if (codeMode || useAutomated) return;
    const url = window.prompt('Enter link URL (e.g. https://... or mailto:...)');
    if (url) {
      execFormat('createLink', url);
    }
  };

  const handleSaveModal = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!modalMode) return;
    setSaving(true);
    setError('');

    const finalHtml = codeMode
      ? editorHtml
      : editorRef.current?.innerHTML ?? editorHtml;

    try {
      if (modalMode === 'create-page') {
        if (!pageTitle.trim()) throw new Error('Page title is required');
        const res = await fetch('/api/admin/pages', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: pageTitle.trim(),
            handle: pageHandle.trim() || undefined,
            content: finalHtml || '<p></p>',
            template: pageTemplate,
            isPublished: pagePublished,
            seoTitle: seoTitle.trim() || undefined,
            seoDescription: seoDescription.trim() || undefined,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Failed to create page');
        const created = data.page || data;
        setPages((prev) => [created, ...prev]);
      } else if (editingItem) {
        if (!pageTitle.trim()) throw new Error('Page title is required');
        const res = await fetch(`/api/admin/pages/${editingItem.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: pageTitle.trim(),
            handle: pageHandle.trim() || editingItem.handle,
            content: finalHtml,
            template: pageTemplate,
            isPublished: pagePublished,
            seoTitle: seoTitle.trim() || null,
            seoDescription: seoDescription.trim() || null,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || 'Failed to save page');
        const updated = data.page || {
          ...editingItem,
          title: pageTitle.trim(),
          handle: pageHandle.trim() || editingItem.handle,
          content: finalHtml,
          template: pageTemplate,
          isPublished: pagePublished,
          seoTitle: seoTitle.trim() || null,
          seoDescription: seoDescription.trim() || null,
        };
        setPages((prev) => prev.map((p) => (p.id === editingItem.id ? updated : p)));
      }

      closeModal();
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/pages/${deleteTarget.id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete page');
      setPages((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
      router.refresh();
    } catch (err: any) {
      setDeleteTarget(null);
      setError(err.message || 'Failed to delete page');
    } finally {
      setDeleting(false);
    }
  };

  const normalizedLegalQuery = legalSearchQuery.trim().toLowerCase();
  const filteredLegalPages = legalPages.filter((policy) => {
    if (!normalizedLegalQuery) return true;
    return (
      policy.title.toLowerCase().includes(normalizedLegalQuery) ||
      policy.handle.toLowerCase().includes(normalizedLegalQuery)
    );
  });

  const legalIds = filteredLegalPages.map((p) => p.id);
  const allLegalSelected =
    legalIds.length > 0 && legalIds.every((id) => selectedLegalIds.includes(id));

  const toggleSelectLegal = (id: string) => {
    setSelectedLegalIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllLegal = () => {
    if (allLegalSelected) {
      setSelectedLegalIds((prev) => prev.filter((id) => !legalIds.includes(id)));
    } else {
      setSelectedLegalIds((prev) => Array.from(new Set([...prev, ...legalIds])));
    }
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredCustomPages = customPages.filter((p) => {
    if (!normalizedQuery) return true;
    return (
      p.title.toLowerCase().includes(normalizedQuery) ||
      p.handle.toLowerCase().includes(normalizedQuery) ||
      (p.template || '').toLowerCase().includes(normalizedQuery)
    );
  });

  const filteredIds = filteredCustomPages.map((p) => p.id);
  const allFilteredSelected =
    filteredIds.length > 0 && filteredIds.every((id) => selectedIds.includes(id));

  const toggleSelectPage = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds((prev) => prev.filter((id) => !filteredIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setBulkDeleting(true);
    try {
      const results = await Promise.all(
        selectedIds.map((id) => fetch(`/api/admin/pages/${id}`, { method: 'DELETE' }))
      );
      const deletedSet = new Set(
        selectedIds.filter((_, idx) => results[idx]?.ok)
      );
      setPages((prev) => prev.filter((p) => !deletedSet.has(p.id)));
      setSelectedIds([]);
      setBulkDeleteOpen(false);
      router.refresh();
    } catch {
      setBulkDeleteOpen(false);
    } finally {
      setBulkDeleting(false);
    }
  };

  const handleToggleStatus = async (page: ContentPageItem) => {
    if (togglingId === page.id) return;
    setTogglingId(page.id);
    const nextPublished = !page.isPublished;
    try {
      const res = await fetch(`/api/admin/pages/${page.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isPublished: nextPublished }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      const data = await res.json().catch(() => ({}));
      const updated = data.page || { ...page, isPublished: nextPublished };
      setPages((prev) => prev.map((p) => (p.id === page.id ? updated : p)));
      router.refresh();
    } catch {
      // Keep existing state on failure
    } finally {
      setTogglingId(null);
    }
  };

  const handleBulkStatusChange = async (
    nextPublished: boolean,
    targetIds: string[] = selectedIds,
    onSuccess: () => void = () => setSelectedIds([])
  ) => {
    if (targetIds.length === 0 || bulkUpdating) return;
    setBulkUpdating(true);
    try {
      const results = await Promise.all(
        targetIds.map((id) =>
          fetch(`/api/admin/pages/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ isPublished: nextPublished }),
          })
        )
      );
      const updatedIds = new Set(
        targetIds.filter((_, idx) => results[idx]?.ok)
      );
      setPages((prev) =>
        prev.map((p) => (updatedIds.has(p.id) ? { ...p, isPublished: nextPublished } : p))
      );
      onSuccess();
      router.refresh();
    } finally {
      setBulkUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={activeTab === 'pages' ? 'Pages' : 'Legal'}
        subtitle={
          activeTab === 'pages'
            ? 'Create and manage custom storefront pages such as About Us, FAQ, and editorial stories.'
            : 'Manage your prebuilt store legal policies linked in checkout and storefront footers.'
        }
        badge={
          <AdminBadge tone="neutral" size="sm">
            {activeTab === 'pages'
              ? `${customPages.length} ${customPages.length === 1 ? 'page' : 'pages'}`
              : `${legalPages.length} ${legalPages.length === 1 ? 'policy' : 'policies'}`}
          </AdminBadge>
        }
      />

      {/* Top Content Navigation Tabs (Matching Settings) */}
      <div className="border-b border-[#e1e3e5]">
        <nav className="flex items-center gap-1 -mb-px overflow-x-auto" aria-label="Content tabs">
          <button
            type="button"
            onClick={() => setActiveTab('pages')}
            className={`group inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-[13px] font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap ${activeTab === 'pages'
              ? 'border-[var(--brand-primary,#1a1a1a)] text-[var(--brand-primary,#1a1a1a)]'
              : 'border-transparent text-[#6d7175] hover:text-[#202223] hover:border-neutral-300'
              }`}
          >
            <FileText
              className={`w-4 h-4 transition-colors ${activeTab === 'pages'
                ? 'text-[var(--brand-primary,#1a1a1a)]'
                : 'text-[#8c9196] group-hover:text-[#202223]'
                }`}
            />
            <span>Pages</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('legal')}
            className={`group inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-[13px] font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap ${activeTab === 'legal'
              ? 'border-[var(--brand-primary,#1a1a1a)] text-[var(--brand-primary,#1a1a1a)]'
              : 'border-transparent text-[#6d7175] hover:text-[#202223] hover:border-neutral-300'
              }`}
          >
            <ShieldCheck
              className={`w-4 h-4 transition-colors ${activeTab === 'legal'
                ? 'text-[var(--brand-primary,#1a1a1a)]'
                : 'text-[#8c9196] group-hover:text-[#202223]'
                }`}
            />
            <span>Legal</span>
          </button>
        </nav>
      </div>

      {/* Tab 1: Custom Pages */}
      {activeTab === 'pages' && (
        <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs">
          {/* Card Header: Select All / Bulk Actions OR Search Bar & Add Page */}
          <div className="px-5 py-3.5 border-b border-[#f1f2f4] rounded-t-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {selectedIds.length > 0 ? (
              <div className="flex items-center justify-between gap-3 w-full">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all pages"
                    className="w-4 h-4 rounded border-gray-300 accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-[#202223]">
                    {selectedIds.length} {selectedIds.length === 1 ? 'page' : 'pages'} selected
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="px-3.5 h-8 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-lg hover:bg-[#f6f6f7] transition-colors shadow-2xs cursor-pointer"
                  >
                    Clear
                  </button>

                  <AdminDropdown
                    align="right"
                    width="w-52"
                    trigger={
                      <button
                        type="button"
                        disabled={bulkUpdating}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#c9cccf] hover:bg-[#f6f6f7] text-[#202223] shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                        aria-label="Bulk actions"
                        title="Bulk actions"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                    }
                    items={[
                      {
                        label: 'Set as Published',
                        icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
                        onClick: () => handleBulkStatusChange(true),
                      },
                      {
                        label: 'Set as Deactivated',
                        icon: <Ban className="w-3.5 h-3.5 text-neutral-500" />,
                        onClick: () => handleBulkStatusChange(false),
                      },
                      {
                        label: '',
                        divider: true,
                      },
                      {
                        label: `Delete selected (${selectedIds.length})`,
                        icon: <Trash2 className="w-3.5 h-3.5 text-red-500" />,
                        destructive: true,
                        onClick: () => setBulkDeleteOpen(true),
                      },
                    ]}
                  />
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 flex-1 sm:max-w-md">
                  {filteredCustomPages.length > 0 && (
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all pages"
                      className="w-4 h-4 rounded border-gray-300 accent-[var(--brand-primary,#1a1a1a)] cursor-pointer shrink-0"
                    />
                  )}
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-[#8c9196] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search pages..."
                      className="w-full pl-10 pr-9 py-2 bg-[#f6f6f7] focus:bg-white border border-transparent focus:border-[#c9cccf] rounded-xl text-xs text-[#202223] placeholder:text-[#8c9196] focus:outline-none transition-all"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8c9196] hover:text-[#202223] cursor-pointer"
                        aria-label="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={openCreatePageModal}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Page</span>
                </button>
              </>
            )}
          </div>

          {/* Pages List */}
          {customPages.length === 0 ? (
            <AdminEmptyState
              title="No custom pages created"
              description="Create custom storefront pages like About Us, FAQ, or editorial stories."
              icon={<FileText className="w-7 h-7 text-[#8c9196]" />}
              primaryAction={
                <button
                  type="button"
                  onClick={openCreatePageModal}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Page</span>
                </button>
              }
            />
          ) : filteredCustomPages.length === 0 ? (
            <AdminEmptyState
              title="No pages found"
              description={`No custom pages match "${searchQuery}".`}
              icon={<Search className="w-6 h-6 text-[#8c9196]" />}
              primaryAction={
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="px-4 py-2 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-xl hover:bg-[#f6f6f7] transition-colors shadow-2xs cursor-pointer"
                >
                  Clear search
                </button>
              }
            />
          ) : (
            <div className="divide-y divide-[#f1f2f4]">
              {filteredCustomPages.map((p) => {
                const isSelected = selectedIds.includes(p.id);

                return (
                  <div
                    key={p.id}
                    onClick={() => openEditPageModal(p)}
                    className={`group px-5 py-1.5 flex items-center justify-between gap-4 transition-all cursor-pointer last:rounded-b-2xl ${
                      isSelected
                        ? 'bg-[#f4f6f8]'
                        : 'hover:bg-[#fafafa]'
                    }`}
                  >
                    {/* Left: Checkbox + Title, Template & URL */}
                    <div className="flex items-center gap-4 min-w-0 flex-1">
                      <div
                        className="flex items-center shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectPage(p.id)}
                          aria-label={`Select ${p.title}`}
                          className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                        />
                      </div>

                      <div className={`min-w-0 flex-1 ${!p.isPublished ? 'opacity-75' : ''}`}>
                        <div className="flex items-center gap-2 min-w-0">
                          <p className="text-[14px] font-semibold text-[#202223] group-hover:text-[var(--brand-primary,#1a1a1a)] transition-colors truncate">
                            {p.title}
                          </p>
                          <span className="hidden xs:inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-[#f3f4f6] text-[#5c5f62] capitalize shrink-0">
                            {p.template || 'default'}
                          </span>
                        </div>

                        <p className="text-[12px] font-mono text-[#6d7175] truncate mt-0.5">
                          /pages/{p.handle}
                        </p>
                      </div>
                    </div>

                    {/* Right: Status Toggle & Actions */}
                    <div
                      className="flex items-center gap-3 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        role="switch"
                        aria-checked={p.isPublished}
                        disabled={togglingId === p.id}
                        onClick={() => handleToggleStatus(p)}
                        title={
                          p.isPublished
                            ? 'Published — click to deactivate'
                            : 'Deactivated — click to publish'
                        }
                        className="inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <span
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
                            p.isPublished ? 'bg-[var(--brand-primary,#1a1a1a)]' : 'bg-[#d2d5d8]'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                              p.isPublished ? 'translate-x-[18px]' : 'translate-x-[3px]'
                            }`}
                          />
                        </span>
                        <span
                          className={`hidden sm:inline text-xs font-medium w-[74px] text-left ${
                            p.isPublished ? 'text-[#202223]' : 'text-[#8c9196]'
                          }`}
                        >
                          {p.isPublished ? 'Published' : 'Deactivated'}
                        </span>
                      </button>

                      <div className="flex items-center pl-1 border-l border-[#eceef0]">
                        <AdminDropdown
                          align="right"
                          width="w-44"
                          trigger={
                            <button
                              type="button"
                              className="inline-flex items-center justify-center w-8 h-8 text-[#6d7175] hover:text-[#202223] hover:bg-[#f1f2f4] rounded-lg transition-colors cursor-pointer"
                              aria-label={`Actions for ${p.title}`}
                            >
                              <MoreHorizontal className="w-4 h-4" />
                            </button>
                          }
                          items={[
                            {
                              label: 'Edit page',
                              icon: <Pencil className="w-3.5 h-3.5" />,
                              onClick: () => openEditPageModal(p),
                            },
                            ...(p.isPublished
                              ? [
                                  {
                                    label: 'View live page',
                                    icon: <ExternalLink className="w-3.5 h-3.5" />,
                                    href: `/pages/${p.handle}`,
                                  },
                                ]
                              : []),
                            { label: '', divider: true },
                            {
                              label: 'Delete',
                              icon: <Trash2 className="w-3.5 h-3.5 text-red-500" />,
                              destructive: true,
                              onClick: () => setDeleteTarget(p),
                            },
                          ]}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Shopify-style Prebuilt Legal Policies */}
      {activeTab === 'legal' && (
        <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs">
          {/* Card Header: Bulk Actions OR Title & Select All */}
          <div className="px-5 py-3.5 border-b border-[#f1f2f4] rounded-t-2xl flex items-center justify-between gap-3">
            {selectedLegalIds.length > 0 ? (
              <div className="flex items-center justify-between gap-3 w-full">
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={allLegalSelected}
                    onChange={toggleSelectAllLegal}
                    aria-label="Select all policies"
                    className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                  />
                  <span className="text-xs font-semibold text-[#202223]">
                    {selectedLegalIds.length}{' '}
                    {selectedLegalIds.length === 1 ? 'policy' : 'policies'} selected
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedLegalIds([])}
                    className="px-3.5 h-8 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-lg hover:bg-[#f6f6f7] transition-colors shadow-2xs cursor-pointer"
                  >
                    Clear
                  </button>

                  <AdminDropdown
                    align="right"
                    width="w-52"
                    trigger={
                      <button
                        type="button"
                        disabled={bulkUpdating}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#c9cccf] hover:bg-[#f6f6f7] text-[#202223] shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
                        aria-label="Bulk actions"
                        title="Bulk actions"
                      >
                        <MoreHorizontal className="w-4 h-4" />
                      </button>
                    }
                    items={[
                      {
                        label: 'Set as Published',
                        icon: <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />,
                        onClick: () =>
                          handleBulkStatusChange(true, selectedLegalIds, () =>
                            setSelectedLegalIds([])
                          ),
                      },
                      {
                        label: 'Set as Deactivated',
                        icon: <Ban className="w-3.5 h-3.5 text-neutral-500" />,
                        onClick: () =>
                          handleBulkStatusChange(false, selectedLegalIds, () =>
                            setSelectedLegalIds([])
                          ),
                      },
                    ]}
                  />
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 flex-1 sm:max-w-md">
                {filteredLegalPages.length > 0 && (
                  <input
                    type="checkbox"
                    checked={allLegalSelected}
                    onChange={toggleSelectAllLegal}
                    aria-label="Select all policies"
                    className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer shrink-0"
                  />
                )}
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#8c9196] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={legalSearchQuery}
                    onChange={(e) => setLegalSearchQuery(e.target.value)}
                    placeholder="Search policies..."
                    className="w-full pl-10 pr-9 py-2 bg-[#f6f6f7] focus:bg-white border border-transparent focus:border-[#c9cccf] rounded-xl text-xs text-[#202223] placeholder:text-[#8c9196] focus:outline-none transition-all"
                  />
                  {legalSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setLegalSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8c9196] hover:text-[#202223] cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {filteredLegalPages.length === 0 ? (
            <AdminEmptyState
              title="No policies found"
              description={`No legal policies match "${legalSearchQuery}".`}
              icon={<Search className="w-6 h-6 text-[#8c9196]" />}
              primaryAction={
                <button
                  type="button"
                  onClick={() => setLegalSearchQuery('')}
                  className="px-4 py-2 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-xl hover:bg-[#f6f6f7] transition-colors shadow-2xs cursor-pointer"
                >
                  Clear search
                </button>
              }
            />
          ) : (
            <div className="divide-y divide-[#f1f2f4]">
              {filteredLegalPages.map((policy) => {
              const matched = legalTemplates.find((t) => t.handle === policy.handle);
              const isAutomated = matched
                ? policy.content.trim() === matched.content.trim()
                : false;
              const isSelected = selectedLegalIds.includes(policy.id);

              return (
                <div
                  key={policy.id}
                  onClick={() => openPolicyModal(policy)}
                  className={`group px-5 py-1.5 flex items-center justify-between gap-4 transition-all cursor-pointer last:rounded-b-2xl ${
                    isSelected ? 'bg-[#f4f6f8]' : 'hover:bg-[#fafafa]'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <div
                      className="flex items-center shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectLegal(policy.id)}
                        aria-label={`Select ${policy.title}`}
                        className="w-4 h-4 rounded border-[#c9cccf] accent-[var(--brand-primary,#1a1a1a)] cursor-pointer"
                      />
                    </div>

                    <div className={`min-w-0 flex-1 ${!policy.isPublished ? 'opacity-75' : ''}`}>
                      <div className="flex items-center gap-2 min-w-0">
                        <p className="text-[14px] font-semibold text-[#202223] group-hover:text-[var(--brand-primary,#1a1a1a)] transition-colors truncate">
                          {policy.title}
                        </p>
                        <span className="hidden xs:inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-[#f3f4f6] text-[#5c5f62] shrink-0">
                          {isAutomated ? 'Automated' : 'Custom'}
                        </span>
                      </div>
                      <p className="text-[12px] font-mono text-[#6d7175] truncate mt-0.5">
                        /pages/{policy.handle}
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-3 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      role="switch"
                      aria-checked={policy.isPublished}
                      disabled={togglingId === policy.id}
                      onClick={() => handleToggleStatus(policy)}
                      title={
                        policy.isPublished
                          ? 'Published — click to deactivate'
                          : 'Deactivated — click to publish'
                      }
                      className="inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <span
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
                          policy.isPublished ? 'bg-[var(--brand-primary,#1a1a1a)]' : 'bg-[#d2d5d8]'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
                            policy.isPublished ? 'translate-x-[18px]' : 'translate-x-[3px]'
                          }`}
                        />
                      </span>
                      <span
                        className={`hidden sm:inline text-xs font-medium w-[74px] text-left ${
                          policy.isPublished ? 'text-[#202223]' : 'text-[#8c9196]'
                        }`}
                      >
                        {policy.isPublished ? 'Published' : 'Deactivated'}
                      </span>
                    </button>

                    <div className="flex items-center pl-1 border-l border-[#eceef0]">
                      <AdminDropdown
                        align="right"
                        width="w-44"
                        trigger={
                          <button
                            type="button"
                            className="inline-flex items-center justify-center w-8 h-8 text-[#6d7175] hover:text-[#202223] hover:bg-[#f1f2f4] rounded-lg transition-colors cursor-pointer"
                            aria-label={`Actions for ${policy.title}`}
                          >
                            <MoreHorizontal className="w-4 h-4" />
                          </button>
                        }
                        items={[
                          {
                            label: 'Edit policy',
                            icon: <Pencil className="w-3.5 h-3.5" />,
                            onClick: () => openPolicyModal(policy),
                          },
                          ...(policy.isPublished
                            ? [
                                {
                                  label: 'View policy page',
                                  icon: <ExternalLink className="w-3.5 h-3.5" />,
                                  href: `/pages/${policy.handle}`,
                                },
                              ]
                            : []),
                        ]}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
            </div>
          )}
        </div>
      )}

      {/* Unified Popup Modal (Legal Policy + Add/Edit Page) */}
      {modalMode && (
        <AdminPortal>
          <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleSaveModal}
              className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-[#e1e3e5] flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            >
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-[#e1e3e5] flex items-center justify-between shrink-0">
                <h3 className="text-sm font-semibold text-[#202223]">
                  {modalMode === 'create-page'
                    ? 'Add Page'
                    : modalMode === 'edit-page'
                      ? `Edit Page: ${editingItem?.title}`
                      : editingItem?.title}
                </h3>
                <button
                  type="button"
                  onClick={closeModal}
                  className="p-1.5 text-[#8c9196] hover:text-[#202223] rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-4 overflow-y-auto flex-1">
                {error && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
                    {error}
                  </div>
                )}

                {/* Title, Slug & Template (shown for Add/Edit Custom Pages) */}
                {modalMode !== 'legal' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-[#202223] mb-1">
                        Title *
                      </label>
                      <input
                        type="text"
                        required
                        value={pageTitle}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPageTitle(val);
                          if (modalMode === 'create-page') {
                            setPageHandle(slugifyHandle(val));
                          }
                        }}
                        placeholder="e.g. About Us"
                        className="w-full px-3 py-2 border border-[#c9cccf] rounded-lg text-xs text-[#202223] focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#202223] mb-1">
                        URL Slug
                      </label>
                      <input
                        type="text"
                        value={pageHandle}
                        onChange={(e) => setPageHandle(e.target.value)}
                        placeholder="about-us"
                        className="w-full px-3 py-2 border border-[#c9cccf] rounded-lg text-xs font-mono text-[#202223] focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#202223] mb-1">
                        Template
                      </label>
                      <div className="relative">
                        <select
                          value={pageTemplate}
                          onChange={(e) => setPageTemplate(e.target.value)}
                          className="w-full appearance-none bg-white border border-[#c9cccf] rounded-lg pl-3 pr-9 py-2 text-xs font-medium text-[#202223] focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                        >
                          <option value="default">Default Page</option>
                          <option value="about">About / Story</option>
                          <option value="contact">Contact Page</option>
                          <option value="policy">Legal Policy</option>
                        </select>
                        <ChevronDown className="w-4 h-4 text-gray-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                      </div>
                    </div>
                  </div>
                )}

                {/* Use Automated Policy / Template Toggle Card */}
                <div className="rounded-xl border border-[#e1e3e5] p-4 flex items-center justify-between gap-4 bg-white">
                  <div>
                    <p className="text-xs font-semibold text-[#202223]">
                      {modalMode === 'legal' ? 'Use automated policy' : 'Use automated template'}
                    </p>
                    <p className="text-[11px] text-[#6d7175] mt-0.5">
                      {modalMode === 'legal'
                        ? 'Keep policy content in sync with store settings and latest templates'
                        : 'Fill content automatically from store settings and selected page template'}
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    aria-checked={useAutomated}
                    onClick={() => handleToggleAutomated(!useAutomated)}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${useAutomated ? 'bg-[var(--brand-primary,#1a1a1a)]' : 'bg-[#c9cccf]'
                      }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${useAutomated ? 'translate-x-4' : 'translate-x-0'
                        }`}
                    />
                  </button>
                </div>

                {/* Rich Text / HTML Editor */}
                <div className="rounded-xl border border-[#c9cccf] overflow-hidden bg-white">
                  <div className="px-3 py-2 border-b border-[#e1e3e5] bg-[#fafbfb] flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1">
                      <select
                        disabled={codeMode || useAutomated}
                        onChange={(e) => {
                          if (e.target.value) execFormat('formatBlock', e.target.value);
                          e.target.value = '';
                        }}
                        defaultValue=""
                        className="text-xs font-medium text-[#202223] bg-transparent px-2 py-1 rounded hover:bg-neutral-200/60 focus:outline-none disabled:opacity-40 cursor-pointer"
                      >
                        <option value="" disabled>
                          Paragraph
                        </option>
                        <option value="P">Paragraph</option>
                        <option value="H2">Heading 2</option>
                        <option value="H3">Heading 3</option>
                      </select>

                      <div className="w-px h-4 bg-[#e1e3e5] mx-1" />

                      <button
                        type="button"
                        disabled={codeMode || useAutomated}
                        onClick={() => execFormat('bold')}
                        className="p-1.5 rounded text-[#4a4a4a] hover:bg-neutral-200/60 hover:text-[#202223] disabled:opacity-40 cursor-pointer"
                        title="Bold"
                      >
                        <Bold className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={codeMode || useAutomated}
                        onClick={() => execFormat('italic')}
                        className="p-1.5 rounded text-[#4a4a4a] hover:bg-neutral-200/60 hover:text-[#202223] disabled:opacity-40 cursor-pointer"
                        title="Italic"
                      >
                        <Italic className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={codeMode || useAutomated}
                        onClick={() => execFormat('underline')}
                        className="p-1.5 rounded text-[#4a4a4a] hover:bg-neutral-200/60 hover:text-[#202223] disabled:opacity-40 cursor-pointer"
                        title="Underline"
                      >
                        <Underline className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={codeMode || useAutomated}
                        onClick={() => execFormat('insertUnorderedList')}
                        className="p-1.5 rounded text-[#4a4a4a] hover:bg-neutral-200/60 hover:text-[#202223] disabled:opacity-40 cursor-pointer"
                        title="Bullet list"
                      >
                        <List className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={codeMode || useAutomated}
                        onClick={handleInsertLink}
                        className="p-1.5 rounded text-[#4a4a4a] hover:bg-neutral-200/60 hover:text-[#202223] disabled:opacity-40 cursor-pointer"
                        title="Insert link"
                      >
                        <Link2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (!codeMode && editorRef.current) {
                          setEditorHtml(editorRef.current.innerHTML);
                        }
                        setCodeMode((prev) => !prev);
                      }}
                      className={`p-1.5 rounded transition-colors cursor-pointer ${codeMode
                        ? 'bg-[var(--brand-primary,#1a1a1a)] text-white'
                        : 'text-[#4a4a4a] hover:bg-neutral-200/60 hover:text-[#202223]'
                        }`}
                      title="Toggle HTML source"
                    >
                      <Code className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {codeMode ? (
                    <textarea
                      value={editorHtml}
                      readOnly={useAutomated}
                      onChange={(e) => {
                        if (useAutomated) return;
                        setEditorHtml(e.target.value);
                      }}
                      rows={12}
                      placeholder="<p>Write HTML or page content...</p>"
                      className={`w-full p-4 text-xs font-mono focus:outline-none resize-none ${useAutomated
                        ? 'bg-[#f6f6f7] text-[#6d7175] cursor-not-allowed'
                        : 'bg-white text-[#202223]'
                        }`}
                    />
                  ) : (
                    <div
                      ref={setEditorNode}
                      contentEditable={!useAutomated}
                      suppressContentEditableWarning
                      onInput={(e) => {
                        if (useAutomated) return;
                        setEditorHtml(e.currentTarget.innerHTML);
                      }}
                      className={`p-4 min-h-[240px] max-h-[320px] overflow-y-auto text-[13px] leading-relaxed focus:outline-none [&_h2]:text-base [&_h2]:font-semibold [&_h2]:mt-3 [&_h2]:mb-1.5 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:mt-3 [&_h3]:mb-1 [&_p]:mb-2 [&_a]:text-[var(--brand-secondary,#0284c7)] [&_a]:underline [&_ul]:list-disc [&_ul]:pl-5 ${useAutomated
                        ? 'bg-[#f6f6f7] text-[#6d7175] select-text cursor-not-allowed'
                        : 'bg-white text-[#202223]'
                        }`}
                    />
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#202223]">
                      SEO Meta Title
                    </label>
                    <span className="text-[11px] text-[#6d7175] tabular-nums">
                      {seoTitle.length}/70
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={70}
                    value={seoTitle}
                    onChange={(e) => setSeoTitle(e.target.value)}
                    placeholder={pageTitle ? `${pageTitle} | ${storeName}` : 'Page SEO meta title'}
                    className="w-full px-3 py-2 border border-[#c9cccf] rounded-lg text-xs text-[#202223] focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-semibold text-[#202223]">
                      SEO Meta Description
                    </label>
                    <span className="text-[11px] text-[#6d7175] tabular-nums">
                      {seoDescription.length}/160
                    </span>
                  </div>
                  <textarea
                    rows={2}
                    maxLength={160}
                    value={seoDescription}
                    onChange={(e) => setSeoDescription(e.target.value)}
                    placeholder="Concise summary for search engines..."
                    className="w-full px-3 py-2 border border-[#c9cccf] rounded-lg text-xs text-[#202223] focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                  />
                </div>

                {modalMode === 'legal' ? (
                  <p className="text-[11px] text-[#6d7175] leading-relaxed">
                    This policy is not legal advice, and you are responsible for ensuring its
                    accuracy and complying with applicable laws.
                  </p>
                ) : (
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-[#202223] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pagePublished}
                      onChange={(e) => setPagePublished(e.target.checked)}
                      className="w-4 h-4 rounded border-gray-300 text-[var(--brand-secondary,#0284c7)] focus:ring-[var(--brand-secondary,#0284c7)] accent-[var(--brand-secondary,#0284c7)] cursor-pointer"
                    />
                    <span>Published to storefront</span>
                  </label>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-3.5 border-t border-[#e1e3e5] flex items-center justify-end gap-2 shrink-0 bg-white">
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 border border-[#c9cccf] rounded-lg text-xs font-semibold text-[#202223] bg-white hover:bg-[#f6f6f7] cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold shadow-xs transition-all cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </AdminPortal>
      )}

      {/* Delete Page Confirmation Dialog */}
      <AdminConfirmDialog
        isOpen={!!deleteTarget}
        title="Delete Page"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmText="Delete Page"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />

      {/* Bulk Delete Confirmation Dialog */}
      <AdminConfirmDialog
        isOpen={bulkDeleteOpen}
        title="Delete Selected Pages"
        message={`Are you sure you want to delete ${selectedIds.length} ${
          selectedIds.length === 1 ? 'page' : 'pages'
        }? This action cannot be undone.`}
        confirmText={`Delete ${selectedIds.length} ${selectedIds.length === 1 ? 'Page' : 'Pages'}`}
        loading={bulkDeleting}
        onConfirm={handleConfirmBulkDelete}
        onClose={() => setBulkDeleteOpen(false)}
      />
    </div>
  );
}
