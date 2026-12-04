'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search, ShieldCheck, Store } from 'lucide-react';
import { AdminCard, AdminBadge } from '@/components/admin/ui';

export interface SerializedPlatformUserRow {
  id: string;
  name: string;
  email: string;
  isSuperAdmin: boolean;
  isActive: boolean;
  emailVerified: boolean;
  roleName: string;
  lastLoginAt: string | null;
  createdAt: string;
  membership: {
    role: string;
    store: {
      id: string;
      name: string;
      slug: string;
      planTier: string;
      subscriptionStatus: string;
      isSuspended: boolean;
    };
  } | null;
}

export default function PlatformUsersClient({
  users,
}: {
  users: SerializedPlatformUserRow[];
}) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.membership?.store.name || '').toLowerCase().includes(q) ||
        (u.membership?.store.slug || '').toLowerCase().includes(q)
    );
  }, [users, search]);

  return (
    <AdminCard
      title="Users & Store Owners"
      subtitle="All authenticated platform operators, store owners, and staff accounts."
      badge={
        <AdminBadge tone="neutral" size="sm">
          {filtered.length} of {users.length}
        </AdminBadge>
      }
      padding="none"
    >
      <div className="p-4 border-b border-[#e1e3e5] bg-[#fbfbfb]">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#8A8A8A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search user name, email, or store..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#e1e3e5] rounded-lg text-[#202223] placeholder:text-[#8A8A8A] focus:outline-none focus:ring-2 focus:ring-black/10"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#e1e3e5] bg-[#fbfbfb] text-[11px] font-semibold uppercase tracking-wider text-[#6d7175]">
              <th className="py-3 px-4">User</th>
              <th className="py-3 px-4">Platform Role</th>
              <th className="py-3 px-4">Store Membership</th>
              <th className="py-3 px-4">Account Status</th>
              <th className="py-3 px-4">Last Login</th>
              <th className="py-3 px-4">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e1e3e5] text-xs">
            {filtered.map((user) => (
              <tr key={user.id} className="hover:bg-[#fafafa] transition-colors">
                <td className="py-3.5 px-4">
                  <div className="font-semibold text-[#202223] flex items-center gap-1.5">
                    <span>{user.name}</span>
                    {user.isSuperAdmin && (
                      <AdminBadge tone="info" size="sm">
                        <ShieldCheck className="w-3 h-3" />
                        Super Admin
                      </AdminBadge>
                    )}
                  </div>
                  <div className="text-[11px] text-[#6d7175] mt-0.5">{user.email}</div>
                </td>

                <td className="py-3.5 px-4 text-[#4a4d50]">
                  <span className="font-medium text-[#202223]">{user.roleName}</span>
                </td>

                <td className="py-3.5 px-4">
                  {user.membership ? (
                    <div className="space-y-1">
                      <Link
                        href={`/platform/stores/${user.membership.store.id}`}
                        className="inline-flex items-center gap-1.5 font-semibold text-[#202223] hover:underline"
                      >
                        <Store className="w-3.5 h-3.5 text-[#6d7175]" />
                        <span>{user.membership.store.name}</span>
                      </Link>
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <code className="px-1.5 py-0.5 bg-neutral-100 rounded text-neutral-700">
                          /{user.membership.store.slug}
                        </code>
                        <AdminBadge tone="neutral" size="sm">
                          {user.membership.role}
                        </AdminBadge>
                        {user.membership.store.isSuspended && (
                          <AdminBadge tone="critical" size="sm">
                            Suspended
                          </AdminBadge>
                        )}
                      </div>
                    </div>
                  ) : (
                    <span className="text-[#8A8A8A]">No store linked</span>
                  )}
                </td>

                <td className="py-3.5 px-4">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <AdminBadge tone={user.isActive ? 'success' : 'critical'} size="sm" dot>
                      {user.isActive ? 'Active' : 'Inactive'}
                    </AdminBadge>
                    {!user.emailVerified && (
                      <AdminBadge tone="attention" size="sm">
                        Unverified
                      </AdminBadge>
                    )}
                  </div>
                </td>

                <td className="py-3.5 px-4 text-[#6d7175]">
                  {user.lastLoginAt
                    ? new Date(user.lastLoginAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : 'Never'}
                </td>

                <td className="py-3.5 px-4 text-[#6d7175]">
                  {new Date(user.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminCard>
  );
}
