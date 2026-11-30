import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth/session';
import { collectionService } from '@/services/collectionService';
import StatusBadge from '@/components/admin/StatusBadge';
import {
  AdminPageHeader,
  AdminCard,
  AdminButton,
  AdminBadge,
  AdminEmptyState,
} from '@/components/admin/ui';
import { Plus, Layers, ExternalLink } from 'lucide-react';

export const revalidate = 0;

export default async function AdminCollectionsPage() {
  const admin = await getAdminSession();
  if (!admin) redirect('/admin/login');

  const collections = await collectionService.getAll();

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <AdminPageHeader
        title="Collections"
        subtitle="Group products into curated seasonal themes, categories, and homepage showcases."
        badge={
          <AdminBadge tone="neutral" size="sm">
            {collections.length} collections
          </AdminBadge>
        }
        primaryAction={
          <AdminButton
            href="/admin/collections/new"
            variant="primary"
            icon={<Plus className="w-4 h-4" />}
          >
            Create collection
          </AdminButton>
        }
      />

      {/* Main Table Card */}
      <AdminCard padding="none">
        {collections.length === 0 ? (
          <AdminEmptyState
            title="No collections found"
            description="Create your first curated collection to organize products for your customers."
            icon={<Layers className="w-7 h-7 text-[#8c9196]" />}
            primaryAction={
              <AdminButton href="/admin/collections/new" variant="primary" size="sm">
                Create collection
              </AdminButton>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#fcfcfc] text-[#6d7175] font-semibold border-b border-[#e1e3e5]">
                <tr>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Collection</th>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Status</th>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Products</th>
                  <th className="py-3 px-4 uppercase tracking-wider text-[11px]">Sort Order</th>
                  <th className="py-3 px-4 text-right uppercase tracking-wider text-[11px]">
                    Storefront
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e1e3e5]">
                {collections.map((col) => (
                  <tr key={col.id} className="hover:bg-[#f6f6f7]/80 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-[#202223]">
                      <Link
                        href={`/admin/collections/${col.id}`}
                        className="hover:underline text-emerald-800 flex items-center gap-2"
                      >
                        <Layers className="w-4 h-4 text-[#8c9196]" />
                        <span>{col.title}</span>
                      </Link>
                      <span className="text-[11px] text-[#6d7175] font-mono block mt-0.5">
                        /{col.handle}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={col.status} type="product" />
                    </td>
                    <td className="py-3.5 px-4 text-[#202223] font-semibold">
                      {col.products.length} products
                    </td>
                    <td className="py-3.5 px-4 text-[#6d7175] capitalize">{col.sortOrder}</td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        href={`/collections/${col.handle}`}
                        target="_blank"
                        className="text-[#6d7175] hover:text-[#202223] inline-flex items-center gap-1 text-[11px] font-medium"
                      >
                        <span>View</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </AdminCard>
    </div>
  );
}
