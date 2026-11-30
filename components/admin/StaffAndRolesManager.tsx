'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  UserPlus,
  Users,
  Key,
  Lock,
  Mail,
  Copy,
  Check,
  Edit2,
  Trash2,
  RotateCw,
  Power,
  AlertCircle,
  CheckCircle2,
  X,
  Search,
  ExternalLink,
  Shield,
  Layers,
  ChevronRight,
  ChevronDown,
  Filter,
  Info,
} from 'lucide-react';
import { formatDate } from '@/lib/utilities';
import { ADMIN_MODULES } from '@/lib/auth/permissions';
import { AdminPortal } from './ui/AdminPortal';

export interface StaffUserItem {
  id: string;
  name: string;
  email: string;
  role: { id: string; name: string; description?: string | null; isSystem: boolean };
  roleId: string;
  avatar?: string | null;
  isActive: boolean;
  isSuperAdmin: boolean;
  emailVerified: boolean;
  invitationStatus: string; // 'PENDING' | 'ACCEPTED' | 'REVOKED'
  lastLoginAt?: string | null;
  createdAt: string;
}

export interface RoleItem {
  id: string;
  name: string;
  description?: string | null;
  isSystem: boolean;
  usersCount: number;
  permissions: string[];
  createdAt: string;
  updatedAt: string;
}

interface StaffAndRolesManagerProps {
  initialStaff: StaffUserItem[];
  initialRoles: RoleItem[];
  currentUserEmail?: string;
  isSuperAdminUser?: boolean;
}

