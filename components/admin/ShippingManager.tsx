'use client';

import React, { useState } from 'react';
import {
  Truck,
  Plus,
  Trash2,
  Edit2,
  Check,
  Globe,
  MapPin,
  DollarSign,
  Package,
  Layers,
  ArrowRight,
  X,
  Clock,
  ShieldCheck,
  Search,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from 'lucide-react';
import { formatPrice } from '@/lib/utilities';
import { COUNTRIES, CountryOption } from '@/lib/constants/countries';
import { AdminPortal } from './ui/AdminPortal';
import { AdminConfirmDialog } from './ui/AdminConfirmDialog';

interface ShippingZone {
  id: string;
  name: string;
  isActive: boolean;
  locations: Array<{ id: string; countryCode: string; countryName: string; regionCode?: string | null }>;
  methods: Array<{
    id: string;
    name: string;
    type: string;
    description?: string | null;
    deliveryEstimate?: string | null;
    price: number;
    minOrderValue?: number | null;
    maxOrderValue?: number | null;
    sortOrder: number;
    isActive: boolean;
  }>;
}

interface ShippingManagerProps {
  initialZones: ShippingZone[];
}

export default function ShippingManager({ initialZones }: ShippingManagerProps) {
  const [zones, setZones] = useState<ShippingZone[]>(initialZones);
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Zone Modal State
  const [zoneModalOpen, setZoneModalOpen] = useState(false);
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [zoneName, setZoneName] = useState('');
  const [zoneIsActive, setZoneIsActive] = useState(true);
  const [selectedCountries, setSelectedCountries] = useState<Array<{ code: string; name: string }>>([]);
  const [countrySearchQuery, setCountrySearchQuery] = useState('');
  const [expandedZoneLocations, setExpandedZoneLocations] = useState<Record<string, boolean>>({});
  const [zoneModalError, setZoneModalError] = useState<string | null>(null);

  // Method Modal State
  const [methodModalOpen, setMethodModalOpen] = useState(false);
  const [targetZoneIdForMethod, setTargetZoneIdForMethod] = useState<string | null>(null);
  const [editingMethodId, setEditingMethodId] = useState<string | null>(null);
  const [methodName, setMethodName] = useState('');
  const [methodType, setMethodType] = useState('FLAT_RATE');
  const [methodPrice, setMethodPrice] = useState('10.00');
  const [methodEstimate, setMethodEstimate] = useState('3–5 business days');
  const [methodDescription, setMethodDescription] = useState('');
  const [methodMinOrder, setMethodMinOrder] = useState('');
  const [methodModalError, setMethodModalError] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(''), 3000);
  };

  // Toggle Zone Active / Disabled
  const handleToggleZoneActive = async (zoneId: string, nextActive: boolean) => {
    // Optimistic UI update
    setZones((prev) =>
      prev.map((z) => (z.id === zoneId ? { ...z, isActive: nextActive } : z))
    );

    try {
      const res = await fetch(`/api/admin/shipping/zones/${zoneId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Failed to update zone status');
      }
    } catch (err: any) {
      // Revert optimistic update on failure
      setZones((prev) =>
        prev.map((z) => (z.id === zoneId ? { ...z, isActive: !nextActive } : z))
      );
      alert('Failed to update shipping zone status');
    }
  };

  const toggleLocationsExpanded = (zoneId: string) => {
    setExpandedZoneLocations((prev) => ({ ...prev, [zoneId]: !prev[zoneId] }));
  };

  // Map of country code (uppercase) -> zone info for countries in OTHER zones
  const assignedCountriesMap = React.useMemo(() => {
    const map: Record<string, { zoneId: string; zoneName: string }> = {};
    zones.forEach((z) => {
      if (z.id !== editingZoneId) {
        z.locations.forEach((loc) => {
          if (loc.countryCode && loc.countryCode !== '*') {
            map[loc.countryCode.toUpperCase()] = { zoneId: z.id, zoneName: z.name };
          }
        });
      }
    });
    return map;
  }, [zones, editingZoneId]);

  // Filter countries by search query
  const filteredCountries = COUNTRIES.filter((c) => {
    const q = countrySearchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      (c.region && c.region.toLowerCase().includes(q))
    );
  });

  const isCountrySelected = (code: string) => {
    return selectedCountries.some((c) => c.code.toUpperCase() === code.toUpperCase());
  };

  const handleToggleCountry = (country: CountryOption) => {
    const upper = country.code.toUpperCase();
    // Cannot add a country that is already in another shipping zone!
    if (assignedCountriesMap[upper]) {
      return;
    }
    if (isCountrySelected(country.code)) {
      setSelectedCountries((prev) =>
        prev.filter((c) => c.code.toUpperCase() !== upper)
      );
    } else {
      setSelectedCountries((prev) => [
        ...prev,
        { code: country.code, name: country.name },
      ]);
    }
  };

  const handleSelectAllFiltered = () => {
    // Only select countries that are NOT already assigned to another zone!
    const toAdd = filteredCountries.filter(
      (c) => !isCountrySelected(c.code) && !assignedCountriesMap[c.code.toUpperCase()]
    );
    setSelectedCountries((prev) => [
      ...prev,
      ...toAdd.map((c) => ({ code: c.code, name: c.name })),
    ]);
  };

  const handleDeselectAll = () => {
    setSelectedCountries([]);
  };

  // Open Create Zone
  const openCreateZone = () => {
    setEditingZoneId(null);
    setZoneName('');
    setZoneIsActive(true);
    setSelectedCountries([]);
    setCountrySearchQuery('');
    setZoneModalOpen(true);
  };

  // Open Edit Zone
  const openEditZone = (zone: ShippingZone) => {
    setEditingZoneId(zone.id);
    setZoneName(zone.name);
    setZoneIsActive(zone.isActive !== false);
    setSelectedCountries(
      zone.locations.map((loc) => ({
        code: loc.countryCode,
        name: loc.countryName,
      }))
    );
    setCountrySearchQuery('');
    setZoneModalOpen(true);
  };

  // Save Zone
  const handleSaveZone = async (e: React.FormEvent) => {
    e.preventDefault();
    setZoneModalError(null);
    if (!zoneName.trim()) {
      setZoneModalError('Zone name is required.');
      return;
    }
    if (selectedCountries.length === 0) {
      setZoneModalError('Please select at least one country or destination for this shipping zone.');
      return;
    }

    // Verify no conflicting countries already in another zone
    const conflict = selectedCountries.find(
      (c) => assignedCountriesMap[c.code.toUpperCase()]
    );
    if (conflict) {
      const other = assignedCountriesMap[conflict.code.toUpperCase()];
      setZoneModalError(
        `"${conflict.name}" is already assigned to "${other.zoneName}". A country can only belong to one shipping zone.`
      );
      return;
    }
    setLoading(true);

    try {
      const payload = {
        name: zoneName,
        isActive: zoneIsActive,
        locations: selectedCountries.map((c) => ({
          countryCode: c.code,
          countryName: c.name,
        })),
      };

      if (editingZoneId) {
        const res = await fetch(`/api/admin/shipping/zones/${editingZoneId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || data.error) {
          setZoneModalError(data.error || 'Failed to update shipping zone');
          return;
        }
        if (data.zone) {
          setZones((prev) => prev.map((z) => (z.id === editingZoneId ? data.zone : z)));
          showNotification('Shipping zone updated!');
        }
      } else {
        const res = await fetch('/api/admin/shipping/zones', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || data.error) {
          setZoneModalError(data.error || 'Failed to create shipping zone');
          return;
        }
        if (data.zone) {
          setZones((prev) => [...prev, data.zone]);
          showNotification('New shipping zone created!');
        }
      }
      setZoneModalOpen(false);
      setZoneModalError(null);
    } catch (err: any) {
      setZoneModalError(err.message || 'Failed to save shipping zone');
    } finally {
      setLoading(false);
    }
  };

  // Delete Zone
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmText: string;
    onConfirm: () => void;
  } | null>(null);

  const handleDeleteZone = (zoneId: string) => {
    setConfirmDialog({
      title: 'Delete Shipping Zone',
      message: 'Are you sure you want to delete this shipping zone and all its rates? This action cannot be undone.',
      confirmText: 'Delete Zone',
      onConfirm: async () => {
        setLoading(true);
        try {
          await fetch(`/api/admin/shipping/zones/${zoneId}`, { method: 'DELETE' });
          setZones((prev) => prev.filter((z) => z.id !== zoneId));
          setConfirmDialog(null);
          showNotification('Shipping zone deleted.');
        } catch (e) {
          setConfirmDialog(null);
        } finally {
          setLoading(false);
        }
      },
    });
  };

  // Open Create Method
  const openCreateMethod = (zoneId: string) => {
    setTargetZoneIdForMethod(zoneId);
    setEditingMethodId(null);
    setMethodName('Standard Ground Delivery');
    setMethodType('FLAT_RATE');
    setMethodPrice('10.00');
    setMethodEstimate('3–5 business days');
    setMethodDescription('Doorstep tracked courier delivery');
    setMethodMinOrder('');
    setMethodModalError(null);
    setMethodModalOpen(true);
  };

  // Open Edit Method
  const openEditMethod = (zoneId: string, method: any) => {
    setTargetZoneIdForMethod(zoneId);
    setEditingMethodId(method.id);
    setMethodName(method.name);
    setMethodType(method.type);
    setMethodPrice(method.price.toString());
    setMethodEstimate(method.deliveryEstimate || '');
    setMethodDescription(method.description || '');
    setMethodMinOrder(
      method.minOrderValue !== undefined && method.minOrderValue !== null
        ? method.minOrderValue.toString()
        : ''
    );
    setMethodModalError(null);
    setMethodModalOpen(true);
  };

  // Save Method
  const handleSaveMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetZoneIdForMethod) return;
    setMethodModalError(null);

    if (!methodName.trim()) {
      setMethodModalError('Method name is required.');
      return;
    }

    setLoading(true);

    try {
      const payload = {
        zoneId: targetZoneIdForMethod,
        name: methodName,
        type: methodType,
        price: parseFloat(methodPrice) || 0,
        deliveryEstimate: methodEstimate,
        description: methodDescription,
        minOrderValue:
          methodMinOrder && methodMinOrder.trim() !== '' && !isNaN(parseFloat(methodMinOrder))
            ? parseFloat(methodMinOrder)
            : null,
      };

      if (editingMethodId) {
        const res = await fetch(`/api/admin/shipping/methods/${editingMethodId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || data.error) {
          setMethodModalError(data.error || 'Failed to update shipping method');
          return;
        }
        if (data.method) {
          setZones((prev) =>
            prev.map((z) => {
              if (z.id !== targetZoneIdForMethod) return z;
              return {
                ...z,
                methods: z.methods.map((m) => (m.id === editingMethodId ? data.method : m)),
              };
            })
          );
          showNotification('Shipping method updated!');
        }
      } else {
        const res = await fetch('/api/admin/shipping/methods', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok || data.error) {
          setMethodModalError(data.error || 'Failed to create shipping method');
          return;
        }
        if (data.method) {
          setZones((prev) =>
            prev.map((z) => {
              if (z.id !== targetZoneIdForMethod) return z;
              return {
                ...z,
                methods: [...z.methods, data.method],
              };
            })
          );
          showNotification('Shipping method added to zone!');
        }
      }
      setMethodModalOpen(false);
      setMethodModalError(null);
    } catch (err: any) {
      setMethodModalError(err.message || 'Failed to save shipping rate');
    } finally {
      setLoading(false);
    }
  };

  // Delete Method
  const handleDeleteMethod = (zoneId: string, methodId: string) => {
    setConfirmDialog({
      title: 'Remove Shipping Rate',
      message: 'Are you sure you want to remove this shipping rate from the zone?',
      confirmText: 'Remove Rate',
      onConfirm: async () => {
        setLoading(true);
        try {
          await fetch(`/api/admin/shipping/methods/${methodId}`, { method: 'DELETE' });
          setZones((prev) =>
            prev.map((z) => {
              if (z.id !== zoneId) return z;
              return {
                ...z,
                methods: z.methods.filter((m) => m.id !== methodId),
              };
            })
          );
          setConfirmDialog(null);
          showNotification('Shipping rate removed.');
        } catch (e) {
          setConfirmDialog(null);
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const totalRates = zones.reduce((acc, z) => acc + z.methods.length, 0);

  return (
    <div className="w-full space-y-5">
      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#6d7175]">
          <span className="font-semibold text-[#202223]">{zones.length}</span>{' '}
          {zones.length === 1 ? 'shipping zone' : 'shipping zones'} ·{' '}
          <span className="font-semibold text-[#202223]">{totalRates}</span>{' '}
          {totalRates === 1 ? 'rate' : 'rates'}
        </p>

        <button
          type="button"
          onClick={openCreateZone}
          className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold shadow-xs transition-all cursor-pointer"
        >
          Add Shipping Zone
        </button>
      </div>

      {successMessage && (
        <div className="px-4 py-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl flex items-center gap-2 animate-in fade-in">
          <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Shipping Zones List */}
      <div className="space-y-4">
        {zones.length === 0 ? (
          <div className="bg-white p-10 text-center rounded-xl border border-[#e1e3e5] shadow-2xs">
            <Truck className="w-8 h-8 text-neutral-300 mx-auto mb-2.5" />
            <h3 className="text-sm font-semibold text-[#202223]">No shipping zones yet</h3>
            <p className="text-xs text-[#6d7175] mt-1 mb-4">
              Add a shipping zone to configure delivery rates at checkout.
            </p>
            <button
              type="button"
              onClick={openCreateZone}
              className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold cursor-pointer transition-all"
            >
              Create Shipping Zone
            </button>
          </div>
        ) : (
          zones.map((zone) => {
            const isZoneActive = zone.isActive !== false;
            const isExpanded = !!expandedZoneLocations[zone.id];
            const displayLocations = isExpanded ? zone.locations : zone.locations.slice(0, 4);
            const remainingCount = zone.locations.length - 4;

            return (
              <div
                key={zone.id}
                className={`bg-white rounded-xl border border-[#e1e3e5] shadow-2xs overflow-hidden transition-opacity ${
                  isZoneActive ? '' : 'opacity-75'
                }`}
              >
                {/* Zone Header */}
                <div className="px-5 py-3.5 border-b border-[#e1e3e5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
                        isZoneActive
                          ? 'bg-[#f6f6f7] border-[#e1e3e5] text-[var(--brand-secondary,#0284c7)]'
                          : 'bg-neutral-50 border-neutral-200 text-neutral-400'
                      }`}
                    >
                      <Globe className="w-4 h-4" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-sm font-semibold text-[#202223] truncate">
                          {zone.name}
                        </h2>
                        <span className="text-[11px] font-medium text-[#6d7175]">
                          {zone.methods.length} {zone.methods.length === 1 ? 'rate' : 'rates'}
                        </span>
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-[#6d7175]">
                        <span>
                          {displayLocations
                            .map((loc) => `${loc.countryName} (${loc.countryCode})`)
                            .join(', ')}
                        </span>
                        {remainingCount > 0 && !isExpanded && (
                          <button
                            type="button"
                            onClick={() => toggleLocationsExpanded(zone.id)}
                            className="font-medium text-[var(--brand-secondary,#0284c7)] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                          >
                            <span>+{remainingCount} more</span>
                            <ChevronDown className="w-3 h-3" />
                          </button>
                        )}
                        {isExpanded && remainingCount > 0 && (
                          <button
                            type="button"
                            onClick={() => toggleLocationsExpanded(zone.id)}
                            className="font-medium text-[#6d7175] hover:text-[#202223] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                          >
                            <span>Show less</span>
                            <ChevronUp className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => handleToggleZoneActive(zone.id, !isZoneActive)}
                      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        isZoneActive
                          ? 'bg-[var(--brand-secondary,#0284c7)]'
                          : 'bg-[#c9cccf]'
                      }`}
                      role="switch"
                      aria-checked={isZoneActive}
                      title={isZoneActive ? 'Disable zone' : 'Enable zone'}
                    >
                      <span
                        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                          isZoneActive ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => openCreateMethod(zone.id)}
                      className="px-4 py-2 bg-white hover:bg-[#f6f6f7] border border-[#c9cccf] rounded-lg text-xs font-semibold text-[#202223] transition-colors cursor-pointer shadow-2xs"
                    >
                      Add Rate
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditZone(zone)}
                      className="p-2 text-[#8c9196] hover:text-[#202223] hover:bg-neutral-100 rounded-lg transition-colors cursor-pointer"
                      title="Edit zone"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteZone(zone.id)}
                      className="p-2 text-[#8c9196] hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      title="Delete zone"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Shipping Rates List */}
                <div className="divide-y divide-[#f1f2f4]">
                  {zone.methods.length === 0 ? (
                    <div className="px-5 py-6 text-center text-xs text-[#6d7175]">
                      No rates in this zone yet.{' '}
                      <button
                        type="button"
                        onClick={() => openCreateMethod(zone.id)}
                        className="font-semibold text-[var(--brand-secondary,#0284c7)] hover:underline cursor-pointer"
                      >
                        Add a rate
                      </button>
                    </div>
                  ) : (
                    zone.methods.map((method) => {
                      const isFree = method.type === 'FREE_SHIPPING' || method.price === 0;
                      const typeLabel =
                        method.type === 'FREE_SHIPPING'
                          ? 'Free Shipping'
                          : method.type === 'LOCAL_PICKUP'
                            ? 'Local Pickup'
                            : 'Flat Rate';

                      const metaParts: string[] = [];
                      if (method.description) metaParts.push(method.description);
                      if (method.deliveryEstimate) metaParts.push(method.deliveryEstimate);
                      if (
                        method.minOrderValue !== null &&
                        method.minOrderValue !== undefined &&
                        Number(method.minOrderValue) > 0
                      ) {
                        metaParts.push(`Min order ${formatPrice(Number(method.minOrderValue))}`);
                      }

                      return (
                        <div
                          key={method.id}
                          className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#fafbfb] transition-colors"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-[#202223] text-[13px] truncate">
                                {method.name}
                              </span>
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#f1f2f4] text-[#4a4a4a]">
                                {typeLabel}
                              </span>
                            </div>

                            {metaParts.length > 0 && (
                              <p className="text-[11px] text-[#6d7175] truncate mt-0.5">
                                {metaParts.join(' · ')}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span
                              className={`text-[13px] font-semibold tabular-nums ${
                                isFree ? 'text-[var(--brand-secondary,#0284c7)]' : 'text-[#202223]'
                              }`}
                            >
                              {isFree ? 'Free' : formatPrice(method.price)}
                            </span>

                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                onClick={() => openEditMethod(zone.id, method)}
                                className="p-2 text-[#8c9196] hover:text-[#202223] rounded-lg hover:bg-neutral-100 transition-colors cursor-pointer"
                                title="Edit rate"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteMethod(zone.id, method.id)}
                                className="p-2 text-[#8c9196] hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                                title="Delete rate"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* ZONE MODAL */}
      {zoneModalOpen && (
        <AdminPortal>
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <form
              onSubmit={handleSaveZone}
              className="bg-white rounded-2xl max-w-xl w-full shadow-2xl p-6 space-y-4 max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-150"
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 shrink-0">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-gray-900">
                    {editingZoneId ? 'Edit Shipping Zone' : 'Create Shipping Zone'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setZoneModalOpen(false)}
                  className="text-gray-400 hover:text-gray-900 p-1"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-4 overflow-y-auto flex-1 px-1 scrollbar-thin">
                {zoneModalError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex gap-2.5 items-start font-medium animate-in fade-in duration-150">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span className="flex-1">{zoneModalError}</span>
                  </div>
                )}
                {/* Zone Name */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Zone Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={zoneName}
                    onChange={(e) => setZoneName(e.target.value)}
                    placeholder="e.g. Domestic United States, European Union, Pakistan National, Global"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                  />
                </div>

                {/* Zone Active Toggle */}
                <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl flex items-center justify-between">
                  <div>
                    <label className="text-xs font-bold text-gray-900 block cursor-pointer">
                      Enable Shipping Zone (Active)
                    </label>
                    <p className="text-[11px] text-gray-500">
                      When active, customers in these destinations will see and receive delivery rates at checkout.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={zoneIsActive}
                    onChange={(e) => setZoneIsActive(e.target.checked)}
                    className="w-4 h-4 rounded text-[var(--brand-secondary,#0284c7)] focus:ring-[var(--brand-secondary,#0284c7)] border-gray-300 accent-[var(--brand-secondary,#0284c7)] cursor-pointer"
                  />
                </div>

                {/* Country Selection with Search & Select All */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="text-xs font-bold text-gray-900 block">
                        Target Countries &amp; Destinations *
                      </label>
                      <span className="text-[11px] text-gray-500">
                        Select all countries and regions that belong to this shipping zone.
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      {selectedCountries.length} selected
                    </span>
                  </div>

                  {/* Country Search Bar */}
                  <div className="relative">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={countrySearchQuery}
                      onChange={(e) => setCountrySearchQuery(e.target.value)}
                      placeholder="Search countries (e.g. United Kingdom, Pakistan, France, Canada)..."
                      className="w-full pl-9 pr-8 py-2 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                    />
                    {countrySearchQuery && (
                      <button
                        type="button"
                        onClick={() => setCountrySearchQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Quick Selection Action Buttons */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] pt-1">
                    <button
                      type="button"
                      onClick={handleSelectAllFiltered}
                      className="px-2.5 py-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium transition-colors cursor-pointer"
                    >
                      Select All Available {countrySearchQuery ? 'Filtered' : ''}
                    </button>
                    <button
                      type="button"
                      onClick={handleDeselectAll}
                      className="px-2.5 py-1 rounded-md bg-gray-100 hover:bg-gray-200 text-gray-600 font-medium transition-colors ml-auto cursor-pointer"
                    >
                      Clear All
                    </button>
                  </div>

                  {/* Selected Countries Chips Preview */}
                  {selectedCountries.length > 0 && (
                    <div className="flex flex-wrap gap-1 p-2 bg-gray-50 border border-gray-200 rounded-lg max-h-24 overflow-y-auto scrollbar-thin">
                      {selectedCountries.map((c) => (
                        <span
                          key={c.code}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-gray-200 text-[10px] font-medium text-gray-800 shadow-2xs"
                        >
                          <span>{c.name}</span>
                          <button
                            type="button"
                            onClick={() => handleToggleCountry(c as any)}
                            className="text-gray-400 hover:text-red-500 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Countries List with Checkboxes */}
                  <div className="border border-gray-200 rounded-xl divide-y divide-gray-100 max-h-56 overflow-y-auto scrollbar-thin bg-white">
                    {filteredCountries.length === 0 ? (
                      <div className="p-4 text-center text-xs text-gray-400">
                        No countries match &quot;{countrySearchQuery}&quot;
                      </div>
                    ) : (
                      filteredCountries.map((country) => {
                        const isSelected = isCountrySelected(country.code);
                        const assigned = assignedCountriesMap[country.code.toUpperCase()];
                        const isAlreadyAssigned = Boolean(assigned);

                        return (
                          <div
                            key={country.code}
                            onClick={() => {
                              if (!isAlreadyAssigned) {
                                handleToggleCountry(country);
                              }
                            }}
                            className={`p-2.5 flex items-center justify-between text-xs select-none transition-colors ${isAlreadyAssigned
                              ? 'bg-gray-50/80 opacity-60 cursor-not-allowed'
                              : isSelected
                                ? 'bg-emerald-50/70 hover:bg-emerald-50 cursor-pointer'
                                : 'hover:bg-gray-50 cursor-pointer'
                              }`}
                            title={
                              isAlreadyAssigned
                                ? `${country.name} is already assigned to zone "${assigned.zoneName}"`
                                : undefined
                            }
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                disabled={isAlreadyAssigned}
                                onChange={() => { }}
                                className="w-4 h-4 rounded text-[var(--brand-secondary,#0284c7)] focus:ring-[var(--brand-secondary,#0284c7)] border-gray-300 accent-[var(--brand-secondary,#0284c7)] disabled:opacity-40 pointer-events-none"
                              />
                              <span className="text-[10px] font-mono font-bold text-gray-500 w-6">
                                {country.code}
                              </span>
                              <span
                                className={`truncate font-medium ${isAlreadyAssigned
                                  ? 'text-gray-400'
                                  : isSelected
                                    ? 'text-emerald-950 font-semibold'
                                    : 'text-gray-800'
                                  }`}
                              >
                                {country.name}
                              </span>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 ml-2">
                              {isAlreadyAssigned ? (
                                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-gray-200 text-gray-600 border border-gray-300">
                                  In &ldquo;{assigned.zoneName}&rdquo;
                                </span>
                              ) : country.region ? (
                                <span className="text-[10px] text-gray-400 font-normal">
                                  {country.region}
                                </span>
                              ) : null}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 flex justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setZoneModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading || selectedCountries.length === 0}
                  className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold disabled:opacity-50 cursor-pointer transition-all"
                >
                  Save Zone
                </button>
              </div>
            </form>
          </div>
        </AdminPortal>
      )}

      {/* METHOD MODAL */}
      {methodModalOpen && (
        <AdminPortal>
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
            <form
              onSubmit={handleSaveMethod}
              className="bg-white rounded-2xl max-w-lg w-full shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <h3 className="text-sm font-bold text-gray-900">
                  {editingMethodId ? 'Edit Shipping Rate / Method' : 'Add Shipping Rate to Zone'}
                </h3>
                <button
                  type="button"
                  onClick={() => setMethodModalOpen(false)}
                  className="text-gray-400 hover:text-gray-900"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {methodModalError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex gap-2.5 items-start font-medium animate-in fade-in duration-150">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span className="flex-1">{methodModalError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Method Name *</label>
                <input
                  type="text"
                  required
                  value={methodName}
                  onChange={(e) => setMethodName(e.target.value)}
                  placeholder="e.g. Standard Ground, Insured Air Courier, TCS Express"
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Rate Type</label>
                  <div className="relative">
                    <select
                      value={methodType}
                      onChange={(e) => {
                        setMethodType(e.target.value);
                        if (e.target.value === 'FREE_SHIPPING' || e.target.value === 'LOCAL_PICKUP') {
                          setMethodPrice('0.00');
                        }
                      }}
                      className="w-full appearance-none pl-3 pr-9 py-2 border border-gray-200 rounded-lg text-xs font-medium text-gray-900 bg-white focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                    >
                      <option value="FLAT_RATE">Flat Rate</option>
                      <option value="FREE_SHIPPING">Free Shipping</option>
                      <option value="PRICE_BASED">Price-Based Tier</option>
                      <option value="LOCAL_PICKUP">Local Studio Pickup</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-gray-400 pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Price ($) *</label>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={methodPrice}
                    onChange={(e) => setMethodPrice(e.target.value)}
                    placeholder="10.00"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-900 font-bold focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Estimated Delivery Time
                  </label>
                  <input
                    type="text"
                    value={methodEstimate}
                    onChange={(e) => setMethodEstimate(e.target.value)}
                    placeholder="e.g. 2–3 business days"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Min Order Subtotal for Eligibility ($)
                  </label>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={methodMinOrder}
                    onChange={(e) => setMethodMinOrder(e.target.value)}
                    placeholder="e.g. 75 or 150"
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                  />
                  <p className="text-[11px] text-gray-400 mt-1">
                    Orders must meet this subtotal to qualify. Leave empty for no minimum.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Customer Description
                </label>
                <textarea
                  rows={2}
                  value={methodDescription}
                  onChange={(e) => setMethodDescription(e.target.value)}
                  placeholder="Brief delivery explanation shown at checkout..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-900"
                />
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMethodModalOpen(false)}
                  className="px-4 py-2 border border-gray-200 rounded-lg text-xs font-medium text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold disabled:opacity-50 cursor-pointer transition-all"
                >
                  Save Rate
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
