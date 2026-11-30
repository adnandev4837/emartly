'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2, Edit2, Menu as MenuIcon, X, GripVertical } from 'lucide-react';
import { AdminPortal } from './ui/AdminPortal';
import { AdminConfirmDialog } from './ui/AdminConfirmDialog';

interface MenuItem {
  id: string;
  title: string;
  url: string;
  type: string;
}

interface MenuData {
  id: string;
  title: string;
  handle: string;
  items: MenuItem[];
}

interface MenuEditorProps {
  initialMenus: MenuData[];
  pages: Array<{ id: string; title: string; handle: string }>;
  collections: Array<{ id: string; title: string; handle: string }>;
}

export default function MenuEditor({ initialMenus, pages, collections }: MenuEditorProps) {
  const router = useRouter();
  const [menus, setMenus] = useState<MenuData[]>(initialMenus);
  const [selectedMenuId, setSelectedMenuId] = useState<string>(initialMenus[0]?.id || '');

  // Menu create/edit modal state
  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [editingMenuId, setEditingMenuId] = useState<string | null>(null);
  const [menuTitle, setMenuTitle] = useState('');
  const [menuHandle, setMenuHandle] = useState('');

  // Item create/edit modal state
  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [itemTitle, setItemTitle] = useState('');
  const [itemUrl, setItemUrl] = useState('');

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmText: string;
    onConfirm: () => void;
  } | null>(null);

  const selectedMenu = menus.find((m) => m.id === selectedMenuId) || menus[0];
  const totalItems = menus.reduce((acc, m) => acc + m.items.length, 0);

  const persistReorder = async (menuId: string, reorderedItems: MenuItem[]) => {
    setMenus((prev) =>
      prev.map((m) => (m.id === menuId ? { ...m, items: reorderedItems } : m))
    );
    try {
      await fetch('/api/admin/menus/items', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          menuId,
          itemIds: reorderedItems.map((i) => i.id),
        }),
      });
      router.refresh();
    } catch (err) {
      console.error('Failed to persist menu order:', err);
    }
  };

  const handleMoveItem = (fromIndex: number, toIndex: number) => {
    if (!selectedMenu) return;
    if (toIndex < 0 || toIndex >= selectedMenu.items.length || fromIndex === toIndex) return;
    const next = [...selectedMenu.items];
    const [moved] = next.splice(fromIndex, 1);
    next.splice(toIndex, 0, moved);
    persistReorder(selectedMenu.id, next);
  };

  const openCreateMenu = () => {
    setEditingMenuId(null);
    setMenuTitle('');
    setMenuHandle('');
    setErrorMessage('');
    setMenuModalOpen(true);
  };

  const openEditMenu = (menu: MenuData) => {
    setEditingMenuId(menu.id);
    setMenuTitle(menu.title);
    setMenuHandle(menu.handle);
    setErrorMessage('');
    setMenuModalOpen(true);
  };

  const handleSaveMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!menuTitle.trim()) return;
    setLoading(true);
    setErrorMessage('');

    try {
      const res = await fetch('/api/admin/menus', {
        method: editingMenuId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editingMenuId ? { id: editingMenuId } : {}),
          title: menuTitle.trim(),
          handle: menuHandle.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save menu');
      }

      if (editingMenuId) {
        setMenus((prev) => prev.map((m) => (m.id === editingMenuId ? data.menu : m)));
      } else {
        setMenus((prev) => [...prev, data.menu]);
        setSelectedMenuId(data.menu.id);
      }

      setMenuModalOpen(false);
      router.refresh();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save menu');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteMenu = (menu: MenuData) => {
    setConfirmDialog({
      title: 'Delete Menu',
      message: `Are you sure you want to delete "${menu.title}" and all its links? This action cannot be undone.`,
      confirmText: 'Delete Menu',
      onConfirm: async () => {
        setLoading(true);
        try {
          const res = await fetch(`/api/admin/menus?id=${menu.id}`, { method: 'DELETE' });
          if (!res.ok) throw new Error('Failed to delete menu');
          const remaining = menus.filter((m) => m.id !== menu.id);
          setMenus(remaining);
          if (selectedMenuId === menu.id) {
            setSelectedMenuId(remaining[0]?.id || '');
          }
          setConfirmDialog(null);
          router.refresh();
        } catch (err: any) {
          setErrorMessage(err.message || 'Failed to delete menu');
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const openCreateItem = () => {
    setEditingItemId(null);
    setItemTitle('');
    setItemUrl('');
    setErrorMessage('');
    setItemModalOpen(true);
  };

  const openEditItem = (item: MenuItem) => {
    setEditingItemId(item.id);
    setItemTitle(item.title);
    setItemUrl(item.url);
    setErrorMessage('');
    setItemModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMenu || !itemTitle.trim() || !itemUrl.trim()) return;
    setLoading(true);
    setErrorMessage('');

    try {
      const res = await fetch('/api/admin/menus/items', {
        method: editingItemId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          editingItemId
            ? { id: editingItemId, title: itemTitle.trim(), url: itemUrl.trim() }
            : { menuId: selectedMenu.id, title: itemTitle.trim(), url: itemUrl.trim() }
        ),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save menu item');
      }

      setMenus((prev) =>
        prev.map((m) => {
          if (m.id !== selectedMenu.id) return m;
          if (editingItemId) {
            return {
              ...m,
              items: m.items.map((i) => (i.id === editingItemId ? data.item : i)),
            };
          }
          return { ...m, items: [...m.items, data.item] };
        })
      );

      setItemModalOpen(false);
      router.refresh();
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to save menu item');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteItem = (itemId: string) => {
    if (!selectedMenu) return;
    setConfirmDialog({
      title: 'Remove Menu Item',
      message: 'Are you sure you want to remove this link from the menu?',
      confirmText: 'Remove Link',
      onConfirm: async () => {
        setLoading(true);
        try {
          await fetch(`/api/admin/menus/items?id=${itemId}`, { method: 'DELETE' });
          setMenus((prev) =>
            prev.map((m) =>
              m.id === selectedMenu.id ? { ...m, items: m.items.filter((i) => i.id !== itemId) } : m
            )
          );
          setConfirmDialog(null);
          router.refresh();
        } finally {
          setLoading(false);
        }
      },
    });
  };

  return (
    <div className="space-y-5">
      {/* Compact Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#6d7175]">
          <span className="font-semibold text-[#202223]">{menus.length}</span>{' '}
          {menus.length === 1 ? 'menu' : 'menus'} ·{' '}
          <span className="font-semibold text-[#202223]">{totalItems}</span>{' '}
          {totalItems === 1 ? 'link' : 'links'}
        </p>

        <button
          type="button"
          onClick={openCreateMenu}
          className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold shadow-xs transition-all cursor-pointer"
        >
          Create Menu
        </button>
      </div>

      {menus.length === 0 ? (
        <div className="bg-white p-10 text-center rounded-xl border border-[#e1e3e5] shadow-2xs">
          <MenuIcon className="w-8 h-8 text-neutral-300 mx-auto mb-2.5" />
          <h3 className="text-sm font-semibold text-[#202223]">No menus yet</h3>
          <p className="text-xs text-[#6d7175] mt-1 mb-4">
            Create a navigation menu for your storefront header or footer.
          </p>
          <button
            type="button"
            onClick={openCreateMenu}
            className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold cursor-pointer transition-all"
          >
            Create Menu
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Menus List */}
          <div className="lg:col-span-4 bg-white rounded-xl border border-[#e1e3e5] shadow-2xs overflow-hidden">
            <div className="px-4 py-3 border-b border-[#e1e3e5]">
              <h2 className="text-xs font-semibold text-[#202223]">Navigation Menus</h2>
            </div>

            <div className="divide-y divide-[#f1f2f4]">
              {menus.map((m) => {
                const isSelected = selectedMenu?.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSelectedMenuId(m.id)}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between gap-2 transition-colors cursor-pointer border-l-2 ${
                      isSelected
                        ? 'bg-[#f6f6f7] border-[var(--brand-primary,#1a1a1a)]'
                        : 'bg-white border-transparent hover:bg-[#fafbfb]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#202223] truncate">{m.title}</p>
                      <p className="text-[11px] text-[#6d7175] font-mono truncate">/{m.handle}</p>
                    </div>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#f1f2f4] text-[#4a4a4a] shrink-0">
                      {m.items.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Selected Menu Items */}
          {selectedMenu && (
            <div className="lg:col-span-8 bg-white rounded-xl border border-[#e1e3e5] shadow-2xs overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#e1e3e5] flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-[#202223] truncate">
                    {selectedMenu.title}
                  </h2>
                  <p className="text-[11px] text-[#6d7175] font-mono">/{selectedMenu.handle}</p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={openCreateItem}
                    className="px-4 py-2 bg-white hover:bg-[#f6f6f7] border border-[#c9cccf] text-[#202223] rounded-lg text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                  >
                    Add Menu Item
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditMenu(selectedMenu)}
                    className="p-2 text-[#8c9196] hover:text-[#202223] hover:bg-neutral-100 rounded-lg transition-colors cursor-pointer"
                    title="Edit menu"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  {selectedMenu.handle !== 'main-menu' && menus.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleDeleteMenu(selectedMenu)}
                      className="p-2 text-[#8c9196] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      title="Delete menu"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="divide-y divide-[#f1f2f4]">
                {selectedMenu.items.length === 0 ? (
                  <div className="px-5 py-8 text-center text-xs text-[#6d7175]">
                    No links in this menu yet.{' '}
                    <button
                      type="button"
                      onClick={openCreateItem}
                      className="font-semibold text-[var(--brand-secondary,#0284c7)] hover:underline cursor-pointer"
                    >
                      Add a menu item
                    </button>
                  </div>
                ) : (
                  selectedMenu.items.map((item, idx) => (
                    <div
                      key={item.id}
                      draggable
                      onDragStart={() => setDraggedIndex(idx)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverIndex !== idx) setDragOverIndex(idx);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggedIndex !== null && draggedIndex !== idx) {
                          handleMoveItem(draggedIndex, idx);
                        }
                        setDraggedIndex(null);
                        setDragOverIndex(null);
                      }}
                      onDragEnd={() => {
                        setDraggedIndex(null);
                        setDragOverIndex(null);
                      }}
                      className={`px-5 py-3 flex items-center justify-between gap-4 transition-colors ${
                        draggedIndex === idx
                          ? 'opacity-50 bg-[#f6f6f7]'
                          : dragOverIndex === idx
                            ? 'bg-sky-50/50 border-t-2 border-t-[var(--brand-secondary,#0284c7)]'
                            : 'hover:bg-[#fafbfb]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="text-[#8c9196] hover:text-[#202223] cursor-grab active:cursor-grabbing shrink-0"
                          title="Drag to reorder"
                        >
                          <GripVertical className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-[13px] text-[#202223] truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-[#6d7175] font-mono truncate">
                            {item.url}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditItem(item)}
                          className="p-2 text-[#8c9196] hover:text-[#202223] rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
                          title="Edit link"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        {item.url !== '/' && (
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item.id)}
                            disabled={loading}
                            className="p-2 text-[#8c9196] hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                            title="Remove link"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Menu Modal */}
      {menuModalOpen && (
        <AdminPortal>
          <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleSaveMenu}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <h3 className="text-sm font-bold text-[#202223]">
                  {editingMenuId ? 'Edit Menu' : 'Create Menu'}
                </h3>
                <button
                  type="button"
                  onClick={() => setMenuModalOpen(false)}
                  className="p-1 text-gray-400 hover:text-gray-900 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {errorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
                  {errorMessage}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Menu Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Main Menu, Footer Links"
                  value={menuTitle}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMenuTitle(val);
                    if (!editingMenuId) {
                      setMenuHandle(
                        val
                          .toLowerCase()
                          .trim()
                          .replace(/[^a-z0-9]+/g, '-')
                          .replace(/^-+|-+$/g, '')
                      );
                    }
                  }}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Handle
                </label>
                <input
                  type="text"
                  placeholder="main-menu"
                  value={menuHandle}
                  onChange={(e) => setMenuHandle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-mono text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setMenuModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Saving...' : editingMenuId ? 'Save Menu' : 'Create Menu'}
                </button>
              </div>
            </form>
          </div>
        </AdminPortal>
      )}

      {/* Add / Edit Item Modal */}
      {itemModalOpen && (
        <AdminPortal>
          <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <form
              onSubmit={handleSaveItem}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <h3 className="text-sm font-bold text-[#202223]">
                  {editingItemId ? 'Edit Menu Item' : 'Add Menu Item'}
                </h3>
                <button
                  type="button"
                  onClick={() => setItemModalOpen(false)}
                  className="p-1 text-gray-400 hover:text-gray-900 rounded-lg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {errorMessage && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-700">
                  {errorMessage}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Display Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. New Arrivals"
                  value={itemTitle}
                  onChange={(e) => setItemTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Link URL *
                </label>
                <input
                  type="text"
                  required
                  placeholder="/collections/new-arrivals"
                  value={itemUrl}
                  onChange={(e) => setItemUrl(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-mono text-gray-900 mb-2 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                />

                {/* Quick Preset Buttons */}
                {(collections.length > 0 || pages.length > 0) && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[11px] font-medium text-[#6d7175]">Quick presets</span>
                    <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                      {collections.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            setItemTitle(c.title);
                            setItemUrl(`/collections/${c.handle}`);
                          }}
                          className="px-2.5 py-1 bg-[#f6f6f7] hover:bg-neutral-200 text-[#202223] rounded-md text-[11px] cursor-pointer transition-colors"
                        >
                          Collection: {c.title}
                        </button>
                      ))}
                      {pages.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setItemTitle(p.title);
                            setItemUrl(`/pages/${p.handle}`);
                          }}
                          className="px-2.5 py-1 bg-[#f6f6f7] hover:bg-neutral-200 text-[#202223] rounded-md text-[11px] cursor-pointer transition-colors"
                        >
                          Page: {p.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setItemModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Saving...' : editingItemId ? 'Save Link' : 'Add Link'}
                </button>
              </div>
            </form>
          </div>
        </AdminPortal>
      )}
      <AdminConfirmDialog
        isOpen={!!confirmDialog}
        title={confirmDialog?.title || ''}
        message={confirmDialog?.message || ''}
        confirmText={confirmDialog?.confirmText || 'Delete'}
        loading={loading}
        onConfirm={() => confirmDialog?.onConfirm()}
        onClose={() => setConfirmDialog(null)}
      />
    </div>
  );
}