export default function StaffAndRolesManager({
  initialStaff,
  initialRoles,
  currentUserEmail,
  isSuperAdminUser = true,
}: StaffAndRolesManagerProps) {
  const [activeTab, setActiveTab] = useState<'staff' | 'roles'>('staff');
  const [staffList, setStaffList] = useState<StaffUserItem[]>(initialStaff);
  const [rolesList, setRolesList] = useState<RoleItem[]>(initialRoles);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);

  // Toast / notification
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  // Modals state
  const [addStaffOpen, setAddStaffOpen] = useState(false);
  const [inviteResult, setInviteResult] = useState<{ actionUrl?: string; token?: string; email?: string } | null>(null);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffRoleId, setNewStaffRoleId] = useState(rolesList[1]?.id || rolesList[0]?.id || '');
  const [inviteModalError, setInviteModalError] = useState<string | null>(null);
  const [inviteFieldErrors, setInviteFieldErrors] = useState<{ name?: string; email?: string }>({});

  // Edit Staff Modal
  const [editStaffModal, setEditStaffModal] = useState<StaffUserItem | null>(null);
  const [editStaffName, setEditStaffName] = useState('');
  const [editStaffRoleId, setEditStaffRoleId] = useState('');
  const [editStaffError, setEditStaffError] = useState<string | null>(null);

  // Role Edit / Create Modal
  const [roleModalOpen, setRoleModalOpen] = useState(false);
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [roleName, setRoleName] = useState('');
  const [roleDescription, setRoleDescription] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [roleModalError, setRoleModalError] = useState<string | null>(null);

  // Confirmation Modal
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    confirmText: string;
    onConfirm: () => void;
  } | null>(null);

  // Filter staff by search term
  const filteredStaff = staffList.filter((s) => {
    const term = searchTerm.toLowerCase();
    return s.name.toLowerCase().includes(term) || s.email.toLowerCase().includes(term) || s.role.name.toLowerCase().includes(term);
  });

  // Handle Add Staff
  const handleAddStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInviteModalError(null);
    setInviteFieldErrors({});

    const fieldErrs: { name?: string; email?: string } = {};
    if (!newStaffName.trim()) {
      fieldErrs.name = 'Full Name is required.';
    }
    if (!newStaffEmail.trim()) {
      fieldErrs.email = 'Email Address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newStaffEmail.trim())) {
      fieldErrs.email = 'Please enter a valid email address.';
    }

    if (Object.keys(fieldErrs).length > 0) {
      setInviteFieldErrors(fieldErrs);
      setInviteModalError('Please check the required fields below.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newStaffName.trim(),
          email: newStaffEmail.trim(),
          roleId: newStaffRoleId,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to invite staff member');

      setStaffList((prev) => [data.user, ...prev]);
      setInviteResult({
        actionUrl: data.actionUrl,
        token: data.invitationToken,
        email: newStaffEmail.trim(),
      });
      showNotification(`Invitation sent to ${newStaffEmail.trim()}`);
      setNewStaffName('');
      setNewStaffEmail('');
      setInviteModalError(null);
      setInviteFieldErrors({});
    } catch (err: any) {
      const msg = err.message || 'Failed to invite staff member';
      setInviteModalError(msg);
      if (msg.toLowerCase().includes('email') || msg.toLowerCase().includes('exists')) {
        setInviteFieldErrors({ email: msg });
      }
    } finally {
      setLoading(false);
    }
  };

  // Resend Invite
  const handleResendInvite = async (userId: string, email: string) => {
    try {
      const res = await fetch(`/api/admin/staff/${userId}/resend-invite`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to resend invitation');

      showNotification(`Invitation re-sent to ${email}`);
      if (data.actionUrl) {
        setInviteResult({
          actionUrl: data.actionUrl,
          token: data.invitationToken,
          email,
        });
      }
    } catch (err: any) {
      showNotification(err.message, 'error');
    }
  };

  // Toggle Staff Active
  const handleToggleActive = async (user: StaffUserItem) => {
    try {
      const res = await fetch(`/api/admin/staff/${user.id}/toggle-active`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update account status');

      setStaffList((prev) =>
        prev.map((s) => (s.id === user.id ? { ...s, isActive: data.isActive } : s))
      );
      showNotification(`Staff account ${data.isActive ? 'activated' : 'deactivated'}.`);
    } catch (err: any) {
      showNotification(err.message, 'error');
    }
  };

  // Delete Staff
  const handleDeleteStaff = (user: StaffUserItem) => {
    setConfirmDialog({
      title: 'Remove Staff Member',
      message: `Are you sure you want to permanently remove ${user.name} (${user.email})? They will immediately lose access to the Admin Panel.`,
      confirmText: 'Remove Staff',
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/admin/staff/${user.id}`, { method: 'DELETE' });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to delete staff');

          setStaffList((prev) => prev.filter((s) => s.id !== user.id));
          showNotification('Staff member removed successfully.');
        } catch (err: any) {
          showNotification(err.message, 'error');
        } finally {
          setConfirmDialog(null);
        }
      },
    });
  };

  // Open Edit Staff Modal
  const openEditStaff = (user: StaffUserItem) => {
    setEditStaffModal(user);
    setEditStaffName(user.name);
    setEditStaffRoleId(user.roleId);
    setEditStaffError(null);
  };

  const handleSaveStaffEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editStaffModal) return;
    setEditStaffError(null);

    if (!editStaffName.trim()) {
      setEditStaffError('Full Name is required.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/admin/staff/${editStaffModal.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editStaffName.trim(),
          roleId: editStaffRoleId,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update staff member');

      setStaffList((prev) =>
        prev.map((s) => (s.id === editStaffModal.id ? data.user : s))
      );
      showNotification('Staff details updated successfully.');
      setEditStaffModal(null);
      setEditStaffError(null);
    } catch (err: any) {
      setEditStaffError(err.message || 'Failed to update staff member');
    } finally {
      setLoading(false);
    }
  };

  // Open Create Role Modal
  const openCreateRole = () => {
    setEditingRoleId(null);
    setRoleName('');
    setRoleDescription('');
    setSelectedPermissions([]);
    setRoleModalError(null);
    setRoleModalOpen(true);
  };

  // Open Edit Role Modal
  const openEditRole = (role: RoleItem) => {
    setEditingRoleId(role.id);
    setRoleName(role.name);
    setRoleDescription(role.description || '');
    setSelectedPermissions(role.permissions || []);
    setRoleModalError(null);
    setRoleModalOpen(true);
  };

  // Duplicate Role
  const handleDuplicateRole = async (role: RoleItem) => {
    try {
      const res = await fetch(`/api/admin/roles/${role.id}/duplicate`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to duplicate role');

      // Refresh roles
      const refRes = await fetch('/api/admin/roles');
      const refData = await refRes.json();
      if (refData.roles) setRolesList(refData.roles);

      showNotification(`Duplicated role as "${data.role.name}"`);
    } catch (err: any) {
      showNotification(err.message, 'error');
    }
  };

  // Delete Role
  const handleDeleteRole = (role: RoleItem) => {
    setConfirmDialog({
      title: 'Delete Role',
      message: `Are you sure you want to delete "${role.name}"? This action cannot be undone.`,
      confirmText: 'Delete Role',
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/admin/roles/${role.id}`, { method: 'DELETE' });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Failed to delete role');

          setRolesList((prev) => prev.filter((r) => r.id !== role.id));
          showNotification(`Role "${role.name}" deleted.`);
        } catch (err: any) {
          showNotification(err.message, 'error');
        } finally {
          setConfirmDialog(null);
        }
      },
    });
  };

  // Save Role (Create or Edit)
  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoleModalError(null);
    if (!roleName.trim()) {
      setRoleModalError('Role name is required.');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: roleName.trim(),
        description: roleDescription.trim(),
        permissionCodes: selectedPermissions,
      };

      let res;
      if (editingRoleId) {
        res = await fetch(`/api/admin/roles/${editingRoleId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch('/api/admin/roles', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save role');

      // Refresh roles list
      const refRes = await fetch('/api/admin/roles');
      const refData = await refRes.json();
      if (refData.roles) setRolesList(refData.roles);

      showNotification(editingRoleId ? 'Role updated successfully!' : 'New role created!');
      setRoleModalOpen(false);
      setRoleModalError(null);
    } catch (err: any) {
      setRoleModalError(err.message || 'Failed to save role');
    } finally {
      setLoading(false);
    }
  };

  // Permission selection toggle
  const togglePermission = (code: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  };

  // Module row toggle
  const toggleModulePermissions = (moduleName: string, actions: string[]) => {
    const codes = actions.map((a) => `${moduleName}:${a}`);
    const allSelected = codes.every((c) => selectedPermissions.includes(c));

    if (allSelected) {
      setSelectedPermissions((prev) => prev.filter((c) => !codes.includes(c)));
    } else {
      setSelectedPermissions((prev) => Array.from(new Set([...prev, ...codes])));
    }
  };

  // Select all permissions
  const selectAllPermissions = () => {
    const allCodes: string[] = [];
    ADMIN_MODULES.forEach((mod) => {
      mod.supportedActions.forEach((act) => {
        allCodes.push(`${mod.module}:${act}`);
      });
    });
    setSelectedPermissions(allCodes);
  };

  // Select read-only permissions
  const selectReadOnlyPermissions = () => {
    const viewCodes = ADMIN_MODULES.map((m) => `${m.module}:view`);
    setSelectedPermissions(viewCodes);
  };

  const getRoleIcon = (roleName: string) => {
    switch (roleName.toLowerCase()) {
      case 'administrator':
      case 'admin':
        return <Key className="w-3.5 h-3.5" />;
      case 'store manager':
      case 'manager':
        return <ShieldCheck className="w-3.5 h-3.5" />;
      case 'content editor':
      case 'editor':
        return <Edit2 className="w-3.5 h-3.5" />;
      case 'designer':
        return <Layers className="w-3.5 h-3.5" />;
      case 'support staff':
      case 'support':
        return <Users className="w-3.5 h-3.5" />;
      default:
        return <Shield className="w-3.5 h-3.5" />;
    }
  };

  return (
    <div className="w-full space-y-6">
      {/* Notification Toast */}
      {notification && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-lg border flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-bottom-3 duration-200 ${notification.type === 'success'
            ? 'bg-emerald-800 text-white border-emerald-700'
            : 'bg-rose-800 text-white border-rose-700'
            }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
          )}
          <span>{notification.message}</span>
          <button
            onClick={() => setNotification(null)}
            className="ml-2 text-white/70 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Tab Switcher + Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-gray-200">
        <div className="flex items-center gap-1 pb-0">
          <button
            type="button"
            onClick={() => setActiveTab('staff')}
            className={`px-4 py-2.5 text-xs font-bold tracking-tight transition-colors border-b-2 -mb-px flex items-center gap-2 cursor-pointer ${
              activeTab === 'staff'
                ? 'border-[var(--brand-primary,#1a1a1a)] text-[var(--brand-primary,#1a1a1a)] bg-white rounded-t-lg border-t border-l border-r border-gray-200'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Users
              className={`w-4 h-4 ${
                activeTab === 'staff' ? 'text-[var(--brand-primary,#1a1a1a)]' : ''
              }`}
            />
            <span>Staff Members</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-600">
              {staffList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('roles')}
            className={`px-4 py-2.5 text-xs font-bold tracking-tight transition-colors border-b-2 -mb-px flex items-center gap-2 cursor-pointer ${
              activeTab === 'roles'
                ? 'border-[var(--brand-primary,#1a1a1a)] text-[var(--brand-primary,#1a1a1a)] bg-white rounded-t-lg border-t border-l border-r border-gray-200'
                : 'border-transparent text-gray-500 hover:text-gray-900'
            }`}
          >
            <Shield
              className={`w-4 h-4 ${
                activeTab === 'roles' ? 'text-[var(--brand-primary,#1a1a1a)]' : ''
              }`}
            />
            <span>Roles & Permissions</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-gray-100 text-gray-600">
              {rolesList.length}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2.5 pb-2 self-start sm:self-auto">
          {activeTab === 'staff' ? (
            <button
              type="button"
              onClick={() => {
                setInviteResult(null);
                setInviteModalError(null);
                setInviteFieldErrors({});
                setAddStaffOpen(true);
              }}
              className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              Add Staff Member
            </button>
          ) : (
            <button
              type="button"
              onClick={openCreateRole}
              className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold shadow-xs transition-all cursor-pointer"
            >
              Create Custom Role
            </button>
          )}
        </div>
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: STAFF MEMBERS */}
      {/* ========================================================================= */}
      {activeTab === 'staff' && (
        <div className="bg-white rounded-xl border border-[#e1e3e5] shadow-2xs overflow-hidden">
          {/* Unified Search Bar inside Card */}
          <div className="px-4 py-3 border-b border-[#e1e3e5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search staff by name, email, or role..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-[#f6f6f7] border border-transparent focus:border-neutral-300 rounded-lg text-xs text-gray-900 focus:outline-none focus:bg-white transition-colors"
              />
            </div>
            <div className="text-xs text-[#6d7175] font-medium">
              Showing {filteredStaff.length} of {staffList.length} staff
            </div>
          </div>

          {/* Staff Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px] border-collapse">
              <thead className="bg-[#fcfcfc] text-[#6d7175] font-semibold border-b border-[#e1e3e5]">
                <tr>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Staff Member</th>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Role</th>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Account Status</th>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Invitation</th>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Last Login</th>
                  <th className="py-3 px-4 text-right uppercase tracking-wider text-[11px]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e1e3e5]">
                {filteredStaff.map((user) => {
                    const initials = user.name?.slice(0, 2).toUpperCase() || 'ST';
                    const isSuper = user.isSuperAdmin || user.role.name === 'Owner' || user.role.name === 'Super Admin';

                    return (
                      <tr key={user.id} className="hover:bg-gray-50/70 transition-colors">
                        {/* Member */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 text-white ${isSuper ? 'bg-emerald-700 shadow-xs' : 'bg-[#1a1a1a]'
                                }`}
                            >
                              {initials}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-gray-900">{user.name}</span>

                              </div>
                              <p className="text-[11px] text-gray-500">{user.email}</p>
                            </div>
                          </div>
                        </td>

                        {/* Role */}
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${isSuper
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-blue-50 text-blue-800 border-blue-200'
                              }`}
                          >
                            {user.role.name}
                          </span>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${user.isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-gray-100 text-gray-600 border border-gray-200'
                              }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${user.isActive ? 'bg-emerald-500' : 'bg-gray-400'
                                }`}
                            />
                            <span>{user.isActive ? 'Active' : 'Deactivated'}</span>
                          </span>
                        </td>

                        {/* Invitation Status */}
                        <td className="py-3.5 px-4">
                          {user.invitationStatus === 'ACCEPTED' ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                              <Check className="w-3.5 h-3.5" /> Accepted
                            </span>
                          ) : user.invitationStatus === 'PENDING' ? (
                            <div className="flex items-center gap-2">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                                Pending Invite
                              </span>
                              <button
                                type="button"
                                onClick={() => handleResendInvite(user.id, user.email)}
                                title="Resend invitation email"
                                className="text-[11px] text-[var(--brand-secondary,#008060)] hover:opacity-80 font-medium underline cursor-pointer"
                              >
                                Resend
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-gray-400">Revoked</span>
                          )}
                        </td>

                        {/* Last Login */}
                        <td className="py-3.5 px-4 text-gray-500 text-[11px]">
                          {user.lastLoginAt ? formatDate(user.lastLoginAt) : 'Never logged in'}
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right">
                          {isSuper ? (
                            <span className="text-[11px] text-gray-400 italic">Protected</span>
                          ) : (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditStaff(user)}
                                className="p-1.5 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                                title="Edit Staff Details"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleToggleActive(user)}
                                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${user.isActive
                                  ? 'text-amber-600 hover:bg-amber-50'
                                  : 'text-emerald-600 hover:bg-emerald-50'
                                  }`}
                                title={user.isActive ? 'Deactivate Account' : 'Activate Account'}
                              >
                                <Power className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteStaff(user)}
                                className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                title="Remove Staff Member"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: ROLES & PERMISSIONS */}
      {/* ========================================================================= */}
      {activeTab === 'roles' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {rolesList.map((role) => {
              const isSuper = role.name === 'Owner' || role.name === 'Super Admin';
              const permsCount = role.permissions.length;

              return (
                <div
                  key={role.id}
                  className="bg-white rounded-xl border border-gray-200 shadow-2xs p-5 flex flex-col justify-between hover:border-gray-300 transition-all space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-gray-900 text-sm">{role.name}</h3>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-neutral-100 text-[#202223] border border-neutral-200">
                        {role.usersCount} staff
                      </span>
                    </div>

                    <p className="text-xs text-gray-500 line-clamp-2">
                      {role.description || 'Custom administrative role configured for store staff.'}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-gray-600 flex items-center gap-1.5">
                      <Key className="w-3.5 h-3.5 text-[var(--brand-secondary,#008060)]" />
                      <span>{isSuper ? 'All Permissions (Full Access)' : `${permsCount} permissions granted`}</span>
                    </span>

                    <div className="flex items-center gap-1">
                      {!isSuper && (
                        <button
                          type="button"
                          onClick={() => openEditRole(role)}
                          className="p-1.5 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                          title="Edit Permissions"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleDuplicateRole(role)}
                        className="p-1.5 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
                        title="Duplicate Role"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>

                      {!role.isSystem && (
                        <button
                          type="button"
                          onClick={() => handleDeleteRole(role)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Delete Role"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD STAFF / INVITATION */}
      {/* ========================================================================= */}
      {addStaffOpen && (
        <AdminPortal>
          <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-gray-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50/50">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-gray-900 text-sm">Invite New Staff Member</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAddStaffOpen(false);
                  setInviteModalError(null);
                  setInviteFieldErrors({});
                }}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {inviteResult ? (
              <div className="p-6 space-y-4">
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Staff Invitation Dispatched!</span>
                  </div>
                  <p className="text-xs text-emerald-800">
                    An invitation email has been sent to <strong>{inviteResult.email}</strong>.
                    The staff member can activate their account using the link below:
                  </p>
                  {inviteResult.actionUrl && (() => {
                    const dynamicInviteLink = typeof window !== 'undefined' && inviteResult.token
                      ? `${window.location.origin}/admin/accept-invite?token=${encodeURIComponent(inviteResult.token)}`
                      : inviteResult.actionUrl;

                    return (
                      <div className="p-2.5 bg-white border border-emerald-200 rounded-lg flex items-center justify-between gap-2">
                        <span className="text-[11px] font-mono text-gray-700 truncate select-all">
                          {dynamicInviteLink}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(dynamicInviteLink || '');
                            showNotification('Invitation link copied to clipboard!');
                          }}
                          className="px-2 py-1 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded text-[10px] font-semibold shrink-0 cursor-pointer"
                        >
                          Copy Link
                        </button>
                      </div>
                    );
                  })()}
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setInviteResult(null);
                      setAddStaffOpen(false);
                      setInviteModalError(null);
                      setInviteFieldErrors({});
                    }}
                    className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleAddStaffSubmit} noValidate className="p-6 space-y-4">
                {/* Error Banner inside popup */}
                {inviteModalError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex gap-2.5 items-start font-medium animate-in fade-in duration-150">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span className="flex-1">{inviteModalError}</span>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-gray-900">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Jordan Lee"
                    value={newStaffName}
                    onChange={(e) => {
                      setNewStaffName(e.target.value);
                      if (inviteFieldErrors.name) setInviteFieldErrors((prev) => ({ ...prev, name: undefined }));
                      if (inviteModalError) setInviteModalError(null);
                    }}
                    className={`w-full px-3 py-2 bg-white border rounded-lg text-xs text-gray-900 focus:outline-none transition-colors ${inviteFieldErrors.name
                        ? 'border-rose-400 ring-1 ring-rose-500 focus:border-rose-500'
                        : 'border-gray-200 focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]'
                      }`}
                  />
                  {inviteFieldErrors.name && (
                    <p className="text-[11px] font-medium text-rose-600 !mt-1 flex items-start gap-1.5">
                      <Info className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                      <span>{inviteFieldErrors.name}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-gray-900">Email Address *</label>
                  <input
                    type="email"
                    required
                    placeholder="staff@yourstore.com"
                    value={newStaffEmail}
                    onChange={(e) => {
                      setNewStaffEmail(e.target.value);
                      if (inviteFieldErrors.email) setInviteFieldErrors((prev) => ({ ...prev, email: undefined }));
                      if (inviteModalError) setInviteModalError(null);
                    }}
                    className={`w-full px-3 py-2 bg-white border rounded-lg text-xs text-gray-900 focus:outline-none transition-colors ${inviteFieldErrors.email
                        ? 'border-rose-400 ring-1 ring-rose-500 focus:border-rose-500'
                        : 'border-gray-200 focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]'
                      }`}
                  />
                  {inviteFieldErrors.email && (
                    <p className="text-[11px] font-medium text-rose-600 !mt-1 flex items-start gap-1.5">
                      <Info className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                      <span>{inviteFieldErrors.email}</span>
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-gray-900">Assign Role *</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                    {rolesList
                      .filter((r) => r.name !== 'Owner' && r.name !== 'Super Admin')
                      .map((role) => {
                        const isSelected = role.id === newStaffRoleId;
                        return (
                          <button
                            key={role.id}
                            type="button"
                            onClick={() => setNewStaffRoleId(role.id)}
                            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                              isSelected
                                ? 'bg-neutral-50 border-[var(--brand-secondary,#008060)] ring-1 ring-[var(--brand-secondary,#008060)] text-[#202223] shadow-2xs'
                                : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50/70 text-gray-700'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                  isSelected ? 'bg-[var(--brand-secondary,#008060)] text-white' : 'bg-gray-100 text-gray-500'
                                }`}
                              >
                                {getRoleIcon(role.name)}
                              </div>
                              <span
                                className={`text-xs truncate ${
                                  isSelected ? 'font-bold text-[#202223]' : 'font-semibold text-gray-800'
                                }`}
                              >
                                {role.name}
                              </span>
                            </div>
                            <div
                              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                                isSelected
                                  ? 'border-[var(--brand-secondary,#008060)] bg-[var(--brand-secondary,#008060)] text-white'
                                  : 'border-gray-300 bg-white'
                              }`}
                            >
                              {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                            </div>
                          </button>
                        );
                      })}
                  </div>
                  <p className="text-[11px] text-gray-500 mt-1">
                    Permissions will be automatically granted according to this role.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => {
                      setAddStaffOpen(false);
                      setInviteModalError(null);
                      setInviteFieldErrors({});
                    }}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50 transition-all"
                  >
                    {loading ? 'Sending...' : 'Send Invitation'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
        </AdminPortal>
      )}

      {/* ========================================================================= */}
      {/* MODAL: EDIT STAFF DETAILS */}
      {/* ========================================================================= */}
      {editStaffModal && (
        <AdminPortal>
          <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50/50">
              <h3 className="font-bold text-gray-900 text-sm">Edit Staff Member</h3>
              <button
                type="button"
                onClick={() => setEditStaffModal(null)}
                className="text-gray-400 hover:text-gray-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStaffEdit} className="p-6 space-y-4">
              {editStaffError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex gap-2.5 items-start font-medium animate-in fade-in duration-150">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span className="flex-1">{editStaffError}</span>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-gray-900 mb-1">Email</label>
                <input
                  type="email"
                  disabled
                  value={editStaffModal.email}
                  className="w-full px-3 py-2 bg-gray-100 border border-gray-200 rounded-lg text-xs text-gray-500 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-900 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={editStaffName}
                  onChange={(e) => setEditStaffName(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-gray-900 mb-1">Assigned Role</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                  {rolesList
                    .filter((r) => r.name !== 'Owner' && r.name !== 'Super Admin')
                    .map((role) => {
                      const isSelected = role.id === editStaffRoleId;
                      return (
                        <button
                          key={role.id}
                          type="button"
                          onClick={() => setEditStaffRoleId(role.id)}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2.5 ${
                            isSelected
                              ? 'bg-neutral-50 border-[var(--brand-secondary,#008060)] ring-1 ring-[var(--brand-secondary,#008060)] text-[#202223] shadow-2xs'
                              : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50/70 text-gray-700'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                isSelected ? 'bg-[var(--brand-secondary,#008060)] text-white' : 'bg-gray-100 text-gray-500'
                              }`}
                            >
                              {getRoleIcon(role.name)}
                            </div>
                            <span
                              className={`text-xs truncate ${
                                isSelected ? 'font-bold text-[#202223]' : 'font-semibold text-gray-800'
                              }`}
                            >
                              {role.name}
                            </span>
                          </div>
                          <div
                            className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-all ${
                              isSelected
                                ? 'border-[var(--brand-secondary,#008060)] bg-[var(--brand-secondary,#008060)] text-white'
                                : 'border-gray-300 bg-white'
                            }`}
                          >
                            {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setEditStaffModal(null)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold cursor-pointer transition-all"
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
        </AdminPortal>
      )}

      {/* ========================================================================= */}
      {/* MODAL: CREATE / EDIT ROLE & PERMISSION MATRIX */}
      {/* ========================================================================= */}
      {roleModalOpen && (
        <AdminPortal>
          <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-2xl shadow-xl border border-gray-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between bg-gray-50/50 shrink-0">
              <div className="flex items-center gap-2.5">
                <div>
                  <h3 className="font-bold text-gray-900 text-sm">
                    {editingRoleId ? 'Edit Role & Permissions' : 'Create Custom Role'}
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Define granular View, Create, Edit, and Delete access across all store modules.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setRoleModalOpen(false)}
                className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleSaveRole} className="flex-1 flex flex-col min-h-0">
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {roleModalError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex gap-2.5 items-start font-medium animate-in fade-in duration-150">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span className="flex-1">{roleModalError}</span>
                  </div>
                )}
                {/* Role Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-900 mb-1">Role Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Inventory Supervisor"
                      value={roleName}
                      onChange={(e) => setRoleName(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-900 mb-1">Description</label>
                    <input
                      type="text"
                      placeholder="Brief summary of duties and authorizations..."
                      value={roleDescription}
                      onChange={(e) => setRoleDescription(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-xs text-gray-900 focus:outline-none focus:ring-1 focus:ring-[var(--brand-secondary,#0284c7)] focus:border-[var(--brand-secondary,#0284c7)]"
                    />
                  </div>
                </div>

                {/* Permissions Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-gray-50 border border-gray-200 rounded-xl">
                  <div className="text-xs font-semibold text-gray-800">
                    Permissions Selected:{' '}
                    <span className="text-emerald-700 font-bold">{selectedPermissions.length}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={selectAllPermissions}
                      className="px-2.5 py-1 bg-white hover:bg-gray-100 border border-gray-200 text-gray-700 rounded-md text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      onClick={selectReadOnlyPermissions}
                      className="px-2.5 py-1 bg-white hover:bg-gray-100 border border-gray-200 text-gray-700 rounded-md text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      Read-Only Preset
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedPermissions([])}
                      className="px-2.5 py-1 bg-white hover:bg-rose-50 border border-gray-200 text-rose-700 rounded-md text-[11px] font-semibold transition-colors cursor-pointer"
                    >
                      Clear All
                    </button>
                  </div>
                </div>

                {/* Granular Permissions Matrix */}
                <div className="border border-gray-200 rounded-xl overflow-hidden shadow-2xs">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-gray-100/75 text-gray-700 font-semibold border-b border-gray-200">
                      <tr>
                        <th className="py-2.5 px-4 text-left uppercase tracking-wider text-[11px]">
                          Admin Module
                        </th>
                        <th className="py-2.5 px-4 text-center uppercase tracking-wider text-[11px] w-24">
                          View
                        </th>
                        <th className="py-2.5 px-4 text-center uppercase tracking-wider text-[11px] w-24">
                          Create
                        </th>
                        <th className="py-2.5 px-4 text-center uppercase tracking-wider text-[11px] w-24">
                          Edit
                        </th>
                        <th className="py-2.5 px-4 text-center uppercase tracking-wider text-[11px] w-24">
                          Delete
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {ADMIN_MODULES.map((mod) => {
                        const hasView = mod.supportedActions.includes('view');
                        const hasCreate = mod.supportedActions.includes('create');
                        const hasEdit = mod.supportedActions.includes('edit');
                        const hasDelete = mod.supportedActions.includes('delete');

                        const viewCode = `${mod.module}:view`;
                        const createCode = `${mod.module}:create`;
                        const editCode = `${mod.module}:edit`;
                        const deleteCode = `${mod.module}:delete`;

                        return (
                          <tr key={mod.module} className="hover:bg-gray-50/80 transition-colors">
                            <td className="py-2.5 px-4">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-gray-900">{mod.name}</span>
                                <span className="text-[10px] text-gray-400 bg-gray-50 border border-gray-200 px-1.5 py-0.2 rounded">
                                  {mod.category}
                                </span>
                              </div>
                            </td>

                            {/* View */}
                            <td className="py-2.5 px-4 text-center">
                              {hasView ? (
                                <input
                                  type="checkbox"
                                  checked={selectedPermissions.includes(viewCode)}
                                  onChange={() => togglePermission(viewCode)}
                                  className="w-4 h-4 text-[var(--brand-secondary,#0284c7)] rounded border-gray-300 focus:ring-[var(--brand-secondary,#0284c7)] accent-[var(--brand-secondary,#0284c7)] cursor-pointer"
                                />
                              ) : (
                                <span className="text-gray-300">—</span>
                              )}
                            </td>

                            {/* Create */}
                            <td className="py-2.5 px-4 text-center">
                              {hasCreate ? (
                                <input
                                  type="checkbox"
                                  checked={selectedPermissions.includes(createCode)}
                                  onChange={() => togglePermission(createCode)}
                                  className="w-4 h-4 text-[var(--brand-secondary,#0284c7)] rounded border-gray-300 focus:ring-[var(--brand-secondary,#0284c7)] accent-[var(--brand-secondary,#0284c7)] cursor-pointer"
                                />
                              ) : (
                                <span className="text-gray-300">—</span>
                              )}
                            </td>

                            {/* Edit */}
                            <td className="py-2.5 px-4 text-center">
                              {hasEdit ? (
                                <input
                                  type="checkbox"
                                  checked={selectedPermissions.includes(editCode)}
                                  onChange={() => togglePermission(editCode)}
                                  className="w-4 h-4 text-[var(--brand-secondary,#0284c7)] rounded border-gray-300 focus:ring-[var(--brand-secondary,#0284c7)] accent-[var(--brand-secondary,#0284c7)] cursor-pointer"
                                />
                              ) : (
                                <span className="text-gray-300">—</span>
                              )}
                            </td>

                            {/* Delete */}
                            <td className="py-2.5 px-4 text-center">
                              {hasDelete ? (
                                <input
                                  type="checkbox"
                                  checked={selectedPermissions.includes(deleteCode)}
                                  onChange={() => togglePermission(deleteCode)}
                                  className="w-4 h-4 text-[var(--brand-secondary,#0284c7)] rounded border-gray-300 focus:ring-[var(--brand-secondary,#0284c7)] accent-[var(--brand-secondary,#0284c7)] cursor-pointer"
                                />
                              ) : (
                                <span className="text-gray-300">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-end gap-2.5 bg-gray-50/50 shrink-0">
                <button
                  type="button"
                  onClick={() => setRoleModalOpen(false)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-[var(--brand-primary,#1a1a1a)] hover:opacity-90 text-white rounded-lg text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50 transition-all"
                >
                  {loading ? 'Saving...' : 'Save Role & Permissions'}
                </button>
              </div>
            </form>
          </div>
        </div>
        </AdminPortal>
      )}

      {/* ========================================================================= */}
      {/* CONFIRMATION DIALOG */}
      {/* ========================================================================= */}
      {confirmDialog && (
        <AdminPortal>
          <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-sm rounded-2xl shadow-xl border border-gray-200 p-6 space-y-4">
              <div className="space-y-1.5">
                <h4 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>{confirmDialog.title}</span>
                </h4>
                <p className="text-xs text-gray-500 leading-relaxed">{confirmDialog.message}</p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConfirmDialog(null)}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDialog.onConfirm}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow-xs cursor-pointer"
                >
                  {confirmDialog.confirmText}
                </button>
              </div>
            </div>
          </div>
        </AdminPortal>
      )}
    </div>
  );
}
