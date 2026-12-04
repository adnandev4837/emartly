'use client';

import React, { useState } from 'react';
import { Plus, Pencil, Trash2, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { AdminModal, AdminConfirmDialog, useAdminToast } from './ui';

export interface MetafieldDefinitionItem {
  id: string;
  title: string;
  key: string;
  type: string;
}

const FIELD_TYPE_LABELS: Record<string, string> = {
  single_line_text_field: 'Single line text',
  multi_line_text_field: 'Description / Multi-line',
  image: 'Image',
  number_integer: 'Number (Integer)',
  number_decimal: 'Number (Decimal)',
  boolean: 'True / False',
  color: 'Color',
  date: 'Date',
  url: 'URL / Link',
};

export default function MetafieldsManager({
  initialDefinitions = [],
}: {
  initialDefinitions?: MetafieldDefinitionItem[];
}) {
  const [definitions, setDefinitions] = useState<MetafieldDefinitionItem[]>(initialDefinitions);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MetafieldDefinitionItem | null>(null);
  const [title, setTitle] = useState('');
  const [key, setKey] = useState('');
  const [keyTouched, setKeyTouched] = useState(false);
  const [type, setType] = useState('single_line_text_field');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MetafieldDefinitionItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const { showToast } = useAdminToast();

  const slugifyKey = (val: string) =>
    val
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');

  const openCreateModal = () => {
    setEditingItem(null);
    setTitle('');
    setKey('');
    setKeyTouched(false);
    setType('single_line_text_field');
    setModalOpen(true);
  };

  const openEditModal = (item: MetafieldDefinitionItem) => {
    setEditingItem(item);
    setTitle(item.title);
    setKey(item.key);
    setKeyTouched(true);
    setType(item.type || 'single_line_text_field');
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!title.trim() || !key.trim()) {
      showToast('Metafield title and key are required', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/metafields', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title.trim(), key: key.trim(), type }),
      });
      const data = await res.json();
      if (!res.ok || !data?.definition) {
        throw new Error(data?.error || 'Failed to save metafield');
      }
      setDefinitions((prev) => {
        const exists = prev.some((d) => d.id === data.definition.id || d.key === data.definition.key);
        if (exists) {
          return prev.map((d) =>
            d.id === data.definition.id || d.key === data.definition.key ? data.definition : d
          );
        }
        return [...prev, data.definition];
      });
      setModalOpen(false);
      showToast(editingItem ? 'Metafield updated' : 'Metafield added', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to save metafield', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/metafields?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || 'Failed to delete metafield');
      }
      setDefinitions((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast('Metafield deleted from settings and all products', 'delete');
    } catch (err: any) {
      showToast(err.message || 'Delete failed', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-[#e1e3e5] shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-[#f1f2f4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-[#202223]">Product Metafields</h2>
            <p className="text-xs text-[#6d7175] mt-0.5">
              Define custom metafields to make them available for selection on individual products.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add metafield</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          {definitions.length === 0 ? (
            <div className="py-10 px-5 text-center space-y-2">
              <SlidersHorizontal className="w-7 h-7 text-[#8c9196] mx-auto" />
              <p className="text-xs font-semibold text-[#202223]">No metafield definitions yet</p>
              <p className="text-[11px] text-[#6d7175]">
                Add a metafield definition to reuse it across your products.
              </p>
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#f1f2f4] text-[11px] font-semibold text-[#6d7175] bg-[#fafbfb]">
                  <th className="py-2.5 pl-5 pr-3">Title</th>
                  <th className="py-2.5 px-3">Key</th>
                  <th className="py-2.5 px-3">Field type</th>
                  <th className="py-2.5 pr-5 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f2f4] text-xs">
                {definitions.map((def) => (
                  <tr key={def.id} className="hover:bg-[#f6f6f7] transition-colors">
                    <td className="py-3 pl-5 pr-3">
                      <span className="font-semibold text-[#202223]">{def.title}</span>
                    </td>
                    <td className="py-3 px-3 font-mono text-[#6d7175]">{def.key}</td>
                    <td className="py-3 px-3 text-[#202223]">
                      {FIELD_TYPE_LABELS[def.type] || def.type}
                    </td>
                    <td className="py-3 pr-5 pl-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(def)}
                          title="Edit metafield"
                          className="p-1.5 rounded-lg text-[#6d7175] hover:text-[#202223] hover:bg-[#e4e5e7]/60 transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(def)}
                          title="Delete metafield"
                          className="p-1.5 rounded-lg text-[#6d7175] hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <AdminModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Edit metafield' : 'Add metafield'}
        subtitle="Create a reusable metafield that can be selected on products."
        size="md"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#c9cccf] bg-white hover:bg-[#f6f6f7] text-xs font-semibold text-[#202223] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="px-4 py-2 rounded-xl bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-xs font-semibold text-white cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#202223] mb-1">
              Metafield title <span className="text-[#d72c0d]">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                const nextTitle = e.target.value;
                setTitle(nextTitle);
                if (!keyTouched) setKey(slugifyKey(nextTitle));
              }}
              placeholder="e.g. Care Instructions"
              className="w-full px-3 py-2 rounded-lg border border-[#c9cccf] text-xs text-[#202223] focus:outline-none focus:border-[#1a1a1a]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202223] mb-1">
              Metafield key <span className="text-[#d72c0d]">*</span>
            </label>
            <input
              type="text"
              value={key}
              disabled={Boolean(editingItem)}
              onChange={(e) => {
                setKeyTouched(true);
                setKey(slugifyKey(e.target.value));
              }}
              placeholder="e.g. care_instructions"
              className="w-full px-3 py-2 rounded-lg border border-[#c9cccf] text-xs font-mono text-[#202223] focus:outline-none focus:border-[#1a1a1a] disabled:bg-[#f6f6f7] disabled:text-[#6d7175]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202223] mb-1">Field type</label>
            <div className="relative">
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full appearance-none pl-3 pr-8 py-2 rounded-lg border border-[#c9cccf] bg-white text-xs text-[#202223] focus:outline-none focus:border-[#1a1a1a] cursor-pointer"
              >
                {Object.entries(FIELD_TYPE_LABELS).map(([val, lbl]) => (
                  <option key={val} value={val}>
                    {lbl}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>
      </AdminModal>

      <AdminConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete metafield"
        message={`Are you sure you want to delete "${deleteTarget?.title || ''}"? This will also remove this metafield from all products.`}
        confirmText="Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
