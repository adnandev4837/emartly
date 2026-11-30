'use client';

import React, { useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  FileText,
  ShieldCheck,
  ExternalLink,
  Lock,
  RotateCcw,
  Truck,
  Mail,
  X,
  Bold,
  Italic,
  Underline,
  List,
  Link2,
  Code,
  Trash2,
  ChevronDown,
} from 'lucide-react';
import {
  AdminPageHeader,
  AdminCard,
  AdminBadge,
  AdminEmptyState,
  AdminPortal,
  AdminConfirmDialog,
} from '@/components/admin/ui';
import { getShopifyLegalTemplates, getPageStarterTemplates } from '@/lib/legal-templates';

export interface ContentPageItem {
  id: string;
  title: string;
  handle: string;
  content: string;
  template: string;
  isPublished: boolean;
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
  const [useAutomated, setUseAutomated] = useState(false);
  const [editorHtml, setEditorHtml] = useState('');
  const [codeMode, setCodeMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const editorRef = useRef<HTMLDivElement | null>(null);

  // Delete Confirm Dialog State
  const [deleteTarget, setDeleteTarget] = useState<ContentPageItem | null>(null);
  const [deleting, setDeleting] = useState(false);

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

  const getPolicyIcon = (handle: string) => {
    switch (handle) {
      case 'privacy-policy':
        return Lock;
      case 'refund-policy':
        return RotateCcw;
      case 'shipping-policy':
        return Truck;
      case 'contact-information':
        return Mail;
      default:
        return FileText;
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
            className={`group inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-[13px] font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'pages'
                ? 'border-[var(--brand-primary,#1a1a1a)] text-[var(--brand-primary,#1a1a1a)]'
                : 'border-transparent text-[#6d7175] hover:text-[#202223] hover:border-neutral-300'
            }`}
          >
            <FileText
              className={`w-4 h-4 transition-colors ${
                activeTab === 'pages'
                  ? 'text-[var(--brand-primary,#1a1a1a)]'
                  : 'text-[#8c9196] group-hover:text-[#202223]'
              }`}
            />
            <span>Pages</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('legal')}
            className={`group inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-[13px] font-semibold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'legal'
                ? 'border-[var(--brand-primary,#1a1a1a)] text-[var(--brand-primary,#1a1a1a)]'
                : 'border-transparent text-[#6d7175] hover:text-[#202223] hover:border-neutral-300'
            }`}
          >
            <ShieldCheck
              className={`w-4 h-4 transition-colors ${
                activeTab === 'legal'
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
        <div className="space-y-5">
          {/* Action Bar inside Pages Section */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#6d7175]">
              <span className="font-semibold text-[#202223]">{customPages.length}</span>{' '}
              {customPages.length === 1 ? 'custom page' : 'custom pages'}
            </p>

            <button
              type="button"
              onClick={openCreatePageModal}
              className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              Add Page
            </button>
          </div>

          <AdminCard padding="none">
          {customPages.length === 0 ? (
            <AdminEmptyState
              title="No custom pages created"
              description="Create custom storefront pages like About Us, FAQ, or editorial stories."
              icon={<FileText className="w-7 h-7 text-[#8c9196]" />}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead className="bg-[#fcfcfc] text-[#6d7175] font-semibold border-b border-[#e1e3e5]">
                  <tr>
                    <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Title</th>
                    <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Handle</th>
                    <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Template</th>
                    <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Status</th>
                    <th className="py-3 px-4 text-right uppercase tracking-wider text-[11px]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e1e3e5]">
                  {customPages.map((p) => (
                    <tr key={p.id} className="hover:bg-[#f6f6f7]/80 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-[#202223]">
                        <button
                          type="button"
                          onClick={() => openEditPageModal(p)}
                          className="hover:underline text-[#202223] hover:text-[var(--brand-secondary,#0284c7)] flex items-center gap-2 cursor-pointer text-left"
                        >
                          <FileText className="w-4 h-4 text-[#8c9196] shrink-0" />
                          <span>{p.title}</span>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[#6d7175]">/pages/{p.handle}</td>
                      <td className="py-3.5 px-4 text-[#202223] capitalize">{p.template}</td>
                      <td className="py-3.5 px-4">
                        {p.isPublished ? (
                          <AdminBadge tone="success" size="sm" dot>
                            Published
                          </AdminBadge>
                        ) : (
                          <AdminBadge tone="attention" size="sm">
                            Draft
                          </AdminBadge>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Link
                            href={`/pages/${p.handle}`}
                            target="_blank"
                            className="p-1.5 text-[#8c9196] hover:text-[#202223] rounded-lg hover:bg-neutral-100 transition-colors"
                            title="View page"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditPageModal(p)}
                            className="px-4 py-2 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-lg hover:bg-[#f6f6f7] transition-colors shadow-2xs cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            className="p-2 text-[#8c9196] hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                            title="Delete page"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </AdminCard>
        </div>
      )}

      {/* Tab 2: Shopify-style Prebuilt Legal Policies */}
      {activeTab === 'legal' && (
        <div className="bg-white rounded-xl border border-[#e1e3e5] shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e1e3e5]">
            <h2 className="text-sm font-semibold text-[#202223]">Written policies</h2>
            <p className="text-xs text-[#6d7175] mt-0.5">
              Policies are linked in the footer of checkout and storefront.
            </p>
          </div>

          <div className="divide-y divide-[#f1f2f4]">
            {legalPages.map((policy) => {
              const Icon = getPolicyIcon(policy.handle);
              const matched = legalTemplates.find((t) => t.handle === policy.handle);
              const isAutomated = matched
                ? policy.content.trim() === matched.content.trim()
                : false;

              return (
                <div
                  key={policy.id}
                  onClick={() => openPolicyModal(policy)}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#fafbfb] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-[#f6f6f7] border border-[#e1e3e5] flex items-center justify-center text-[var(--brand-secondary,#0284c7)] shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#202223] truncate">
                        {policy.title}
                      </p>
                      <p className="text-[11px] text-[#6d7175] font-mono truncate">
                        /pages/{policy.handle}
                      </p>
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-2.5 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#f1f2f4] text-[#4a4a4a]">
                      {isAutomated ? 'Automated' : 'Custom'}
                    </span>

                    <Link
                      href={`/pages/${policy.handle}`}
                      target="_blank"
                      className="p-2 text-[#8c9196] hover:text-[#202223] rounded-lg hover:bg-neutral-100 transition-colors"
                      title="View policy page"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => openPolicyModal(policy)}
                      className="px-4 py-2 text-xs font-semibold text-[#202223] bg-white border border-[#c9cccf] rounded-lg hover:bg-[#f6f6f7] transition-colors shadow-2xs cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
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
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      useAutomated ? 'bg-[var(--brand-primary,#1a1a1a)]' : 'bg-[#c9cccf]'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                        useAutomated ? 'translate-x-4' : 'translate-x-0'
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
                      className={`p-1.5 rounded transition-colors cursor-pointer ${
                        codeMode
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
                      className={`w-full p-4 text-xs font-mono focus:outline-none resize-none ${
                        useAutomated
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
                      className={`p-4 min-h-[240px] max-h-[320px] overflow-y-auto text-[13px] leading-relaxed focus:outline-none [&_h2]:text-base [&_h2]:font-semibold [&_h2]:mt-3 [&_h2]:mb-1.5 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:mt-3 [&_h3]:mb-1 [&_p]:mb-2 [&_a]:text-[var(--brand-secondary,#0284c7)] [&_a]:underline [&_ul]:list-disc [&_ul]:pl-5 ${
                        useAutomated
                          ? 'bg-[#f6f6f7] text-[#6d7175] select-text cursor-not-allowed'
                          : 'bg-white text-[#202223]'
                      }`}
                    />
                  )}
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
    </div>
  );
}
