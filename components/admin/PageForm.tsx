'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import { AdminSaveBar, AdminConfirmDialog, useAdminToast } from '@/components/admin/ui';
import { useAdminHref } from '@/components/admin/AdminRouteContext';
import { getPageStarterTemplates } from '@/lib/legal-templates';

interface PageFormProps {
  initialPage?: any;
  storeName?: string;
  storeEmail?: string;
}

export default function PageForm({
  initialPage,
  storeName = 'Our Store',
  storeEmail = 'support@example.com',
}: PageFormProps) {
  const router = useRouter();
  const buildAdminHref = useAdminHref();
  const { showToast } = useAdminToast();
  const isEditing = Boolean(initialPage);
  const starterTemplates = getPageStarterTemplates(storeName, storeEmail);

  const [title, setTitle] = useState(initialPage?.title || '');
  const [handle, setHandle] = useState(initialPage?.handle || '');
  const [content, setContent] = useState(initialPage?.content || '');
  const [template, setTemplate] = useState(initialPage?.template || 'default');
  const [isPublished, setIsPublished] = useState(initialPage?.isPublished ?? true);
  const [seoTitle, setSeoTitle] = useState(initialPage?.seoTitle || '');
  const [seoDescription, setSeoDescription] = useState(initialPage?.seoDescription || '');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const buildSnapshot = () => ({
    title,
    handle,
    content,
    template,
    isPublished,
    seoTitle,
    seoDescription,
  });
  const [savedSnapshot] = useState(() => buildSnapshot());
  const isDirty = JSON.stringify(buildSnapshot()) !== JSON.stringify(savedSnapshot);

  const handleDiscard = () => {
    setTitle(savedSnapshot.title);
    setHandle(savedSnapshot.handle);
    setContent(savedSnapshot.content);
    setTemplate(savedSnapshot.template);
    setIsPublished(savedSnapshot.isPublished);
    setSeoTitle(savedSnapshot.seoTitle);
    setSeoDescription(savedSnapshot.seoDescription);
    setError('');
  };

  const savePage = async () => {
    setLoading(true);
    setError('');

    const payload = {
      title,
      handle: handle || undefined,
      content,
      template,
      isPublished,
      seoTitle,
      seoDescription,
    };

    try {
      const url = isEditing ? `/api/admin/pages/${initialPage.id}` : '/api/admin/pages';
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || 'Failed to save page');
      }

      showToast(isEditing ? 'Changes saved' : 'Page created', 'success');
      router.push(buildAdminHref('/admin/pages'));
      router.refresh();
    } catch (err: any) {
      setError(err.message || 'Error saving page');
      showToast(err.message || 'Error saving page', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await savePage();
  };

  const confirmDelete = async () => {
    setLoading(true);
    try {
      await fetch(`/api/admin/pages/${initialPage.id}`, { method: 'DELETE' });
      setDeleteDialogOpen(false);
      showToast('Page deleted', 'delete');
      router.push(buildAdminHref('/admin/pages'));
      router.refresh();
    } catch (e) {
      setDeleteDialogOpen(false);
      setError('Failed to delete page');
      showToast('Failed to delete page', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl mx-auto space-y-6">
      <AdminSaveBar
        isDirty={isDirty}
        saving={loading}
        onSave={savePage}
        onDiscard={handleDiscard}
      />
      <div className="flex items-center justify-between pb-4 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <Link
            href={buildAdminHref('/admin/pages')}
            className="p-2 text-gray-500 hover:text-gray-900 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">
            {isEditing ? `Edit Page: ${initialPage.title}` : 'Add CMS Page'}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {isEditing && (
            <button
              type="button"
              onClick={() => setDeleteDialogOpen(true)}
              disabled={loading}
              className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
            >
              Delete
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded-lg text-xs border border-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          {!isEditing && (
            <div className="bg-white p-5 rounded-xl border border-[#e1e3e5] shadow-2xs space-y-3">
              <div>
                <h3 className="text-xs font-semibold text-[#202223]">Start from a Template</h3>
                <p className="text-[11px] text-[#6d7175] mt-0.5">
                  Optional: pre-fill this page with a Shopify-ready legal policy or store template.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {starterTemplates.map((tpl) => (
                  <button
                    key={tpl.key}
                    type="button"
                    onClick={() => {
                      setTitle(tpl.title);
                      setHandle(tpl.handle);
                      setTemplate(tpl.template);
                      setContent(tpl.content);
                      setSeoTitle(`${tpl.title} | ${storeName}`);
                      const plainText = tpl.content
                        .replace(/<[^>]*>?/gm, ' ')
                        .replace(/\s+/g, ' ')
                        .trim();
                      setSeoDescription(plainText.slice(0, 155));
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#e1e3e5] bg-[#fafbfb] hover:bg-[#f1f2f4] text-xs font-medium text-[#202223] transition-colors cursor-pointer"
                  >
                    {tpl.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white p-6 rounded-xl border border-[#e1e3e5] shadow-2xs space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Page Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Studio Heritage & Sourcing"
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">URL Handle</label>
              <input
                type="text"
                value={handle}
                onChange={(e) => setHandle(e.target.value)}
                placeholder="auto-generated-from-title"
                className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-600 font-mono focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Content (HTML Supported) *
              </label>
              <textarea
                rows={12}
                required
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="<h2>Section Heading</h2><p>Page body paragraphs...</p>"
                className="w-full p-3.5 border border-gray-200 rounded-lg text-xs text-gray-900 font-mono focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white p-5 rounded-xl border border-[#e1e3e5] shadow-2xs space-y-4">
            <h3 className="text-xs font-semibold text-gray-900">Visibility</h3>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="w-4 h-4 rounded text-[var(--brand-secondary,#0284c7)] focus:ring-[var(--brand-secondary,#0284c7)] accent-[var(--brand-secondary,#0284c7)] border-gray-300 cursor-pointer"
              />
              <span className="text-xs font-medium text-gray-700">Published to Storefront</span>
            </label>
          </div>

          <div className="bg-white p-5 rounded-xl border border-[#e1e3e5] shadow-2xs space-y-4">
            <h3 className="text-xs font-semibold text-gray-900">
              Page Template
            </h3>
            <div className="relative">
              <select
                value={template}
                onChange={(e) => setTemplate(e.target.value)}
                className="w-full appearance-none bg-white border border-gray-200 rounded-lg pl-3 pr-9 py-2 text-xs font-medium text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
              >
                <option value="default">Default Page</option>
                <option value="contact">Contact Portal (with Form)</option>
                <option value="about">Editorial Story / About</option>
                <option value="policy">Legal Policy</option>
              </select>
              <ChevronDown className="w-4 h-4 text-gray-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          {/* Search Engine Listing (SEO) */}
          <div className="bg-white p-5 rounded-xl border border-[#e1e3e5] shadow-2xs space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-gray-900">Search engine listing</h3>
              <p className="text-[11px] text-[#6d7175] mt-0.5">
                Customize how this page appears in search results.
              </p>
            </div>

            {/* Live Search Preview */}
            <div className="p-3 bg-[#f8f9fa] border border-[#dadce0] rounded-lg space-y-0.5">
              <p className="text-[11px] text-[#202124] truncate">
                https://yourstore.com › pages › {handle || 'page-handle'}
              </p>
              <p className="text-xs font-medium text-[#1a0dab] truncate">
                {seoTitle || title || 'Page Title'}
              </p>
              <p className="text-[11px] text-[#4d5156] line-clamp-2">
                {seoDescription ||
                  content?.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim().slice(0, 160) ||
                  'Page description will appear here...'}
              </p>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-gray-700">SEO title</label>
                <span className="text-[11px] text-[#6d7175] tabular-nums">
                  {seoTitle.length}/70
                </span>
              </div>
              <input
                type="text"
                maxLength={70}
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder={title ? `${title} | ${storeName}` : 'Page SEO title'}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-gray-700">
                  SEO description
                </label>
                <span className="text-[11px] text-[#6d7175] tabular-nums">
                  {seoDescription.length}/160
                </span>
              </div>
              <textarea
                rows={3}
                maxLength={160}
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder="Concise summary for search engines..."
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
              />
            </div>
          </div>
        </div>
      </div>

      <AdminConfirmDialog
        isOpen={deleteDialogOpen}
        title="Delete Page"
        message="Are you sure you want to delete this page? This action cannot be undone."
        confirmText="Delete Page"
        loading={loading}
        onConfirm={confirmDelete}
        onClose={() => setDeleteDialogOpen(false)}
      />
    </form>
  );
}
