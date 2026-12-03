'use client';

import React, { useState } from 'react';
import { MapPin, Plus, Pencil, Trash2, ChevronDown } from 'lucide-react';
import { COUNTRIES } from '@/lib/constants/countries';
import {
  AdminModal,
  AdminConfirmDialog,
  AdminInput,
  AdminFormField,
  useAdminToast,
} from './ui';

export interface LocationItem {
  id: string;
  name: string;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  isDefault: boolean;
  isActive: boolean;
}

interface LocationsManagerProps {
  initialLocations: LocationItem[];
  defaultCountry?: string;
}

export default function LocationsManager({
  initialLocations,
  defaultCountry = 'United States',
}: LocationsManagerProps) {
  const { showToast } = useAdminToast();
  const [locations, setLocations] = useState<LocationItem[]>(initialLocations);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<LocationItem | null>(null);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<LocationItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const openCreateModal = () => {
    setEditing(null);
    setName('');
    setAddress('');
    setCity('');
    setCountry(defaultCountry || 'United States');
    setIsDefault(locations.length === 0);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEditModal = (loc: LocationItem) => {
    setEditing(loc);
    setName(loc.name);
    setAddress(loc.address || '');
    setCity(loc.city || '');
    setCountry(loc.country || '');
    setIsDefault(loc.isDefault);
    setIsActive(loc.isActive);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        ...(editing ? { id: editing.id } : {}),
        name: name.trim(),
        address: address.trim() || null,
        city: city.trim() || null,
        country: country.trim() || null,
        isDefault,
        isActive,
      };
      const res = await fetch('/api/admin/locations', {
        method: editing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save location');
      }

      if (editing) {
        setLocations((prev) =>
          prev.map((l) => {
            if (l.id === editing.id) return data.location;
            return isDefault ? { ...l, isDefault: false } : l;
          })
        );
        showToast('Location updated', 'success');
      } else {
        setLocations((prev) => {
          const base = isDefault ? prev.map((l) => ({ ...l, isDefault: false })) : prev;
          return [...base, data.location];
        });
        showToast('Location added', 'success');
      }
      setModalOpen(false);
    } catch (err: any) {
      showToast(err.message || 'Error saving location', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (loc: LocationItem) => {
    setTogglingId(loc.id);
    try {
      const res = await fetch('/api/admin/locations', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: loc.id, isActive: !loc.isActive }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to update status');
      setLocations((prev) => prev.map((l) => (l.id === loc.id ? data.location : l)));
      showToast(data.location.isActive ? 'Location activated' : 'Location deactivated', 'success');
    } catch (err: any) {
      showToast(err.message || 'Failed to update status', 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/locations?id=${deleteTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error('Failed to delete location');
      setLocations((prev) => prev.filter((l) => l.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast('Location deleted', 'delete');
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
            <h2 className="text-sm font-semibold text-[#202223]">Inventory Locations</h2>
            <p className="text-xs text-[#6d7175] mt-0.5">
              Manage warehouses, retail stores, and fulfillment locations where you stock inventory.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-xl text-xs font-semibold shadow-xs transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add location</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#f1f2f4] text-[11px] font-semibold text-[#6d7175] bg-[#fafbfb]">
                <th className="py-2.5 pl-5 pr-3">Location</th>
                <th className="py-2.5 px-3">Address</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 pr-5 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f1f2f4] text-xs">
              {locations.map((loc) => (
                <tr key={loc.id} className="hover:bg-[#f6f6f7] transition-colors">
                  <td className="py-3 pl-5 pr-3">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-[#6d7175] shrink-0" />
                      <span className="font-semibold text-[#202223]">{loc.name}</span>
                      {loc.isDefault && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-[#f1f2f4] text-[#4a4a4a]">
                          Default
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-[#6d7175]">
                    {[loc.address, loc.city, loc.country].filter(Boolean).join(', ') || '—'}
                  </td>
                  <td className="py-3 px-3">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={loc.isActive}
                      disabled={togglingId === loc.id}
                      onClick={() => handleToggleActive(loc)}
                      className="inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <span
                        className="relative inline-flex h-5 w-9 shrink-0 rounded-full border-2 border-transparent transition-colors"
                        style={{
                          backgroundColor: loc.isActive
                            ? 'var(--brand-primary, #1a1a1a)'
                            : '#d2d5d8',
                        }}
                      >
                        <span
                          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                            loc.isActive ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </span>
                      <span className="text-xs font-medium text-[#202223]">
                        {loc.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </button>
                  </td>
                  <td className="py-3 pr-5 pl-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(loc)}
                        title="Edit location"
                        className="p-1.5 rounded-lg text-[#6d7175] hover:text-[#202223] hover:bg-[#e4e5e7]/60 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {!loc.isDefault && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(loc)}
                          title="Delete location"
                          className="p-1.5 rounded-lg text-[#6d7175] hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AdminModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit location' : 'Add location'}
        subtitle="Locations let you track and manage inventory across warehouses or stores."
        size="sm"
        footer={
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-3.5 py-2 rounded-xl border border-[#c9cccf] bg-white hover:bg-[#f6f6f7] text-xs font-semibold text-[#202223] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="location-form"
              disabled={saving || !name.trim()}
              className="px-4 py-2 rounded-xl bg-[#1a1a1a] hover:opacity-90 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving...' : editing ? 'Save changes' : 'Add location'}
            </button>
          </div>
        }
      >
        <form id="location-form" onSubmit={handleSave} className="space-y-3.5">
          <AdminFormField label="Location name" required>
            <AdminInput
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Main Warehouse, Downtown Store"
              autoFocus
              required
            />
          </AdminFormField>
          <AdminFormField label="Address" optional>
            <AdminInput
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street address"
            />
          </AdminFormField>
          <div className="grid grid-cols-2 gap-3">
            <AdminFormField label="City" optional>
              <AdminInput value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" />
            </AdminFormField>
            <AdminFormField label="Country" optional>
              <div className="relative">
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full appearance-none bg-white border border-[#c9cccf] rounded-lg pl-3 pr-9 py-2 text-xs text-[#202223] focus:outline-none focus:border-[#1a1a1a] cursor-pointer"
                >
                  <option value="">Select country</option>
                  {COUNTRIES.map((c) => (
                    <option key={c.code} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-[#6d7175] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </AdminFormField>
          </div>
          <label className="flex items-center gap-2 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
              className="w-4 h-4 rounded accent-[#1a1a1a] cursor-pointer"
            />
            <span className="text-xs font-medium text-[#202223]">Default location</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded accent-[#1a1a1a] cursor-pointer"
            />
            <span className="text-xs font-medium text-[#202223]">Active (fulfill orders from this location)</span>
          </label>
        </form>
      </AdminModal>

      <AdminConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete location"
        message={`Delete "${deleteTarget?.name}"? Inventory levels stored at this location will be removed.`}
        confirmText="Delete"
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
